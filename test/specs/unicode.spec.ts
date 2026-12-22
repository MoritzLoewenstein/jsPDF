/* global describe, it, jsPDF, loadBytes, comparePdf */
/**
 * Standard spec tests
 *
 * We compare the exact output.
 */

describe("Module: Unicode: Russian", function() {
  beforeAll(loadGlobals);
  var PTSans = loadBytes("reference/PTSans.ttf");

  it("keeps the suffix and emits one missing glyph per unsupported scalar", () => {
    const doc = new jsPDF();
    doc.addFont(PTSans, {family:"PTSans"});
    doc.setFont("PTSans").text("A\0😀B", 10, 10);
    const pdf = pdfString(doc.toUint8Array());
    expect(pdf).toMatch(/<[\da-f]{4}00000000[\da-f]{4}> Tj/i);
    expect(pdf).toContain("><0042>");
  });

  it("reads a supplementary format 12 mapping and writes UTF-16BE ToUnicode", () => {
    // Map U+1F600 to an existing outline in a copy of the fixture.
    const font = PTSans.slice();
    const view = new DataView(font.buffer);
    let record = 12;
    while (view.getUint32(record) !== 0x636d6170) record += 16;
    const offset = view.getUint32(record + 8);
    [1, 0x3000a, 12, 0xc0000, 28, 0, 1, 0x1f600, 0x1f600, 36].forEach(
      (value, index) => view.setUint32(offset + index * 4, value)
    );
    const doc = new jsPDF();
    doc.addFont(font, {family:"Supplementary"});
    doc.setFont("Supplementary").text("😀", 10, 10);
    const pdf = pdfString(doc.toUint8Array());
    expect(pdf).toContain("<0024> Tj");
    expect(pdf).toContain("<0024><d83dde00>");
    expect(doc.getCharWidthsArray("😀")).toEqual([doc.getStringUnitWidth("😀"), 0]);
    doc.setR2L(true).text("😀", 10, 20);
    expect(pdfString(doc.toUint8Array()).match(/<0024> Tj/g)).toHaveLength(2);
  });

  it("simple pdf with russian text (1 line)", function() {
    const doc = new jsPDF({
      filters: ["ASCIIHexEncode"],
      putOnlyUsedFonts: true,
      floatPrecision: 2
    });

    doc.addFont(PTSans, { family: "PTSans" });

    doc.setFont("PTSans"); // set font
    doc.setFontSize(10);
    doc.text("А ну чики брики и в дамки!", 10, 10);

    comparePdf(doc.toUint8Array(), "russian-1line.pdf", "unicode");
  });

  it("simple pdf with russian text (2 line)", function() {
    const doc = new jsPDF({
      filters: ["ASCIIHexEncode"],
      putOnlyUsedFonts: true,
      floatPrecision: 2
    });

    doc.addFont(PTSans, "PTSans", "normal");

    doc.setFont("PTSans"); // set font
    doc.setFontSize(10);
    doc.text(["А ну чики брики", "и в дамки!"], 10, 10);

    comparePdf(doc.toUint8Array(), "russian-2line.pdf", "unicode");
  });
});
