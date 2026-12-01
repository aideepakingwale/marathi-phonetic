// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { attachMarathiTyping } from "../src/dom";

let detach: () => void;

/** Types text the way a browser would: one character at a time, keydown then insert then input. */
function type(el: HTMLInputElement | HTMLTextAreaElement, text: string) {
  for (const ch of text) {
    const down = new KeyboardEvent("keydown", { key: ch, bubbles: true, cancelable: true });
    el.dispatchEvent(down);
    if (down.defaultPrevented) continue;
    const pos = el.selectionStart ?? el.value.length;
    el.setRangeText(ch, pos, el.selectionEnd ?? pos, "end");
    el.dispatchEvent(new InputEvent("input", { inputType: "insertText", data: ch, bubbles: true }));
  }
}
function key(el: HTMLElement, k: string, opts: KeyboardEventInit = {}) {
  const e = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...opts });
  el.dispatchEvent(e);
  return e.defaultPrevented;
}
function field(html: string) {
  document.body.innerHTML = html;
  const el = document.querySelector("input,textarea") as HTMLInputElement;
  el.focus();
  el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
  return el;
}

beforeEach(() => {
  localStorage.clear();
  detach = attachMarathiTyping();
});
afterEach(() => detach());

describe("typing helper", () => {
  it("converts a word in a Marathi field when space is typed", () => {
    const el = field(`<input lang="mr">`);
    type(el, "Deepak ");
    expect(el.value).toBe("दीपक ");
  });

  it("shows spellings to choose from, and ↓ picks the next one", () => {
    const el = field(`<input lang="mr">`);
    type(el, "poli");
    expect([...document.querySelectorAll(".mp-opt")].map((b) => b.textContent)).toEqual(["पोली", "पोळी"]);
    key(el, "ArrowDown");
    type(el, " ");
    expect(el.value).toBe("पोळी ");
  });

  it("Backspace straight after a conversion brings the English back", () => {
    const el = field(`<input lang="mr">`);
    type(el, "ghar ");
    expect(el.value).toBe("घर ");
    key(el, "Backspace");
    expect(el.value).toBe("ghar");
  });

  it("Esc keeps the English word", () => {
    const el = field(`<input lang="mr">`);
    type(el, "hello");
    key(el, "Escape");
    type(el, " ");
    expect(el.value).toBe("hello ");
  });

  it("leaves English fields alone until Ctrl+M switches them on", () => {
    const el = field(`<textarea></textarea>`);
    type(el, "Sweet ");
    expect(el.value).toBe("Sweet ");
    expect(key(el, "m", { ctrlKey: true })).toBe(true);
    type(el, "gooL ");
    expect(el.value).toBe("Sweet गूळ ");
    key(el, "m", { ctrlKey: true });
    type(el, "bread ");
    expect(el.value).toBe("Sweet गूळ bread ");
  });

  it("Ctrl+M in a Marathi field turns it off, and remembers", () => {
    const el = field(`<div lang="mr"><input></div>`);
    key(el, "m", { ctrlKey: true });
    type(el, "deepak ");
    expect(el.value).toBe("deepak ");
    expect(localStorage.getItem("mr-typing")).toBe("off");
  });

  it("keeps Devanagari that was typed directly", () => {
    const el = field(`<input lang="mr">`);
    el.value = "मेळा";
    el.setSelectionRange(4, 4);
    type(el, " ");
    expect(el.value).toBe("मेळा ");
  });

  it("types Hindi in a lang=\"hi\" field, with Hindi wording", () => {
    const el = field(`<input lang="hi">`);
    type(el, "laRkaa");
    expect(document.querySelector(".mp-list")?.getAttribute("aria-label")).toBe("Hindi spellings");
    type(el, " guru ");
    expect(el.value).toBe("लड़का गुरु ");
  });

  it("reads lang=\"hi-IN\" on a parent, and keeps ~ as part of the word", () => {
    const el = field(`<form lang="hi-IN"><textarea></textarea></form>`);
    type(el, "maa~ ");
    expect(el.value).toBe("माँ ");
  });

  it("Ctrl+M boxes use the default language you choose", () => {
    detach();
    detach = attachMarathiTyping({ defaultLanguage: "hi" });
    const el = field(`<input>`);
    key(el, "m", { ctrlKey: true });
    expect(document.querySelector(".mp-note")?.textContent).toContain("Hindi typing is on");
    type(el, "zaroor ");
    expect(el.value).toBe("ज़रूर ");
  });

  it("detaching removes the helper", () => {
    detach();
    expect(document.querySelector(".mp-box")).toBeNull();
    const el = field(`<input lang="mr">`);
    type(el, "deepak ");
    expect(el.value).toBe("deepak ");
    detach = attachMarathiTyping();
  });
});
