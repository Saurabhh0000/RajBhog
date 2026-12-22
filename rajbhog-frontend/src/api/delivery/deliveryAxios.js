import axios from "axios";
import { getErrorMessage } from "../../utils/getErrorMessage";

const deliveryAxios = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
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
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default deliveryAxios;
