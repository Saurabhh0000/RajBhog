import adminAxios from "./adminAxios";

export const fetchCampaigns = () =>
  adminAxios.get("/api/admin/campaigns");

export const createOrSendCampaign = (payload) =>
  adminAxios.post("/api/admin/campaigns", payload);

export const runRetentionCycleNow = () =>
  adminAxios.post("/api/admin/campaigns/run-retention");

export const fetchVisitorLeads = () =>
  adminAxios.get("/api/admin/campaigns/leads");
