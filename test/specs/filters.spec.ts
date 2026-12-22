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
    const filter = jsPDF.API.processDataByFilters;
    expect(filter(binary, "ASCII85Encode").data).toBe(encoded);
    expect(filter(encoded, "ASCII85Decode").data).toBe(binary);
  });
  it("ASCIIHexDecode", () => {
    expect(
      jsPDF.API.processDataByFilters("61 62 2e6364 65", "ASCIIHexDecode").data
    ).toEqual("ab.cde");
    expect(
      jsPDF.API.processDataByFilters("61 62 2e6364 657>", "ASCIIHexDecode").data
    ).toEqual("ab.cdep");
    expect(jsPDF.API.processDataByFilters("7>", "ASCIIHexDecode").data).toEqual(
      "p"
    );
    expect(
      jsPDF.API.processDataByFilters("eRROR", "ASCIIHexDecode").data
    ).toEqual("");
  });

  it("ASCIIHexEncode", () => {
    expect(
      jsPDF.API.processDataByFilters("ab.cde", "ASCIIHexEncode").data
    ).toEqual("61622e636465>");
    expect(
      jsPDF.API.processDataByFilters("ab.cdep", "ASCIIHexEncode").data
    ).toEqual("61622e63646570>");
    expect(jsPDF.API.processDataByFilters("p", "ASCIIHexEncode").data).toEqual(
      "70>"
    );
  });

  it("ASCII85Encode", () => {
    expect(
      jsPDF.API.processDataByFilters("Man is distinguished", "ASCII85Encode")
        .data
    ).toEqual("9jqo^BlbD-BleB1DJ+*+F(f,q~>");
  });

  it("ASCII85Decode", () => {
    expect(
      jsPDF.API.processDataByFilters("E,9)oF*2M7/c~>", "ASCII85Decode").data
    ).toEqual("pleasure.");
    expect(
      jsPDF.API.processDataByFilters("E,9  )oF*2M  7/c~>", "ASCII85Decode").data
    ).toEqual("pleasure.");
  });

  it("Invalid", () => {
    expect(function() {
      jsPDF.API.processDataByFilters("Man is distinguished", ["invalid"]);
    }).toThrow(new Error('The filter: "invalid" is not implemented'));
  });

  it("FlateEncode", () => {
    expect(
      jsPDF.API.processDataByFilters("Man is distinguished", [
        "FlateEncode",
        "ASCIIHexEncode"
      ]).data
    ).toEqual("789cf34dcc53c82c5648c92c2ec9cc4b2fcd2cce484d01004c9c07ad>");
  });
});
