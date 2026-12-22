/**
 * @license
 * jsPDF filters PlugIn
 * Copyright (c) 2014 Aras Abbasi
 *
 * Licensed under the MIT License.
 * http://opensource.org/licenses/mit-license
 */

import { pdfBytes } from "../libs/pdfWriter.js";
import type { ModuleMethods } from "../moduleMethods.js";

const decoder = new TextDecoder();

export default function install(jsPDFAPI: ModuleMethods) {
  "use strict";

  function ASCII85Encode(data: Uint8Array) {
    let result = "";
    for (let i = 0; i < data.length; i += 4) {
      const count = Math.min(4, data.length - i);
      let value = 0;
      for (let j = 0; j < 4; j++) {
        value = value * 256 + (j < count ? data[i + j] : 0);
      }
      if (value === 0 && count === 4) {
        result += "z";
        continue;
      }
      let group = "";
      for (let j = 0; j < 5; j++) {
        group = String.fromCharCode(33 + value % 85) + group;
        value = Math.floor(value / 85);
      }
      result += group.slice(0, count + 1);
    }
    return pdfBytes(result + "~>");
  }

  function ASCII85Decode(data: Uint8Array) {
    const digits = decoder.decode(data).replace(/\s/g, "").replace(/~>$/, "").replaceAll("z", "!!!!!");
    const result = new Uint8Array(Math.floor(digits.length * 4 / 5));
    let offset = 0;
    for (let i = 0; i < digits.length; i += 5) {
      const count = Math.min(5, digits.length - i);
      let value = 0;
      for (let j = 0; j < 5; j++) {
        value = value * 85 + (j < count ? digits.charCodeAt(i + j) - 33 : 84);
      }
      for (let j = 0; j < count - 1; j++) {
        result[offset++] = value >>> (24 - 8 * j);
      }
    }
    return result.subarray(0, offset);
  }

  function ASCIIHexDecode(bytes: Uint8Array) {
    let hex = decoder.decode(bytes).split(">", 1)[0].replace(/\s/g, "");
    if (!/^[0-9a-f]*$/i.test(hex)) return new Uint8Array();
    if (hex.length % 2) hex += "0";
    return Uint8Array.fromHex(hex);
  }

  jsPDFAPI.processDataByFilters = function(origData: string | Uint8Array, filterChain?: string | string[]) {
    "use strict";
    var i = 0;
    const stringInput = typeof origData === "string";
    let data = stringInput ? pdfBytes(origData) : origData;
    var reverseChain = [];
    filterChain = filterChain || [];

    if (typeof filterChain === "string") {
      filterChain = [filterChain];
    }

    for (i = 0; i < filterChain.length; i += 1) {
      switch (filterChain[i]) {
        case "ASCII85Decode":
        case "/ASCII85Decode":
          data = ASCII85Decode(data);
          reverseChain.push("/ASCII85Encode");
          break;
        case "ASCII85Encode":
        case "/ASCII85Encode":
          data = ASCII85Encode(data);
          reverseChain.push("/ASCII85Decode");
          break;
        case "ASCIIHexDecode":
        case "/ASCIIHexDecode":
          data = ASCIIHexDecode(data);
          reverseChain.push("/ASCIIHexEncode");
          break;
        case "ASCIIHexEncode":
        case "/ASCIIHexEncode":
          data = pdfBytes(data.toHex() + ">");
          reverseChain.push("/ASCIIHexDecode");
          break;
        case "FlateEncode":
        case "/FlateEncode":
          data = this.deflate(data);
          reverseChain.push("/FlateDecode");
          break;
        default:
          throw new Error(
            'The filter: "' + filterChain[i] + '" is not implemented'
          );
      }
    }

    return {
      data: stringInput ? jsPDFAPI.__addimage__.arrayBufferToBinaryString(data) : data,
      reverseChain: reverseChain.reverse().join(" ")
    };
  };
}
