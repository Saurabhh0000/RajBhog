// src/api/user/paymentApi.js
import axiosInstance from "../axiosInstance";
import { idempotencyConfig } from "../../utils/idempotency";

/* ================= CREATE PAYMENT (COD / LEGACY) ================= */
export const createPayment = (orderNumber, data, idempotencyKey) => {
  return axiosInstance.post(
    `/api/payments/${orderNumber}`,
    data,
    idempotencyConfig(idempotencyKey),
  );
};

/* ================= RAZORPAY ORDER (LEGACY) ================= */
export const createRazorpayOrder = (orderNumber, idempotencyKey) => {
  return axiosInstance.post(
    `/api/payments/${orderNumber}/razorpay`,
    null,
    idempotencyConfig(idempotencyKey),
  );
};

/* ================= VERIFY PAYMENT (LEGACY) ================= */
export const verifyPayment = (data) => {
  return axiosInstance.post(`/api/payments/razorpay/verify`, null, {
    params: data,
  });
};

/* ================= PAYMENT-FIRST ONLINE CHECKOUT ================= */
export const initiateRazorpayCheckout = (data, idempotencyKey) => {
  return axiosInstance.post(
    `/api/payments/razorpay/initiate`,
    data,
    idempotencyConfig(idempotencyKey),
  );
};

export const verifyAndPlaceOrder = (data, idempotencyKey) => {
  return axiosInstance.post(
    `/api/payments/razorpay/verify-and-place`,
    data,
    idempotencyConfig(idempotencyKey),
  );
};
