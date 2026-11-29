import { type CSSProperties, useEffect, useMemo, useState } from "react";
import type { BoxIndex, Field } from "@edv4h/croupier-box";
import { KIND_COLOR, KIND_LABEL, facesOf, fitWidth, partLabel, pick } from "./box-helpers.js";
import { PartFace } from "./part-face.js";
import { badge, colors, ui } from "./styles.js";

interface PartDetailProps {
  box: BoxIndex;
  partKey: string;
  language: string;
  onClose: () => void;
}

/** 部品 1 つの全部の面と、型・値・入っている束。 */
export function PartDetail({ box, partKey, language, onClose }: PartDetailProps) {
  const part = box.part(partKey);
  const template = box.templateOf(partKey);
  const faces = useMemo(() => facesOf(box, partKey, language), [box, partKey, language]);
  const [rolled, setRolled] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => setRolled(null), [partKey]);

  const roll = () => {
    // 何度か面を切り替えてから止める
    setRolling(true);
    let n = 0;
    const timer = setInterval(() => {
      setRolled(Math.floor(Math.random() * faces.length));
      if (++n >= 8) {
        clearInterval(timer);
        setRolling(false);
      }
    }, 70);
  };

  const inSets = box.box.sets.filter((s) => s.entries.some((e) => e.part === partKey));
  const faceW = (f: (typeof faces)[number]) => fitWidth(f, template.kind === "dice" ? 110 : 260, 300);

  return (
    <div style={styles.backdrop} onClick={onClose}>
      <div style={styles.dialog} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={partLabel(box, partKey, language)}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1rem" }}>
          <span style={badge(KIND_COLOR[template.kind]!)}>{KIND_LABEL[template.kind]}</span>
          <h2 style={{ color: colors.strong, fontSize: "1.25rem" }}>{partLabel(box, partKey, language)}</h2>
          <code style={{ ...ui.mono, color: colors.faint, fontSize: "0.8rem" }}>{partKey}</code>
          <button style={{ ...ui.ghost, marginLeft: "auto" }} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {template.kind === "dice" && (
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1rem" }}>
            <button style={ui.button} onClick={roll} disabled={rolling}>
              🎲 Roll
            </button>
            {rolled !== null && faces[rolled] && (
              <>
                <PartFace face={faces[rolled]!} width={90} />
                <span style={{ color: rolling ? colors.faint : colors.strong, fontWeight: 600 }}>
                  {rolling ? "…" : faces[rolled]!.name}
                </span>
              </>
            )}
          </div>
        )}

        <h3 style={ui.sectionTitle}>Faces ({faces.length})</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", marginBottom: "1.4rem" }}>
          {faces.map((face, i) => (
            <figure key={face.name} style={{ margin: 0, textAlign: "center" }}>
              <PartFace
                face={face}
                width={faceW(face)}
                style={rolled === i && !rolling ? { outline: `3px solid ${colors.accent}`, outlineOffset: 4, borderRadius: 8 } : undefined}
              />
              <figcaption style={{ color: colors.muted, fontSize: "0.75rem", marginTop: "0.4rem" }}>
                {face.name} · {face.layers.length} layers
              </figcaption>
            </figure>
          ))}
        </div>

        <div style={styles.columns}>
          <section>
            <h3 style={ui.sectionTitle}>Template · {template.key}</h3>
            <p style={styles.meta}>
              {template.size.w} × {template.size.h} · outline {template.outline?.shape ?? "rect"}
              {template.outline?.radius ? ` (r ${template.outline.radius})` : ""}
            </p>
            <table style={styles.table}>
              <tbody>
                {Object.entries(template.fields).map(([name, field]) => (
                  <tr key={name}>
                    <td style={{ ...styles.td, ...ui.mono, color: colors.strong }}>{name}</td>
                    <td style={styles.td}>{describeField(field)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section>
            <h3 style={ui.sectionTitle}>Values</h3>
            <table style={styles.table}>
              <tbody>
                {Object.entries(part.fields).map(([name, value]) => (
                  <tr key={name}>
                    <td style={{ ...styles.td, ...ui.mono, color: colors.strong }}>{name}</td>
                    <td style={styles.td}>
                      <Value value={value} />
                    </td>
                  </tr>
                ))}
                {Object.entries(part.i18n ?? {}).flatMap(([lang, values]) =>
                  Object.entries(values).map(([name, value]) => (
                    <tr key={`${lang}.${name}`} style={{ opacity: lang === language ? 1 : 0.55 }}>
                      <td style={{ ...styles.td, ...ui.mono, color: colors.strong }}>
                        {name} <span style={{ color: colors.faint }}>[{lang}]</span>
                      </td>
                      <td style={styles.td}>{value}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>

            {inSets.length > 0 && (
              <>
                <h3 style={{ ...ui.sectionTitle, marginTop: "1rem" }}>In sets</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
                  {inSets.map((s) => (
                    <span key={s.key} style={badge(KIND_COLOR[s.kind]!)}>
                      {pick(s.names, language)} ×{s.entries.filter((e) => e.part === partKey).reduce((n, e) => n + e.quantity, 0)}
                    </span>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Value({ value }: { value: unknown }) {
  if (Array.isArray(value)) {
    return (
      <ol style={{ margin: 0, paddingLeft: "1.2rem" }}>
        {value.map((item, i) => (
          <li key={i} style={{ ...ui.mono, fontSize: "0.75rem" }}>
            {JSON.stringify(item)}
          </li>
        ))}
      </ol>
    );
  }
  if (typeof value === "string" && /^#[0-9a-fA-F]{6,8}$/.test(value)) {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
        <span style={{ width: 14, height: 14, borderRadius: 4, background: value, border: `1px solid ${colors.border}` }} />
        <span style={ui.mono}>{value}</span>
      </span>
    );
  }
  return <span style={ui.mono}>{String(value)}</span>;
}

function describeField(field: Field): string {
  const flags = [field.optional && "optional", field.type === "text" && field.i18n && "i18n"].filter(Boolean);
  let detail = "";
  if (field.type === "enum") detail = ` (${field.values.join(" | ")})`;
  if (field.type === "number") {
    const range = [field.min, field.max].map((v) => v ?? "").join("…");
    detail = range !== "…" ? ` ${range}` : "";
  }
  if (field.type === "list") detail = ` of {${Object.keys(field.item).join(", ")}}`;
  return `${field.type}${detail}${flags.length ? ` · ${flags.join(", ")}` : ""}`;
}

const styles = {
  backdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(2, 6, 23, 0.75)",
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "center",
    padding: "3rem 1rem",
    overflowY: "auto",
    zIndex: 50,
  },
  dialog: {
    ...ui.panel,
    width: "min(920px, 100%)",
    padding: "1.4rem",
  },
  columns: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: "1.4rem",
  },
  meta: { color: colors.muted, fontSize: "0.8rem", marginBottom: "0.5rem" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: "0.8rem" },
  td: {
    borderTop: `1px solid ${colors.border}`,
    padding: "0.35rem 0.4rem",
    verticalAlign: "top",
    color: colors.text,
    wordBreak: "break-word",
  },
} satisfies Record<string, CSSProperties>;
