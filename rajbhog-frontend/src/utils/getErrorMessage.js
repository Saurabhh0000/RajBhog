// src/utils/getErrorMessage.js
/**
 * Extracts a clear, user-friendly error message from an Axios/server error.
 * Handles JSON { message }, { error }, plain text, Blob JSON errors,
 * HTTP status fallbacks, and offline/network errors.
 */
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (!error) return fallback;
  if (typeof error === "string") return error.trim() || fallback;

  if (error.userMessage) return error.userMessage;

  const status = error?.response?.status;
  const data = error?.response?.data;

  if (typeof data === "string" && data.trim()) {
    try {
      const parsed = JSON.parse(data);
      if (parsed?.message) return String(parsed.message);
      if (parsed?.error) return String(parsed.error);
    } catch {
      if (data.length < 180 && !data.includes("<html")) return data.trim();
    }
  }

  if (data && typeof data === "object" && !(data instanceof Blob)) {
    if (typeof data.message === "string" && data.message.trim()) {
      return data.message.trim();
    }
    if (typeof data.error === "string" && data.error.trim() && data.error !== "Internal Server Error") {
      return data.error.trim();
    }
  }

  if (!error.response) {
    if (error.code === "ECONNABORTED") return "Request timed out. Please try again.";
    return "Unable to reach the server. Please check your internet connection.";
  }

  switch (status) {
    case 400:
      return "Invalid request. Please check your details and try again.";
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "Requested record was not found.";
    case 409:
      return "This action conflicts with existing data. Please refresh.";
    case 500:
      return "Server error occurred. Please try again in a moment.";
    default:
      return fallback;
  }
}

export async function getErrorMessageAsync(error, fallback = "Something went wrong. Please try again.") {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (parsed?.message) return String(parsed.message);
      if (parsed?.error) return String(parsed.error);
    } catch {
      /* fall through to sync extractor */
    }
  }
  return getErrorMessage(error, fallback);
}
