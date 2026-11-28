// backend/config/db.js  (NEW FILE)
// Job of this file: open ONE connection to MongoDB when the server starts.

const mongoose = require("mongoose");
const config = require("./env.config");

async function connectDB() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log("[Database]: MongoDB connected");
  } catch (error) {
    console.error("[Database]: Connection failed ->", error.message);
    process.exit(1); // stop the server, because it cannot work without the database
  }
}

module.exports = connectDB;
