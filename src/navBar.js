import { currentUser, logout } from "./app.js";
import {
  currentConversationId,
  loadConversationMessages,
  startNewConversation,
} from "./chatUI.js";
import {
  deleteConversation as removeConversation,
  listConversations,
  updateConversation,
} from "./services/conversationService.js";

let conversationsList = null;

function createNavigationMenu() {
  // Create main nav container
  const nav = document.createElement("div");
  nav.className = "chatbot-nav";

  // Create toggle button
  const toggleBtn = document.createElement("button");
  toggleBtn.className = "nav-toggle";
  toggleBtn.innerHTML = "☰";

  // Create sidebar
  const sidebar = document.createElement("div");
  sidebar.className = "nav-sidebar";

  // Create header
  const sidebarHeader = document.createElement("div");
  sidebarHeader.className = "sidebar-header";

  const sidebarTitle = document.createElement("h3");
  sidebarTitle.textContent = "Conversations";
  sidebarHeader.appendChild(sidebarTitle);

  const newChatBtn = document.createElement("button");
  newChatBtn.className = "new-chat-btn";
  newChatBtn.innerHTML = "+ New Chat";
  sidebarHeader.appendChild(newChatBtn);

  // Create conversations list
  conversationsList = document.createElement("div");
  conversationsList.className = "conversations-list";

  // Create footer with logout button
  const sidebarFooter = document.createElement("div");
  sidebarFooter.className = "sidebar-footer";

  const userInfo = document.createElement("div");
  userInfo.className = "sidebar-user-info";

  const userName = document.createElement("div");
  userName.className = "sidebar-user-name";
  userName.textContent = currentUser ? currentUser.displayName : "User";

  const logoutBtn = document.createElement("button");
  logoutBtn.className = "logout-btn";
  logoutBtn.innerHTML = "🚪 Log Out";

  userInfo.appendChild(userName);
  sidebarFooter.appendChild(userInfo);
  sidebarFooter.appendChild(logoutBtn);

  // Assemble sidebar
  sidebar.appendChild(sidebarHeader);
  sidebar.appendChild(conversationsList);
  sidebar.appendChild(sidebarFooter);

  // Assemble nav
  nav.appendChild(toggleBtn);
  nav.appendChild(sidebar);

  // Add event listeners
  setupNavEvents(nav, sidebar, toggleBtn, newChatBtn, logoutBtn);

  return nav;
}

function createConversationItem(conversation) {
  const item = document.createElement("div");
  item.className = `conversation-item ${conversation.pinned ? "pinned" : ""}`;
  item.dataset.id = conversation.id;

  // Main content
  const content = document.createElement("div");
  content.className = "conversation-content";

  const title = document.createElement("div");
  title.className = "conversation-title";
  title.textContent = conversation.title || "New Conversation";

  const date = document.createElement("div");
  date.className = "conversation-date";
  date.textContent = formatConversationDate(
    conversation.lastUpdated || conversation.createdAt
  );

  content.appendChild(title);
  content.appendChild(date);

  // Menu button
  const menuBtn = document.createElement("button");
  menuBtn.className = "conversation-menu-btn";
  menuBtn.innerHTML = "⋯";

  // Menu dropdown (hidden by default)
  const menuDropdown = document.createElement("div");
  menuDropdown.className = "conversation-menu-dropdown";

  const enterBtn = document.createElement("button");
  enterBtn.className = "menu-option";
  enterBtn.innerHTML = "📝 Enter";
  enterBtn.onclick = (e) => {
    e.stopPropagation();
    enterConversation(conversation.id);
  };

  const pinBtn = document.createElement("button");
  pinBtn.className = "menu-option";
  pinBtn.innerHTML = conversation.pinned ? "📌 Unpin" : "📌 Pin";
  pinBtn.onclick = (e) => {
    e.stopPropagation();
    togglePinConversation(conversation.id, !conversation.pinned, pinBtn);
  };

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "menu-option delete";
  deleteBtn.innerHTML = "🗑️ Delete";
  deleteBtn.onclick = (e) => {
    e.stopPropagation();
    deleteConversation(conversation.id, deleteBtn);
  };

  menuDropdown.appendChild(enterBtn);
  menuDropdown.appendChild(pinBtn);
  menuDropdown.appendChild(deleteBtn);

  item.appendChild(content);
  item.appendChild(menuBtn);
  item.appendChild(menuDropdown);

  // Click on item to enter conversation
  item.addEventListener("click", (e) => {
    if (
      !e.target.closest(".conversation-menu-btn") &&
      !e.target.closest(".conversation-menu-dropdown")
    ) {
      enterConversation(conversation.id);
    }
  });

  return item;
}

