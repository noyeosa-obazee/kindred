import { parseMarkdownToDOM } from "./parseMarkdown.js";
import { currentUser } from "./app.js";
import { loadConversations } from "./navBar.js";
import {
  createConversation,
  getConversation,
  sendMessage as sendConversationMessage,
} from "./services/conversationService.js";

// Global state
export let currentConversationId = null;
export let messagesContainer = null;
export let chatbotUI = null;

// Create the complete chatbot UI with JavaScript
function createChatbotUI() {
  // Create main container
  const chatbotContainer = document.createElement("div");
  chatbotContainer.className = "chatbot-container";

  // Create header
  const header = document.createElement("div");
  header.className = "chatbot-header";

  const avatar = document.createElement("div");
  avatar.className = "chatbot-avatar";
  const avatarText = document.createTextNode("💕");
  avatar.appendChild(avatarText);

  const headerText = document.createElement("div");
  headerText.className = "chatbot-header-text";

  const title = document.createElement("h3");
  const titleText = document.createTextNode("Kindred");
  title.appendChild(titleText);

  const status = document.createElement("p");
  const statusText = document.createTextNode("Online • Ready to help");
  status.appendChild(statusText);
  status.className = "status";

  headerText.appendChild(title);

  header.appendChild(headerText);
  header.appendChild(avatar);

  // Create new chat button in header
  const newChatHeaderBtn = document.createElement("button");
  newChatHeaderBtn.className = "new-chat-header-btn";
  newChatHeaderBtn.textContent = "+ New Chat";
  header.appendChild(newChatHeaderBtn);

  // Create messages container
  messagesContainer = document.createElement("div");
  messagesContainer.className = "chatbot-messages";

  // Create welcome message
  const welcomeMsg = document.createElement("div");
  welcomeMsg.className = "message bot-message";

  const messageContent = document.createElement("div");
  messageContent.className = "message-content";

  const welcomePara1 = document.createElement("p");
  const welcomeText = document.createTextNode(
    `Hello ${currentUser.displayName}! I'm your relationship advisor 💕`
  );
  welcomePara1.appendChild(welcomeText);
  messageContent.appendChild(welcomePara1);

  const welcomePara2 = document.createElement("p");
  welcomePara2.textContent =
    "I'm here to help with dating advice, communication, conflict resolution, and relationship guidance. What's on your mind?";
  messageContent.appendChild(welcomePara2);

  const messageTime = document.createElement("div");
  messageTime.className = "message-time";
  const timeText = document.createTextNode(getCurrentTime());
  messageTime.appendChild(timeText);

  welcomeMsg.appendChild(messageContent);
  welcomeMsg.appendChild(messageTime);
  messagesContainer.appendChild(welcomeMsg);

  // Create input area
  const inputArea = document.createElement("div");
  inputArea.className = "chatbot-input-area";

  const inputWrapper = document.createElement("div");
  inputWrapper.className = "input-wrapper";

  const textInput = document.createElement("textarea");
  textInput.className = "chatbot-input";
  textInput.placeholder = "Ask about relationships, dating, dialogue...";
  textInput.rows = 1;

  const sendBtn = document.createElement("button");
  sendBtn.className = "send-btn";

  // Create SVG send icon manually
  const sendSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  sendSvg.setAttribute("width", "20");
  sendSvg.setAttribute("height", "20");
  sendSvg.setAttribute("viewBox", "0 0 24 24");
  sendSvg.setAttribute("fill", "currentColor");

  const sendPath = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "path"
  );
  sendPath.setAttribute("d", "M2.01 21L23 12 2.01 3 2 10l15 2-15 2z");
  sendSvg.appendChild(sendPath);
  sendBtn.appendChild(sendSvg);

  inputWrapper.appendChild(textInput);
  inputWrapper.appendChild(sendBtn);
  inputArea.appendChild(inputWrapper);

  // Create typing indicator
  const typingIndicator = document.createElement("div");
  typingIndicator.className = "typing-indicator";

  const typingDots = document.createElement("div");
  typingDots.className = "typing-dots";

  const dot1 = document.createElement("span");
  const dot2 = document.createElement("span");
  const dot3 = document.createElement("span");

  typingDots.appendChild(dot1);
  typingDots.appendChild(dot2);
  typingDots.appendChild(dot3);

  const typingText = document.createElement("p");
  const typingTextContent = document.createTextNode("AI is thinking...");
  typingText.appendChild(typingTextContent);

  typingIndicator.appendChild(typingDots);
  typingIndicator.appendChild(typingText);
  typingIndicator.style.display = "none";

  // Assemble everything
  chatbotContainer.appendChild(header);
  chatbotContainer.appendChild(messagesContainer);
  chatbotContainer.appendChild(typingIndicator);
  chatbotContainer.appendChild(inputArea);

  return {
    container: chatbotContainer,
    messagesContainer: messagesContainer,
    textInput: textInput,
    sendBtn: sendBtn,
    newChatHeaderBtn: newChatHeaderBtn,
    typingIndicator: typingIndicator,
  };
}

