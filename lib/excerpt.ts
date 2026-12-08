type Node = { text?: string; content?: Node[] };
const walk = (n: Node): string => n.text ?? (n.content ?? []).map(walk).join(" ");

// Plain-text preview of a Tiptap document, for the dashboard sheets.
export function excerpt(json: string, max = 200) {
  try {
    const text = walk(JSON.parse(json)).replace(/\s+/g, " ").trim();
    return text.length > max ? text.slice(0, max).trimEnd() + "…" : text;
  } catch {
    return "";
  }
}
