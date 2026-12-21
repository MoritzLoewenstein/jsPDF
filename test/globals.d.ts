// The runtime specs also exercise plugin internals, historical overloads and
// deliberately invalid calls. The public API is checked separately in types/.
type PluginObject = Record<string, any>;
type PluginConstructor = {
  new (...args: unknown[]): PluginObject;
  (...args: unknown[]): PluginObject;
};
type TestLibrary = typeof import("../src/index.ts");

declare global {
  var jsPDF: PluginConstructor & typeof import("../src/jspdf.ts").jsPDF;
  var jspdf: TestLibrary;
  var AcroForm: TestLibrary["AcroForm"];
  var ChoiceField: typeof AcroForm.ChoiceField;
  var ListBox: typeof AcroForm.ListBox;
  var ComboBox: typeof AcroForm.ComboBox;
  var EditBox: typeof AcroForm.EditBox;
  var Button: typeof AcroForm.Button;
  var PushButton: typeof AcroForm.PushButton;
  var RadioButton: typeof AcroForm.RadioButton;
  var CheckBox: typeof AcroForm.CheckBox;
  var TextField: typeof AcroForm.TextField;
  var PasswordField: typeof AcroForm.PasswordField;
  var Appearance: TestLibrary["AcroFormAppearance"];
  var Canvg: typeof import("canvg").Canvg;
  var isNode: boolean;
  function loadGlobals(): void | Promise<void>;
  function loadBinaryResource(path: string, unicodeCleanUp?: boolean): string;
  interface Window {
    canvg: typeof import("canvg");
    define(name: string, deps: string[], factory: () => unknown): void;
  }
}
export {};
