import adminAxios from "./adminAxios";

export const fetchAllOrders = () =>
  adminAxios.get("/api/admin/orders");

export const updateOrderStatus = (orderNumber, orderStatus) =>
  adminAxios.put(`/api/admin/orders/${orderNumber}/status`, { orderStatus });

export const updatePaymentStatus = (orderNumber, paymentStatus) =>
  adminAxios.patch(`/api/admin/payments/order/${orderNumber}`, { paymentStatus });

export const handleReturnDecision = (orderNumber, status, notes) =>
  adminAxios.patch(`/api/admin/orders/${orderNumber}/return`, null, {
    params: notes ? { status, notes } : { status },
  });

export const fetchOrderReceipt = (orderNumber) =>
  adminAxios.get(`/api/admin/orders/${orderNumber}/receipt`, {
    responseType: "blob",
  });
