import type { jsPDF } from "@moritzloewenstein/jspdf";
import {
  IDENTITY_MATRIX,
  multiplyMatrix as then,
  renderSvg as render,
  type SvgRenderer,
  type BBoxRect as Box,
  type Matrix2D as Matrix,
  type RgbColor,
  type NormalizedPathSegment,
} from "@moritzloewenstein/svg-pdf";
import type { SVGOptions as Options } from "../../types/public/svg.js";

type Text = Parameters<SvgRenderer["text"]>[0];
const components = (m: Matrix) => [m.a, m.b, m.c, m.d, m.e, m.f] as const;
const rgb = (c: RgbColor): [number, number, number] => [c.r, c.g, c.b];

// PDF numbers cannot use scientific notation.
function number(n: number) {
  if (!Number.isFinite(n) || Math.abs(n) >= 1e21)
    throw new RangeError("Invalid SVG coordinate");
  return String(+n.toFixed(6));
}
function path(segments: readonly NormalizedPathSegment[]) {
  return segments
    .map((s) => {
      switch (s.cmd) {
        case "M":
          return `${number(s.x)} ${number(s.y)} m`;
        case "L":
          return `${number(s.x)} ${number(s.y)} l`;
        case "C":
          return `${[s.x1, s.y1, s.x2, s.y2, s.x, s.y].map(number).join(" ")} c`;
        case "Z":
          return "h";
      }
    })
    .join("\n");
}

