const express = require("express");
const path = require("path");
const config = require("./config/env.config"); // loads .env first
const connectDB = require("./config/db");
const validatorRoutes = require("./routes/validator.routes");

const app = express();
app.use(express.json());

// Serve the frontend folder (this was "public" before)
app.use(express.static(path.join(__dirname, "..", "frontend")));

// /validate becomes /api/validate, /history becomes /api/history
app.use("/api", validatorRoutes);

// Start the server only after the database is connected
connectDB().then(() => {
  app.listen(config.port, () =>
    console.log(`[Server]: Running on http://localhost:${config.port}`),
  );
});
