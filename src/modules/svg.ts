/** @license
 * Copyright (c) 2012 Willow Systems Corporation, https://github.com/willowsystems
 *
 * Permission is hereby granted, free of charge, to any person obtaining
 * a copy of this software and associated documentation files (the
 * "Software"), to deal in the Software without restriction, including
 * without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to
 * the following conditions:
 *
 * The above copyright notice and this permission notice shall be
 * included in all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
 * EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
 * LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
 * OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
 * WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 * ====================================================================
 */

import { svg2pdf } from "@moritzloewenstein/svg2pdf";
import type { jsPDF } from "@moritzloewenstein/jspdf";
import type { SVGOptions } from "@moritzloewenstein/jspdf/svg";

/** Draw an SVG directly into the document using PDF graphics and text operators. */
export async function addSvg(doc: jsPDF, svg: string, options: SVGOptions) {
  const parser = new DOMParser();
  let element = parser.parseFromString(svg, "image/svg+xml").documentElement;
  if (element.localName === "svg" && !element.namespaceURI) {
    // XML serializers can drop an xmlns attribute that conflicts with the node's null namespace.
    element.removeAttribute("xmlns");
    element = parser.parseFromString(
      element.outerHTML.replace(
        /^<svg/,
        '<svg xmlns="http://www.w3.org/2000/svg"',
      ),
      "image/svg+xml",
    ).documentElement;
  }
  if (
    !(element instanceof SVGSVGElement) ||
    element.querySelector("parsererror")
  ) {
    throw new SyntaxError("Expected a valid SVG document.");
  }
  await svg2pdf(element, doc, options);
}
