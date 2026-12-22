import deliveryAxios from "./deliveryAxios";

export const fetchDeliveryDashboard = () =>
  deliveryAxios.get("/api/delivery/dashboard");

export const fetchAssignedOrders = () =>
  deliveryAxios.get("/api/delivery/orders");

export const startOrderDelivery = (orderNumber) =>
  deliveryAxios.patch(`/api/delivery/orders/${orderNumber}/start`);

export const markOrderDelivered = (orderNumber, codCollected = false) =>
  deliveryAxios.patch(`/api/delivery/orders/${orderNumber}/deliver`, null, {
    params: { codCollected },
  });

export const markReturnOrderPickedUp = (orderNumber) =>
  deliveryAxios.patch(`/api/delivery/orders/${orderNumber}/pickup`);

export const submitReturnQualityCheck = (orderNumber, passed, notes) =>
  deliveryAxios.patch(`/api/delivery/orders/${orderNumber}/qc`, {
    passed,
    notes,
  });
