// marathi-phonetic: type Marathi or Hindi in English letters ("deepak" → "दीपक").
//   import { transliterate, suggestions } from "marathi-phonetic";        the converter, works anywhere (also on a server)
//   import { attachMarathiTyping } from "marathi-phonetic/dom";           the typing helper for any web page
//   import { MarathiTyping } from "marathi-phonetic/react";               the same, as a React component
export { transliterate, transliterateWord, suggestions, LANGUAGES, type Lang } from "./core";
