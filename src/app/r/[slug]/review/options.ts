// Choices shown on the review page. `prompt` is the wording given to the AI.
export const LIKED = [
  { key: "taste", emoji: "😋", label: "Tasty food", prompt: "the food tasted great" },
  { key: "fresh", emoji: "🥬", label: "Fresh & hot", prompt: "the food was fresh and served hot" },
  { key: "service", emoji: "🛎️", label: "Great service", prompt: "the service was good" },
  { key: "fast", emoji: "⚡", label: "Quick service", prompt: "the food came quickly" },
  { key: "staff", emoji: "😊", label: "Friendly staff", prompt: "the staff were friendly and polite" },
  { key: "ambience", emoji: "🪑", label: "Nice ambience", prompt: "the place had a nice atmosphere" },
  { key: "clean", emoji: "✨", label: "Clean place", prompt: "the place was clean" },
  { key: "value", emoji: "💸", label: "Value for money", prompt: "good value for the price" },
  { key: "portion", emoji: "🍽️", label: "Good portions", prompt: "the portions were generous" },
  { key: "family", emoji: "👨‍👩‍👧", label: "Good for family", prompt: "it is a comfortable place for family" },
] as const;

export const IMPROVE = [
  { key: "taste", emoji: "🧂", label: "Taste", prompt: "the taste could have been better" },
  { key: "slow", emoji: "🐢", label: "Slow service", prompt: "the service was slow" },
  { key: "wait", emoji: "⏳", label: "Long wait", prompt: "the wait for the food was long" },
  { key: "staff", emoji: "🙁", label: "Staff behaviour", prompt: "the staff could have been more attentive" },
  { key: "clean", emoji: "🧼", label: "Cleanliness", prompt: "cleanliness needs attention" },
  { key: "price", emoji: "💰", label: "Pricey", prompt: "it felt a bit expensive for what it was" },
  { key: "portion", emoji: "🥄", label: "Small portions", prompt: "the portions were small" },
  { key: "cold", emoji: "🥶", label: "Food not hot", prompt: "the food was not hot enough" },
] as const;

export const LANGS = [
  { key: "english", label: "English" },
  { key: "hinglish", label: "Hinglish" },
  { key: "hindi", label: "हिन्दी" },
  { key: "marathi", label: "मराठी" },
] as const;

export const RATING_TEXT = ["", "Not good", "Could be better", "It was okay", "Really good", "Loved it!"];
export const RATING_EMOJI = ["", "😞", "😕", "🙂", "😄", "🤩"];
