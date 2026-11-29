import { describe, expect, it } from "vitest";
import { missionRoadBox, valuesCardBox } from "@edv4h/croupier-box/examples";
import { parseInline, parseRulebook } from "./rulebook.js";
import { placeholderAsset } from "./placeholder-assets.js";

describe("parseRulebook", () => {
  it("見出し・番号付きの列・行まるごとの埋め込みを分ける", () => {
    const page = valuesCardBox.pages.find((p) => p.slug === "how-to-play" && p.language === "ja")!;
    const blocks = parseRulebook(page.body);
    expect(blocks.map((b) => b.type)).toEqual(["heading", "list", "embed"]);
    const list = blocks[1] as Extract<(typeof blocks)[number], { type: "list" }>;
    expect(list.ordered).toBe(true);
    expect(list.items).toHaveLength(3);
    expect(blocks[2]).toMatchObject({ type: "embed", embed: { kind: "card", key: "challenge" } });
  });

  it("行の途中の埋め込みは文字と並べる", () => {
    const page = missionRoadBox.pages.find((p) => p.language === "ja")!;
    const list = parseRulebook(page.body)[1] as Extract<ReturnType<typeof parseRulebook>[number], { type: "list" }>;
    expect(list.items[1]).toEqual([
      { type: "text", text: "各自 " },
      { type: "embed", embed: expect.objectContaining({ kind: "set", key: "starter" }) },
      { type: "text", text: " を受け取る" },
    ]);
  });

  it("点の列と段落を切り替える", () => {
    const blocks = parseRulebook("- a\n- b\n本文\n続き\n\n1. x");
    expect(blocks).toEqual([
      { type: "list", ordered: false, items: [[{ type: "text", text: "a" }], [{ type: "text", text: "b" }]] },
      { type: "paragraph", lines: [[{ type: "text", text: "本文" }], [{ type: "text", text: "続き" }]] },
      { type: "list", ordered: true, items: [[{ type: "text", text: "x" }]] },
    ]);
  });

  it("埋め込みが無い行はそのまま", () => {
    expect(parseInline("ただの文")).toEqual([{ type: "text", text: "ただの文" }]);
  });
});

describe("placeholderAsset", () => {
  it("asset: を SVG の data: URI にし、URL はそのまま返す", () => {
    expect(placeholderAsset("asset:mr-storm")).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
    expect(placeholderAsset("https://example.com/a.png")).toBe("https://example.com/a.png");
  });
});
