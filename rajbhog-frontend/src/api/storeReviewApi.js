import axios from "./axiosInstance";
import adminAxios from "./admin/adminAxios";

// Public (Home page)
export const fetchPublicStoreReviews = () =>
  axios.get("/api/store-reviews/public");

// Customer (only once, after first delivered order)
export const fetchMyStoreReviewStatus = () =>
  axios.get("/api/store-reviews/my-status");

export const submitStoreReview = (payload) =>
  axios.post("/api/store-reviews", payload);

// Admin moderation
export const fetchAdminStoreReviews = () =>
  adminAxios.get("/api/admin/store-reviews");

export const updateAdminStoreReviewStatus = (id, approved) =>
  adminAxios.patch(`/api/admin/store-reviews/${id}/status`, null, {
    params: { approved },
  });

export const deleteAdminStoreReview = (id) =>
  adminAxios.delete(`/api/admin/store-reviews/${id}`);
