import { encode } from "fast-png";
import { unzlibSync } from "fflate";

const bytes = (value: string) => Uint8Array.from(value, (c) => c.charCodeAt(0));
const inflate = (value) => [...unzlibSync(bytes(value))];

describe("PNG image streams", () => {
  beforeAll(loadGlobals);

  it("requires PDF 1.4 for soft masks without downgrading newer documents", () => {
    const png = loadBytes("reference/images/4channels-8bit.png");
    const doc = new jsPDF();
    doc.addImage(loadBytes("reference/images/3channels-8bit.png"), 0, 0, 1, 1);
    expect(pdfString(doc.toUint8Array()).slice(0, 8)).toBe("%PDF-1.3");
    doc.addImage(png, 1, 0, 1, 1);
    expect(pdfString(doc.toUint8Array()).slice(0, 8)).toBe("%PDF-1.4");
    const newer = new jsPDF();
    newer.__private__.setPdfVersion("1.7");
    newer.addImage(png, 0, 0, 1, 1);
    expect(pdfString(newer.toUint8Array()).slice(0, 8)).toBe("%PDF-1.7");
  });

  it("joins validated IDAT chunks from a view and stops at IEND", () => {
    const png = bytes(
      atob(
        "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAABUlEQVR4nGNgZWAMJ9IAAAARSURBVGFmZGJmFOXmYGVmAAABxQBE9SeMyQAAAABJRU5ErkJggg==",
      ),
    );
    const input = new Uint8Array([9, ...png, ...png.slice(33)]).subarray(1);
    const doc = new jsPDF();
    const image = doc.processPNG(input, 0, "rgb", "FAST");
    expect(image.data).toBe(atob("eJxjYGVhZmRiZhTl5mBlZgAAAcUARA=="));
    expect(image.predictor).toBe(15);
    input[46] ^= 1;
    expect(() => doc.processPNG(input, 0, "rgb", "FAST")).toThrow(/CRC/);
  });

  it.each([2, 4])("resets Sub on each row for %i channels", (channels) => {
    const data = Uint8Array.from([
      250, 5, 13, 200, 5, 5, 20, 1, 1, 2, 3, 255, 0, 0, 0, 255,
    ]);
    const samples =
      channels === 4 ? data : data.filter((_, i) => i % 4 === 0 || i % 4 === 3);
    const doc = new jsPDF();
    const draw = () =>
      doc.processPNG(
        encode({ width: 2, height: 2, channels, data: samples }),
        0,
        "test",
        "FAST",
      );
    const image = draw();
    expect(inflate(image.data)).toEqual(
      channels === 4
        ? [1, 250, 5, 13, 11, 0, 7, 1, 1, 2, 3, 255, 254, 253]
        : [1, 250, 11, 1, 1, 255],
    );
    expect(inflate(image.sMask)).toEqual([1, 200, 57, 1, 255, 0]);
    samples.fill(255);
    expect(draw().sMask).toBeUndefined();
  });

  it("preserves big-endian 16-bit color and alpha", () => {
    const png = bytes(
      atob(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAACEAQAAABjGKLvAAAABUlEQVR4nGMQMro8mnMAAAANSURBVAmrYLi3dt97AA9gBE0HEpFDAAAAAElFTkSuQmCC",
      ),
    );
    const image = new jsPDF().processPNG(png, 0, "gray", "NONE");
    expect([...bytes(image.data)]).toEqual([0x12, 0x34, 0xde, 0xad]);
    expect([...bytes(image.sMask)]).toEqual([0x56, 0x78, 0xbe, 0xef]);
  });

  it("skips padding bits between short indexed rows", () => {
    const png = bytes(
      atob(
        "iVBORw0KGgoAAAANSUhEUgAAAAMAAAACAgMAAADgGo6JAAAACVBMVEUAAQIDBAUGBwjZi75sAAAAAnRSTlMAe7FEZYwAAAAFSURBVHicY5BgBNoy4AAAAAdJREFUmAAAANwAqb7oNGcAAAAASUVORK5CYII=",
      ),
    );
    const image = new jsPDF().processPNG(png, 0, "indexed", "NONE");
    expect([...bytes(image.sMask)]).toEqual([0, 123, 255, 255, 123, 0]);
  });
});
