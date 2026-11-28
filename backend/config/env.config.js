const dotenv = require("dotenv");
dotenv.config();

const requiredKeys = ["GROQ_API_KEY", "GEMINI_API_KEY", "MONGODB_URI"];
requiredKeys.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`[Warning]: Environment variable ${key} is missing.`);
  }
});

module.exports = {
  port: process.env.PORT || 3000,
  groqApiKey: process.env.GROQ_API_KEY,
  geminiApiKey: process.env.GEMINI_API_KEY,
  mongoUri: process.env.MONGODB_URI,
};
