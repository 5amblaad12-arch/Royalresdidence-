"use client";
import { useState } from "react";

/** Shows text with a Copy link, or (with `label`) a single copy button. */
export default function CopyText({ text, label, className }: { text: string; label?: string; className?: string }) {
  const [ok, setOk] = useState(false);
  const copy = () => { navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1500); }); };
  if (label) return <button type="button" className={className} onClick={copy}>{ok ? "Copied ✓" : label}</button>;
  return (
    <span className="row" style={{ gap: 8 }}>
      <span>{text}</span>
      <button type="button" className="link small" onClick={copy}>{ok ? "Copied ✓" : "Copy"}</button>
    </span>
  );
}
