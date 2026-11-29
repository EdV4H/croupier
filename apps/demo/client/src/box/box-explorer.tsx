import { type CSSProperties, useCallback, useEffect, useMemo, useState } from "react";
import { type BoxDocument, type PartKind, indexBox } from "@edv4h/croupier-box";
import { missionRoadBox, valuesCardBox } from "@edv4h/croupier-box/examples";
import { KIND_COLOR, KIND_LABEL, facesOf, fitWidth, partLabel, pick } from "./box-helpers.js";
import { JsonEditor } from "./json-editor.js";
import { PartDetail } from "./part-detail.js";
import { PartFace } from "./part-face.js";
import { RulebookView } from "./rulebook-view.js";
import { SetsView } from "./sets-view.js";
import { badge, colors, toggle, ui } from "./styles.js";

const EXAMPLES: { id: string; box: BoxDocument }[] = [
  { id: "mission-road", box: missionRoadBox },
  { id: "values-card", box: valuesCardBox },
];

type Tab = "parts" | "sets" | "rulebook" | "json";
const TABS: { id: Tab; label: string }[] = [
  { id: "parts", label: "Parts" },
  { id: "sets", label: "Sets" },
  { id: "rulebook", label: "Rulebook" },
  { id: "json", label: "JSON / validate" },
];

const KIND_ORDER: PartKind[] = ["board", "card", "piece", "token", "dice"];

/**
 * @edv4h/croupier-box と croupier-box-render の見本。
 * 箱(型・部品・束・説明書)を開き、部品の面を SVG で描き、束から山札を作り、JSON を検証する。
 */
export function BoxExplorer({ onBack }: { onBack: () => void }) {
  const [sourceId, setSourceId] = useState<string>(EXAMPLES[0]!.id);
  const [custom, setCustom] = useState<BoxDocument | null>(null);
  const doc = sourceId === "custom" && custom ? custom : (EXAMPLES.find((e) => e.id === sourceId) ?? EXAMPLES[0]!).box;
  const box = useMemo(() => indexBox(doc), [doc]);

  const [language, setLanguage] = useState(doc.manifest.languages[0]!);
  useEffect(() => {
    if (!doc.manifest.languages.includes(language)) setLanguage(doc.manifest.languages[0]!);
  }, [doc, language]);

  const [tab, setTab] = useState<Tab>("parts");
  const [selected, setSelected] = useState<string | null>(null);
  const closeDetail = useCallback(() => setSelected(null), []);

  const openCustom = (next: BoxDocument) => {
    setCustom(next);
    setSourceId("custom");
    setTab("parts");
  };

  const { manifest } = doc;

  return (
    <div style={{ minHeight: "100vh", background: colors.bg }}>
      <header style={styles.header}>
        <button style={ui.ghost} onClick={onBack}>
          &larr; Back
        </button>
        <strong style={{ color: colors.strong }}>📦 Box Explorer</strong>
        <span style={{ color: colors.faint, fontSize: "0.78rem" }}>@edv4h/croupier-box · croupier-box-render</span>
        <div style={{ display: "flex", gap: "0.4rem", marginLeft: "auto", flexWrap: "wrap" }}>
          {EXAMPLES.map((e) => (
            <button key={e.id} style={toggle(sourceId === e.id)} onClick={() => setSourceId(e.id)}>
              {pick(e.box.manifest.title, language)}
            </button>
          ))}
          {custom && (
            <button style={toggle(sourceId === "custom")} onClick={() => setSourceId("custom")}>
              ✎ {pick(custom.manifest.title, language)}
            </button>
          )}
        </div>
      </header>

      <main style={styles.main}>
        <section style={{ ...ui.panel, display: "flex", flexWrap: "wrap", gap: "1rem 2rem", alignItems: "center" }}>
          <div style={{ flex: "1 1 280px" }}>
            <h1 style={{ color: colors.strong, fontSize: "1.6rem", marginBottom: "0.3rem" }}>{pick(manifest.title, language)}</h1>
            {manifest.description && <p style={{ color: colors.muted, fontSize: "0.9rem" }}>{pick(manifest.description, language)}</p>}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "0.6rem" }}>
              {manifest.players && <Fact icon="👥" text={`${manifest.players.min}–${manifest.players.max}`} />}
              {manifest.minutes && <Fact icon="⏱" text={`${manifest.minutes} min`} />}
              {manifest.play && <Fact icon="🎮" text={manifest.play.gameId} />}
              <Fact icon="🧩" text={`${doc.templates.length} templates · ${doc.parts.length} parts · ${doc.sets.length} sets · ${doc.pages.length} pages`} />
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <span style={{ color: colors.faint, fontSize: "0.8rem" }}>Language</span>
            {manifest.languages.map((lang) => (
              <button key={lang} style={toggle(lang === language)} onClick={() => setLanguage(lang)}>
                {lang}
              </button>
            ))}
          </div>
        </section>

        <nav style={{ display: "flex", gap: "0.3rem", borderBottom: `1px solid ${colors.border}`, overflowX: "auto" }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                background: "none",
                border: "none",
                borderBottom: `2px solid ${tab === t.id ? colors.accent : "transparent"}`,
                color: tab === t.id ? colors.strong : colors.muted,
                padding: "0.6rem 0.9rem",
                cursor: "pointer",
                fontSize: "0.9rem",
                fontWeight: 600,
                whiteSpace: "nowrap",
              }}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {tab === "parts" && <PartsGrid box={box} language={language} onSelect={setSelected} />}
        {tab === "sets" && <SetsView box={box} language={language} onSelectPart={setSelected} />}
        {tab === "rulebook" && <RulebookView box={box} language={language} onSelectPart={setSelected} />}
        {tab === "json" && <JsonEditor source={doc} onOpen={openCustom} />}
      </main>

      {selected && <PartDetail box={box} partKey={selected} language={language} onClose={closeDetail} />}
    </div>
  );
}

