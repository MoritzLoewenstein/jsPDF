const globalVar = globalThis;

if (globalVar.isNode) {
  const fs = process.getBuiltinModule("fs");
  globalVar.loadBinaryResource = (path: string) =>
    fs.readFileSync(new URL(`../${path}`, import.meta.url), "latin1");
} else {
  const fixtures = await (await fetch("/fixtures.json")).json();
  globalVar.loadBinaryResource = (path: string) => {
    if (!Object.hasOwn(fixtures, path)) throw Error(`Missing fixture: ${path}`);
    return globalVar.pdfString(Uint8Array.fromBase64(fixtures[path]));
  };
}

globalVar.loadBytes = function (path: string) {
  const binary: string = globalVar.loadBinaryResource(path);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
};

function resetFile(pdfFile) {
  pdfFile = pdfFile.replace(
    /\/CreationDate \([^)]+\)/,
    "/CreationDate (D:19871210000000+00'00')",
  );
  pdfFile = pdfFile.replace(
    /(\/ID \[ (<[0-9a-fA-F]+> ){2}\])/,
    "/ID [ <00000000000000000000000000000000> <00000000000000000000000000000000> ]",
  );
  pdfFile = pdfFile.replace(/\/Producer \([^)]+\)/, "/Producer (jsPDF 0.0.0)");
  return pdfFile;
}
// Preserve every byte, including 0x80–0x9f which TextDecoder maps to Windows-1252.
globalVar.pdfString = function (bytes: Uint8Array) {
  let result = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    result += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return result;
};

globalVar.comparePdf = function (bytes, expectedFile, suite) {
  const actual = resetFile(globalVar.pdfString(bytes).trim());
  const expected = resetFile(
    globalVar.loadBinaryResource(`reference/${expectedFile}`).trim(),
  );

  expect(actual.split("\n")).toEqual(expected.split("\n"));
};
