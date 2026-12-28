import axios from "axios";

const authApi = axios.create({
  baseURL: `${import.meta.env.VITE_API_BASE_URL}/api/auth`,
  withCredentials: true,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export const sendOtp = (email) =>
  authApi.post("/send-otp", { email });

export const verifyOtp = (email, otp) =>
  authApi.post("/verify-otp", { email, otp });

export const googleLogin = (idToken) =>
  authApi.post("/google", { idToken });

export const getCookieSession = () =>
  authApi.get("/session");

export const logoutSession = () =>
  authApi.post("/logout");
