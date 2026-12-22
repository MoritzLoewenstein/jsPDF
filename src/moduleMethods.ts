export type ModuleMethods = {
  events: [string, (...args: any[]) => void][];
  [method: string]: any;
};