let sequence = 0;
/** Draw SVG markup in document units. Returns parser and rendering warnings. */
export function renderSvg(doc: jsPDF, svg: string, options: Options): string[] {
  const internal = doc.internal as typeof doc.internal & {
    write(s: string): void;
    newObject(): number;
    putStream(options: object): void;
  };
  const { write, events, scaleFactor: k } = internal;
  const advanced = doc.isAdvancedAPI();
  const page = {
    a: k,
    b: 0,
    c: 0,
    d: -k,
    e: 0,
    f: internal.pageSize.getHeight() * k,
  };
  const fonts = doc.getFontList();
  const links: { url: string; box: Box }[] = [];
  let children: Set<string> | undefined;
  function matrix(local: Matrix, current: Matrix) {
    return components(
      then(then(local, current), children ? IDENTITY_MATRIX : page),
    );
  }
  function select(run: Text) {
    const alias = options.font?.(run.fontFamily, run.fontWeight, run.fontStyle);
    const family = run.fontFamily.split(",")[0].trim().replace(/['"]/g, "");
    const fallback = run.font.split("-")[0].toLowerCase();
    const name =
      [alias, family.toLowerCase(), family, fallback].find(
        (n) => n && Object.hasOwn(fonts, n),
      ) ?? "helvetica";
    const style =
      (run.fontWeight === "bold" || Number(run.fontWeight) >= 600
        ? "bold"
        : "") + (run.fontStyle === "normal" ? "" : "italic");
    doc.setFont(name, fonts[name].includes(style) ? style : fonts[name][0]);
    doc.setFontSize(run.fontSize * k);
  }
  function paint(name: string, stroke: boolean) {
    write(stroke ? `/Pattern CS /${name} SCN` : `/Pattern cs /${name} scn`);
  }
  const surface: SvgRenderer = {
    save: () => doc.saveGraphicsState(),
    restore: () => doc.restoreGraphicsState(),
    clip(segments, rule) {
      write(`${path(segments)}\n${rule === "evenodd" ? "W*" : "W"} n`);
    },
    drawPath(segments, stroke, rule) {
      write(
        `${path(segments)}\n${stroke ? "S" : rule === "evenodd" ? "f*" : "f"}`,
      );
    },
    color(c, stroke) {
      write(
        `${rgb(c)
          .map((v) => number(v / 255))
          .join(" ")} ${stroke ? "RG" : "rg"}`,
      );
    },
    lineStyle(width, cap, join, miter, dash, offset) {
      write(
        `${number(width)} w ${{ butt: 0, round: 1, square: 2 }[cap]} J ${{ miter: 0, round: 1, bevel: 2 }[join]} j ${number(miter)} M [${dash.map(number).join(" ")}] ${number(offset)} d`,
      );
    },
    transform: (m) =>
      doc.setCurrentTransformationMatrix(doc.Matrix(...components(m))),
    opacity(alpha, blend) {
      doc.setGState(doc.GState({ opacity: alpha, "stroke-opacity": alpha }));
      if (blend !== "Normal") {
        const name = `SvgBlend${++sequence}`;
        events.subscribe("putGStateDict", () =>
          write(`/${name} << /BM /${blend} >>`),
        );
        write(`/${name} gs`);
      }
    },
    gradient(def, local, current, stroke, bounds) {
      const name = `SvgGradient${++sequence}`;
      const shading = (mask: boolean) => {
        const stops = def.stops.map((s) => ({
          offset: s.offset,
          color: mask ? Array(3).fill(255 * s.opacity) : rgb(s.color),
        }));
        const pattern = doc.ShadingPattern(
          def.type === "linear" ? "axial" : "radial",
          def.coords,
          stops,
        );
        doc.addShadingPattern(mask ? `${name}Alpha` : name, pattern);
        return pattern as typeof pattern & { objectNumber: number; id: string };
      };
      const color = shading(false);
      if (def.stops.some((s) => s.opacity < 1)) {
        const mask = shading(true);
        const { x, y, width, height } = bounds;
        const bbox = [x, y, x + width, y + height].map(number).join(" ");
        const data = `${components(local).map(number).join(" ")} cm /Alpha sh`;
        let form: number;
        events.subscribe("putResources", () => {
          form = internal.newObject();
          internal.putStream({
            data,
            additionalKeyValues: [
              { key: "Type", value: "/XObject" },
              { key: "Subtype", value: "/Form" },
              { key: "BBox", value: `[${bbox}]` },
              { key: "Group", value: "<< /S /Transparency /CS /DeviceRGB >>" },
              {
                key: "Resources",
                value: `<< /Shading << /Alpha ${mask.objectNumber} 0 R >> >>`,
              },
            ],
          });
          write("endobj");
        });
        events.subscribe("putGStateDict", () =>
          write(`/${name} << /SMask << /S /Luminosity /G ${form} 0 R >> >>`),
        );
        write(`/${name} gs`);
      }
      // A clipped shading uses the live CTM and only needs a resource in its
      // own tile. PDF cannot clip to a stroke, so use a Type 2 pattern there.
      if (!stroke) {
        children?.add(color.id);
        return () =>
          write(
            `${components(local).map(number).join(" ")} cm /${color.id} sh`,
          );
      }
      const transform = matrix(local, current).map(number).join(" ");
      events.subscribe("putTilingPatternDict", () =>
        write(
          `/${name} << /Type /Pattern /PatternType 2 /Shading ${color.objectNumber} 0 R /Matrix [${transform}] >>`,
        ),
      );
      paint(name, true);
      return undefined;
    },
    tile(w, h, placement, current, stroke, draw) {
      const tile = doc.TilingPattern(
        [0, 0, w, h],
        w,
        h,
        undefined,
        doc.Matrix(...matrix(placement, current)),
      ) as ReturnType<jsPDF["TilingPattern"]> & {
        id: string;
        uses: Set<string>;
      };
      const parent = children;
      doc.beginTilingPattern(tile);
      children = new Set();
      try {
        draw();
      } finally {
        doc.endTilingPattern(`SvgTile${++sequence}`, tile);
        for (const id of children) tile.uses.add(id);
        children = parent;
      }
      parent?.add(tile.id);
      paint(tile.id, stroke);
    },
    measure(run, value) {
      select(run);
      return doc.getStringUnitWidth(value) * run.fontSize;
    },
    text(run, value, x, y) {
      select(run);
      doc.setTextColor(...rgb(run.fill));
      doc.text(value, x, y);
    },
    image(bytes, { x, y, width, height }, meet) {
      if (meet) {
        const p = doc.getImageProperties(bytes),
          scale = Math.min(width / p.width, height / p.height);
        x += (width - p.width * scale) / 2;
        y += (height - p.height * scale) / 2;
        width = p.width * scale;
        height = p.height * scale;
      }
      doc.addImage(bytes, x, y, width, height);
    },
    link(url, box) {
      links.push({ url, box });
    },
  };
  if (!advanced) doc.advancedAPI();
  try {
    const warnings = render(surface, svg, options);
    for (const { url, box: b } of links)
      doc.link(b.x * k, page.f - b.y * k, b.width * k, -b.height * k, { url });
    return warnings;
  } finally {
    if (!advanced) doc.compatAPI();
  }
}
