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

/**
 * Safely cleans backticks/markdown formatting and converts raw string to JSON
 */
function parseJsonResponse(rawText) {
  if (!rawText) {
    throw new Error("Gemini response was empty.");
  }

  // 1. Remove markdown backticks (```json ... ```)
  let cleaned = rawText
    .replace(/```json/gi, "")
    .replace(/```/gi, "")
    .trim();

  // 2. Extract strictly  JSON string
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace !== -1) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }

  // 3. Parse clean string into JSON
  return JSON.parse(cleaned);
}

// Gives up after a few seconds instead of waiting for a busy server
function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Timed out")), ms),
    ),
  ]);
}

// Tries the newest model first, then an older one if it is busy
async function callGemini(prompt) {
  const models = ["gemini-3.8-flash", "gemini-3.7-flash"];
  for (const model of models) {
    try {
      return await googleAi.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          thinkingConfig: { thinkingLevel: "low" },
        },
      });
    } catch (err) {
      console.error(`[Gemini ${model} failed]:`, err.message);
    }
  }
  throw new Error("Gemini is busy right now. Please try again.");
}

async function evaluateIdea({ title, description, targetAudience }) {
  const startTime = Date.now();
  const ideaContext = `Startup Title: ${title}\nDescription: ${description}\nTarget Audience:${targetAudience || "General"}`;

  try {
    const [pragmatistRes, contrarianRes, specialistRes] = await Promise.all([
      groq.chat.completions.create({
        model: "openai/gpt-oss-20b",
        reasoning_effort: "low",
        messages: [
          { role: "system", content: AGENT_PROMPTS.pragmatist },
          { role: "user", content: ideaContext },
        ],
      }),
      groq.chat.completions.create({
        model: "openai/gpt-oss-20b",
        reasoning_effort: "low",
        messages: [
          { role: "system", content: AGENT_PROMPTS.contrarian },
          { role: "user", content: ideaContext },
        ],
      }),
      groq.chat.completions.create({
        model: "openai/gpt-oss-20b",
        reasoning_effort: "low",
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
    console.log(
      `[Timing]: Groq finished at ${(Date.now() - startTime) / 1000}s`,
    );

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

    let rawText;
    try {
      const geminiResponse = await withTimeout(
        callGemini(synthesisPrompt),
        8000,
      );
      rawText = geminiResponse.text || "";
    } catch (geminiError) {
      // Gemini is busy, so Groq writes the final briefing instead
      console.log("[Fallback]: Gemini busy, using Groq for the final briefing");
      const fallbackRes = await groq.chat.completions.create({
        model: "openai/gpt-oss-20b",
        reasoning_effort: "low",
        messages: [{ role: "user", content: synthesisPrompt }],
      });
      rawText = fallbackRes.choices[0]?.message?.content || "";
    }
    const parsed = parseJsonResponse(rawText);

    // Groq sometimes returns a list of sentences; MongoDB needs one string
    const toText = (value) =>
      Array.isArray(value) ? value.join(" ") : String(value ?? "");

    const parsedSynthesis = {
      bearCase: toText(parsed.bearCase),
      asymmetricUpside: toText(parsed.asymmetricUpside),
      catalyst: toText(parsed.catalyst),
    };

    console.log(`[Timing]: total ${(Date.now() - startTime) / 1000}s`); // for dk sir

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
