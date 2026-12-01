// Phonetic typing for Marathi and Hindi: English letters in, Devanagari out ("deepak" → "दीपक").
// Works letter by letter, with no dictionary, so it is predictable:
//   capitals give the hard sounds    T ट  Th ठ  D ड  Dh ढ  N ण  Sh ष   (Marathi: L ळ)
//   doubled or capital vowels are long   aa/A ा  ee/ii/I ी  oo/uu/U ू
//   x or ksh क्ष   dny ज्ञ   M ं (anusvara)   H ः   ~ ँ (chandrabindu)   Ru ृ (कृष्ण)   O ॉ (कॉफी)
//   Hindi only: z ज़  f फ़  q क़  R ड़  Rh ढ़
// Spelling rules: n/m before another consonant becomes an anusvara (संक्रांत, हिंदी), except before
// n, m, y, r, l, v or h (अन्न, जन्म, कन्या). A word-final i is written long (पोळी, की, भी);
// in Marathi a final u is too (तू), in Hindi it stays short (गुरु).
// Pure functions: no DOM, so they can be tested and used on a server.

export type Lang = "mr" | "hi";
export const LANGUAGES: Record<Lang, { name: string; native: string }> = {
  mr: { name: "Marathi", native: "मराठी" },
  hi: { name: "Hindi", native: "हिंदी" },
};

const HALANT = "्";
const NUKTA = "़";

type Vowel = { independent: string; matra: string };
const VOWELS: Record<string, Vowel> = {
  a: { independent: "अ", matra: "" },
  aa: { independent: "आ", matra: "ा" },
  A: { independent: "आ", matra: "ा" },
  i: { independent: "इ", matra: "ि" },
  ii: { independent: "ई", matra: "ी" },
  ee: { independent: "ई", matra: "ी" },
  I: { independent: "ई", matra: "ी" },
  u: { independent: "उ", matra: "ु" },
  uu: { independent: "ऊ", matra: "ू" },
  oo: { independent: "ऊ", matra: "ू" },
  U: { independent: "ऊ", matra: "ू" },
  e: { independent: "ए", matra: "े" },
  E: { independent: "ॲ", matra: "ॅ" },
  ai: { independent: "ऐ", matra: "ै" },
  o: { independent: "ओ", matra: "ो" },
  O: { independent: "ऑ", matra: "ॉ" },
  au: { independent: "औ", matra: "ौ" },
  ou: { independent: "औ", matra: "ौ" },
  Ru: { independent: "ऋ", matra: "ृ" },
};

const MARATHI_CONSONANTS: Record<string, string> = {
  k: "क", kh: "ख", g: "ग", gh: "घ", c: "क", q: "क",
  ch: "च", chh: "छ", Ch: "छ", j: "ज", jh: "झ", z: "झ",
  T: "ट", Th: "ठ", D: "ड", Dh: "ढ", N: "ण",
  t: "त", th: "थ", d: "द", dh: "ध", n: "न",
  p: "प", ph: "फ", f: "फ", b: "ब", bh: "भ", m: "म",
  y: "य", r: "र", l: "ल", L: "ळ", v: "व", w: "व",
  sh: "श", S: "श", Sh: "ष", shh: "ष", s: "स", h: "ह",
  x: "क्ष", ksh: "क्ष", dny: "ज्ञ", jny: "ज्ञ",
};

const HINDI_CONSONANTS: Record<string, string> = {
  ...MARATHI_CONSONANTS,
  z: "ज" + NUKTA, // ज़रूर
  f: "फ" + NUKTA, // फ़िल्म
  q: "क" + NUKTA, // क़लम
  R: "ड" + NUKTA, // लड़का
  Rh: "ढ" + NUKTA, // पढ़ना
  L: "ल", // Hindi has no ळ
};

const SIGNS: Record<string, string> = { M: "ं", H: "ः", "~": "ँ" };

// n/m followed by one of these stays a full letter; before any other consonant it becomes ं.
const NO_ANUSVARA_BEFORE = new Set(["न", "म", "य", "र", "ल", "व", "ह", "ण", "ळ"]);

type Table = { consonants: Record<string, string>; keys: string[] };
const table = (consonants: Record<string, string>): Table => ({
  consonants,
  keys: [...Object.keys(VOWELS), ...Object.keys(consonants), ...Object.keys(SIGNS)].sort((a, b) => b.length - a.length),
});
const TABLES: Record<Lang, Table> = { mr: table(MARATHI_CONSONANTS), hi: table(HINDI_CONSONANTS) };

