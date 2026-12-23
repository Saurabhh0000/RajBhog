import deliveryAxios from "./deliveryAxios";

export const fetchDeliveryDashboard = () =>
  deliveryAxios.get("/api/delivery/dashboard");

export const fetchAssignedOrders = () =>
  deliveryAxios.get("/api/delivery/orders");

export const startOrderDelivery = (orderNumber) =>
  deliveryAxios.patch(`/api/delivery/orders/${orderNumber}/start`);

export const collectCodOrderPayment = (orderNumber, mode = "CASH", reference = "") =>
  deliveryAxios.patch(`/api/delivery/orders/${orderNumber}/collect-payment`, null, {
    params: { mode, reference: reference || undefined },
  });

export const markOrderDelivered = (
  orderNumber,
  codCollected = false,
  paymentMode = "CASH",
  reference = "",
  otp = ""
) =>
  deliveryAxios.patch(`/api/delivery/orders/${orderNumber}/deliver`, null, {
    params: {
      codCollected,
      paymentMode,
      reference: reference || undefined,
      otp: otp || undefined,
    },
  });

export const markReturnOrderPickedUp = (orderNumber) =>
  deliveryAxios.patch(`/api/delivery/orders/${orderNumber}/pickup`);

export const submitReturnQualityCheck = (orderNumber, passed, notes) =>
  deliveryAxios.patch(`/api/delivery/orders/${orderNumber}/qc`, {
    passed,
    notes,
  });

export const updateRiderLocation = (latitude, longitude) =>
  deliveryAxios.patch("/api/delivery/location", { latitude, longitude });

export const updateRiderDuty = (onDuty) =>
  deliveryAxios.patch("/api/delivery/duty", null, {
    params: { onDuty },
  });

export const fetchRiderSettings = () =>
  deliveryAxios.get("/api/delivery/settings");

export const updateRiderSettings = (payload) =>
  deliveryAxios.put("/api/delivery/settings", payload);

export const fetchRiderEarnings = () =>
  deliveryAxios.get("/api/delivery/earnings");

export const fetchRiderAttendance = () =>
  deliveryAxios.get("/api/delivery/attendance");

export const riderCheckIn = () =>
  deliveryAxios.post("/api/delivery/attendance/check-in");

export const riderCheckOut = () =>
  deliveryAxios.post("/api/delivery/attendance/check-out");

export const fetchRiderSalarySlipBlob = (payoutId) =>
  deliveryAxios.get(`/api/delivery/payouts/${payoutId}/slip`, {
    responseType: "blob",
  });
