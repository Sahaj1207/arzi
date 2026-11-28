// Small confirmations at the bottom of the screen ("Deleted", "Link copied", "PDF ready"),
// optionally with one action button (Undo). One toast at a time; a new one replaces it.
// Screen readers hear it through a polite live region.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null); // { id, message, action, duration }
  const timer = useRef(null);
  const expire = useRef(null); // the shown toast's onExpire (e.g. really delete after Undo time)

  const show = useCallback((message, { action = null, duration = action ? 5000 : 2600, onExpire = null } = {}) => {
    clearTimeout(timer.current);
    // A newer toast replaces this one: whatever it was waiting for happens now.
    const prev = expire.current;
    expire.current = onExpire;
    prev?.();
    const id = Date.now() + Math.random();
    setToast({ id, message, action });
    timer.current = setTimeout(() => {
      setToast((cur) => (cur?.id === id ? null : cur));
      const fn = expire.current;
      expire.current = null;
      fn?.();
    }, duration);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toast && (
          <div className="toast" key={toast.id}>
            <span>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="toast-action"
                onClick={() => {
                  clearTimeout(timer.current);
                  expire.current = null;
                  setToast(null);
                  toast.action.onClick();
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
