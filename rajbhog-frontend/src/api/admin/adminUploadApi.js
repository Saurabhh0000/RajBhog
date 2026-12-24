import adminAxios from "./adminAxios";

export const uploadAdminImage = (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return adminAxios.post("/api/admin/uploads/image", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};
