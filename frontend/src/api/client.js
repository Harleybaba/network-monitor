const BASE = import.meta.env.VITE_API_URL || "";

async function request(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
  return res.json();
}

export const api = {
  getSummary: () => request("/api/metrics/summary"),
  getDevices: () => request("/api/devices/"),
  getDevice: (id) => request(`/api/devices/${id}`),
  removeDevice: (id) => request(`/api/devices/${id}`, { method: "DELETE" }),
  getAlerts: (severity, limit = 100) =>
    request(`/api/alerts/?limit=${limit}${severity ? `&severity=${severity}` : ""}`),
  acknowledgeAlert: (id) =>
    request(`/api/alerts/${id}/acknowledge`, { method: "PATCH" }),
  acknowledgeAll: () =>
    request("/api/alerts/acknowledge-all", { method: "DELETE" }),
  getBandwidth: (limit = 60) =>
    request(`/api/metrics/bandwidth?limit=${limit}`),
};
