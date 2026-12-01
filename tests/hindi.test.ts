import { describe, expect, it } from "vitest";
import { suggestions, transliterate, transliterateWord as t } from "../src/core";

describe("phonetic Hindi typing", () => {
  it.each([
    ["namaste", "नमस्ते"],
    ["hindee", "हिंदी"],
    ["bhaarat", "भारत"],
    ["laRkaa", "लड़का"],
    ["laRki", "लड़की"],
    ["paRhnaa", "पढ़ना"],
    ["zaroor", "ज़रूर"],
    ["film", "फ़िल्म"],
    ["qalam", "क़लम"],
    ["maa~", "माँ"],
    ["guru", "गुरु"],
    ["ki", "की"],
    ["bhi", "भी"],
    ["paanee", "पानी"],
    ["dost", "दोस्त"],
    ["kRupayaa", "कृपया"],
    ["dhanyavaad", "धन्यवाद"],
    ["shukriyaa", "शुक्रिया"],
    ["kyaa", "क्या"],
    ["mujhe", "मुझे"],
    ["kahaa~", "कहाँ"],
    ["sundar", "सुंदर"],
    ["anna", "अन्न"],
    ["kaal", "काल"],
    ["kaaL", "काल"],
  ])("%s → %s", (input, out) => expect(t(input, "hi")).toBe(out));

  it("keeps Marathi exactly as before", () => {
    expect(t("poLi")).toBe("पोळी");
    expect(t("tu")).toBe("तू");
    expect(t("zakaas")).toBe("झकास");
    expect(t("guru", "mr")).toBe("गुरू");
  });

  it("converts sentences", () => {
    expect(transliterate("meraa naam Deepak hai.", "hi")).toBe("मेरा नाम दीपक है.");
  });

  it("offers Hindi alternatives", () => {
    expect(suggestions("Deepak", "hi")[0]).toBe("दीपक");
    expect(suggestions("pati", "hi")).toEqual(["पती", "पति"]);
    expect(suggestions("zaroor", "hi")).toEqual(["ज़रूर", "जरूर"]);
    expect(suggestions("kavi", "hi")).toEqual(["कवी", "कवि"]);
  });
});
