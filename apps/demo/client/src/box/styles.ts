import type { CSSProperties } from "react";

export const colors = {
  bg: "#0f172a",
  panel: "#1e293b",
  panelDeep: "#152033",
  border: "#334155",
  text: "#e2e8f0",
  strong: "#f1f5f9",
  muted: "#94a3b8",
  faint: "#64748b",
  accent: "#6366f1",
  danger: "#f87171",
  ok: "#34d399",
};

export const ui = {
  panel: {
    background: colors.panel,
    border: `1px solid ${colors.border}`,
    borderRadius: 14,
    padding: "1rem 1.2rem",
  },
  button: {
    background: colors.accent,
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "0.45rem 0.9rem",
    cursor: "pointer",
    fontSize: "0.85rem",
    fontWeight: 600,
  },
  ghost: {
    background: "none",
    border: `1px solid ${colors.border}`,
    borderRadius: 8,
    color: colors.muted,
    padding: "0.4rem 0.8rem",
    cursor: "pointer",
    fontSize: "0.85rem",
  },
  sectionTitle: {
    fontSize: "0.75rem",
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: colors.faint,
    margin: "0 0 0.6rem",
    fontWeight: 700,
  },
  mono: { fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" },
} satisfies Record<string, CSSProperties>;

export function badge(color: string): CSSProperties {
  return {
    display: "inline-block",
    fontSize: "0.7rem",
    fontWeight: 700,
    color,
    border: `1px solid ${color}`,
    background: `${color}1f`,
    borderRadius: 999,
    padding: "0.1rem 0.55rem",
    whiteSpace: "nowrap",
  };
}

export function toggle(active: boolean): CSSProperties {
  return {
    ...ui.ghost,
    background: active ? colors.accent : "none",
    borderColor: active ? colors.accent : colors.border,
    color: active ? "#fff" : colors.muted,
  };
}
