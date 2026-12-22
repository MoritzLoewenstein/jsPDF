import type { jsPDF } from "./index.js";
// jsPDF plugin: AcroForm
export declare abstract class AcroFormField {}
export interface AcroFormField {
  constructor(): AcroFormField;
  Rect: [number, number, number, number];
  showWhenPrinted: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  fieldName: string;
  fontName: string;
  fontStyle: string;
  fontSize: number;
  maxFontSize: number;
  color: string;
  defaultValue: string;
  value: string;
  hasAnnotation: boolean;
  readOnly: boolean;
  required: boolean;
  noExport: boolean;
  get textAlign(): "left" | "center" | "right";
  set textAlign(value: "left" | "center" | "right" | 0 | 1 | 2);
}

export declare class AcroFormChoiceField {}
export interface AcroFormChoiceField extends AcroFormField {
  topIndex: number;
  getOptions(): string[];
  setOptions(value: string[]): void;
  addOption(value: string): void;
  removeOption(value: string, allEntries?: boolean): void;
  combo: boolean;
  edit: boolean;
  sort: boolean;
  multiSelect: boolean;
  doNotSpellCheck: boolean;
  commitOnSelChange: boolean;
}

export declare class AcroFormListBox {}
export interface AcroFormListBox extends AcroFormChoiceField {}

export declare class AcroFormComboBox {}
export interface AcroFormComboBox extends AcroFormListBox {}

export declare class AcroFormEditBox {}
export interface AcroFormEditBox extends AcroFormComboBox {}

export declare class AcroFormButton {}
export interface AcroFormButton extends AcroFormField {
  noToggleToOff: boolean;
  radio: boolean;
  pushButton: boolean;
  radioIsUnison: boolean;
  caption: string;
  appearanceState: any;
}

export declare class AcroFormPushButton {}
export interface AcroFormPushButton extends AcroFormButton {}

export declare class AcroFormChildClass {}
export interface AcroFormChildClass extends AcroFormField {
  Parent: any;
  optionName: string;
  caption: string;
  Rect: [number, number, number, number];
  AS: string;
  appearanceState: string;
}

export declare class AcroFormRadioButton {}
export interface AcroFormRadioButton extends AcroFormButton {
  setAppearance(appearance: {
    createAppearanceStream(name: string): object;
    getCA(): string;
  }): void;
  setAppearance(appearance: string): void;
  createOption(name: string): AcroFormChildClass;
}

export declare class AcroFormCheckBox {}
export interface AcroFormCheckBox extends AcroFormButton {
  appearanceState: "On" | "Off";
}

export declare class AcroFormTextField {}
export interface AcroFormTextField extends AcroFormField {
  multiline: boolean;
  fileSelect: boolean;
  doNotSpellCheck: boolean;
  doNotScroll: boolean;
  comb: boolean;
  richText: boolean;
  maxLength: number;
  hasAppearanceStream: boolean;
}

export declare class AcroFormPasswordField {}
export interface AcroFormPasswordField extends AcroFormTextField {}
export declare const AcroForm: {
  Appearance: typeof AcroFormAppearance;
  ChoiceField: typeof AcroFormChoiceField;
  ListBox: typeof AcroFormListBox;
  ComboBox: typeof AcroFormComboBox;
  EditBox: typeof AcroFormEditBox;
  Button: typeof AcroFormButton;
  PushButton: typeof AcroFormPushButton;
  RadioButton: typeof AcroFormRadioButton;
  CheckBox: typeof AcroFormCheckBox;
  TextField: typeof AcroFormTextField;
  PasswordField: typeof AcroFormPasswordField;
};
export interface Forms {
  addField(field: AcroFormField): this;
  AcroForm: typeof AcroForm;
}
export declare function withForms<T extends jsPDF>(doc: T): T & Forms;
interface RadioAppearance {
  createAppearanceStream(name: string): object;
  getCA(): string;
}
export declare const AcroFormAppearance: {
  RadioButton: { Cross: RadioAppearance; Circle: RadioAppearance };
};
