/* global jsPDF */
describe("Module: ArabicParser", function() {
  beforeAll(loadGlobals);
  it("isArabicLetter", function() {
    expect(new jsPDF().__arabicParser__.isArabicLetter("ف")).toEqual(true);
    expect(new jsPDF().__arabicParser__.isArabicLetter("a")).toEqual(false);
  });

  it("isArabicEndLetter", function() {
    expect(new jsPDF().__arabicParser__.isArabicEndLetter("د")).toEqual(true);
    expect(new jsPDF().__arabicParser__.isArabicEndLetter("ف")).toEqual(false);
    expect(new jsPDF().__arabicParser__.isArabicEndLetter("a")).toEqual(false);
  });

  it("isArabicAlfLetter", function() {
    expect(new jsPDF().__arabicParser__.isArabicAlfLetter("ا")).toEqual(true);
    expect(new jsPDF().__arabicParser__.isArabicAlfLetter("د")).toEqual(false);
    expect(new jsPDF().__arabicParser__.isArabicAlfLetter("ف")).toEqual(false);
    expect(new jsPDF().__arabicParser__.isArabicAlfLetter("a")).toEqual(false);
  });

  it("arabicLetterHasIsolatedForm", function() {
    expect(new jsPDF().__arabicParser__.arabicLetterHasIsolatedForm("ا")).toEqual(
      true
    );
    expect(new jsPDF().__arabicParser__.arabicLetterHasIsolatedForm("د")).toEqual(
      true
    );
    expect(new jsPDF().__arabicParser__.arabicLetterHasIsolatedForm("ف")).toEqual(
      true
    );
    expect(new jsPDF().__arabicParser__.arabicLetterHasIsolatedForm("a")).toEqual(
      false
    );
  });

  it("arabicLetterHasFinalForm", function() {
    expect(new jsPDF().__arabicParser__.arabicLetterHasFinalForm("ا")).toEqual(
      true
    );
    expect(new jsPDF().__arabicParser__.arabicLetterHasFinalForm("د")).toEqual(
      true
    );
    expect(new jsPDF().__arabicParser__.arabicLetterHasFinalForm("ف")).toEqual(
      true
    );
    expect(new jsPDF().__arabicParser__.arabicLetterHasFinalForm("a")).toEqual(
      false
    );
  });

  it("arabicLetterHasInitialForm", function() {
    expect(new jsPDF().__arabicParser__.arabicLetterHasInitialForm("ا")).toEqual(
      false
    );
    expect(new jsPDF().__arabicParser__.arabicLetterHasInitialForm("د")).toEqual(
      false
    );
    expect(new jsPDF().__arabicParser__.arabicLetterHasInitialForm("ف")).toEqual(
      true
    );
    //expect(new jsPDF().__arabicParser__.arabicLetterHasInitialForm("ٌ")).toEqual(true);
    expect(new jsPDF().__arabicParser__.arabicLetterHasInitialForm("a")).toEqual(
      false
    );
  });

  it("arabicLetterHasMedialForm", function() {
    expect(new jsPDF().__arabicParser__.arabicLetterHasMedialForm("ا")).toEqual(
      false
    );
    expect(new jsPDF().__arabicParser__.arabicLetterHasMedialForm("د")).toEqual(
      false
    );
    expect(new jsPDF().__arabicParser__.arabicLetterHasMedialForm("ف")).toEqual(
      true
    );
    //expect(new jsPDF().__arabicParser__.arabicLetterHasMedialForm("ٌ")).toEqual(false);
    expect(new jsPDF().__arabicParser__.arabicLetterHasMedialForm("a")).toEqual(
      false
    );
  });

  it("isArabicDiacritic", function() {
    expect(new jsPDF().__arabicParser__.isArabicDiacritic("ا")).toEqual(false);
    expect(new jsPDF().__arabicParser__.isArabicDiacritic("د")).toEqual(false);
    expect(new jsPDF().__arabicParser__.isArabicDiacritic("ف")).toEqual(false);
    expect(new jsPDF().__arabicParser__.isArabicDiacritic("ٌ")).toEqual(true);
    expect(new jsPDF().__arabicParser__.isArabicDiacritic("a")).toEqual(false);
  });

  it("getCorrectForm", function() {
    expect(new jsPDF().__arabicParser__.getCorrectForm("a", "", "")).toEqual(-1);
    expect(new jsPDF().__arabicParser__.isArabicDiacritic("د")).toEqual(false);
    expect(new jsPDF().__arabicParser__.isArabicDiacritic("ف")).toEqual(false);
    expect(new jsPDF().__arabicParser__.isArabicDiacritic("ٌ")).toEqual(true);
    expect(new jsPDF().__arabicParser__.isArabicDiacritic("a")).toEqual(false);
  });

  it("breaks joining on both sides of Arabic punctuation and digits", function() {
    for (const boundary of ["،", "؛", "؟", "١", "۲", "٫", "٪"]) {
      expect(new jsPDF().processArabic("ب" + boundary + "ب")).toEqual(
        "\ufe8f" + boundary + "\ufe8f"
      );
    }
    expect(new jsPDF().processArabic("بب؟")).toEqual("\ufe91\ufe90؟");
    expect(new jsPDF().processArabic("بءب")).toEqual("\ufe8f\ufe80\ufe8f");
  });

  it("preserves vowel marks without joining to them", function() {
    expect(new jsPDF().processArabic("بَ")).toEqual("\ufe8f\u064e");
    expect(new jsPDF().processArabic("دَب")).toEqual("\ufea9\u064e\ufe8f");
    expect(new jsPDF().processArabic("بِبْب")).toEqual(
      "\ufe91\u0650\ufe92\u0652\ufe90"
    );
    expect(new jsPDF().processArabic("بَّ،ب")).toEqual(
      "\ufe8f\u064e\u0651،\ufe8f"
    );
  });

  it("honors tatweel, joiner and non-joiner between letters", function() {
    expect(new jsPDF().processArabic("ببـب")).toEqual("\ufe91\ufe92ـ\ufe90");
    expect(new jsPDF().processArabic("ب\u200dب")).toEqual("\ufe91\u200d\ufe90");
    expect(new jsPDF().processArabic("ب\u200cب")).toEqual("\ufe8f\u200c\ufe8f");
  });

  it("keeps literal backslashes and whitespace intact", function() {
    expect(new jsPDF().processArabic("ب\\s+\t  ب")).toEqual(
      "\ufe8f\\s+\t  \ufe8f"
    );
  });

  it("feh", function() {
    expect(new jsPDF().processArabic("ف").charCodeAt(0)).toEqual(65233);
    expect(new jsPDF().processArabic("دف").charCodeAt(1)).toEqual(65233);

    expect(new jsPDF().processArabic("فا").charCodeAt(0)).toEqual(65235);
    expect(new jsPDF().processArabic("فا").charCodeAt(1)).toEqual(65166);

    expect(new jsPDF().processArabic("دفا").charCodeAt(1)).toEqual(65235);
    expect(new jsPDF().processArabic("دفا").charCodeAt(2)).toEqual(65166);

    expect(new jsPDF().processArabic("فف").charCodeAt(0)).toEqual(65235);
    expect(new jsPDF().processArabic("فف").charCodeAt(1)).toEqual(65234);

    expect(new jsPDF().processArabic("ففف").charCodeAt(0)).toEqual(65235);
    expect(new jsPDF().processArabic("ففف").charCodeAt(1)).toEqual(65236);
    expect(new jsPDF().processArabic("ففف").charCodeAt(2)).toEqual(65234);

    expect(new jsPDF().processArabic("فففف").charCodeAt(0)).toEqual(65235);
    expect(new jsPDF().processArabic("فففف").charCodeAt(1)).toEqual(65236);
    expect(new jsPDF().processArabic("فففف").charCodeAt(2)).toEqual(65236);
    expect(new jsPDF().processArabic("فففف").charCodeAt(3)).toEqual(65234);
  });

  it("dal", function() {
    expect(new jsPDF().processArabic("د").charCodeAt(0)).toEqual(65193);

    expect(new jsPDF().processArabic("دف").charCodeAt(0)).toEqual(65193);

    expect(new jsPDF().processArabic("ددف").charCodeAt(1)).toEqual(65193);
    expect(new jsPDF().processArabic("ددف").charCodeAt(0)).toEqual(65193);

    expect(new jsPDF().processArabic("دا").charCodeAt(0)).toEqual(65193);
    expect(new jsPDF().processArabic("اد").charCodeAt(1)).toEqual(65193);

    expect(new jsPDF().processArabic("فد").charCodeAt(1)).toEqual(65194);

    expect(new jsPDF().processArabic("فدد").charCodeAt(1)).toEqual(65194);
    expect(new jsPDF().processArabic("فدد").charCodeAt(2)).toEqual(65193);

    expect(new jsPDF().processArabic("ددد").charCodeAt(0)).toEqual(65193);
    expect(new jsPDF().processArabic("ددد").charCodeAt(1)).toEqual(65193);
    expect(new jsPDF().processArabic("ددد").charCodeAt(2)).toEqual(65193);
  });

  it("resolveLigatures", function() {
    expect(
      new jsPDF().__arabicParser__.resolveLigatures("ﻟﺎ").charCodeAt(0)
    ).toEqual(65275);
    expect(
      new jsPDF().__arabicParser__.resolveLigatures("كاﻟﺎ").charCodeAt(2)
    ).toEqual(65275);
  });

  it("lam alif", function() {
    expect(new jsPDF().processArabic("لا").charCodeAt(0)).toEqual(65275);

    expect(new jsPDF().processArabic("لاا").charCodeAt(0)).toEqual(65275);
    expect(new jsPDF().processArabic("لاا").charCodeAt(1)).toEqual(65165);

    expect(new jsPDF().processArabic("للا").charCodeAt(0)).toEqual(65247);
    expect(new jsPDF().processArabic("للا").charCodeAt(1)).toEqual(65276);

    expect(new jsPDF().processArabic("للات").charCodeAt(0)).toEqual(65247);
    expect(new jsPDF().processArabic("للات").charCodeAt(1)).toEqual(65276);
    expect(new jsPDF().processArabic("للات").charCodeAt(2)).toEqual(65173);

    expect(new jsPDF().processArabic("دلاا").charCodeAt(0)).toEqual(65193);
    expect(new jsPDF().processArabic("دلاا").charCodeAt(1)).toEqual(65275);
    expect(new jsPDF().processArabic("دلاا").charCodeAt(2)).toEqual(65165);
  });

  it("alif", function() {
    expect(new jsPDF().processArabic("اَ").charCodeAt(0)).toEqual(65165);
  });

  it("ligatures", function() {
    expect(new jsPDF().processArabic("الله").charCodeAt(0)).toEqual(65010);
  });

  it("position array passthrough", function() {
    expect(
      new jsPDF().processArabic({ text: [["الله", 0, 0]] }).text[0][0].charCodeAt(
        0
      )
    ).toEqual(65010);
  });
});
