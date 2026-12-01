// React: put <MarathiTyping /> once in a layout, or call useMarathiTyping() in a component.
import { useEffect, useRef } from "react";
import { attachMarathiTyping, type MarathiTypingOptions } from "./dom";

export type { MarathiTypingOptions, MarathiTypingLabels } from "./dom";
export type { Lang } from "./core";

/** Turns on phonetic Marathi typing while the component is on the page. Options are read when it mounts. */
export function useMarathiTyping(options: MarathiTypingOptions = {}) {
  const opts = useRef(options);
  useEffect(() => attachMarathiTyping(opts.current), []);
}

/** Renders nothing; turns on phonetic Marathi typing for the page while it is mounted. */
export function MarathiTyping(props: MarathiTypingOptions) {
  useMarathiTyping(props);
  return null;
}
