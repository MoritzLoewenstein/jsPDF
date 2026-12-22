import type { jsPDF } from "./index.js";
export interface TableRowData {
  row?: number;
  data?: any[];
}

export interface TableCellData {
  row?: number;
  col?: number;
  data?: any;
}

export interface TableConfig {
  printHeaders?: boolean;
  autoSize?: boolean;
  margins?: {
    top: number;
    bottom: number;
    left: number;
    width: number;
  };
  fontSize?: number;
  padding?: number;
  headerBackgroundColor?: string;
  headerTextColor?: string;
  rowStart?: (e: TableRowData, doc: jsPDF) => void;
  cellStart?: (e: TableCellData, doc: jsPDF) => void;
  css?: {
    "font-size": number;
  };
}

export interface CellConfig {
  name: string;
  prompt: string;
  align: "left" | "center" | "right";
  padding: number;
  width: number;
}
export interface Tables {
  setHeaderFunction(
    func: (jsPDFInstance: jsPDF, pages: number) => number[],
  ): this;
  cellAddPage(): this;
  cell(
    x: number,
    y: number,
    w: number,
    h: number,
    txt: string,
    ln: number,
    align: string,
  ): this;
  table(
    x: number,
    y: number,
    data: { [key: string]: string }[],
    headers: string[] | CellConfig[],
    config: TableConfig,
  ): this;
  setTableHeaderRow(config: CellConfig[]): void;
  printHeaderRow(lineNumber: number, new_page?: boolean): void;
}
export declare function withTables<T extends jsPDF>(doc: T): T & Tables;