function PartsGrid({ box, language, onSelect }: { box: ReturnType<typeof indexBox>; language: string; onSelect: (key: string) => void }) {
  const groups = KIND_ORDER.map((kind) => ({
    kind,
    parts: box.box.parts.filter((p) => box.template(p.template).kind === kind),
  })).filter((g) => g.parts.length > 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
      {groups.map(({ kind, parts }) => (
        <section key={kind}>
          <h2 style={ui.sectionTitle}>
            {KIND_LABEL[kind]} <span style={{ color: colors.border }}>· {parts.length}</span>
          </h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "flex-end" }}>
            {parts.map((part) => {
              const faces = facesOf(box, part.key, language);
              const front = faces[0];
              const max = kind === "board" ? 320 : kind === "card" ? 150 : 100;
              return (
                <button key={part.key} onClick={() => onSelect(part.key)} style={styles.tile}>
                  {front ? <PartFace face={front} width={fitWidth(front, max, 220)} /> : <span style={{ color: colors.faint }}>no face</span>}
                  <span style={{ color: colors.text, fontSize: "0.85rem", fontWeight: 600 }}>{partLabel(box, part.key, language)}</span>
                  <span style={{ display: "flex", gap: "0.3rem", alignItems: "center" }}>
                    <span style={badge(KIND_COLOR[kind]!)}>{faces.length} face{faces.length === 1 ? "" : "s"}</span>
                    <code style={{ ...ui.mono, fontSize: "0.68rem", color: colors.faint }}>{part.template}</code>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function Fact({ icon, text }: { icon: string; text: string }) {
  return (
    <span style={{ fontSize: "0.78rem", color: colors.text, background: colors.panelDeep, border: `1px solid ${colors.border}`, borderRadius: 999, padding: "0.15rem 0.6rem" }}>
      {icon} {text}
    </span>
  );
}

const styles = {
  header: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "0.8rem",
    padding: "0.8rem 1rem",
    borderBottom: `1px solid ${colors.panel}`,
    position: "sticky",
    top: 0,
    background: colors.bg,
    zIndex: 10,
  },
  main: {
    maxWidth: 1180,
    margin: "0 auto",
    padding: "1.2rem 1rem 3rem",
    display: "flex",
    flexDirection: "column",
    gap: "1.2rem",
  },
  tile: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "0.45rem",
    background: colors.panel,
    border: `1px solid ${colors.border}`,
    borderRadius: 12,
    padding: "0.9rem",
    cursor: "pointer",
  },
} satisfies Record<string, CSSProperties>;
