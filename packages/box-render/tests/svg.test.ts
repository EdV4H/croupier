import { type ResolvedText, indexBox, resolveFace, resolveFaces } from "@edv4h/croupier-box";
import { missionRoadBox, valuesCardBox } from "@edv4h/croupier-box/examples";
import { describe, expect, it } from "vitest";
import { estimateTextWidth, layoutText, renderFaceSvg, renderPartSvg, textGeometry } from "../src/index.js";

const vc = indexBox(valuesCardBox);
const mr = indexBox(missionRoadBox);
const assets = (src: string) => src.replace(/^asset:/, "https://assets.example.com/");

describe("renderFaceSvg", () => {
  it("Values Card の表は背景の絵に枠と名前を重ねる(角は丸めない)", () => {
    const svg = renderPartSvg(vc.templateOf("challenge"), vc.part("challenge"), "front", { language: "ja" }, {
      resolveAsset: assets,
      idPrefix: "t",
    })!;
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    expect(svg).toContain('viewBox="0 0 168 244"');
    expect(svg).toContain('aria-label="挑戦"');
    expect(svg).toMatch(/<clipPath id="t-[0-9a-z]+"><rect width="168" height="244" rx="0"\/><\/clipPath>/);
    expect(svg).toContain('href="https://assets.example.com/vc-challenge"');
    expect(svg).toContain('preserveAspectRatio="xMidYMid slice"');
    expect(svg).toContain(">Challenge 挑戦</tspan>");
    expect(svg).toContain(">Challenge</tspan>");
    // 右下のラベルは箱の中心で逆さにする
    expect(svg).toContain('<g transform="rotate(180 90.81 227.86)">');
    expect(svg).toContain('letter-spacing="2"');
  });

  it("出力の幅を変えても縦横比を保つ", () => {
    const face = resolveFace(vc.templateOf("challenge"), vc.part("challenge"), "back", { language: "ja" })!;
    expect(renderFaceSvg(face, { width: 84 })).toContain('width="84" height="122"');
  });

  it("丸・六角のトークンは外形で切る", () => {
    const trust = resolveFace(mr.templateOf("trust"), mr.part("trust"), "front", { language: "ja" })!;
    expect(renderFaceSvg(trust)).toContain('<ellipse cx="50" cy="50" rx="50" ry="50"/>');
    const star = resolveFace(mr.templateOf("achievement"), mr.part("achievement"), "front", { language: "ja" })!;
    expect(renderFaceSvg(star)).toContain('<polygon points="0,50 27.5,0 82.5,0 110,50 82.5,100 27.5,100"/>');
  });

  it("サイコロは 6 面ぶん描ける", () => {
    const faces = resolveFaces(mr.templateOf("action-dice"), mr.part("action-dice"), { language: "ja" });
    const svgs = faces.map((f) => renderFaceSvg(f));
    expect(svgs).toHaveLength(6);
    expect(svgs[3]).toContain(">話す</tspan>");
    expect(svgs[3]).toContain('text-anchor="middle"');
  });

  it("文字は書体の役割名を font-family にし、特殊文字を逃がす", () => {
    const card = structuredClone(mr.part("event-storm"));
    card.i18n!.ja!.name = "<嵐> & \"夜\"";
    const svg = renderPartSvg(mr.templateOf("event-storm"), card, "front", { language: "ja" }, {
      fonts: { heading: "Zen Kaku Gothic New" },
    })!;
    expect(svg).toContain("&lt;嵐&gt; &amp; \"夜\"");
    expect(svg).not.toContain("<嵐>");
  });

  it("持ち主の色で塗ったコマ", () => {
    const svg = renderPartSvg(mr.templateOf("explorer"), mr.part("explorer"), "front", {
      language: "ja",
      overrides: { color: "#2D6CC4" },
    })!;
    expect(svg.match(/fill="#2D6CC4"/g)).toHaveLength(3);
    expect(svg).toContain('opacity="0.6"');
  });
});

describe("layoutText", () => {
  it("全角は 1em・半角は 0.55em で見積もる", () => {
    expect(estimateTextWidth("挑戦", 10)).toBe(20);
    expect(estimateTextWidth("ab", 10)).toBe(11);
  });

  it("箱の幅で折り返す(英単語は切らない)", () => {
    const { lines } = layoutText({ text: "Before drawing an event, look", box: [0, 0, 100, 200], size: 20, shrink: false });
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((l) => !/\w-$/.test(l))).toBe(true);
    expect(lines.join(" ")).toBe("Before drawing an event, look");
  });

  it("shrink なら収まるまで小さくする(下限は半分)", () => {
    const fit = layoutText({ text: "とても長いカードの名前", box: [0, 0, 200, 30], size: 30, shrink: true });
    expect(fit.size).toBeLessThan(30);
    expect(fit.lines).toHaveLength(1);
    const floor = layoutText({ text: "あ".repeat(200), box: [0, 0, 100, 20], size: 20, shrink: true });
    expect(floor.size).toBe(10);
  });
});

