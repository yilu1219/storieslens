const STORY_STEPS = ["character", "setting", "firstProblem", "secondProblem", "solution"];
const AGE_BANDS = new Set(["5-6", "7-8", "9-12", "13-17", "18+"]);

function ageGuidance(value) {
  const band = AGE_BANDS.has(value) ? value : null;
  if (!band) return null;
  if (band === "5-6") return "Use familiar words and very short questions. Invite an adult to type exactly what the child says. A few spoken words count as an answer.";
  if (band === "7-8") return "Use clear, short questions at an early elementary level. Follow the child's ideas and ask for one concrete story detail at a time.";
  if (band === "9-12") return "Ask for cause, choice, and consequence in plain language; keep each question focused.";
  if (band === "13-17") return "Invite character motive, tension, and meaningful change without taking over the plot.";
  return "Address the creator as an adult while preserving their authorship and asking one focused question at a time.";
}

function normalizeArtworkStoryGuide(value) {
  if (!value || !Array.isArray(value.questions) || value.questions.length !== STORY_STEPS.length) return null;
  const observation = String(value.observation || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  const questions = value.questions.map((item) => String(item || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim());
  if (!observation || observation.length > 220 || questions.some((item) => item.length < 15 || item.length > 180 || !item.endsWith("?"))) return null;
  return { observation, questions };
}

function normalizeCoachTurn(value) {
  if (!value) return null;
  const question = String(value.question || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  const reflection = String(value.reflection || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  if (question.length < 15 || question.length > 180 || !question.endsWith("?") || reflection.length > 180) return null;
  return { question, reflection };
}

module.exports = { STORY_STEPS, ageGuidance, normalizeArtworkStoryGuide, normalizeCoachTurn };