function getCurrentTime() {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Initialize chatbot
function initChatbot() {
  chatbotUI = createChatbotUI();
  document.body.appendChild(chatbotUI.container);

  // Add event listeners
  chatbotUI.sendBtn.addEventListener("click", () => sendMessage(chatbotUI));
  chatbotUI.textInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(chatbotUI);
    }
  });

  chatbotUI.newChatHeaderBtn.addEventListener("click", () => {
    startNewConversation();
  });

  // Auto-resize textarea
  chatbotUI.textInput.addEventListener("input", function () {
    this.style.height = "auto";
    this.style.height = Math.min(this.scrollHeight, 120) + "px";
  });

  return chatbotUI;
}
export async function startNewConversation() {
  try {
    // Clear current conversation
    currentConversationId = null;

    // Clear messages
    if (chatbotUI && chatbotUI.messagesContainer) {
      chatbotUI.messagesContainer.innerHTML = "";

      // Add welcome message
      const welcomeMsg = document.createElement("div");
      welcomeMsg.className = "message bot-message";

      const messageContent = document.createElement("div");
      messageContent.className = "message-content";

      const welcomePara = document.createElement("p");
      const welcomeText = document.createTextNode(
        `Hello ${currentUser.displayName}! I'm ready for a new conversation. What would you like to discuss? 💕`
      );
      welcomePara.appendChild(welcomeText);
      messageContent.appendChild(welcomePara);

      const messageTime = document.createElement("div");
      messageTime.className = "message-time";
      const timeText = document.createTextNode(getCurrentTime());
      messageTime.appendChild(timeText);

      welcomeMsg.appendChild(messageContent);
      welcomeMsg.appendChild(messageTime);
      chatbotUI.messagesContainer.appendChild(welcomeMsg);
    }

    await loadConversations();
  } catch (error) {
    console.error("Error starting new conversation:", error);
  }
}

async function sendMessage(chatbot) {
  const message = chatbot.textInput.value.trim();
  if (!message) return;

  let userMessageElement = null;
  chatbot.textInput.value = "";
  chatbot.textInput.style.height = "auto";
  chatbot.textInput.disabled = true;
  chatbot.sendBtn.disabled = true;
  chatbot.sendBtn.setAttribute("aria-busy", "true");
  chatbot.typingIndicator.style.display = "flex";
  chatbot.messagesContainer.scrollTop = chatbot.messagesContainer.scrollHeight;

  try {
    if (!currentConversationId) {
      const conversation = await createConversation();
      currentConversationId = conversation.id;
      await loadConversations();
    }

    userMessageElement = addMessage(
      chatbot.messagesContainer,
      message,
      "user",
    );
    userMessageElement.classList.add("pending");
    const result = await sendConversationMessage(currentConversationId, message);
    userMessageElement.classList.remove("pending");
    addMessage(
      chatbot.messagesContainer,
      result.assistantMessage.content,
      "bot",
    );
    await loadConversations();
  } catch (error) {
    console.error("Error sending message:", error);
    if (userMessageElement) userMessageElement.remove();
    chatbot.textInput.value = message;
    chatbot.textInput.style.height = "auto";
    chatbot.textInput.style.height =
      Math.min(chatbot.textInput.scrollHeight, 120) + "px";
    addMessage(
      chatbot.messagesContainer,
      `I couldn't send that message: ${error.message}`,
      "bot",
    );
  } finally {
    chatbot.typingIndicator.style.display = "none";
    chatbot.textInput.disabled = false;
    chatbot.sendBtn.disabled = false;
    chatbot.sendBtn.removeAttribute("aria-busy");
    chatbot.textInput.focus();
  }
}

export function addMessage(container, text, sender) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${sender}-message`;

  const messageContent = document.createElement("div");
  messageContent.className = "message-content";

  if (sender === "bot") {
    // Parse markdown and create DOM elements
    const formattedContent = parseMarkdownToDOM(text);
    messageContent.appendChild(formattedContent);
  } else {
    // User messages stay as plain text
    const messageText = document.createElement("p");
    const messageTextNode = document.createTextNode(text);
    messageText.appendChild(messageTextNode);
    messageContent.appendChild(messageText);
  }

  const messageTime = document.createElement("div");
  messageTime.className = "message-time";
  const timeText = document.createTextNode(getCurrentTime());
  messageTime.appendChild(timeText);

  messageDiv.appendChild(messageContent);
  messageDiv.appendChild(messageTime);
  container.appendChild(messageDiv);

  container.scrollTop = container.scrollHeight;
  return messageDiv;
}
export async function loadConversationMessages(conversationId) {
  if (!chatbotUI || !chatbotUI.messagesContainer) return;

  const container = chatbotUI.messagesContainer;
  container.innerHTML = "";
  const loadingMessage = document.createElement("p");
  loadingMessage.className = "conversation-loading";
  loadingMessage.textContent = "Loading conversation...";
  container.appendChild(loadingMessage);

  try {
    const conversation = await getConversation(conversationId);
    currentConversationId = conversationId;
    container.innerHTML = "";

    if (conversation.messages.length === 0) {
      addMessage(
        container,
        "Welcome back to this conversation! Continue where you left off. 💕",
        "bot",
      );
      return;
    }

    conversation.messages.forEach((message) => {
      addMessage(container, message.content, message.sender);
    });
  } catch (error) {
    console.error("Error loading conversation messages:", error);
    currentConversationId = null;
    container.innerHTML = "";
    addMessage(
      container,
      `Couldn't load this conversation: ${error.message}`,
      "bot",
    );
  }
}

export { initChatbot };
