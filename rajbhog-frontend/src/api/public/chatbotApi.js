import axios from "axios";

const chatClient = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL || ""}/api/public/chat`,
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

export async function sendChatMessage(message) {
  const token = localStorage.getItem("token");
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const res = await chatClient.post("", { message }, { headers });
  return res.data;
}