function formatConversationDate(date) {
  const now = new Date();
  const dateObj = new Date(date);
  const diffTime = now - dateObj;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return "Today";
  } else if (diffDays === 1) {
    return "Yesterday";
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else {
    return dateObj.toLocaleDateString();
  }
}

function setupNavEvents(nav, sidebar, toggleBtn, newChatBtn, logoutBtn) {
  // Toggle sidebar
  toggleBtn.addEventListener("click", () => {
    sidebar.classList.toggle("active");
  });

  // New chat button
  newChatBtn.addEventListener("click", async () => {
    await startNewConversation();
    sidebar.classList.remove("active");
  });

  // Logout button
  logoutBtn.addEventListener("click", async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Sign-out failed:", error);
      window.alert("Could not sign out. Please try again.");
    }
  });

  // Close sidebar when clicking outside
  document.addEventListener("click", (e) => {
    if (!nav.contains(e.target) && sidebar.classList.contains("active")) {
      sidebar.classList.remove("active");
    }
  });

  // Conversation menu toggle
  document.addEventListener("click", (e) => {
    if (e.target.classList.contains("conversation-menu-btn")) {
      const dropdown = e.target.nextElementSibling;
      const allDropdowns = document.querySelectorAll(
        ".conversation-menu-dropdown"
      );

      // Close all other dropdowns
      allDropdowns.forEach((d) => {
        if (d !== dropdown) d.classList.remove("active");
      });

      // Toggle current dropdown
      dropdown.classList.toggle("active");
      e.stopPropagation();
    } else {
      // Close all dropdowns when clicking elsewhere
      document.querySelectorAll(".conversation-menu-dropdown").forEach((d) => {
        d.classList.remove("active");
      });
    }
  });
}
// Conversation actions
export async function enterConversation(convoId) {
  try {
    await loadConversationMessages(convoId);

    // Close sidebar
    const sidebar = document.querySelector(".nav-sidebar");
    if (sidebar) {
      sidebar.classList.remove("active");
    }
  } catch (error) {
    console.error("Error entering conversation:", error);
  }
}

export async function togglePinConversation(convoId, pinned, button) {
  if (button) button.disabled = true;
  try {
    await updateConversation(convoId, { pinned });
    await loadConversations();
  } catch (error) {
    console.error("Error toggling pin:", error);
    showSidebarError(error.message);
  } finally {
    if (button) button.disabled = false;
  }
}

export async function deleteConversation(convoId, button = null) {
  try {
    if (confirm("Are you sure you want to delete this conversation?")) {
      if (button) button.disabled = true;
      await removeConversation(convoId);
      if (currentConversationId === convoId) {
        await startNewConversation();
      } else {
        await loadConversations();
      }
    }
  } catch (error) {
    console.error("Error deleting conversation:", error);
    showSidebarError(error.message);
  } finally {
    if (button) button.disabled = false;
  }
}

export async function loadConversations() {
  if (!currentUser || !conversationsList) return;

  conversationsList.setAttribute("aria-busy", "true");
  conversationsList.innerHTML = "";
  const loadingMessage = document.createElement("div");
  loadingMessage.className = "empty-conversations";
  loadingMessage.textContent = "Loading conversations...";
  conversationsList.appendChild(loadingMessage);

  try {
    const conversations = await listConversations();

    // Clear current list
    conversationsList.innerHTML = "";

    if (conversations.length === 0) {
      const emptyMessage = document.createElement("div");
      emptyMessage.className = "empty-conversations";
      emptyMessage.textContent = "No conversations yet. Start a new chat!";
      conversationsList.appendChild(emptyMessage);
    } else {
      conversations.forEach((convo) => {
        const convoItem = createConversationItem(convo);
        conversationsList.appendChild(convoItem);
      });
    }
  } catch (error) {
    console.error("Error loading conversations:", error);
    showSidebarError(error.message, loadConversations);
  } finally {
    conversationsList.setAttribute("aria-busy", "false");
  }
}

function showSidebarError(message, retry) {
  if (!conversationsList) return;
  conversationsList.innerHTML = "";
  const errorMessage = document.createElement("div");
  errorMessage.className = "error-message";
  errorMessage.style.display = "block";
  errorMessage.textContent = message || "Could not load conversations.";
  conversationsList.appendChild(errorMessage);

  if (retry) {
    const retryButton = document.createElement("button");
    retryButton.className = "menu-option";
    retryButton.textContent = "Try again";
    retryButton.addEventListener("click", retry);
    conversationsList.appendChild(retryButton);
  }
}

// Initialize the navigation
function initNavigation() {
  const nav = createNavigationMenu();
  document.body.appendChild(nav);

  loadConversations();

  return nav;
}

export { initNavigation };
