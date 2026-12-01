// The typing helper for any web page, with no framework: call attachMarathiTyping() once.
//
// - Fields marked as Marathi (lang="mr" on the field or a parent, or your own test) convert as you type.
//   Ctrl+M there turns the helper off and on everywhere, remembered in localStorage.
// - Any other text box or textarea: Ctrl+M switches that one box to Marathi, so English and Marathi can be mixed.
// While a word is being typed, its Marathi spellings show under it:
//   Space, Enter or punctuation accepts the highlighted one; ↓ ↑ choose another; Esc keeps the English;
//   Backspace straight after a conversion brings the English back.
// Devanagari typed directly is never changed, and pasted text is left alone.

import { LANGUAGES, suggestions as defaultSuggestions, type Lang } from "./core";

type Field = HTMLInputElement | HTMLTextAreaElement;
type Word = { start: number; end: number; text: string };

export type MarathiTypingLabels = {
  // {language} is replaced with the field's language, e.g. "Marathi" or "Hindi".
  hint: string; // shown in a Marathi or Hindi field before typing
  hintSwitchedOn: string; // shown in a box switched on with Ctrl+M
  off: string;
  turnOn: string;
  turnOff: string;
  backToEnglish: string;
  accept: string;
  otherSpelling: string;
  keepEnglish: string;
  whichLetters: string;
  hideLetters: string;
  listLabel: string;
};

export type MarathiTypingOptions = {
  /** Where to listen. Default: the whole document. */
  root?: Document | HTMLElement;
  /**
   * Which language a field types in, or null for an ordinary field.
   * Default: from lang="mr" or lang="hi" (also "mr-IN", "hi-IN") on the field or a parent.
   */
  fieldLanguage?: (el: HTMLInputElement | HTMLTextAreaElement) => Lang | null;
  /** Older option: fields for which this returns true type Marathi. Use fieldLanguage instead. */
  isMarathiField?: (el: HTMLInputElement | HTMLTextAreaElement) => boolean;
  /** The language for boxes switched on with Ctrl+M. Default "mr". */
  defaultLanguage?: Lang;
  /** Let Ctrl+M switch any other text box to Marathi. Default true. */
  allowAnyField?: boolean;
  /** The letter used with Ctrl (or ⌘) to switch. Default "m". Set false to turn the shortcut off. */
  toggleKey?: string | false;
  /** localStorage key for the on/off choice. Default "mr-typing". null: don't remember. */
  storageKey?: string | null;
  /** Show the short hint when a Marathi field is focused. Default true. */
  showHint?: boolean;
  /** Add the default styles to the page. Default true. Restyle with the --mp-* CSS variables or the .mp-* classes. */
  injectStyles?: boolean;
  /** Replace the spelling suggestions, e.g. to add a dictionary. Default: the built-in rules. */
  suggest?: (word: string, lang: Lang) => string[];
  /** Change the wording, e.g. to translate it. */
  labels?: Partial<MarathiTypingLabels>;
};

const DEFAULT_LABELS: MarathiTypingLabels = {
  hint: "Type {language} in English letters: deepak → दीपक",
  hintSwitchedOn: "{language} typing is on in this box: deepak → दीपक",
  off: "{language} typing is off",
  turnOn: "Turn on",
  turnOff: "Turn off",
  backToEnglish: "Back to English",
  accept: "Space to use",
  otherSpelling: "↓ other spelling",
  keepEnglish: "Esc keep English",
  whichLetters: "Which letters?",
  hideLetters: "Hide letters",
  listLabel: "{language} spellings",
};

const BOUNDARY = /^[\s,.;:!?)\]}"'\-/]$/;
const STYLE_ID = "marathi-phonetic-styles";

