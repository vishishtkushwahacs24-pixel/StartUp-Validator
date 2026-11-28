// backend/models/Idea.js  (NEW FILE)
// A "model" describes what ONE saved record looks like in MongoDB.
// Here, one record = one validated startup idea plus the AI results.

const mongoose = require("mongoose");

const ideaSchema = new mongoose.Schema(
  {
    // What the user typed in the form
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    targetAudience: { type: String, default: "General Public" },

    // What the 3 Groq agents answered
    rawPersonaOutputs: {
      pragmatist: String,
      contrarian: String,
      specialist: String,
    },

    // What Gemini produced as the final briefing
    synthesis: {
      bearCase: String,
      asymmetricUpside: String,
      catalyst: String,
    },
  },
  { timestamps: true }, // Mongo adds createdAt and updatedAt by itself
);

// "Idea" becomes the "ideas" collection (like a table) in the database
module.exports = mongoose.model("Idea", ideaSchema);
