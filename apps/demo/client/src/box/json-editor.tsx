import { useEffect, useMemo, useState } from "react";
import { type BoxDocument, type BoxValidationResult, validateBox } from "@edv4h/croupier-box";
import { colors, ui } from "./styles.js";

interface JsonEditorProps {
  /** いま開いている箱。編集の始まりと「元に戻す」に使う。 */
  source: BoxDocument;
  onOpen: (box: BoxDocument) => void;
}

type Check = { kind: "json"; message: string } | { kind: "box"; result: BoxValidationResult };

/** 見本の壊し方。validateBox が何を見つけるかを試す。 */
const BREAKERS: { label: string; apply: (box: BoxDocument) => void }[] = [
  {
    label: "Unknown template",
    apply: (box) => {
      if (box.parts[0]) box.parts[0].template = "no-such-template";
    },
  },
  {
    label: "Set → missing part",
    apply: (box) => {
      box.sets[0]?.entries.push({ part: "ghost-part", quantity: 2 });
    },
  },
  {
    label: "Bad color",
    apply: (box) => {
      const part = box.parts.find((p) => Object.values(p.fields).some((v) => typeof v === "string" && v.startsWith("#")));
      const name = part && Object.keys(part.fields).find((k) => String(part.fields[k]).startsWith("#"));
      if (part && name) part.fields[name] = "red";
    },
  },
  {
    label: "Missing translation",
    apply: (box) => {
      const part = box.parts.find((p) => p.i18n && Object.keys(p.i18n).length > 1);
      const lang = part && Object.keys(part.i18n!).at(-1);
      if (part && lang) delete part.i18n![lang];
    },
  },
  {
    label: "Rulebook → missing part",
    apply: (box) => {
      if (box.pages[0]) box.pages[0].body += "\n::part[nowhere]\n";
    },
  },
];

export function JsonEditor({ source, onOpen }: JsonEditorProps) {
  const initial = useMemo(() => JSON.stringify(source, null, 2), [source]);
  const [text, setText] = useState(initial);
  const [check, setCheck] = useState<Check | null>(null);

  useEffect(() => setText(initial), [initial]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        setCheck({ kind: "box", result: validateBox(JSON.parse(text)) });
      } catch (e) {
        setCheck({ kind: "json", message: e instanceof Error ? e.message : String(e) });
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [text]);

  const breakIt = (apply: (box: BoxDocument) => void) => {
    try {
      const box = JSON.parse(text) as BoxDocument;
      apply(box);
      setText(JSON.stringify(box, null, 2));
    } catch {
      // JSON が壊れているときは何もしない
    }
  };

  const valid = check?.kind === "box" && check.result.ok ? check.result.box : null;
  const issues = check?.kind === "box" && !check.result.ok ? check.result.issues : [];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1rem" }}>
      <section style={{ ...ui.panel, display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
          <h3 style={{ ...ui.sectionTitle, margin: 0 }}>Box JSON</h3>
          <button style={{ ...ui.ghost, marginLeft: "auto" }} onClick={() => setText(initial)} disabled={text === initial}>
            Reset
          </button>
          <button style={{ ...ui.button, opacity: valid ? 1 : 0.4 }} disabled={!valid} onClick={() => valid && onOpen(valid)}>
            Open this box
          </button>
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          style={{
            ...ui.mono,
            minHeight: 460,
            resize: "vertical",
            background: colors.bg,
            color: colors.text,
            border: `1px solid ${valid ? colors.border : colors.danger}`,
            borderRadius: 8,
            padding: "0.8rem",
            fontSize: "0.78rem",
            lineHeight: 1.5,
          }}
        />
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div style={ui.panel}>
          <h3 style={{ ...ui.sectionTitle, ...ui.mono, textTransform: "none" }}>validateBox()</h3>
          {!check && <p style={{ color: colors.muted }}>Checking…</p>}
          {check?.kind === "json" && <p style={{ color: colors.danger, fontSize: "0.85rem" }}>JSON parse error: {check.message}</p>}
          {valid && (
            <p style={{ color: colors.ok, fontSize: "0.9rem", fontWeight: 600 }}>
              ✓ Valid — {valid.templates.length} templates, {valid.parts.length} parts, {valid.sets.length} sets, {valid.pages.length} pages
            </p>
          )}
          {issues.length > 0 && (
            <>
              <p style={{ color: colors.danger, fontSize: "0.9rem", fontWeight: 600, marginBottom: "0.5rem" }}>
                ✗ {issues.length} issue{issues.length > 1 ? "s" : ""}
              </p>
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                {issues.map((issue, i) => (
                  <li key={i} style={{ fontSize: "0.8rem", background: colors.panelDeep, borderRadius: 6, padding: "0.4rem 0.6rem" }}>
                    <code style={{ ...ui.mono, color: colors.strong }}>{issue.path || "(root)"}</code>
                    <div style={{ color: colors.muted }}>{issue.message}</div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div style={ui.panel}>
          <h3 style={ui.sectionTitle}>Try breaking it</h3>
          <p style={{ color: colors.muted, fontSize: "0.8rem", marginBottom: "0.6rem" }}>
            Each button edits the JSON on the left so you can see what the checker reports.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            {BREAKERS.map((b) => (
              <button key={b.label} style={ui.ghost} onClick={() => breakIt(b.apply)}>
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