const CSS = `
.mp-box{position:fixed;z-index:2147483000;max-width:min(32rem,calc(100vw - 1rem));background:var(--mp-bg,#fff);color:var(--mp-text,#2a2420);
border:1px solid var(--mp-border,#e3d3a8);border-radius:var(--mp-radius,12px);box-shadow:0 8px 24px rgba(0,0,0,.12);font:var(--mp-font,13px/1.4 system-ui,sans-serif)}
.mp-row{display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:6px}
.mp-word{padding:0 4px;color:var(--mp-muted,#6b5a4e);font-family:ui-monospace,monospace}
.mp-list{display:flex;flex-wrap:wrap;gap:4px;margin:0;padding:0;list-style:none}
.mp-opt{border:0;border-radius:8px;padding:2px 8px;font-size:16px;line-height:1.5;cursor:pointer;background:var(--mp-option,#f1e7d4);color:inherit}
.mp-opt:hover{filter:brightness(.96)}
.mp-opt[aria-selected=true]{background:var(--mp-accent,#e46a0c);color:var(--mp-accent-text,#fff)}
.mp-note{padding:0 4px;font-size:12px;color:var(--mp-muted,#6b5a4e)}
.mp-link{border:0;background:none;padding:0;font:inherit;font-size:12px;color:var(--mp-muted,#6b5a4e);text-decoration:underline;cursor:pointer}
.mp-help{border-top:1px solid var(--mp-border,#e3d3a8);padding:8px 12px;font-size:12px;line-height:1.6}
.mp-help p{margin:0}.mp-help b{font-weight:600}
.mp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;

const HELP_HARD: Record<Lang, string> = {
  mr: `<p><b>Hard sounds use capitals:</b> T ट · Th ठ · D ड · Dh ढ · N ण · L ळ · Sh ष</p>`,
  hi: `<p><b>Hard sounds use capitals:</b> T ट · Th ठ · D ड · Dh ढ · N ण · Sh ष · R ड़ · Rh ढ़</p>`,
};
const HELP_EXAMPLES: Record<Lang, string> = {
  mr: `<p><b>Others:</b> x क्ष · dny ज्ञ · M ं · H ः · ~ ँ · kRu कृ · z झ</p>
<p style="opacity:.8">paaNee → पाणी · poLee → पोळी · maraaThee → मराठी</p>`,
  hi: `<p><b>Others:</b> z ज़ · f फ़ · q क़ · x क्ष · dny ज्ञ · M ं · ~ ँ · kRu कृ</p>
