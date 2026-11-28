const { evaluateIdea } = require("../services/ai.service");
const Idea = require("../models/Idea");

async function validateStartupIdea(req, res) {
  try {
    const { title, description, targetAudience } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        error: "Startup title and description are required fields.",
      });
    }

    const audience = targetAudience || "General Public";

    // 1. Ask the AI agents
    const result = await evaluateIdea({
      title,
      description,
      targetAudience: audience,
    });

    // 2. Save to MongoDB. If saving fails, the user still gets the AI result.
    try {
      await Idea.create({
        title,
        description,
        targetAudience: audience,
        rawPersonaOutputs: result.rawPersonaOutputs,
        synthesis: result.synthesis,
      });
    } catch (dbError) {
      console.error("[DB Save Error]:", dbError.message);
    }

    // 3. Send the result to the frontend
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("[Validation Controller Error]:", error);
    return res.status(500).json({
      success: false,
      error: "An error occurred while evaluating the startup idea.",
    });
  }
}

// Returns the last 20 saved ideas, newest first
async function getHistory(req, res) {
  try {
    const ideas = await Idea.find().sort({ createdAt: -1 }).limit(20);
    return res.status(200).json({ success: true, data: ideas });
  } catch (error) {
    console.error("[History Error]:", error);
    return res
      .status(500)
      .json({ success: false, error: "Could not load history." });
  }
}

module.exports = { validateStartupIdea, getHistory };
