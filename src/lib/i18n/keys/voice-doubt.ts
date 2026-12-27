// English strings for the "voice-doubt" module.
// Auto-translated into all locales by scripts/generate-translations.ts.
// Add every user-visible string of the module here (prefix: "voice-doubt.").
export const keys: Record<string, string> = {
  "nav.voiceDoubt": "Voice Doubt",
  "module.voice-doubt.title": "Voice Doubt Solver",
  "module.voice-doubt.desc": "Speak your doubt in Marathi, Hindi or any language — the AI listens, transcribes and explains the chemistry back to you.",

  // Recorder
  "vd.prompt": "Tap the mic and ask your chemistry doubt in {language} — up to 60 seconds.",
  "vd.mic.aria": "Start or stop recording your chemistry doubt",
  "vd.countdown": "{seconds}s left",
  "vd.status.idle": "Tap the mic to ask your doubt",
  "vd.status.requesting": "Requesting microphone access…",
  "vd.status.recording": "Listening — tap the square to stop",
  "vd.status.transcribing": "Transcribing your doubt…",
  "vd.status.thinking": "Thinking about your chemistry…",
  "vd.status.done": "Here is your answer",
  "vd.status.error": "Something went wrong",

  // Text fallback
  "vd.typeInstead": "Type instead",
  "vd.typeFallback.title": "Microphone unavailable",
  "vd.typeFallback.desc": "No worries — type your doubt below and the AI tutor will still answer.",
  "vd.typeFallback.placeholder": "e.g. Why does ice float on water?",
  "vd.typeFallback.send": "Send typed doubt",

  // Result
  "vd.transcript.label": "You asked",
  "vd.answer.label": "ChemQuest answer",

  // Errors
  "vd.err.permission": "Microphone access was denied. Allow it in your browser settings, or type your doubt instead.",
  "vd.err.unsupported": "This browser can't record audio. Please type your doubt instead.",
  "vd.err.transcription": "We couldn't hear a clear doubt. Try again closer to the mic, or type it instead.",
  "vd.err.rateLimited": "Too many doubts in a short time. Please wait a few minutes and try again.",
  "vd.err.invalid": "That request couldn't be processed. Please try again.",
  "vd.err.network": "Network or server trouble. Please check your connection and try again.",
  "vd.retry": "Try again",

  // Recent doubts
  "vd.recent.title": "Recent doubts",
  "vd.recent.empty": "Your last 3 solved doubts will appear here.",
  "vd.recent.expand": "Show answer",
  "vd.recent.collapse": "Hide answer",

  // Gamification
  "vd.xp.toast": "+10 XP — first voice doubt solved today!",
};