<p style="opacity:.8">namaste → नमस्ते · laRkaa → लड़का · maa~ → माँ · hindee → हिंदी</p>`,
};
const HELP_VOWELS = `
<p><b>Long vowels:</b> aa ा · ee ी · oo ू · e े · ai ै · o ो · au ौ · O ॉ</p>`;
const helpHtml = (lang: Lang) => HELP_HARD[lang] + HELP_VOWELS + HELP_EXAMPLES[lang];
const HELP_ANY_FIELD = (lang: Lang) => `<p style="opacity:.8">Tip: press Ctrl+M in any other text box to type ${LANGUAGES[lang].name} there too.</p>`;

function isTextField(el: EventTarget | null): el is Field {
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return false;
  if (el instanceof HTMLInputElement && !["text", "search", ""].includes(el.type)) return false;
  return !el.readOnly && !el.disabled;
}

function byLang(el: Field): Lang | null {
  const v = (el.closest("[lang]")?.getAttribute("lang") ?? "").toLowerCase();
  return v === "mr" || v.startsWith("mr-") ? "mr" : v === "hi" || v.startsWith("hi-") ? "hi" : null;
}

/** The English-letter word just before the caret, if the caret is at its end. */
function wordAtCaret(el: Field): Word | null {
  const caret = el.selectionStart ?? 0;
  if (caret !== (el.selectionEnd ?? caret)) return null;
  const m = el.value.slice(0, caret).match(/[A-Za-z~]+$/);
  if (!m || /[A-Za-z~]/.test(el.value[caret] ?? "")) return null;
  return { start: caret - m[0].length, end: caret, text: m[0] };
}

/** Replaces part of the text the way typing would, so Ctrl+Z still works where the browser allows it. */
function replaceRange(el: Field, start: number, end: number, text: string) {
  el.focus();
  el.setSelectionRange(start, end);
  const ok = typeof document.execCommand === "function" && document.execCommand("insertText", false, text);
  if (!ok || el.value.slice(start, start + text.length) !== text) {
    el.setRangeText(text, start, end, "end");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

const MIRROR_STYLES = [
  "box-sizing", "width", "padding-top", "padding-right", "padding-bottom", "padding-left",
  "border-top-width", "border-right-width", "border-bottom-width", "border-left-width", "border-style",
  "font-family", "font-size", "font-weight", "font-style", "letter-spacing", "line-height",
  "text-transform", "word-spacing", "text-indent", "tab-size",
];

/** Where the caret is on screen in a textarea, by laying out a hidden copy of its text. */
function caretPoint(el: HTMLTextAreaElement, pos: number) {
  const cs = getComputedStyle(el);
  const mirror = document.createElement("div");
  for (const p of MIRROR_STYLES) mirror.style.setProperty(p, cs.getPropertyValue(p));
  Object.assign(mirror.style, { position: "absolute", visibility: "hidden", whiteSpace: "pre-wrap", overflowWrap: "break-word", top: "0", left: "-9999px" });
  mirror.textContent = el.value.slice(0, pos);
  const marker = document.createElement("span");
  marker.textContent = el.value.slice(pos) || ".";
  mirror.appendChild(marker);
  document.body.appendChild(mirror);
  const lineHeight = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
  const top = marker.offsetTop - el.scrollTop + lineHeight;
  const left = marker.offsetLeft - el.scrollLeft;
  mirror.remove();
  const r = el.getBoundingClientRect();
  return { top: r.top + Math.min(top, r.height), left: r.left + Math.min(left, r.width - 40) };
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Turns on phonetic Marathi typing. Returns a function that turns it off again. */
export type { Lang } from "./core";

export function attachMarathiTyping(options: MarathiTypingOptions = {}): () => void {
  if (typeof document === "undefined") return () => {};
  const root = options.root ?? document;
  const defaultLang: Lang = options.defaultLanguage ?? "mr";
  /** The field's own language (lang="mr" / "hi"), or null for an ordinary field. */
  const fieldLang = (f: Field): Lang | null =>
    options.fieldLanguage ? options.fieldLanguage(f) : options.isMarathiField ? (options.isMarathiField(f) ? "mr" : null) : byLang(f);
  const isMarathi = (f: Field) => fieldLang(f) !== null; // a Marathi or Hindi field
  const langOf = (f: Field): Lang => fieldLang(f) ?? defaultLang;
  const fill = (text: string, f: Field) => text.split("{language}").join(LANGUAGES[langOf(f)].name);
  const allowAny = options.allowAnyField ?? true;
  const toggleKey = options.toggleKey === undefined ? "m" : options.toggleKey;
  const storageKey = options.storageKey === undefined ? "mr-typing" : options.storageKey;
  const showHint = options.showHint ?? true;
  const suggest = options.suggest ?? defaultSuggestions;
  const L = { ...DEFAULT_LABELS, ...options.labels };

  if ((options.injectStyles ?? true) && !document.getElementById(STYLE_ID)) {
    const style = el("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  let enabled = true;
  try {
    if (storageKey) enabled = localStorage.getItem(storageKey) !== "off";
  } catch { /* storage blocked: stay on */ }
  const switchedOn = new WeakSet<Field>();
  let field: Field | null = null;
  let word: Word | null = null;
  let opts: string[] = [];
  let sel = 0;
  let help = false;
  let dismissedAt: number | null = null;
  let last: { el: Field; start: number; marathi: string; english: string; boundary: string } | null = null;
  let busy = false;

  const box = el("div", "mp-box");
  box.hidden = true;
  box.addEventListener("mousedown", (e) => e.preventDefault()); // keep typing in the field
  document.body.appendChild(box);

  const isOn = (t: EventTarget | null): t is Field => isTextField(t) && (isMarathi(t) ? enabled : switchedOn.has(t));

  function render() {
    if (!field || !field.isConnected) {
      box.hidden = true;
      return;
    }
    const marathiField = isMarathi(field);
    const on = marathiField ? enabled : switchedOn.has(field);
    const showing = on && word && opts.length > 0;
    if (!showing && (!showHint || (!marathiField && !on))) {
      box.hidden = true;
      return;
    }
    if (!box.isConnected) document.body.appendChild(box); // the page may have replaced <body>'s content
    box.replaceChildren();
    if (showing) {
      const row = el("div", "mp-row");
      row.append(el("span", "mp-word", `${word!.text} →`));
      const list = el("ul", "mp-list");
      list.setAttribute("role", "listbox");
      list.setAttribute("aria-label", fill(L.listLabel, field));
      opts.forEach((o, i) => {
        const li = el("li");
        li.setAttribute("role", "presentation");
        const b = el("button", "mp-opt", o);
        b.type = "button";
        b.tabIndex = -1;
        b.lang = "mr";
        b.setAttribute("role", "option");
        b.setAttribute("aria-selected", String(i === sel));
        b.addEventListener("click", () => { if (field) accept(field, "", i); });
        li.append(b);
        list.append(li);
      });
      row.append(list, el("span", "mp-note", [L.accept, opts.length > 1 ? L.otherSpelling : "", L.keepEnglish].filter(Boolean).join(" · ")));
      const live = el("span", "mp-sr", opts[sel]);
      live.setAttribute("aria-live", "polite");
      row.append(live);
      box.append(row);
    } else {
      const row = el("div", "mp-row");
      row.append(el("span", "mp-note", fill(!on ? L.off : marathiField ? L.hint : L.hintSwitchedOn, field)));
      const t = el("button", "mp-link", `${!on ? L.turnOn : marathiField ? L.turnOff : L.backToEnglish}${toggleKey ? ` (Ctrl+${toggleKey.toUpperCase()})` : ""}`);
      t.type = "button";
      t.tabIndex = -1;
      t.addEventListener("click", () => { if (field) toggleFor(field); });
      row.append(t);
      if (on) {
        const h = el("button", "mp-link", help ? L.hideLetters : L.whichLetters);
        h.type = "button";
        h.tabIndex = -1;
        h.addEventListener("click", () => { help = !help; render(); });
        row.append(h);
      }
      box.append(row);
      if (on && help) {
        const d = el("div", "mp-help");
        d.innerHTML = helpHtml(langOf(field)) + (allowAny ? HELP_ANY_FIELD(defaultLang) : ""); // fixed text, no user input
        box.append(d);
      }
    }
    // Under the field; in a textarea, under the line being typed. Kept inside the window.
    const r = field.getBoundingClientRect();
    let top = r.bottom + 4;
    let left = r.left;
    if (field instanceof HTMLTextAreaElement && showing) {
      const p = caretPoint(field, word!.start);
      top = p.top + 4;
      left = p.left;
    }
    box.hidden = false;
    box.style.top = `${Math.max(8, Math.min(top, window.innerHeight - 60))}px`;
    box.style.left = `${Math.max(8, left)}px`;
    const over = box.getBoundingClientRect().right - (window.innerWidth - 8);
    if (over > 0) box.style.left = `${Math.max(8, Math.max(8, left) - over)}px`;
  }

  function clearWord() {
    word = null;
    opts = [];
  }

  function refresh(f: Field) {
    const w = wordAtCaret(f);
    if (!w || dismissedAt === w.start) clearWord();
    else {
      if (dismissedAt !== null && dismissedAt !== w.start) dismissedAt = null;
      word = w;
      opts = suggest(w.text, langOf(f));
      sel = 0;
    }
    render();
  }

  function toggleFor(f: Field) {
    if (isMarathi(f)) {
      enabled = !enabled;
      try {
        if (storageKey) localStorage.setItem(storageKey, enabled ? "on" : "off");
      } catch { /* ignore */ }
      if (enabled) refresh(f);
      else { clearWord(); render(); }
      return;
    }
    if (!allowAny) return;
    if (switchedOn.has(f)) {
      switchedOn.delete(f);
      clearWord();
      field = null;
      render();
    } else {
      switchedOn.add(f);
      field = f;
      help = false;
      refresh(f);
    }
  }

  /** Swaps the English word for the chosen spelling. Returns the Marathi, or null if nothing changed. */
  function accept(f: Field, boundary = "", choice?: number): string | null {
    if (!word || !opts.length || f.value.slice(word.start, word.end) !== word.text) return null;
    const marathi = opts[choice ?? sel] ?? opts[0];
    const start = word.start;
    busy = true;
    replaceRange(f, start, word.end, marathi);
    busy = false;
    last = { el: f, start, marathi, english: word.text, boundary };
    clearWord();
    render();
    return marathi;
  }

  const onFocus = (e: Event) => {
    if (!isTextField(e.target)) return;
    if (!isMarathi(e.target) && !switchedOn.has(e.target)) return;
    field = e.target;
    help = false;
    refresh(e.target);
  };
  const onBlur = (e: Event) => {
    const t = e.target;
    if (t !== field) return;
    setTimeout(() => {
      if (document.activeElement !== t) {
        field = null;
        clearWord();
        render();
      }
    }, 0);
  };
  const onInput = (e: Event) => {
    if (busy || !isOn(e.target)) return;
    const f = e.target;
    const ie = e as InputEvent;
    // Phones often don't report which key was pressed, so a space or comma is also caught here.
    if (ie.inputType === "insertText" && ie.data && BOUNDARY.test(ie.data) && word) {
      const caret = f.selectionStart ?? 0;
      const w = word;
      if (w.end === caret - ie.data.length) {
        const marathi = accept(f, ie.data);
        if (marathi !== null) {
          const pos = w.start + marathi.length + ie.data.length;
          f.setSelectionRange(pos, pos);
          return;
        }
      }
    }
    // The space or comma that triggered a conversion lands just after it: keep the undo for Backspace.
    const caretNow = f.selectionStart ?? 0;
    const justAfter = last && last.el === f && ie.data === last.boundary && caretNow === last.start + last.marathi.length + last.boundary.length;
    if (!justAfter) last = null;
    refresh(f);
  };
  const onKeyDown = (e: Event) => {
    const k = e as KeyboardEvent;
    if (!isTextField(k.target)) return;
    const f = k.target;
    if (toggleKey && (k.ctrlKey || k.metaKey) && !k.altKey && !k.shiftKey && k.key.toLowerCase() === toggleKey.toLowerCase()) {
      if (!isMarathi(f) && !allowAny) return;
      k.preventDefault();
      toggleFor(f);
      return;
    }
    if (!isOn(f) || k.isComposing) return;

    if (k.key === "Backspace" && last?.el === f && !word) {
      const l = last;
      const end = l.start + l.marathi.length + l.boundary.length;
      if ((f.selectionStart ?? 0) === end && f.value.slice(l.start, end) === l.marathi + l.boundary) {
        k.preventDefault();
        busy = true;
        replaceRange(f, l.start, end, l.english);
        busy = false;
        last = null;
        refresh(f);
        return;
      }
    }
    if (!word || !opts.length) return;
    if (k.key === "ArrowDown" || k.key === "ArrowUp") {
      if (opts.length < 2) return;
      k.preventDefault();
      sel = (sel + (k.key === "ArrowDown" ? 1 : opts.length - 1)) % opts.length;
      render();
    } else if (k.key === "Escape") {
      k.preventDefault();
      dismissedAt = word.start;
      clearWord();
      render();
    } else if (k.key === "Enter" || k.key === "Tab") {
      // In a textarea, Enter converts the word and still starts a new line. In a one-line box it only converts.
      accept(f, "");
      if (k.key === "Enter" && f instanceof HTMLInputElement) k.preventDefault();
    } else if (k.key.length === 1 && BOUNDARY.test(k.key) && !k.ctrlKey && !k.metaKey && !k.altKey) {
      accept(f, k.key);
    }
  };
  const onSelect = () => {
    const a = document.activeElement;
    if (isOn(a) && !busy && a === field) refresh(a);
  };
  const onScroll = () => { if (field) render(); };

  root.addEventListener("focusin", onFocus);
  root.addEventListener("focusout", onBlur);
  root.addEventListener("input", onInput);
  root.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("selectionchange", onSelect);
  window.addEventListener("scroll", onScroll, true);
  window.addEventListener("resize", onScroll);

  return () => {
    root.removeEventListener("focusin", onFocus);
    root.removeEventListener("focusout", onBlur);
    root.removeEventListener("input", onInput);
    root.removeEventListener("keydown", onKeyDown, true);
    document.removeEventListener("selectionchange", onSelect);
    window.removeEventListener("scroll", onScroll, true);
    window.removeEventListener("resize", onScroll);
    box.remove();
  };
}
