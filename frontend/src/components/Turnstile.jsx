import { useEffect, useRef } from "react";

const SITE_KEY = process.env.REACT_APP_TURNSTILE_SITE_KEY;

export const Turnstile = ({ onToken, testId }) => {
  const ref = useRef(null);
  const cb = useRef(onToken);
  cb.current = onToken;

  useEffect(() => {
    let widgetId = null;
    const render = () => {
      if (!window.turnstile || !ref.current || widgetId !== null) return false;
      if (!SITE_KEY) return true;
      widgetId = window.turnstile.render(ref.current, {
        sitekey: SITE_KEY,
        theme: "dark",
        action: "contact",
        callback: (t) => cb.current(t),
        "expired-callback": () => cb.current(null),
        "error-callback": () => cb.current(null),
      });
      return true;
    };
    const poll = setInterval(() => { if (render()) clearInterval(poll); }, 200);
    render();
    return () => {
      clearInterval(poll);
      if (widgetId !== null && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, []);

  return <div ref={ref} data-testid={testId} className="min-h-[65px]" aria-label="Verifikasi anti-spam" />;
};
