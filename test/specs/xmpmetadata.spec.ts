/* global describe, it, jsPDF, comparePdf */

describe("Module: xmp_metadata", () => {
  beforeAll(loadGlobals);

  it("writes the UTF-8 byte length and replaces isolated surrogates", () => {
    const doc = new jsPDF();
    doc.addMetadata("<x>é😀\ud800</x>", true);
    const pdf = pdfString(doc.toUint8Array());
    expect(pdf).toContain("/Length 16 >>\nstream\n<x>\xc3\xa9\xf0\x9f\x98\x80\xef\xbf\xbd</x>\nendstream");
  });
  it("make some metadata var. 1", () => {
    var doc = new jsPDF({ putOnlyUsedFonts: true, floatPrecision: 2 });
    doc.addMetadata("My metadata as a string.", "http://my.namespace.uri/");
    comparePdf(doc.toUint8Array(), "xmpmetadata.pdf");
  });

  it("make some metadata var. 2", () => {
    var doc = new jsPDF({ putOnlyUsedFonts: true, floatPrecision: 2 });
    doc.addMetadata("My metadata as a string.");
    comparePdf(doc.toUint8Array(), "xmpmetadata-defaultNS.pdf");
  });

  it("should support rawXml overload", () => {
    const doc = new jsPDF();
    const rawXml =
      '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:custom="http://custom.ns/"><custom:data>Raw XML Data</custom:data></rdf:Description></rdf:RDF></x:xmpmeta>';
    doc.addMetadata(rawXml, true);
    comparePdf(doc.toUint8Array(), "xmpmetadata-rawXml.pdf");
  });

  it("should escape XML content when rawXml is not used", () => {
    const doc = new jsPDF();
    const metadataWithXml = 'Some metadata with <xml> & "special" characters';
    doc.addMetadata(metadataWithXml);
    comparePdf(doc.toUint8Array(), "xmpmetadata-escaped.pdf");
  });
});
