const ADJECTIVES = [
  "Bright", "Steady", "Curious", "Diligent", "Swift", "Focused", "Brave", "Keen",
  "Patient", "Bold", "Sharp", "Eager", "Calm", "Clever", "Determined", "Noble",
];

function hash(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

/** Friendly stand-in for users who never set a name: stable per user, no digits. */
export function anonName(id: string) {
  return `${ADJECTIVES[hash(id) % ADJECTIVES.length]} Aspirant`;
}

/** Use the real display name when there is one, otherwise a stable nickname. */
export function shownName(id: string, displayName: string) {
  return displayName === "Aspirant" ? anonName(id) : displayName;
}

const TINTS = [
  "bg-secondary/15 text-secondary-fg",
  "bg-flag/20 text-flag-fg",
  "bg-correct/15 text-correct-fg",
  "bg-wrong/10 text-wrong-fg",
];

/** Stable avatar tint per user so rows are visually distinct. */
export function avatarTint(id: string) {
  return TINTS[hash(id) % TINTS.length];
}
