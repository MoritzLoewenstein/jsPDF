"use strict";
/* global describe, it, jsPDF, expect */
/**
 * Standard spec tests
 *
 * We compare the exact output.
 */

describe("Module: Filters", () => {
  beforeAll(loadGlobals);
  it("handles large ASCII85 streams, repeated zeros and a partial final group", () => {
    const binary = "\xff\xff\xff\xff".repeat(100000) + "\0".repeat(9);
    const encoded = "s8W-!".repeat(100000) + "zz!!~>";
    const filter = new jsPDF().processDataByFilters;
    expect(filter(binary, "ASCII85Encode").data).toBe(encoded);
    expect(filter(encoded, "ASCII85Decode").data).toBe(binary);
  });
  it("ASCIIHexDecode", () => {
    expect(
      new jsPDF().processDataByFilters("61 62 2e6364 65", "ASCIIHexDecode").data
    ).toEqual("ab.cde");
    expect(
      new jsPDF().processDataByFilters("61 62 2e6364 657>", "ASCIIHexDecode").data
    ).toEqual("ab.cdep");
    expect(new jsPDF().processDataByFilters("7>", "ASCIIHexDecode").data).toEqual(
      "p"
    );
    expect(
      new jsPDF().processDataByFilters("eRROR", "ASCIIHexDecode").data
    ).toEqual("");
  });

  it("ASCIIHexEncode", () => {
    expect(
      new jsPDF().processDataByFilters("ab.cde", "ASCIIHexEncode").data
    ).toEqual("61622e636465>");
    expect(
      new jsPDF().processDataByFilters("ab.cdep", "ASCIIHexEncode").data
    ).toEqual("61622e63646570>");
    expect(new jsPDF().processDataByFilters("p", "ASCIIHexEncode").data).toEqual(
      "70>"
    );
  });

  it("ASCII85Encode", () => {
    expect(
      new jsPDF().processDataByFilters("Man is distinguished", "ASCII85Encode")
        .data
    ).toEqual("9jqo^BlbD-BleB1DJ+*+F(f,q~>");
  });

  it("ASCII85Decode", () => {
    expect(
      new jsPDF().processDataByFilters("E,9)oF*2M7/c~>", "ASCII85Decode").data
    ).toEqual("pleasure.");
    expect(
      new jsPDF().processDataByFilters("E,9  )oF*2M  7/c~>", "ASCII85Decode").data
    ).toEqual("pleasure.");
  });

  it("Invalid", () => {
    expect(function() {
      new jsPDF().processDataByFilters("Man is distinguished", ["invalid"]);
    }).toThrow(new Error('The filter: "invalid" is not implemented'));
  });

  it("FlateEncode", () => {
    expect(
      new jsPDF().processDataByFilters("Man is distinguished", [
        "FlateEncode",
        "ASCIIHexEncode"
      ]).data
    ).toEqual("789cf34dcc53c82c5648c92c2ec9cc4b2fcd2cce484d01004c9c07ad>");
  });
});
