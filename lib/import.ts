import { marked, type Token, type Tokens } from "marked";

export class ImportError extends Error {}

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
export const SUPPORTED_EXTENSIONS: readonly string[] = [".txt", ".md", ".docx"];

type Mark = { type: "bold" | "italic" | "strike" | "code" };
type DocNode = { type: string; attrs?: Record<string, number>; content?: DocNode[]; text?: string; marks?: Mark[] };

// Safety by construction: we only ever emit the node types below, as plain text nodes.
// Raw HTML in an upload is dropped, so nothing from the file can reach the editor as markup.
const decode = (s: string) =>
  s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

const textNode = (text: string, marks: Mark[]): DocNode[] =>
  text ? [{ type: "text", text, ...(marks.length ? { marks } : {}) }] : [];

const para = (content: DocNode[]): DocNode => (content.length ? { type: "paragraph", content } : { type: "paragraph" });

function inline(tokens: Token[] | undefined, marks: Mark[] = []): DocNode[] {
  const out: DocNode[] = [];
  for (const t of tokens ?? []) {
    switch (t.type) {
      case "strong": out.push(...inline((t as Tokens.Strong).tokens, [...marks, { type: "bold" }])); break;
      case "em": out.push(...inline((t as Tokens.Em).tokens, [...marks, { type: "italic" }])); break;
      case "del": out.push(...inline((t as Tokens.Del).tokens, [...marks, { type: "strike" }])); break;
      case "link": out.push(...inline((t as Tokens.Link).tokens, marks)); break; // keep the text, drop the URL
      case "codespan": out.push(...textNode(decode((t as Tokens.Codespan).text), [...marks, { type: "code" }])); break;
      case "br": out.push({ type: "hardBreak" }); break;
      case "html": case "image": break;
      default: {
        const tok = t as Tokens.Text;
        if (tok.tokens?.length) out.push(...inline(tok.tokens, marks));
        else out.push(...textNode(decode(tok.text ?? ""), marks));
      }
    }
  }
  return out;
}

function blocks(tokens: Token[]): DocNode[] {
  const out: DocNode[] = [];
  for (const t of tokens) {
    switch (t.type) {
      case "heading": {
        const h = t as Tokens.Heading;
        out.push({ type: "heading", attrs: { level: Math.min(h.depth, 3) }, content: inline(h.tokens) });
        break;
      }
      case "paragraph": out.push(para(inline((t as Tokens.Paragraph).tokens))); break;
      case "text": out.push(para(inline((t as Tokens.Text).tokens ?? [t]))); break;
      case "list": {
        const l = t as Tokens.List;
        out.push({
          type: l.ordered ? "orderedList" : "bulletList",
          content: l.items.map((item) => {
            const content = blocks(item.tokens);
            return { type: "listItem", content: content.length ? content : [para([])] };
          }),
        });
        break;
      }
      case "code": out.push({ type: "codeBlock", content: textNode((t as Tokens.Code).text, []) }); break;
      case "blockquote": out.push({ type: "blockquote", content: blocks((t as Tokens.Blockquote).tokens) }); break;
      case "hr": out.push({ type: "horizontalRule" }); break;
      default: break; // space, raw html, etc. are ignored
    }
  }
  return out;
}

export function textToDoc(text: string) {
  const paragraphs = text.replace(/\r\n?/g, "\n").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const content = paragraphs.map((p) =>
    para(p.split("\n").flatMap((line, i) => (i ? [{ type: "hardBreak" }, ...textNode(line, [])] : textNode(line, []))))
  );
  return { type: "doc", content: content.length ? content : [para([])] };
}

export function markdownToDoc(markdown: string) {
  const content = blocks(marked.lexer(markdown));
  return { type: "doc", content: content.length ? content : [para([])] };
}

export function titleFromFilename(filename: string) {
  const base = filename.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  const title = (dot > 0 ? base.slice(0, dot) : base).trim().slice(0, 200);
  return title || "Imported document";
}

type MammothLike = { convertToMarkdown(input: { buffer: Buffer }): Promise<{ value: string }> };

export async function fileToDoc(filename: string, data: Buffer) {
  const dot = filename.lastIndexOf(".");
  const ext = dot >= 0 ? filename.slice(dot).toLowerCase() : "";
  if (!SUPPORTED_EXTENSIONS.includes(ext)) throw new ImportError("Unsupported file type. Upload a .txt, .md or .docx file.");
  if (data.length > MAX_UPLOAD_BYTES) throw new ImportError("This file is larger than the 2 MB limit.");

  let doc: { type: string; content: DocNode[] };
  if (ext === ".docx") {
    if (data[0] !== 0x50 || data[1] !== 0x4b) throw new ImportError("This doesn't look like a valid .docx file.");
    try {
      const mod = await import("mammoth");
      const mammoth = ((mod as { default?: unknown }).default ?? mod) as MammothLike;
      doc = markdownToDoc((await mammoth.convertToMarkdown({ buffer: data })).value);
    } catch {
      throw new ImportError("Couldn't read this .docx file. Try re-saving it from Word.");
    }
  } else {
    const text = data.toString("utf8").replace(/^\uFEFF/, "");
    if (text.includes("\u0000")) throw new ImportError(`This doesn't look like a text file. Check that it's a real ${ext} file.`);
    doc = ext === ".md" ? markdownToDoc(text) : textToDoc(text);
  }
  if (JSON.stringify(doc).length > 1_000_000) throw new ImportError("This file has too much content to import.");
  return { title: titleFromFilename(filename), doc };
}