/** Letters that make up a word to convert ("~" is the chandrabindu). */
export const WORD_CHARS = /[A-Za-z~]/;
const WORDS = /[A-Za-z~]+/g;

type Token = { kind: "vowel" | "consonant" | "sign"; key: string } | { kind: "other"; text: string };

function tokenize(word: string, t: Table): Token[] {
  const out: Token[] = [];
  const kindOf = (k: string): "vowel" | "consonant" | "sign" => (VOWELS[k] ? "vowel" : t.consonants[k] ? "consonant" : "sign");
  let i = 0;
  while (i < word.length) {
    const found = t.keys.find((k) => word.startsWith(k, i));
    if (found) {
      out.push({ kind: kindOf(found), key: found });
      i += found.length;
      continue;
    }
    // Capitals with no special meaning (K, P, B…) read as lower case.
    const lower = word[i].toLowerCase();
    const single = lower !== word[i] ? t.keys.find((k) => k.length === 1 && k === lower) : undefined;
    out.push(single ? { kind: kindOf(single), key: single } : { kind: "other", text: word[i] });
    i += 1;
  }
  return out;
}

/** Converts one word typed in English letters. Characters it doesn't know are kept as they are. */
export function transliterateWord(word: string, lang: Lang = "mr"): string {
  const t = TABLES[lang] ?? TABLES.mr;
  const tokens = tokenize(word, t);
  let out = "";
  let pending = false; // last letter was a consonant still waiting for its vowel
  tokens.forEach((tok, idx) => {
    if (tok.kind === "consonant") {
      const letter = t.consonants[tok.key];
      if (pending) {
        const prev = tokens[idx - 1];
        if (prev?.kind === "consonant" && (prev.key === "n" || prev.key === "m") && !NO_ANUSVARA_BEFORE.has(letter)) {
          out = out.slice(0, -1) + "ं"; // पंच, संत, हिंदी
        } else if (!(lang === "hi" && prev?.kind === "consonant" && (prev.key === "R" || prev.key === "Rh"))) {
          out += HALANT; // ड़ and ढ़ never join the next letter in Hindi: लड़का, पढ़ना
        }
      }
      out += letter;
      pending = true;
      return;
    }
    if (tok.kind === "vowel") {
      let key = tok.key;
      // A word-final i is written long (पोळी, की, भी, आई); in Marathi a final u is too (तू), not in Hindi (गुरु).
      const isLast = idx === tokens.length - 1 || (idx === tokens.length - 2 && tokens[idx + 1].kind === "sign");
      if (isLast && tokens.length > 1) {
        if (key === "i") key = "ii";
        else if (key === "u" && lang === "mr") key = "uu";
      }
      out += pending ? VOWELS[key].matra : VOWELS[key].independent;
      pending = false;
      return;
    }
    if (tok.kind === "sign") {
      out += SIGNS[tok.key];
      pending = false;
      return;
    }
    if (tok.kind === "other") {
      out += tok.text;
      pending = false;
    }
  });
  return out;
}

/** A capitalised name ("Deepak") reads as lower case, so its first letter isn't taken as a hard sound. */
const unTitle = (w: string) => (/^[A-Z][a-z~]+$/.test(w) ? w[0].toLowerCase() + w.slice(1) : w);

/** Converts all English-letter words in a piece of text, leaving everything else untouched. */
export function transliterate(text: string, lang: Lang = "mr"): string {
  return text.replace(WORDS, (w) => transliterateWord(unTitle(w), lang));
}

/**
 * Up to three spellings to choose from, best guess first.
 * - A capital at the start of a name ("Deepak") is read as lower case: दीपक, not डीपक.
 * - The exact-case reading is offered too, for words that really start with ट, ड, ण or ष.
 * - Marathi: a variant with ण and ळ for n and l, which Marathi uses far more than Hindi (पाणी, पोळी).
 * - Hindi: the short-ि ending for words like पति and कवि, and plain ज/फ for z/f (ज़रूर or जरूर).
 */
export function suggestions(word: string, lang: Lang = "mr"): string[] {
  const base = unTitle(word);
  const first = transliterateWord(base, lang);
  const list = [first, transliterateWord(word, lang)];
  if (lang === "mr") {
    if (/[nl]/.test(base)) list.push(transliterateWord(base.replace(/n/g, "N").replace(/l/g, "L"), lang));
  } else {
    if (/[^aeiouAEIOU]i$/.test(base) && first.endsWith("ी")) list.push(first.slice(0, -1) + "ि");
    if (/[zfq]/.test(base)) list.push(first.split(NUKTA).join(""));
  }
  return [...new Set(list)].slice(0, 3);
}
