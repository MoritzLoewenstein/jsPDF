/**
 * @license
 * Copyright (c) 2017 Aras Abbasi
 *
 * Licensed under the MIT License.
 * http://opensource.org/licenses/mit-license
 */

import { decode, decodeFrame } from "modern-gif";

/**
 * jsPDF Gif Support PlugIn
 *
 * @name gif_support
 * @module
 */

function processGIF89A(imageData, index, alias, compression) {
  // modern-gif reads the entire backing buffer, including pooled Node buffers.
  if (imageData.byteLength !== imageData.buffer.byteLength) {
    imageData = new Uint8Array(imageData);
  }
  const gif = decode(imageData);
  const frame = gif.frames[0];
  const { width, height, data: pixels } = decodeFrame(imageData, 0, gif);
  const colors = frame.colorTable ?? gif.colorTable;
  const transparent = frame.graphicControl?.transparent
    ? frame.graphicControl.transparentIndex
    : undefined;
  const palette = colors.flat();
  const colorAt = (data, i) =>
    (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
  const opaque = new Map();
  for (let i = 0; i < colors.length; i++) {
    if (i !== transparent) {
      opaque.set(colorAt(palette, 3 * i), i);
    }
  }

  // Binary transparency refers to a palette index, even when two entries
  // have the same RGB color.
  const indices = new Uint8Array(width * height);
  for (let i = 0; i < indices.length; i++) {
    indices[i] =
      pixels[4 * i + 3] === 255
        ? opaque.get(colorAt(pixels, 4 * i))
        : transparent;
  }
  const compress = compression && compression !== this.image_compression.NONE;
  return {
    data: compress ? this.deflate(indices) : indices,
    filter: compress ? this.decode.FLATE_DECODE : undefined,
    colorSpace: this.color_spaces.INDEXED,
    bitsPerComponent: 8,
    palette,
    transparency: transparent === undefined ? undefined : [transparent],
    width,
    height,
    index,
    alias,
  };
}

export const gif = { formats: ["GIF87A", "GIF89A"], process: processGIF89A };
