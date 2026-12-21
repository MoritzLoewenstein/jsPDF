import { globalObject } from "./globalObject.js";

function consoleLog(...args: unknown[]) {
  if (globalObject.console && typeof globalObject.console.log === "function") {
    globalObject.console.log(...args);
  }
}

function consoleWarn(...args: unknown[]) {
  if (globalObject.console) {
    if (typeof globalObject.console.warn === "function") {
      globalObject.console.warn(...args);
    } else {
      consoleLog(...args);
    }
  }
}

function consoleError(...args: unknown[]) {
  if (globalObject.console) {
    if (typeof globalObject.console.error === "function") {
      globalObject.console.error(...args);
    } else {
      consoleLog(...args);
    }
  }
}
export var console = {
  log: consoleLog,
  warn: consoleWarn,
  error: consoleError
};
