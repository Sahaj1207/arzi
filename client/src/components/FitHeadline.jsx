// The home headline, at most `lines` lines in every script: long scripts (Tamil,
// Malayalam, …) start at the normal title size and step down until they fit, also
// after a resize or a language change. Never below `min` px.
import { useLayoutEffect, useRef } from 'react';

export default function FitHeadline({ text, lang, dir, lines = 3, min = 18 }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      el.style.fontSize = ''; // back to the stylesheet's size
      let size = parseFloat(getComputedStyle(el).fontSize);
      const tooTall = () => el.scrollHeight > lines * parseFloat(getComputedStyle(el).lineHeight) + 2;
      while (tooTall() && size > min) {
        size -= 1;
        el.style.fontSize = `${size}px`;
      }
    };
    fit();
    document.fonts?.ready.then(fit); // web fonts change the width once loaded
    let width = el.parentElement.clientWidth;
    const ro = new ResizeObserver(() => {
      const w = el.parentElement.clientWidth; // only a width change needs a new fit
      if (w !== width) {
        width = w;
        fit();
      }
    });
    ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, [text, lines, min]);
  const first = /^(.+?[.।!?؟۔])\s+(.+)$/u.exec(text); // the second sentence is grey
  return (
    <h1 ref={ref} className="tagline" lang={lang} dir={dir}>
      {first ? <>{first[1]} <span className="tagline-2">{first[2]}</span></> : text}
    </h1>
  );
}
