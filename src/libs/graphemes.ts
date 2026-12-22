let segmenter: Intl.Segmenter | undefined;

/** Keep the simple path for ASCII, including long unbroken URLs. */
export function graphemes(text: string): string[] {
  if (!/[^\x00-\x7f]/.test(text)) return text.split("");
  segmenter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return Array.from(segmenter.segment(text), part => part.segment);
}
