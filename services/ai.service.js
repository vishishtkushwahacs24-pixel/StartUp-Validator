const Groq = require("groq-sdk");
const { GoogleGenAI } = require("@google/genai");
const envConfig = require("../config/env.config");

const groq = new Groq({ apiKey: envConfig.groqApiKey });
const googleAi = new GoogleGenAI({ apiKey: envConfig.geminiApiKey });

const AGENT_PROMPTS = {
  pragmatist: `You are the Pragmatist on a startup review panel. Evaluate execution reality: unit economics, go-to-market difficulty, resourcing, and regulatory friction. Write 100-150 words, direct, plain prose, no headers or bullet points.`,
  contrarian: `You are the Contrarian on a startup review panel. Challenge the obvious read: surface non-obvious flaws or unexpected opportunities everyone missed. Write 100-150 words, plain prose, no headers or bullet points.`,
  specialist: `You are the Industry Specialist on a startup review panel. Evaluate current market dynamics, technological tailwinds, and competitive signals. Write 100-150 words, plain prose, no headers or bullet points.`,
};

async function evaluateIdea({ title, description, targetAudience }) {
  const ideaContext = `Startup Title: ${title}\nDescription: ${description}\nTarget Audience:${targetAudience || "General"}`;

  try {
    // Step 1: Execute Groq persona calls concurrently using an active model
    const [pragmatistRes, contrarianRes, specialistRes] = await Promise.all([
      groq.chat.completions.create({
        model: "openai/gpt-oss-20b",
        messages: [
          { role: "system", content: AGENT_PROMPTS.pragmatist },
          { role: "user", content: ideaContext },
        ],
      }),
      groq.chat.completions.create({
        model: "openai/gpt-oss-20b",
        messages: [
          { role: "system", content: AGENT_PROMPTS.contrarian },
          { role: "user", content: ideaContext },
        ],
      }),
      groq.chat.completions.create({
        model: "openai/gpt-oss-20b",
        messages: [
          { role: "system", content: AGENT_PROMPTS.specialist },
          { role: "user", content: ideaContext },
        ],
      }),
    ]);

    const pragmatistOutput =
      pragmatistRes.choices[0]?.message?.content?.trim() ||
      "Analysis unavailable.";
    const contrarianOutput =
      contrarianRes.choices[0]?.message?.content?.trim() ||
      "Analysis unavailable.";
    const specialistOutput =
      specialistRes.choices[0]?.message?.content?.trim() ||
      "Analysis unavailable.";

    // Step 2: Gemini JSON synthesis prompt
    const synthesisPrompt = `
      You convene a founder-facing briefing from analyst perspectives on a startup idea:
      [Pragmatist notes]: ${pragmatistOutput}
      [Contrarian notes]: ${contrarianOutput}
      [Industry Specialist notes]: ${specialistOutput}

      Respond ONLY with a raw JSON object with exactly these three keys:
      "bearCase", "asymmetricUpside", "catalyst".
      Each value must be 2-4 punchy, specific sentences grounded in the analyst notes.
    `;

    const geminiResponse = await googleAi.models.generateContent({
      model: "gemini-3.6-flash",
      contents: synthesisPrompt,
    });

    const rawText = geminiResponse.text || "";
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      throw new Error("Gemini response did not contain a valid JSON object.");
    }

    const parsedSynthesis = JSON.parse(jsonMatch[0]);

    return {
      rawPersonaOutputs: {
        pragmatist: pragmatistOutput,
        contrarian: contrarianOutput,
        specialist: specialistOutput,
      },
      synthesis: parsedSynthesis,
    };
  } catch (error) {
    console.error("API Evaluation Error:", error.message);
    throw error;
  }
}

module.exports = { evaluateIdea };
