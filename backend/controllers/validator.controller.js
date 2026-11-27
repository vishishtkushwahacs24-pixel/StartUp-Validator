const { evaluateIdea } = require("../services/ai.service");

async function validateStartupIdea(req, res) {
  try {
    const { title, description, targetAudience } = req.body;

    // Basic input validation
    if (!title || !description) {
      return res.status(400).json({
        success: false,
        error: "Startup title and description are required fields.",
      });
    }

    // Call service layer logic
    const evaluationResult = await evaluateIdea({
      title,
      description,
      targetAudience: targetAudience || "General Public",
    });

    return res.status(200).json({
      success: true,
      data: evaluationResult,
    });
  } catch (error) {
    console.error("[Validation Controller Error]:", error);
    return res.status(500).json({
      success: false,
      error: "An error occurred while evaluating the startup idea.",
    });
  }
}

module.exports = { validateStartupIdea };
