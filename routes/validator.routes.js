const express = require("express");
const router = express.Router();
const { evaluateIdea } = require("../services/ai.service");

router.post("/validate", async (req, res) => {
  try {
    const { title, description, targetAudience } = req.body;
    const data = await evaluateIdea({ title, description, targetAudience });
    res.json({ success: true, data });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, error: err.message || "Validation failed." });
  }
});

module.exports = router;
