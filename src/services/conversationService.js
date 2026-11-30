import { apiRequest } from "./apiClient.js";

async function listConversations() {
  const result = await apiRequest("/api/conversations");
  return result.conversations;
}

async function createConversation() {
  const result = await apiRequest("/api/conversations", {
    method: "POST",
    body: {},
  });
  return result.conversation;
}

async function getConversation(id) {
  const result = await apiRequest(
    `/api/conversations/${encodeURIComponent(id)}`,
  );
  return result.conversation;
}

async function updateConversation(id, updates) {
  const result = await apiRequest(
    `/api/conversations/${encodeURIComponent(id)}`,
    { method: "PATCH", body: updates },
  );
  return result.conversation;
}

async function deleteConversation(id) {
  await apiRequest(`/api/conversations/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

async function sendMessage(id, content) {
  const result = await apiRequest(
    `/api/conversations/${encodeURIComponent(id)}/messages`,
    {
      method: "POST",
      body: { content },
      timeoutMs: 90000,
    },
  );
  return result;
}

export {
  createConversation,
  deleteConversation,
  getConversation,
  listConversations,
  sendMessage,
  updateConversation,
};
