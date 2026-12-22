import type { jsPDF } from "@moritzloewenstein/jspdf";
/**
 * jsPDF [NAME] Module
 * Copyright (c) 2019 [YOUR NAME HERE] [WAY TO CONTACT YOU HERE]
 *
 * Licensed under the MIT License.
 * http://opensource.org/licenses/mit-license
 */

export function addHeading(doc: jsPDF, title: string) {
  return doc.text(title, 10, 15).line(10, 18, 100, 18);
}
