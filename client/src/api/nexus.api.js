import { apiRequest } from "./api-client.js";
export async function getNexusObjects(type) {
  const query = type ? `?type=${encodeURIComponent(type)}` : "";
  const result = await apiRequest(`/api/nexus/objects${query}`, { authenticated: true });
  return result.data.objects;
}
export async function createNexusObject(input) {
  const result = await apiRequest("/api/nexus/objects", { method: "POST", authenticated: true, body: input });
  return result.data.object;
}
export async function shareNexusObject(objectId, userIds, permission = "view") {
  const result = await apiRequest(`/api/nexus/objects/${objectId}/share`, { method: "POST", authenticated: true, body: { userIds, permission } });
  return result.data;
}

export async function getTrustRecords() {
  const result = await apiRequest("/api/safesign/records", { authenticated: true });
  return result.data.records;
}
export async function submitTrustClaim(input) {
  const result = await apiRequest("/api/safesign/claims", { method: "POST", authenticated: true, body: input });
  return result.data.record;
}
