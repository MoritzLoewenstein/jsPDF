/**
 * @license
 *
 * Licensed under the MIT License.
 * http://opensource.org/licenses/mit-license
 */

import type { ModuleMethods } from "../moduleMethods.js";

/**
 * jsPDF jpeg Support PlugIn
 *
 * @name jpeg_support
 * @module
 */
export default function install(jsPDFAPI: ModuleMethods) {
  "use strict";

  /**
   * Start of frame markers, which carry the image size. 0xc4 (DHT) lies in
   * the same range but holds Huffman tables and may come before the frame.
   *
   * 0xc0 Baseline DCT (SOF0)
   * 0xc1 Extended sequential DCT (SOF1)
   * 0xc2 Progressive DCT (SOF2)
   * 0xc3 Lossless (SOF3)
   * 0xc5 Differential sequential DCT (SOF5)
   * 0xc6 Differential progressive DCT (SOF6)
   * 0xc7 Differential lossless (SOF7)
   */
  var markers = [0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7];

  // Read the frame dimensions without copying the JPEG into a string.
  //Algorithm from: http://www.64lines.com/jpeg-width-height
  var getJpegInfo = function(imgData) {
    var width, height, numcomponents;
    var blockLength = imgData[4] * 256 + imgData[5];
    var len = imgData.length;
    var result = { width: 0, height: 0, numcomponents: 1 };
    for (var i = 4; i < len; i += 2) {
      i += blockLength;
      if (markers.indexOf(imgData[i + 1]) !== -1) {
        height = imgData[i + 5] * 256 + imgData[i + 6];
        width = imgData[i + 7] * 256 + imgData[i + 8];
        numcomponents = imgData[i + 9];
        result = { width: width, height: height, numcomponents: numcomponents };
        break;
      } else {
        blockLength =
          imgData[i + 2] * 256 + imgData[i + 3];
      }
    }
    return result;
  };

  var readU16 = function(data, offset, little) {
    var a = data[offset];
    var b = data[offset + 1];
    if (isNaN(a) || isNaN(b)) {
      return -1;
    }
    return little ? a + (b << 8) : (a << 8) + b;
  };

  var readU32 = function(data, offset, little) {
    var a = data[offset];
    var b = data[offset + 1];
    var c = data[offset + 2];
    var d = data[offset + 3];
    if (isNaN(a) || isNaN(b) || isNaN(c) || isNaN(d)) {
      return -1;
    }
    if (little) {
      return a + (b << 8) + (c << 16) + d * 16777216;
    }
    return a * 16777216 + (b << 16) + (c << 8) + d;
  };

  // TIFF tag 0x0112. Returns 1..8, or 0 when this APP1 segment is not Exif.
  var readExifApp1Orientation = function(data, start, length) {
    if (length < 16 || String.fromCharCode(...data.subarray(start, start + 6)) !== "Exif\x00\x00") {
      return 0;
    }
    var tiff = start + 6;
    var order = String.fromCharCode(data[tiff], data[tiff + 1]);
    var little = order === "II";
    if (!little && order !== "MM") {
      return 0;
    }
    if (readU16(data, tiff + 2, little) !== 42) {
      return 0;
    }
    var ifdOffset = readU32(data, tiff + 4, little);
    if (ifdOffset < 8) {
      return 0;
    }
    var ifd = tiff + ifdOffset;
    var end = start + length;
    if (ifd + 2 > end) {
      return 0;
    }
    var count = readU16(data, ifd, little);
    if (count < 1 || ifd + 2 + count * 12 > end) {
      return 0;
    }
    var i;
    for (i = 0; i < count; i += 1) {
      var entry = ifd + 2 + i * 12;
      if (readU16(data, entry, little) !== 0x0112) {
        continue;
      }
      // Exif Orientation is one inline SHORT (CIPA DC-008, section 4.6.4).
      if (
        readU16(data, entry + 2, little) !== 3 ||
        readU32(data, entry + 4, little) !== 1
      ) {
        return 0;
      }
      var value = readU16(data, entry + 8, little);
      return value >= 1 && value <= 8 ? value : 0;
    }
    return 0;
  };

  // JPEG APP1 / Exif orientation. Missing or unreadable tags stay at 1.
  var readJpegExifOrientation = function(data) {
    if (
      data.length < 4 ||
      data[0] !== 0xff ||
      data[1] !== 0xd8
    ) {
      return 1;
    }
    var offset = 2;
    var len = data.length;
    while (offset + 1 < len) {
      if (data[offset] !== 0xff) {
        return 1;
      }
      while (offset < len && data[offset] === 0xff) {
        offset += 1;
      }
      if (offset >= len) {
        return 1;
      }
      var marker = data[offset];
      offset += 1;
      if (marker === 0xd9 || marker === 0xda) {
        return 1;
      }
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
        continue;
      }
      if (offset + 1 >= len) {
        return 1;
      }
      var size = data[offset] * 256 + data[offset + 1];
      if (size < 2 || offset + size > len) {
        return 1;
      }
      if (marker === 0xe1) {
        var orientation = readExifApp1Orientation(data, offset + 2, size - 2);
        if (orientation >= 1 && orientation <= 8) {
          return orientation;
        }
      }
      offset += size;
    }
    return 1;
  };

  /**
   * @ignore
   */
  jsPDFAPI.processJPEG = function(data: Uint8Array, index, alias) {
    const { width, height, numcomponents } = getJpegInfo(data);
    const colorSpace = numcomponents === 1 ? this.color_spaces.DEVICE_GRAY
      : numcomponents === 4 ? this.color_spaces.DEVICE_CMYK
      : this.color_spaces.DEVICE_RGB;
    return {
      // Snapshot the view so the caller can reuse its buffer after addImage.
      data: new Uint8Array(data),
      width,
      height,
      colorSpace,
      bitsPerComponent: 8,
      filter: this.decode.DCT_DECODE,
      index,
      alias,
      orientation: readJpegExifOrientation(data)
    };
  };
}
