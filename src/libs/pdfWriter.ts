/** PDF operators and escaped text already use the selected font's byte encoding. */
function writeSyntax(target: Uint8Array, offset: number, text: string) {
  for (let i = 0; i < text.length; i++) target[offset + i] = text.charCodeAt(i);
}

export function pdfBytes(text: string) {
  const bytes = new Uint8Array(text.length);
  writeSyntax(bytes, 0, text);
  return bytes;
}

type Chunk = string | Uint8Array;

/** Retain binary streams by reference until the final, exactly sized allocation. */
export class PDFWriter {
  private readonly chunks: Chunk[] = [];
  // Offset of the next line, including its preceding newline.
  position = 0;

  push(chunk: Chunk) {
    this.chunks.push(chunk);
    this.position += chunk.length + 1;
  }

  toUint8Array() {
    const result = new Uint8Array(Math.max(0, this.position - 1));
    let offset = 0;
    for (let i = 0; i < this.chunks.length; i++) {
      if (i) result[offset++] = 10;
      const chunk = this.chunks[i];
      if (typeof chunk === "string") writeSyntax(result, offset, chunk);
      else result.set(chunk, offset);
      offset += chunk.length;
    }
    return result;
  }
}

export function streamBytes(lines: readonly Chunk[], suffix?: string) {
  const writer = new PDFWriter();
  for (const line of lines) writer.push(line);
  if (suffix) writer.push(suffix);
  return writer.toUint8Array();
}
