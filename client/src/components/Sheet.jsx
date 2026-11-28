// A modal panel: a bottom sheet on phones, a centred dialog on wider screens (CSS).
// Focus moves into it when it opens; Escape closes it only when `onClose` is given
// (the first-time consent choice has no close: one of the two buttons is required).
import { useEffect, useRef } from 'react';

export default function Sheet({ labelledBy, onClose, children, className = '' }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const prev = document.activeElement;
    const target = ref.current?.querySelector('[data-autofocus]') ?? ref.current;
    target?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape' && closeRef.current) closeRef.current();
      if (e.key !== 'Tab' || !ref.current) return;
      // keep Tab inside the sheet
      const items = [...ref.current.querySelectorAll('button, a[href], input, [tabindex]:not([tabindex="-1"])')];
      if (!items.length) return;
      const [first, last] = [items[0], items.at(-1)];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('has-sheet');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('has-sheet');
      prev?.focus?.();
    };
  }, []);

  return (
    <div className="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`sheet ${className}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy} ref={ref} tabIndex={-1}>
        <div className="sheet-grabber" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
