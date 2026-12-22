/**
 * @license
 * jsPDF filters PlugIn
 * Copyright (c) 2014 Aras Abbasi
 *
 * Licensed under the MIT License.
 * http://opensource.org/licenses/mit-license
 */

import { jsPDF } from "../jspdf.js";
import { zlibSync } from "../libs/fflate.js";

(function(jsPDFAPI) {
  "use strict";

  function ASCII85Encode(data: string) {
    let result = "";
    for (let i = 0; i < data.length; i += 4) {
      const count = Math.min(4, data.length - i);
      let value = 0;
      for (let j = 0; j < 4; j++) {
        value = value * 256 + (j < count ? data.charCodeAt(i + j) : 0);
      }
      if (value === 0 && count === 4) {
        result += "z";
        continue;
      }
      let group = "";
      for (let j = 0; j < 5; j++) {
        group = String.fromCharCode(33 + value % 85) + group;
        value = Math.floor(value / 85);
      }
      result += group.slice(0, count + 1);
    }
    return result + "~>";
  }

  function ASCII85Decode(data: string) {
    const digits = data.replace(/\s/g, "").replace(/~>$/, "").replaceAll("z", "!!!!!");
    let result = "";
    for (let i = 0; i < digits.length; i += 5) {
      const count = Math.min(5, digits.length - i);
      let value = 0;
      for (let j = 0; j < 5; j++) {
        value = value * 85 + (j < count ? digits.charCodeAt(i + j) - 33 : 84);
      }
      for (let j = 0; j < count - 1; j++) {
        result += String.fromCharCode((value >>> (24 - 8 * j)) & 255);
      }
    }
    return result;
  }

  var ASCIIHexEncode = function(value) {
    return (
      value
        .split("")
        .map(function(value) {
          return ("0" + value.charCodeAt().toString(16)).slice(-2);
        })
        .join("") + ">"
    );
  };

  var ASCIIHexDecode = function(value) {
    var regexCheckIfHex = new RegExp(/^([0-9A-Fa-f]{2})+$/);
    value = value.replace(/\s/g, "");
    if (value.indexOf(">") !== -1) {
      value = value.substr(0, value.indexOf(">"));
    }
    if (value.length % 2) {
      value += "0";
    }
    if (regexCheckIfHex.test(value) === false) {
      return "";
    }
    var result = "";
    for (var i = 0; i < value.length; i += 2) {
      result += String.fromCharCode(Number("0x" + value[i] + value[i + 1]));
    }
    return result;
  };
  /*
  var FlatePredictors = {
      None: 1,
      TIFF: 2,
      PNG_None: 10,
      PNG_Sub: 11,
      PNG_Up: 12,
      PNG_Average: 13,
      PNG_Paeth: 14,
      PNG_Optimum: 15
  };
  */

  var FlateEncode = function(data) {
    var arr = new Uint8Array(data.length);
    var i = data.length;
    while (i--) {
      arr[i] = data.charCodeAt(i);
    }
    arr = zlibSync(arr);
    data = arr.reduce(function(data, byte) {
      return data + String.fromCharCode(byte);
    }, "");
    return data;
  };

  jsPDFAPI.processDataByFilters = function(origData, filterChain) {
    "use strict";
    var i = 0;
    var data = origData || "";
    var reverseChain = [];
    filterChain = filterChain || [];

    if (typeof filterChain === "string") {
      filterChain = [filterChain];
    }

    for (i = 0; i < filterChain.length; i += 1) {
      switch (filterChain[i]) {
        case "ASCII85Decode":
        case "/ASCII85Decode":
          data = ASCII85Decode(data);
          reverseChain.push("/ASCII85Encode");
          break;
        case "ASCII85Encode":
        case "/ASCII85Encode":
          data = ASCII85Encode(data);
          reverseChain.push("/ASCII85Decode");
          break;
        case "ASCIIHexDecode":
        case "/ASCIIHexDecode":
          data = ASCIIHexDecode(data);
          reverseChain.push("/ASCIIHexEncode");
          break;
        case "ASCIIHexEncode":
        case "/ASCIIHexEncode":
          data = ASCIIHexEncode(data);
          reverseChain.push("/ASCIIHexDecode");
          break;
        case "FlateEncode":
        case "/FlateEncode":
          data = FlateEncode(data);
          reverseChain.push("/FlateDecode");
          break;
        default:
          throw new Error(
            'The filter: "' + filterChain[i] + '" is not implemented'
          );
      }
    }

    return { data: data, reverseChain: reverseChain.reverse().join(" ") };
  };
})(jsPDF.API);
