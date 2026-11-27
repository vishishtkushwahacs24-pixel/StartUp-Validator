document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("validatorForm");
  const submitBtn = document.getElementById("submitBtn");
  const errorBox = document.getElementById("errorBox");
  const panels = document.getElementById("panels");
  const briefingWrap = document.getElementById("briefingWrap");

  const textPragmatist = document.getElementById("text-pragmatist");
  const textContrarian = document.getElementById("text-contrarian");
  const textSpecialist = document.getElementById("text-specialist");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const title = document.getElementById("title").value.trim();
    const targetAudience = document
      .getElementById("targetAudience")
      .value.trim();
    const description = document.getElementById("description").value.trim();

    errorBox.style.display = "none";
    briefingWrap.style.display = "none";
    submitBtn.disabled = true;
    submitBtn.textContent = "Analyzing...";

    // Show panel skeletons
    panels.style.display = "grid";
    setSkeleton(textPragmatist, "Evaluating execution risk");
    setSkeleton(textContrarian, "Identifying potential failure points");
    setSkeleton(textSpecialist, "Analyzing industry context");

    try {
      const response = await fetch("/api/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, targetAudience, description }),
      });

      const result = await response.json();

      if (result.success) {
        // Populate individual agent panels
        renderPanelText(
          textPragmatist,
          result.data.rawPersonaOutputs.pragmatist,
        );
        renderPanelText(
          textContrarian,
          result.data.rawPersonaOutputs.contrarian,
        );
        renderPanelText(
          textSpecialist,
          result.data.rawPersonaOutputs.specialist,
        );

        // Populate bottom briefing card
        document.getElementById("ideaLine").textContent =
          `${title} — ${description}`;
        document.getElementById("out-bear").textContent =
          result.data.synthesis.bearCase;
        document.getElementById("out-upside").textContent =
          result.data.synthesis.asymmetricUpside;
        document.getElementById("out-catalyst").textContent =
          result.data.synthesis.catalyst;

        briefingWrap.style.display = "block";
        briefingWrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } else {
        showError(result.error);
      }
    } catch (err) {
      console.error(err);
      showError("Failed to connect to backend server.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Validate Idea";
    }
  });

  function setSkeleton(elem, text) {
    elem.className = "body-text skeleton";
    elem.textContent = text;
  }

  function renderPanelText(elem, text) {
    elem.className = "body-text";
    elem.textContent = text;
  }

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.style.display = "block";
  }
});
