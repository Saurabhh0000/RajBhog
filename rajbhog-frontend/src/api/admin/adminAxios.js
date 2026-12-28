import axios from "axios";
import { getErrorMessage } from "../../utils/getErrorMessage";

const adminAxios = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 25000,
});

adminAxios.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

adminAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    error.userMessage = getErrorMessage(error);
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default adminAxios;
