import { useEffect, useRef } from "react";

const EVENT_NAME = "rajbhog:live-update";

/** Broadcast a real-time SSE update to any mounted dashboard/page. */
export function emitLiveUpdate(detail = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail }));
}

/**
 * Subscribe any component to real-time SSE updates without manual page refresh.
 * Pass `types` as an array of event type strings (or null/empty to listen to all).
 * Rapid bursts are debounced cleanly so pages do one silent background refresh.
 */
export function useLiveUpdates(types, handler, delayMs = 350) {
  const handlerRef = useRef(handler);
  const typesRef = useRef(types);

  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    typesRef.current = types;
  }, [types]);

  useEffect(() => {
    let timer = null;
    const onEvent = (e) => {
      const incomingType = String(e?.detail?.type || "").toUpperCase();
      const allowed = typesRef.current;
      if (
        Array.isArray(allowed) &&
        allowed.length > 0 &&
        incomingType &&
        !allowed.includes(incomingType)
      ) {
        return;
      }
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        handlerRef.current?.(e.detail || {});
      }, delayMs);
    };

    window.addEventListener(EVENT_NAME, onEvent);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener(EVENT_NAME, onEvent);
    };
  }, [delayMs]);
}
