import adminAxios from "./adminAxios";
import axiosInstance from "../axiosInstance";

export const fetchAdminSettings = () =>
  adminAxios.get("/api/admin/settings");

export const updateAdminSettings = (data) =>
  adminAxios.put("/api/admin/settings", data);

export const fetchPublicSettings = () =>
  axiosInstance.get("/api/settings/public");
