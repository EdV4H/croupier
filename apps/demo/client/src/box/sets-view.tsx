import { type CSSProperties, useMemo, useState } from "react";
import { type BoxIndex, type PartSet, countSet, expandSet } from "@edv4h/croupier-box";
import { KIND_COLOR, KIND_LABEL, facesOf, fitWidth, partLabel, pick, shuffle, tintOverrides } from "./box-helpers.js";
import { PartFace } from "./part-face.js";
import { badge, colors, toggle, ui } from "./styles.js";

const OWNER_COLORS = ["#E2574C", "#2D6CC4", "#2F9E5B", "#C9A227", "#8B5CF6", "#888888"];

interface SetsViewProps {
  box: BoxIndex;
  language: string;
  onSelectPart: (key: string) => void;
}

export function SetsView({ box, language, onSelectPart }: SetsViewProps) {
  if (box.box.sets.length === 0) {
    return <p style={{ color: colors.muted }}>This box has no sets.</p>;
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {box.box.sets.map((set) => (
        <SetCard key={set.key} box={box} set={set} language={language} onSelectPart={onSelectPart} />
      ))}
    </div>
  );
}

function SetCard({ box, set, language, onSelectPart }: { box: BoxIndex; set: PartSet; language: string; onSelectPart: (key: string) => void }) {
  const [ownerColor, setOwnerColor] = useState<string | null>(null);
  const tinted = new Set(set.settings?.tintWithOwnerColor ?? []);
  const overridesFor = (key: string) =>
    ownerColor && tinted.has(key) ? tintOverrides(box.templateOf(key), ownerColor) : undefined;

  const settings = Object.entries(set.settings ?? {}).filter(([, v]) => v !== undefined && v !== false);

  return (
    <section style={ui.panel}>
      <header style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.6rem", marginBottom: "0.8rem" }}>
        <span style={badge(KIND_COLOR[set.kind]!)}>{KIND_LABEL[set.kind]}</span>
        <h3 style={{ color: colors.strong, fontSize: "1.05rem" }}>{pick(set.names, language)}</h3>
        <code style={{ ...ui.mono, color: colors.faint, fontSize: "0.75rem" }}>{set.key}</code>
        <span style={{ color: colors.muted, fontSize: "0.8rem", marginLeft: "auto" }}>
          {countSet(set)} pieces · {set.entries.length} kinds
        </span>
      </header>

      {settings.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.8rem" }}>
          {settings.map(([k, v]) => (
            <span key={k} style={{ ...ui.mono, fontSize: "0.72rem", color: colors.muted, background: colors.panelDeep, borderRadius: 6, padding: "0.15rem 0.5rem" }}>
              {k}
              {v === true ? "" : `: ${Array.isArray(v) ? v.join(", ") : String(v)}`}
            </span>
          ))}
        </div>
      )}

      {tinted.size > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.8rem", flexWrap: "wrap" }}>
          <span style={{ color: colors.muted, fontSize: "0.8rem" }}>Owner color:</span>
          <button style={toggle(ownerColor === null)} onClick={() => setOwnerColor(null)}>
            none
          </button>
          {OWNER_COLORS.map((c) => (
            <button
              key={c}
              aria-label={`Owner color ${c}`}
              onClick={() => setOwnerColor(c)}
              style={{
                width: 26,
                height: 26,
                borderRadius: "50%",
                background: c,
                cursor: "pointer",
                border: ownerColor === c ? "3px solid #fff" : `2px solid ${colors.border}`,
              }}
            />
          ))}
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "flex-end" }}>
        {set.entries.map((entry, i) => {
          const face = facesOf(box, entry.part, language, overridesFor(entry.part))[0];
          return (
            <button key={`${entry.part}-${i}`} onClick={() => onSelectPart(entry.part)} style={styles.entry}>
              {face && <PartFace face={face} width={fitWidth(face, 110, 110)} />}
              <span style={{ color: colors.text, fontSize: "0.8rem", fontWeight: 600 }}>
                {partLabel(box, entry.part, language)} <span style={{ color: colors.accent }}>×{entry.quantity}</span>
              </span>
              {entry.attrs && (
                <span style={{ ...ui.mono, color: colors.faint, fontSize: "0.7rem" }}>
                  {Object.entries(entry.attrs)
                    .map(([k, v]) => `${k}=${v}`)
                    .join(" ")}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {set.kind === "deck" && <DeckPreview box={box} set={set} language={language} />}
    </section>
  );
}

/** expandSet で山札を作り、settings どおりに切り混ぜて裏向きに並べる。 */
function DeckPreview({ box, set, language }: { box: BoxIndex; set: PartSet; language: string }) {
  const [deck, setDeck] = useState<string[] | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const faceDown = set.settings?.faceDown ?? false;

  const build = () => {
    const keys = expandSet(set);
    setDeck(set.settings?.shuffle ? shuffle(keys) : keys);
    setRevealed(new Set());
  };

  const faces = useMemo(() => {
    const cache = new Map<string, ReturnType<typeof facesOf>>();
    for (const key of deck ?? []) if (!cache.has(key)) cache.set(key, facesOf(box, key, language));
    return cache;
  }, [box, deck, language]);

  const flip = (i: number) =>
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <div style={{ marginTop: "1rem", borderTop: `1px dashed ${colors.border}`, paddingTop: "0.9rem" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
        <button style={ui.button} onClick={build}>
          {deck ? "Rebuild deck" : "Build deck"}
        </button>
        <span style={{ color: colors.faint, fontSize: "0.78rem" }}>
          expandSet{set.settings?.shuffle ? " → shuffle" : ""}
          {faceDown ? " → face down (click a card to flip)" : ""}
        </span>
        {deck && faceDown && (
          <button style={{ ...ui.ghost, marginLeft: "auto" }} onClick={() => setRevealed(revealed.size === deck.length ? new Set() : new Set(deck.map((_, i) => i)))}>
            {revealed.size === deck.length ? "Hide all" : "Reveal all"}
          </button>
        )}
      </div>
      {deck && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.9rem" }}>
          {deck.map((key, i) => {
            const all = faces.get(key) ?? [];
            const front = all[0];
            const back = all.find((f) => f.name === "back");
            const showBack = faceDown && back && !revealed.has(i);
            const face = showBack ? back : front;
            if (!face) return null;
            return (
              <button
                key={i}
                onClick={() => flip(i)}
                title={showBack ? `#${i + 1} (face down)` : `#${i + 1} ${partLabel(box, key, language)}`}
                style={{ ...styles.card, transform: showBack ? "rotateY(0deg)" : "rotateY(360deg)" }}
              >
                <PartFace face={face} width={fitWidth(face, 84, 120)} />
                <span style={{ color: colors.faint, fontSize: "0.65rem" }}>#{i + 1}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const styles = {
  entry: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "0.35rem",
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 0,
  },
  card: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "0.2rem",
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: 0,
    transition: "transform 0.4s ease",
  },
} satisfies Record<string, CSSProperties>;
