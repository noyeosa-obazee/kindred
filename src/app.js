import { getCurrentUser, signOut } from "./services/authService.js";
import { ApiError } from "./services/apiClient.js";
import { createSignInPage } from "./signIn.js";
import { initChatbot } from "./chatUI.js";
import { initNavigation } from "./navBar.js";

export let currentUser = null;

export async function initApp() {
  showStartupLoading();
  try {
    const user = await getCurrentUser();
    if (!user || !user.id || !user.username || !user.displayName) {
      throw new Error("The server returned an invalid account.");
    }

    currentUser = user;
    initializeMainApp();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      currentUser = null;
      showAuthPage();
      return;
    }

    console.error("App initialization failed:", error);
    showStartupError(error.message);
  }
}

function showStartupLoading() {
  document.body.textContent = "";

  const container = document.createElement("main");
  container.className = "auth-container";
  const title = document.createElement("h1");
  title.textContent = "Kindred";
  const status = document.createElement("p");
  status.className = "auth-subtitle";
  status.setAttribute("role", "status");
  status.textContent = "Connecting to your account...";
  const spinner = document.createElement("div");
  spinner.className = "loading-spinner";
  spinner.style.display = "block";

  container.append(title, status, spinner);
  document.body.appendChild(container);
}

export function showAuthPage() {
  document.body.textContent = "";
  document.body.appendChild(createSignInPage());
}

function showStartupError(message) {
  document.body.textContent = "";

  const container = document.createElement("main");
  container.className = "auth-container";
  const title = document.createElement("h1");
  title.textContent = "Kindred is temporarily unavailable";
  const details = document.createElement("p");
  details.className = "error-message";
  details.style.display = "block";
  details.textContent = message || "Please check your connection and try again.";
  const retryButton = document.createElement("button");
  retryButton.className = "auth-btn primary";
  retryButton.textContent = "Try again";
  retryButton.addEventListener("click", async () => {
    retryButton.disabled = true;
    retryButton.textContent = "Connecting...";
    await initApp();
  });

  container.append(title, details, retryButton);
  document.body.appendChild(container);
}

export function initializeMainApp() {
  document.body.textContent = "";
  initChatbot();
  initNavigation();
}

export async function logout() {
  await signOut();
  currentUser = null;
  showAuthPage();
}
