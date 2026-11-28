const express = require("express");
const router = express.Router();
const {
  validateStartupIdea,
  getHistory,
} = require("../controllers/validator.controller");

router.post("/validate", validateStartupIdea);
router.get("/history", getHistory);

module.exports = router;
