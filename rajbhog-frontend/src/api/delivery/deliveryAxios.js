import axios from "axios";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { forceLogoutDeactivated } from "../../utils/forceLogout";

const deliveryAxios = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
});

deliveryAxios.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

deliveryAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    error.userMessage = getErrorMessage(error);
    const status = error.response?.status;
    const data = error.response?.data;
    const msg = String(data?.message || error.userMessage || "").toLowerCase();

    if (
      status === 403 &&
      (data?.code === "ACCOUNT_DEACTIVATED" || msg.includes("deactivated"))
    ) {
      forceLogoutDeactivated(data?.message || error.userMessage);
      return Promise.reject(error);
    }

    if (status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default deliveryAxios;
