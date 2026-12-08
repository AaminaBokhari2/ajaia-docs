import { describe, expect, it } from "vitest";
import { fileToDoc, markdownToDoc, textToDoc, titleFromFilename } from "../lib/import";

const buf = (s: string) => Buffer.from(s, "utf8");

describe("textToDoc", () => {
  it("keeps paragraphs and line breaks", () => {
    const doc = textToDoc("First line\nsecond line\n\nNew paragraph");
    expect(doc.content).toHaveLength(2);
    expect(doc.content[0].content?.map((n) => n.type)).toEqual(["text", "hardBreak", "text"]);
  });
  it("returns one empty paragraph for an empty file", () => {
    expect(textToDoc("").content).toEqual([{ type: "paragraph" }]);
  });
});

describe("markdownToDoc", () => {
  const doc = markdownToDoc("# Title\n\nHello **world** and *you*\n\n- one\n- two\n\n1. a\n2. b");
  it("maps headings", () => expect(doc.content[0]).toMatchObject({ type: "heading", attrs: { level: 1 } }));
  it("maps bold and italic marks", () => {
    const texts = doc.content[1].content!;
    expect(texts.find((n) => n.text === "world")?.marks).toEqual([{ type: "bold" }]);
    expect(texts.find((n) => n.text === "you")?.marks).toEqual([{ type: "italic" }]);
  });
  it("maps bullet and numbered lists", () => {
    expect(doc.content[2]).toMatchObject({ type: "bulletList" });
    expect(doc.content[2].content).toHaveLength(2);
    expect(doc.content[3]).toMatchObject({ type: "orderedList" });
  });
  it("clamps deep headings to level 3", () => {
    expect(markdownToDoc("###### Deep").content[0].attrs).toEqual({ level: 3 });
  });
  it("drops raw HTML so uploaded markup never reaches the editor", () => {
    const out = JSON.stringify(markdownToDoc("Hi\n\n<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>"));
    expect(out).not.toContain("script");
    expect(out).not.toContain("onerror");
  });
  it("decodes special characters", () => {
    expect(markdownToDoc("Fish & chips < 5").content[0].content?.map((n) => n.text).join("")).toBe("Fish & chips < 5");
  });
});

describe("fileToDoc validation", () => {
  it("uses the filename as the title", async () => {
    expect((await fileToDoc("Meeting notes.md", buf("# Hi"))).title).toBe("Meeting notes");
    expect(titleFromFilename("C:\\docs\\plan.final.txt")).toBe("plan.final");
  });
  it("rejects unsupported types", async () => {
    await expect(fileToDoc("photo.png", buf("x"))).rejects.toThrow(/Unsupported file type/);
    await expect(fileToDoc("noextension", buf("x"))).rejects.toThrow(/Unsupported file type/);
  });
  it("rejects files over 2 MB", async () => {
    await expect(fileToDoc("big.txt", Buffer.alloc(2 * 1024 * 1024 + 1, "a"))).rejects.toThrow(/2 MB/);
  });
  it("rejects binary data renamed to .txt", async () => {
    await expect(fileToDoc("fake.txt", Buffer.from([0x89, 0x00, 0x01]))).rejects.toThrow(/text file/);
  });
  it("rejects a .docx that is not a zip archive", async () => {
    await expect(fileToDoc("fake.docx", buf("not a docx"))).rejects.toThrow(/valid .docx/);
  });
});
