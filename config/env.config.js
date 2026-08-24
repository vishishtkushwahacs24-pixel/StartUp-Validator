const dotenv = require("dotenv");

// Load environment variables from .env file
dotenv.config();

// Validate required API keys on application startup
const requiredKeys = ["GROQ_API_KEY", "GEMINI_API_KEY"];
requiredKeys.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`[Warning]: Environment variable ${key} is missing.`);
  }
});

module.exports = {
  port: process.env.PORT || 3000,
  groqApiKey: process.env.GROQ_API_KEY,
  geminiApiKey: process.env.GEMINI_API_KEY,
};
