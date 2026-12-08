// Each person gets a stable colour, used on their avatar and the edge of their documents.
const TONES = [
  { bg: "#F5B83D", fg: "#3A2800" },
  { bg: "#2EC4B6", fg: "#06312D" },
  { bg: "#B388FF", fg: "#2A1458" },
  { bg: "#FF7A9C", fg: "#4A0F20" },
];

export const toneFor = (name: string) => TONES[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % TONES.length];
