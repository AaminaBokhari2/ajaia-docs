import { toneFor } from "@/lib/people";

export default function Avatar({ name, size = 32, ring = "ring-canvas" }: { name: string; size?: number; ring?: string }) {
  const tone = toneFor(name);
  return (
    <span
      title={name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ring-2 ${ring}`}
      style={{ width: size, height: size, background: tone.bg, color: tone.fg, fontSize: size * 0.42 }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
