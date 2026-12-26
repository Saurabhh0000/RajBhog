import axiosInstance from "../axiosInstance";
import { getCachedPublic } from "../../utils/publicDataCache";

export const getBannerCoupons = () =>
  axiosInstance.get("/api/user/coupons/banners");

export const getOfferFeed = () =>
  axiosInstance.get("/api/user/coupons/offers");

export const getPublicBannerCoupons = () =>
  getCachedPublic("/api/coupons/public-banners");

/* GET AVAILABLE COUPONS */
export const getAvailableCoupons = (cartAmount) =>
  axiosInstance.get(`/api/user/coupons/available?cartAmount=${cartAmount}`);

/* APPLY COUPON */
export const applyCoupon = (data) =>
  axiosInstance.post("/api/user/coupons/apply", data);
