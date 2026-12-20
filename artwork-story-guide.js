const STORY_STEPS = ["character", "setting", "event", "turn", "ending"];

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

module.exports = { STORY_STEPS, normalizeArtworkStoryGuide, normalizeCoachTurn };
