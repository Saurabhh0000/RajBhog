import axiosInstance from "./axiosInstance";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

export const fetchNotifications = (limit = 30) =>
  axiosInstance.get(`/api/notifications?limit=${limit}`);

export const fetchUnreadCount = () =>
  axiosInstance.get("/api/notifications/unread-count");

export const markNotificationRead = (id) =>
  axiosInstance.patch(`/api/notifications/${id}/read`);

export const markAllNotificationsRead = () =>
  axiosInstance.patch("/api/notifications/read-all");

export const deleteNotification = (id) =>
  axiosInstance.delete(`/api/notifications/${id}`);

/**
 * Connects to Spring Boot SSE endpoint using fetch() so JWT stays in the
 * Authorization header (never leaked into query strings / server logs).
 */
export function subscribeNotificationsStream({
  token,
  onConnected,
  onNotification,
  onUnreadCount,
  onLiveSync,
  onAccountDeactivated,
  onStatusChange,
}) {
  let closed = false;
  let controller = null;
  let retryDelay = 2000;
  let retryTimer = null;

  const parseChunk = (block) => {
    let eventName = "message";
    const dataLines = [];
    for (const line of block.split("\n")) {
      if (!line || line.startsWith(":")) continue;
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trim());
      }
    }
    if (dataLines.length === 0) return;
    try {
      const payload = JSON.parse(dataLines.join("\n"));
      if (eventName === "connected") {
        onConnected?.(payload);
      } else if (eventName === "notification") {
        onNotification?.(payload);
      } else if (eventName === "unread_count") {
        onUnreadCount?.(payload);
      } else if (eventName === "live_sync") {
        onLiveSync?.(payload);
      } else if (eventName === "account_deactivated") {
        onAccountDeactivated?.(payload);
      }
    } catch {
      // Ignore malformed keep-alive or partial frames
    }
  };

  const connect = async () => {
    if (closed || !token) return;
    controller = new AbortController();
    try {
      const res = await fetch(`${BASE_URL}/api/notifications/stream`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "text/event-stream",
        },
        signal: controller.signal,
      });

      if (res.status === 401 || res.status === 403) {
        if (res.status === 403) {
          try {
            const errJson = await res.json();
            if (
              errJson?.code === "ACCOUNT_DEACTIVATED" ||
              String(errJson?.message || "").toLowerCase().includes("deactivated")
            ) {
              closed = true;
              onAccountDeactivated?.(errJson);
              return;
            }
          } catch {
            // Fall through to unauthorized status
          }
        }
        onStatusChange?.("unauthorized");
        return;
      }

      if (!res.ok || !res.body) {
        throw new Error(`Stream HTTP ${res.status}`);
      }

      retryDelay = 2000;
      onStatusChange?.("connected");

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (!closed) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split(/\r?\n\r?\n/);
        buffer = parts.pop() || "";
        for (const part of parts) {
          parseChunk(part);
        }
      }
    } catch (err) {
      if (closed || err?.name === "AbortError") return;
      onStatusChange?.("reconnecting");
    }

    if (!closed) {
      retryTimer = setTimeout(() => {
        retryDelay = Math.min(retryDelay * 1.6, 30000);
        connect();
      }, retryDelay);
    }
  };

  connect();

  return () => {
    closed = true;
    if (retryTimer) clearTimeout(retryTimer);
    if (controller) controller.abort();
  };
}
