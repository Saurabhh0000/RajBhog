// src/api/user/paymentApi.js
import axiosInstance from "../axiosInstance";

/* ================= CREATE PAYMENT (COD / LEGACY) ================= */
export const createPayment = (orderNumber, data) => {
  return axiosInstance.post(`/api/payments/${orderNumber}`, data);
};

/* ================= RAZORPAY ORDER (LEGACY) ================= */
export const createRazorpayOrder = (orderNumber) => {
  return axiosInstance.post(`/api/payments/${orderNumber}/razorpay`);
};

/* ================= VERIFY PAYMENT (LEGACY) ================= */
export const verifyPayment = (data) => {
  return axiosInstance.post(`/api/payments/razorpay/verify`, null, {
    params: data,
  });
};

/* ================= PAYMENT-FIRST ONLINE CHECKOUT ================= */
export const initiateRazorpayCheckout = (data) => {
  return axiosInstance.post(`/api/payments/razorpay/initiate`, data);
};

export const verifyAndPlaceOrder = (data) => {
  return axiosInstance.post(`/api/payments/razorpay/verify-and-place`, data);
};
