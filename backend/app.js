const express = require("express");
const validatorRoutes = require("./routes/validator.routes");

const app = express();

app.use(express.json());

app.use(express.static('../frontend'));


// Mount router so /validate becomes /api/validate
app.use("/api", validatorRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`[Server]: Running on http://localhost:${PORT}`),
);
