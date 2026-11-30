import { apiRequest } from "./apiClient.js";

async function signUp(credentials) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: credentials,
  });
}

async function signIn(credentials) {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: credentials,
  });
}

async function getCurrentUser() {
  const result = await apiRequest("/api/auth/me");
  return result.user;
}

async function signOut() {
  return apiRequest("/api/auth/logout", { method: "POST" });
}

export { getCurrentUser, signIn, signOut, signUp };
