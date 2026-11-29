import { Fragment, useEffect, useMemo, useState } from "react";
import type { BoxIndex, Embed } from "@edv4h/croupier-box";
import { facesOf, fitWidth, partLabel, pick } from "./box-helpers.js";
import { PartFace } from "./part-face.js";
import { type Inline, parseRulebook } from "./rulebook.js";
import { colors, toggle, ui } from "./styles.js";

interface RulebookViewProps {
  box: BoxIndex;
  language: string;
  onSelectPart: (key: string) => void;
}

/** 説明書のページ。::part / ::card / ::set の埋め込みを部品の絵にして描く。 */
export function RulebookView({ box, language, onSelectPart }: RulebookViewProps) {
  const slugs = useMemo(() => [...new Set(box.box.pages.map((p) => p.slug))], [box]);
  const [slug, setSlug] = useState(slugs[0]);
  useEffect(() => setSlug(slugs[0]), [slugs]);

  if (slugs.length === 0) return <p style={{ color: colors.muted }}>This box has no rulebook pages.</p>;

  const pages = box.box.pages.filter((p) => p.slug === slug);
  const page = pages.find((p) => p.language === language) ?? pages[0];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1rem" }}>
      {slugs.length > 1 && (
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
          {slugs.map((s) => {
            const title = box.box.pages.find((p) => p.slug === s && p.language === language)?.title ?? s;
            return (
              <button key={s} style={toggle(s === slug)} onClick={() => setSlug(s)}>
                {title}
              </button>
            );
          })}
        </div>
      )}
      {page && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1rem" }}>
          <article style={{ ...ui.panel, lineHeight: 1.7 }}>
            {page.language !== language && (
              <p style={{ color: colors.faint, fontSize: "0.75rem" }}>No “{language}” page; showing {page.language}.</p>
            )}
            <Page body={page.body} box={box} language={language} onSelectPart={onSelectPart} />
          </article>
          <aside style={{ ...ui.panel, background: colors.panelDeep }}>
            <h3 style={ui.sectionTitle}>Markdown source</h3>
            <pre style={{ ...ui.mono, fontSize: "0.78rem", color: colors.muted, whiteSpace: "pre-wrap", margin: 0 }}>{page.body}</pre>
          </aside>
        </div>
      )}
    </div>
  );
}

function Page({ body, box, language, onSelectPart }: { body: string; box: BoxIndex; language: string; onSelectPart: (key: string) => void }) {
  const blocks = useMemo(() => parseRulebook(body), [body]);
  const inline = (items: Inline[]) =>
    items.map((item, i) =>
      item.type === "text" ? (
        <Fragment key={i}>{item.text}</Fragment>
      ) : (
        <EmbedView key={i} embed={item.embed} box={box} language={language} onSelectPart={onSelectPart} inline />
      ),
    );

  return (
    <>
      {blocks.map((block, i) => {
        switch (block.type) {
          case "heading": {
            const size = ["1.5rem", "1.2rem", "1.05rem"][block.level - 1] ?? "1rem";
            return (
              <h2 key={i} style={{ color: colors.strong, fontSize: size, margin: "0.2rem 0 0.6rem" }}>
                {inline(block.inlines)}
              </h2>
            );
          }
          case "list": {
            const List = block.ordered ? "ol" : "ul";
            return (
              <List key={i} style={{ paddingLeft: "1.4rem", margin: "0 0 0.8rem", color: colors.text }}>
                {block.items.map((item, j) => (
                  <li key={j} style={{ marginBottom: "0.35rem" }}>
                    {inline(item)}
                  </li>
                ))}
              </List>
            );
          }
          case "paragraph":
            return (
              <p key={i} style={{ color: colors.text, margin: "0 0 0.8rem" }}>
                {block.lines.map((line, j) => (
                  <Fragment key={j}>
                    {j > 0 && <br />}
                    {inline(line)}
                  </Fragment>
                ))}
              </p>
            );
          case "embed":
            return (
              <div key={i} style={{ margin: "0.6rem 0 1rem" }}>
                <EmbedView embed={block.embed} box={box} language={language} onSelectPart={onSelectPart} />
              </div>
            );
        }
      })}
    </>
  );
}

function EmbedView({
  embed,
  box,
  language,
  onSelectPart,
  inline = false,
}: {
  embed: Embed;
  box: BoxIndex;
  language: string;
  onSelectPart: (key: string) => void;
  inline?: boolean;
}) {
  try {
    if (embed.kind === "set") {
      const set = box.set(embed.key);
      return (
        <span style={{ ...chip, flexDirection: inline ? "row" : "column", alignItems: inline ? "center" : "flex-start" }}>
          <span style={{ fontSize: "0.75rem", color: colors.muted, fontWeight: 600 }}>📦 {pick(set.names, language)}</span>
          <span style={{ display: "inline-flex", flexWrap: "wrap", gap: "0.3rem", alignItems: "flex-end" }}>
            {set.entries.map((e, i) => {
              const face = facesOf(box, e.part, language)[0];
              return (
                <button key={i} style={plain} onClick={() => onSelectPart(e.part)} title={partLabel(box, e.part, language)}>
                  {face && <PartFace face={face} width={fitWidth(face, inline ? 34 : 80, inline ? 34 : 110)} />}
                  <span style={{ fontSize: "0.7rem", color: colors.accent, fontWeight: 700 }}>×{e.quantity}</span>
                </button>
              );
            })}
          </span>
        </span>
      );
    }
    const face = facesOf(box, embed.key, language)[0];
    if (!face) throw new Error("no face");
    const big = embed.kind === "card" ? 150 : 90;
    return (
      <button style={{ ...plain, ...chip, flexDirection: inline ? "row" : "column", verticalAlign: "middle", color: colors.text }} onClick={() => onSelectPart(embed.key)}>
        <PartFace face={face} width={fitWidth(face, inline ? 30 : big, inline ? 30 : big * 1.5)} />
        <span style={{ fontSize: "0.75rem", color: colors.text, fontWeight: 600 }}>{partLabel(box, embed.key, language)}</span>
      </button>
    );
  } catch {
    return <code style={{ ...ui.mono, color: colors.danger }}>{embed.raw}</code>;
  }
}

const chip = {
  display: "inline-flex",
  alignItems: "center",
  gap: "0.4rem",
  background: colors.panelDeep,
  border: `1px solid ${colors.border}`,
  borderRadius: 10,
  padding: "0.2rem 0.5rem",
  margin: "0 0.2rem",
} as const;

const plain = { background: "none", border: "none", cursor: "pointer", padding: 0, display: "inline-flex", flexDirection: "column", alignItems: "center", gap: "0.1rem" } as const;
