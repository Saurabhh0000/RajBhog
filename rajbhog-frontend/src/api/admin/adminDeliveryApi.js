import adminAxios from "./adminAxios";

export const fetchDeliveryBoys = () =>
  adminAxios.get("/api/admin/delivery-boys");

export const createDeliveryBoy = (payload) =>
  adminAxios.post("/api/admin/delivery-boys", payload);

export const updateDeliveryBoy = (id, payload) =>
  adminAxios.put(`/api/admin/delivery-boys/${id}`, payload);

export const toggleDeliveryBoyStatus = (id, active) =>
  adminAxios.patch(`/api/admin/delivery-boys/${id}/status`, null, {
    params: { active },
  });

export const deleteDeliveryBoy = (id) =>
  adminAxios.delete(`/api/admin/delivery-boys/${id}`);

export const assignDeliveryBoyToOrder = (orderNumber, deliveryBoyId) =>
  adminAxios.put(`/api/admin/delivery-boys/orders/${orderNumber}/assign`, {
    deliveryBoyId: deliveryBoyId || null,
  });

export const fetchAllDeliveryPayouts = () =>
  adminAxios.get("/api/admin/delivery-boys/payouts");

export const fetchRiderPayouts = (id) =>
  adminAxios.get(`/api/admin/delivery-boys/${id}/payouts`);

export const recordRiderPayout = (id, payload) =>
  adminAxios.post(`/api/admin/delivery-boys/${id}/payouts`, payload);

export const fetchAdminRiderAttendance = (params = {}) =>
  adminAxios.get("/api/admin/delivery-boys/attendance", { params });

export const markAdminRiderAttendance = (id, payload) =>
  adminAxios.post(`/api/admin/delivery-boys/${id}/attendance`, payload);

export const applyRiderSalaryHike = (id, payload) =>
  adminAxios.post(`/api/admin/delivery-boys/${id}/apply-hike`, payload);

export const fetchAdminSalarySlipBlob = (payoutId) =>
  adminAxios.get(`/api/admin/delivery-boys/payouts/${payoutId}/slip`, {
    responseType: "blob",
  });

export const exportRiderAttendanceCsv = (params = {}) =>
  adminAxios.get("/api/admin/delivery-boys/attendance/export/csv", {
    params,
    responseType: "blob",
  });

export const exportRiderAttendancePdf = (params = {}) =>
  adminAxios.get("/api/admin/delivery-boys/attendance/export/pdf", {
    params,
    responseType: "blob",
  });

export const fetchMonthEndPayrollStatus = () =>
  adminAxios.get("/api/admin/delivery-boys/payroll/month-end");

export const approveMonthEndPayroll = () =>
  adminAxios.post("/api/admin/delivery-boys/payroll/month-end/approve");
