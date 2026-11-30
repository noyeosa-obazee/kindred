import "dotenv/config";

function required(name, minimumLength = 1) {
  const value = process.env[name];
  if (!value || value.length < minimumLength) {
    throw new Error(`${name} must be configured.`);
  }
  return value;
}

export const config = {
  geminiApiKey: required("GEMINI_API_KEY"),
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  mongoUri: required("MONGODB_URI"),
  sessionSecret: required("SESSION_SECRET", 32),
  port: Number(process.env.PORT || 3000),
  sessionMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
};
