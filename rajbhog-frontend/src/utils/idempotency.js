/**
 * Generates a unique idempotency key for payment and order-placement requests.
 */
export function createIdempotencyKey(prefix = "rb") {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/**
 * Builds Axios request config with an Idempotency-Key header when provided.
 */
export function idempotencyConfig(key) {
  if (!key) return undefined;
  return {
    headers: {
      "Idempotency-Key": key,
    },
  };
}
