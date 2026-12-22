import { renderHtml } from "jspdf/html";

async function render(markup, opts: import("jspdf/html").HTMLOptions = {}) {
  const doc = new window.jspdf.jsPDF({ floatPrecision: 2 });
  await renderHtml(doc, markup, opts);
  return doc;
}

function toFontFaceRule(fontFace: import("jspdf/html").HTMLFontFace) {
  const data = btoa(Array.from(fontFace.src, byte => String.fromCharCode(byte)).join(""));

  const cssProps = [
    `font-family: ${fontFace.family}`,
    fontFace.stretch && `font-stretch: ${fontFace.stretch}`,
    fontFace.style && `font-style: ${fontFace.style}`,
    fontFace.weight && `font-weight: ${fontFace.weight}`,
    `src: url(data:font/ttf;base64,${data}) format("truetype")`
  ];

  return `
    @font-face {
      ${cssProps.filter(a => a).join(";\n")} 
    }
  `;
}

describe("Module: html", () => {
  if (
    (typeof isNode != "undefined" && isNode) ||
    navigator.userAgent.indexOf("Chrome") < 0
  ) {
    return;
  }
  beforeAll(loadGlobals);
  it("renders HTML without registering a document method", async () => {
    const doc = await render("<h1>Basic HTML</h1>");
    expect(doc).not.toHaveProperty("html");

    comparePdf(doc.toUint8Array(), "html-basic.pdf", "html");
  });

  it("respects width and windowWidth options", async () => {
    const markup =
      "<div>" +
      "Lorem ipsum dolor sit amet consectetur adipisicing elit. Eveniet reprehenderit nihil natus magnam doloremque voluptate ab, laborum officiis corrupti eius voluptatibus quisquam illum esse corporis quod fugit quibusdam minima provident." +
      "</div>";

    const doc210$250 = await render(markup, { width: 210, windowWidth: 250 });
    comparePdf(
      doc210$250.toUint8Array(),
      "html-width-210-windowWidth-250.pdf",
      "html"
    );

    const doc210$500 = await render(markup, { width: 210, windowWidth: 500 });
    comparePdf(
      doc210$500.toUint8Array(),
      "html-width-210-windowWidth-500.pdf",
      "html"
    );

    const doc210$1000 = await render(markup, { width: 210, windowWidth: 1000 });
    comparePdf(
      doc210$1000.toUint8Array(),
      "html-width-210-windowWidth-1000.pdf",
      "html"
    );

    const doc100$500 = await render(markup, { width: 100, windowWidth: 500 });
    comparePdf(
      doc100$500.toUint8Array(),
      "html-width-100-windowWidth-500.pdf",
      "html"
    );

    const doc300$500 = await render(markup, { width: 300, windowWidth: 500 });
    comparePdf(
      doc300$500.toUint8Array(),
      "html-width-300-windowWidth-500.pdf",
      "html"
    );
  });

  it("width should not overwrite user-provided html2canvas.scale option", async () => {
    const markup =
      "<div>" +
      "Lorem ipsum dolor sit amet consectetur adipisicing elit. Eveniet reprehenderit nihil natus magnam doloremque voluptate ab, laborum officiis corrupti eius voluptatibus quisquam illum esse corporis quod fugit quibusdam minima provident." +
      "</div>";
    const doc = await render(markup, {
      width: 300,
      windowWidth: 500,
      html2canvas: { scale: 2 }
    });
    comparePdf(
      doc.toUint8Array(),
      "html-width-300-windowWidth-500-scale-2.pdf",
      "html"
    );
  });

  it("width and windowWidth should only have an effect if both are supplied", async () => {
    const markup =
      "<div>" +
      "Lorem ipsum dolor sit amet consectetur adipisicing elit. Eveniet reprehenderit nihil natus magnam doloremque voluptate ab, laborum officiis corrupti eius voluptatibus quisquam illum esse corporis quod fugit quibusdam minima provident." +
      "</div>";
    const docWidthOnly = await render(markup, {
      width: 300
    });
    comparePdf(
      docWidthOnly.toUint8Array(),
      "html-width-default-windowWidth-default.pdf",
      "html"
    );

    const docWindowWidthOnly = await render(markup, {
      windowWidth: 500
    });
    comparePdf(
      docWindowWidthOnly.toUint8Array(),
      "html-width-default-windowWidth-default.pdf",
      "html"
    );
  });

  it("renders font-faces", async () => {
    const opts: import("jspdf/html").HTMLOptions = {
      fontFaces: [
        {
          family: "Roboto",
          weight: 400,
          src: loadBytes("reference/fonts/Roboto/Roboto-Regular.ttf")
        },
        {
          family: "Roboto",
          weight: 700,
          src: loadBytes("reference/fonts/Roboto/Roboto-Bold.ttf")
        },
        {
          family: "Roboto",
          weight: "bold",
          style: "italic",
          src: loadBytes("reference/fonts/Roboto/Roboto-BoldItalic.ttf")
        },
        {
          family: "Roboto",
          style: "italic",
          src: loadBytes("reference/fonts/Roboto/Roboto-Italic.ttf")
        }
      ]
    };

    const doc = await render(
      `
      <div style="width: 200px; height: 200px;"> 
        <style>
          ${opts.fontFaces.map(toFontFaceRule).join("\n")}

          body {
            font-size: 14px;
          }
 
          .sans-serif {
            font-family: sans-serif;
          }

          .roboto {
            font-family: 'Roboto'
          }
          
          .generic {
            font-family: monospace; 
          } 

          .default {
            font-family: serif;
          }

          .bold {
            font-weight: bold;
          }
 
          .italic {
            font-style: italic;
          }
        </style>

        <p class="default">
        The quick brown fox jumps over the lazy dog (default)
        <p>
        <p class="generic">
        The quick brown fox jumps over the lazy dog (generic)
        <p>
        <p class="sans-serif">
        The quick brown fox jumps over the lazy dog (sans-serif)
        <p>

        <div class="roboto">
          <p>
          The quick brown fox jumps over the lazy dog (roboto)
          <p>
          <p class="bold">
          The quick brown fox jumps over the lazy dog (roboto bold)
          <p>
          <p class="italic">
          The quick brown fox jumps over the lazy dog (roboto italic)
          <p>
          <p class="bold italic">
          The quick brown fox jumps over the lazy dog (roboto bold italic)
          <p> 
        </div>
      </div>
    `,
      opts
    );

    // Browser layout varies. Verify each embedded face is selected for drawing.
    const pdf = pdfString(doc.toUint8Array());
    expect(pdf.match(/\/FontFile2 /g)).toHaveLength(4);
    for (const face of ["Regular", "Bold", "BoldItalic", "Italic"]) {
      expect(pdf).toContain(`+Roboto-${face}\n`);
    }
    const usedFonts = new Set(pdf.match(/\/F\d+(?= [\d.]+ Tf)/g));
    for (const style of doc.getFontList().roboto) {
      expect(usedFonts.has("/" + doc.getFont("roboto", style).id)).toBe(true);
    }
  });

  it("html margin insets properly", async () => {
    const doc = new window.jspdf.jsPDF({ floatPrecision: 2, unit: "pt" });
    doc.line(30, 10, 100, 10);
    doc.line(30, 10, 30, 100);
    await new Promise(resolve =>
      renderHtml(doc,
        "<div style='background: red; width: 10px; height: 10px;'></div>",
        {
          callback: resolve,
          margin: [10, 30]
        }
      )
    );
    comparePdf(doc.toUint8Array(), "html-margin.pdf", "html");
  });

  it("html margin on page break", async () => {
    const doc = new window.jspdf.jsPDF({ floatPrecision: 2, unit: "pt", format: [100, 100] });
    await new Promise(resolve =>
      renderHtml(doc,
        "<div style='background: red; width: 10px; height: 200px;'></div>",
        {
          callback: resolve,
          margin: [10, 30, 10, 30]
        }
      )
    );
    const numberOfPages = doc.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    for (let i = 1; i <= numberOfPages; i++) {
      doc.setPage(i);
      doc.rect(30, 10, pageWidth - 60, pageHeight - 20);
    }
    doc.line(0, 50, 100, 50);
    comparePdf(doc.toUint8Array(), "html-margin-page-break.pdf", "html");
  });

  it("page break with image", async () => {
    const options = { floatPrecision: 2, unit: "pt" as const, format: [100, 100], lineWidth: 1 };
    const doc = new window.jspdf.jsPDF(options);
    await new Promise(resolve =>
      renderHtml(doc,
        '<img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==" width="10" height="200">',
        {
          callback: resolve,
          margin: [10, 30, 10, 30]
        }
      )
    );
    const numberOfPages = doc.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    for (let i = 1; i <= numberOfPages; i++) {
      doc.setPage(i);
      doc.rect(30, 10, pageWidth - 60, pageHeight - 20);
    }
    doc.line(0, 50, 100, 50);
    comparePdf(doc.toUint8Array(), "html-margin-page-break-image.pdf", "html");
  });

  it("html x, y offsets properly", async () => {
    const doc = new window.jspdf.jsPDF({ floatPrecision: 2, unit: "pt" });
    doc.line(30, 10, 100, 10);
    doc.line(30, 10, 30, 100);
    await new Promise(resolve =>
      renderHtml(doc,
        "<div style='background: red; width: 10px; height: 10px;'></div>",
        {
          callback: resolve,
          x: 30,
          y: 10
        }
      )
    );
    comparePdf(doc.toUint8Array(), "html-x-y.pdf", "html");
  });

  it("is able to render html multiple times", async () => {
    const doc = new window.jspdf.jsPDF({ floatPrecision: 2, unit: "pt" });
    await renderHtml(doc, "<div style='background: red; width: 10px; height: 10px;'></div>", { x: 30, y: 10 });
    await renderHtml(doc, "<div style='background: red; width: 10px; height: 10px;'></div>", { x: 50, y: 10 });
    await renderHtml(doc, "<div style='background: red; width: 10px; height: 10px;'></div>", { x: 10, y: 10 });
    comparePdf(doc.toUint8Array(), "html-multiple.pdf", "html");
  });

  it("html x, y + margin offsets properly", async () => {
    const doc = new window.jspdf.jsPDF({ floatPrecision: 2, unit: "pt" });
    doc.line(30, 10, 100, 10);
    doc.line(30, 10, 30, 100);
    await new Promise(resolve =>
      renderHtml(doc,
        "<div style='background: red; width: 10px; height: 10px;'></div>",
        {
          callback: resolve,
          x: 10,
          y: 3,
          margin: [7, 20]
        }
      )
    );
    comparePdf(doc.toUint8Array(), "html-margin-x-y.pdf", "html");
  });

  it("html x, y + margin offsets properly", async () => {
    const doc = new window.jspdf.jsPDF({ floatPrecision: 2, unit: "pt" });
    doc.line(30, 10, 100, 10);
    doc.line(30, 10, 30, 100);
    await new Promise(resolve =>
      renderHtml(doc, "<span>Lorem Ipsum</span>", {
        callback: resolve,
        x: 10,
        y: 3,
        margin: [7, 20]
      })
    );
    comparePdf(doc.toUint8Array(), "html-margin-x-y-text.pdf", "html");
  });

  it("page break with autoPaging: 'text'", async () => {
    const text = Array.from({ length: 200 })
      .map((_, i) => `ABC${i}`)
      .join(" ");

    const doc = new window.jspdf.jsPDF({ floatPrecision: 2, unit: "pt" });
    await new Promise(resolve =>
      renderHtml(doc, `<span>${text}</span>`, {
        callback: resolve,
        margin: [10, 30, 10, 30],
        autoPaging: "text"
      })
    );

    const numberOfPages = doc.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    for (let i = 1; i <= numberOfPages; i++) {
      doc.setPage(i);
      doc.rect(30, 10, pageWidth - 60, pageHeight - 20);
    }
    comparePdf(doc.toUint8Array(), "html-margin-page-break-text.pdf", "html");
  });

  it("page break with autoPaging: 'slice'", async () => {
    const text = Array.from({ length: 200 })
      .map((_, i) => `ABC${i}`)
      .join(" ");

    const doc = new window.jspdf.jsPDF({ floatPrecision: 2, unit: "pt" });
    await new Promise(resolve =>
      renderHtml(doc, `<span>${text}</span>`, {
        callback: resolve,
        margin: [10, 30, 10, 30],
        autoPaging: "slice"
      })
    );

    const numberOfPages = doc.getNumberOfPages();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    for (let i = 1; i <= numberOfPages; i++) {
      doc.setPage(i);
      doc.rect(30, 10, pageWidth - 60, pageHeight - 20);
    }
    comparePdf(doc.toUint8Array(), "html-margin-page-break-slice.pdf", "html");
  });

  it("paints right-to-left words in visual order", async () => {
    const doc = await render('<div dir="rtl">שלום עולם</div>');

    // Every string the page paints, two bytes per character (standard
    // fonts write characters above U+00FF that way).
    const painted = [];
    const re = /\((.*?)\) Tj/g;
    let match;
    while ((match = re.exec(pdfString(doc.toUint8Array()))) !== null) {
      let text = "";
      for (let i = 0; i < match[1].length; i += 2) {
        text += String.fromCharCode(
          (match[1].charCodeAt(i) << 8) | match[1].charCodeAt(i + 1)
        );
      }
      painted.push(text.trim());
    }

    // A PDF paints glyphs left to right, so each word is painted last
    // letter first.
    expect(painted).toContain("םולש");
    expect(painted).toContain("םלוע");
  });
});