describe("textGeometry", () => {
  const text = (over: Partial<ResolvedText> = {}): ResolvedText => ({
    kind: "text",
    text: "Trust 信頼",
    box: [10, 20, 100, 12],
    size: 10,
    color: "#000000",
    align: "start",
    shrink: false,
    ...over,
  });

  it("札は文字の幅(見積もり)に余白を足した大きさ", () => {
    const width = estimateTextWidth("Trust 信頼", 10);
    const g = textGeometry(
      text({ plate: { fill: "#FFFFFF", strokeWidth: 0, radius: [0, 0, 0, 0], edges: [], padding: [1, 2, 3, 4] } }),
    );
    expect(g.plate).toMatchObject({ x: 6, y: 19, width: width + 6, height: 16, fill: "#FFFFFF", strokeWidth: 0 });
    expect(g.plate!.fillPath).toBe(`M6 19L${width + 12} 19L${width + 12} 35L6 35L6 19Z`);
    expect(g.plate!.strokePath).toBeUndefined();
    expect(g.lines).toEqual([{ text: "Trust 信頼", x: 10, y: 28.8 }]);
  });

  it("測る関数を渡すと、見積もりではなくその幅で札を作る", () => {
    const g = textGeometry(
      text({ plate: { fill: "#FFFFFF", strokeWidth: 0, radius: [0, 0, 0, 0], edges: [], padding: [0, 0, 0, 0] } }),
      { measure: (value, size) => value.length * size },
    );
    expect(g.plate!.width).toBe(80);
  });

  it("タブ: 線は右と下だけ、付け根の角は線の無い辺へ反らせ、線の無い辺は塗りを半分広げる", () => {
    const plate = {
      fill: "#FFFBED",
      stroke: "#000000",
      strokeWidth: 1,
      radius: [0, -5, 5, -2] as [number, number, number, number],
      edges: ["right", "bottom"] as ("right" | "bottom")[],
      padding: [0, 0, 0, 0] as [number, number, number, number],
    };
    const g = textGeometry(text({ text: "信頼", box: [0, 0, 100, 20], plate }));
    // 外形は 0,0 〜 20,20
    expect(g.plate!.strokePath).toBe("M25 0Q20 0 20 5L20 15Q20 20 15 20L2 20Q0 20 0 22");
    expect(g.plate!.fillPath).toBe(
      "M0 0L25 0Q20 0 20 5L20 15Q20 20 15 20L2 20Q0 20 0 22L0 0Z" +
        // 上の辺(左の辺も線が無いので左へ延ばす)と左の辺(上へ延ばす)の外側の帯
        "M-0.5 0L25 0L25 -0.5L-0.5 -0.5Z" +
        "M0 22L0 -0.5L-0.5 -0.5L-0.5 22Z",
    );
  });

  it("4 辺とも線を引く札は閉じた線になる", () => {
    const plate = {
      fill: "#FFFFFF",
      stroke: "#000000",
      strokeWidth: 1,
      radius: [2, 2, 2, 2] as [number, number, number, number],
      edges: ["top", "right", "bottom", "left"] as ("top" | "right" | "bottom" | "left")[],
      padding: [0, 0, 0, 0] as [number, number, number, number],
    };
    const g = textGeometry(text({ text: "信頼", box: [0, 0, 100, 20], plate }));
    expect(g.plate!.strokePath).toBe("M2 0L18 0Q20 0 20 2L20 18Q20 20 18 20L2 20Q0 20 0 18L0 2Q0 0 2 0Z");
  });

  it("右揃え・中央揃えの札は文字の側に寄る", () => {
    const width = estimateTextWidth("Trust 信頼", 10);
    const plate = { fill: "#FFFFFF", strokeWidth: 0, radius: 0, padding: [0, 0, 0, 0] as [number, number, number, number] };
    expect(textGeometry(text({ align: "end", plate })).plate!.x).toBeCloseTo(110 - width);
    expect(textGeometry(text({ align: "center", plate })).plate!.x).toBeCloseTo(60 - width / 2);
  });

  it("字間は最後の字の後ろの分だけ中央をずらし、札の幅には入れない", () => {
    const plate = { fill: "#FFFFFF", strokeWidth: 0, radius: 0, padding: [0, 0, 0, 0] as [number, number, number, number] };
    const g = textGeometry(text({ text: "信頼", align: "center", letterSpacing: 0.2, plate }));
    expect(g.letterSpacing).toBe(2);
    expect(g.lines[0]!.x).toBe(61);
    expect(g.plate!.width).toBeCloseTo(22);
  });

  it("回すときは箱の中心を軸にする", () => {
    expect(textGeometry(text({ rotate: 180 })).transform).toBe("rotate(180 60 26)");
    expect(textGeometry(text()).transform).toBeUndefined();
  });
});
