import React from "react";
import styles from "../styles/Keycap.module.css";

interface KeycapProps {
  label?: string;
  children?: React.ReactNode;
}

const GLYPHS = new Set(["⌘", "⌥", "⇧"]);

const textOf = (node: React.ReactNode): string =>
  React.Children.toArray(node)
    .map((child) => (typeof child === "string" || typeof child === "number" ? String(child) : ""))
    .join("");

/** A key in a 1px box. Modifier glyphs use the system face, which draws them properly at 11px. */
export function Keycap({ label, children }: KeycapProps) {
  const text = label ?? textOf(children);
  const parts: React.ReactNode[] = [];
  let run = "";
  for (const ch of text) {
    if (GLYPHS.has(ch)) {
      if (run) parts.push(run);
      run = "";
      parts.push(
        <span key={parts.length} className={styles.glyph}>
          {ch}
        </span>,
      );
    } else {
      run += ch;
    }
  }
  if (run) parts.push(run);
  return <kbd className={styles.keycap}>{parts}</kbd>;
}

export default Keycap;
