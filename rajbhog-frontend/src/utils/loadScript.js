const scriptPromises = new Map();

/**
 * Dynamically loads an external script once and caches the promise.
 * @param {string} src
 * @returns {Promise<void>}
 */
export function loadExternalScript(src) {
  if (typeof document === "undefined") {
    return Promise.reject(new Error("Document unavailable"));
  }
  if (scriptPromises.has(src)) {
    return scriptPromises.get(src);
  }

  const existing = document.querySelector(`script[src="${src}"]`);
  if (existing && existing.dataset.loaded === "true") {
    const resolved = Promise.resolve();
    scriptPromises.set(src, resolved);
    return resolved;
  }

  const promise = new Promise((resolve, reject) => {
    const script = existing || document.createElement("script");
    if (!existing) {
      script.src = src;
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
    }

    const onLoad = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    const onError = () => {
      scriptPromises.delete(src);
      reject(new Error(`Failed to load script: ${src}`));
    };

    script.addEventListener("load", onLoad, { once: true });
    script.addEventListener("error", onError, { once: true });
  });

  scriptPromises.set(src, promise);
  return promise;
}
