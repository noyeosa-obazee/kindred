import { GoogleGenAI } from "@google/genai";
import { config } from "../config/env.js";
import HttpError from "../utils/HttpError.js";

const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });
const systemInstruction =
  "You are an expert relationship coach, providing empathetic and constructive advice on various relationship topics. Focus solely on relationship-related queries and offer practical guidance. Remember the full conversation history and maintain context.";

function formatHistory(messages) {
  const recentMessages = messages.slice(-20);
  const history = [];
  let remainingCharacters = 20000;

  for (let index = recentMessages.length - 1; index >= 0; index -= 1) {
    const message = recentMessages[index];
    const text = message.content.trim();
    if (!text) continue;

    const boundedText = text.slice(-remainingCharacters);
    history.unshift({
      role: message.sender === "user" ? "user" : "model",
      parts: [{ text: boundedText }],
    });
    remainingCharacters -= boundedText.length;
    if (remainingCharacters <= 0) break;
  }

  return history;
}

async function generateReply(prompt, messages) {
  try {
    const chat = ai.chats.create({
      model: config.geminiModel,
      history: formatHistory(messages),
      config: { systemInstruction },
    });
    const response = await chat.sendMessage({ message: prompt });

    if (typeof response.text !== "string" || !response.text.trim()) {
      throw new Error("Gemini returned an empty response.");
    }
    return response.text;
  } catch (error) {
    console.error("Gemini response failed:", error.name);
    throw new HttpError(
      502,
      "I couldn't generate a reply just now. Please try again.",
    );
  }
}

export { generateReply };
