# marathi-phonetic

Type Marathi in English letters: **deepak → दीपक**.

A small, dependency-free phonetic converter for Devanagari Marathi, and a typing helper you can add to any web page: plain HTML, WordPress, React, Next.js. It runs in the browser, sends nothing anywhere and needs no dictionary download.

## Install

```sh
npm install github:aideepakingwale/marathi-phonetic
```

## Use it on a web page

Mark Marathi fields with `lang="mr"` (on the field or any parent), then turn the helper on once:

```js
import { attachMarathiTyping } from "marathi-phonetic/dom";

const detach = attachMarathiTyping(); // call detach() to turn it off
```

```html
<input name="nameMr" lang="mr">
```

### React and Next.js

Put the component once in a layout. It renders nothing and works in server layouts (it's marked `"use client"`).

```tsx
import { MarathiTyping } from "marathi-phonetic/react";

export default function AdminLayout({ children }) {
  return <>{children}<MarathiTyping /></>;
}
```

Or call `useMarathiTyping(options)` inside a component.

## How typing works

While a word is typed, its Marathi spellings show under it.

| Key | What it does |
|---|---|
| Space, Enter, comma, full stop… | Uses the highlighted spelling |
| ↓ / ↑ | Chooses another spelling (e.g. `poli` → पोली / पोळी) |
| Esc | Keeps the word in English |
| Backspace, straight after | Brings the English back |
| Ctrl+M (⌘M) in a Marathi field | Turns the helper off or on everywhere (remembered) |
| Ctrl+M in any other text box | Switches just that box to Marathi, and back, so English and Marathi can be mixed |

Devanagari typed directly is never changed, and pasted text is left alone. In a textarea, Enter converts and still starts a new line, and the suggestions sit under the line being typed.

## The letters

| Want | Type | Example |
|---|---|---|
| ट ठ ड ढ ण ळ ष | Capitals: `T Th D Dh N L Sh` | `paaNee` → पाणी, `poLee` → पोळी |
| Long vowels ा ी ू | `aa` (or `A`), `ee`/`ii` (or `I`), `oo`/`uu` (or `U`) | `maraaThee` → मराठी |
| े ै ो ौ ॉ ॅ | `e ai o au O E` | `kOfee` → कॉफी |
| क्ष ज्ञ | `x` or `ksh`, `dny` | `dnyaan` → ज्ञान |
| ं ः ृ | `M`, `H`, `Ru` | `kRuShNa` → कृष्ण |
| झ फ व | `z` or `jh`, `f` or `ph`, `v` or `w` | |

Marathi spelling rules are built in:
- **Anusvara:** `n`/`m` before another consonant becomes ं (`chandan` → चंदन, `sankraant` → संक्रांत). The exceptions are before n, m, y, r, l, v and h (`anna` → अन्न, `kanyaa` → कन्या).
- **Long final vowels:** a word-final `i` or `u` is written long (`mi` → मी, `tu` → तू, `aai` → आई).
- **Names:** a capital at the start of a name is read as an ordinary letter (`Deepak` → दीपक). The hard-sound spelling (डीपक) is offered second.

It converts letter by letter, with no dictionary, so it is predictable. Type `namaskaar` for नमस्कार; plain `namaskar` gives नमस्कर.

## Use the converter directly

Works anywhere, including on a server:

```js
import { transliterate, suggestions } from "marathi-phonetic";

transliterate("guDhee paaDavaa 2027"); // "गुढी पाडवा 2027"
suggestions("Deepak");                  // ["दीपक", "डीपक"]
```

## Options

```ts
attachMarathiTyping({
  root: document,                   // where to listen
  isMarathiField: (el) => el.closest("[lang]")?.getAttribute("lang") === "mr",
  allowAnyField: true,              // Ctrl+M can switch any text box to Marathi
  toggleKey: "m",                   // Ctrl/⌘ + this key; false turns the shortcut off
  storageKey: "mr-typing",          // remembers on/off in localStorage; null to not remember
  showHint: true,                   // short hint when a Marathi field is focused
  injectStyles: true,               // add the default look
  suggest: (word) => [...],         // replace the spellings, e.g. to add a dictionary
  labels: { hint: "…" },            // change or translate any wording
});
```

## Styling

The suggestion box uses `.mp-*` classes. You can recolour it with CSS variables:

```css
:root {
  --mp-accent: #b3125c;    /* highlighted spelling */
  --mp-accent-text: #fff;
  --mp-bg: #fff;
  --mp-text: #2a2420;
  --mp-muted: #6b5a4e;
  --mp-border: #e3d3a8;
  --mp-option: #f1e7d4;    /* other spellings */
  --mp-radius: 12px;
  --mp-font: 13px/1.4 system-ui, sans-serif;
}
```

## Develop

```sh
npm install
npm test        # converter rules and typing behaviour (happy-dom)
npm run build   # dist/: ESM + CommonJS + types
```

## Licence

MIT
