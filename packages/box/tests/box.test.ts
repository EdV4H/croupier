import { describe, expect, it } from "vitest";
import {
  type BoxDocument,
  countSet,
  expandSet,
  indexBox,
  parseEmbeds,
  replaceEmbeds,
  resolveFace,
  resolveFaces,
  validateBox,
} from "../src/index.js";
import { missionRoadBox, valuesCardBox } from "../src/examples/index.js";

const clone = <T>(v: T): T => structuredClone(v);

describe("validateBox", () => {
  it.each([
    ["Values Card", valuesCardBox],
    ["ミッション・ロード", missionRoadBox],
  ])("見本 %s は問題なし", (_, box) => {
    const result = validateBox(box);
    expect(result.issues).toEqual([]);
    expect(result.ok).toBe(true);
  });

  it("形の誤りは zod の issue で返す", () => {
    const box = clone(valuesCardBox) as unknown as Record<string, unknown>;
    box.key = "Values Card";
    const result = validateBox(box);
    expect(result.ok).toBe(false);
    expect(result.issues[0]?.path).toBe("key");
  });

  it("部品が無い型を指すと怒る", () => {
    const box = clone(valuesCardBox);
    box.parts[0]!.template = "missing";
    expect(validateBox(box).issues).toContainEqual({ path: "parts[challenge].template", message: "型 missing がない" });
  });

  it("言語ごとの文字が manifest の言語にそろっていないと怒る", () => {
    const box = clone(valuesCardBox);
    delete box.parts[1]!.i18n!.en;
    expect(validateBox(box).issues).toContainEqual({ path: "parts[honesty].i18n.en.name", message: "必須の文字がない" });
  });

  it("enum・色・画像の値を検査する", () => {
    const box = clone(valuesCardBox);
    box.parts[0]!.fields.animation_type = "spin";
    box.parts[0]!.fields.background_color = "orange";
    box.parts[0]!.fields.art = "vc-challenge.png";
    const paths = validateBox(box).issues.map((i) => i.path);
    expect(paths).toEqual(
      expect.arrayContaining([
        "parts[challenge].fields.animation_type",
        "parts[challenge].fields.background_color",
        "parts[challenge].fields.art",
      ]),
    );
  });

  it("Rive の値は画像と同じく asset:<id> か http(s) の URL", () => {
    const box = clone(valuesCardBox);
    box.parts[0]!.fields.rive = "https://assets.example.com/values_card/rive/challenge.riv";
    box.parts[0]!.fields.rive_artboard = "Challenge";
    box.parts[1]!.fields.rive = "honesty.riv";
    const result = validateBox(box);
    expect(result.issues).toEqual([
      { path: "parts[honesty].fields.rive", message: "asset:<id> か http(s) の URL" },
    ]);
  });

  it("型に無い項目・i18n に入れるべき文字を怒る", () => {
    const box = clone(valuesCardBox);
    box.parts[0]!.fields.rarity = "SR";
    box.parts[0]!.fields.name = "挑戦";
    const issues = validateBox(box).issues.map((i) => i.message);
    expect(issues).toContain("型 values-card-face に項目 rarity がない");
    expect(issues).toContain("name は言語ごとの文字なので i18n に入れる");
  });

  it("文字の配列・札の中の参照と、language の付け先も調べる", () => {
    const box = clone(valuesCardBox);
    const front = box.templates[0]!.faces[0] as { layers: unknown[] };
    front.layers.push(
      { kind: "text", text: [{ $field: "ghost" }], box: [0, 0, 1, 1], size: 1, plate: { fill: { $field: "phantom" } } },
      { kind: "text", text: { $field: "background_color", language: "en" }, box: [0, 0, 1, 1], size: 1 },
    );
    const issues = validateBox(box).issues.map((i) => i.message);
    expect(issues).toContain("項目 ghost がない");
    expect(issues).toContain("項目 phantom がない");
    expect(issues).toContain("language は言語ごとの文字の項目にだけ付けられる(background_color)");
  });

  it("束の参照・重複・既定の束を調べる", () => {
    const box = clone(valuesCardBox);
    box.sets[0]!.entries.push({ part: "ghost", quantity: 1 }, { part: "challenge", quantity: 2 });
    box.manifest.play!.defaultSet = "advanced";
    const messages = validateBox(box).issues.map((i) => i.message);
    expect(messages).toContain("部品 ghost がない");
    expect(messages).toContain("部品 challenge が束の中で重複している");
    expect(messages).toContain("束 advanced がない");
  });

  it("説明書の埋め込みの参照先を調べる", () => {
    const box = clone(missionRoadBox);
    box.pages[0]!.body += "\n::set[nothing] ::card[trust]";
    const messages = validateBox(box).issues.map((i) => i.message);
    expect(messages).toContain("::set[nothing] の参照先がない");
    expect(messages).toContain("::card[trust] はカードではない(token)");
  });

  it("レイヤーの参照を調べる($item は repeat の中だけ)", () => {
    const box = clone(missionRoadBox) as BoxDocument;
    const board = box.templates.find((t) => t.key === "mr-board")!;
    const face = board.faces[0] as { layers: unknown[] };
    face.layers.push({ kind: "text", text: { $item: "label" }, box: [0, 0, 10, 10], size: 10 });
    face.layers.push({ kind: "image", src: { $field: "nope" } });
    const messages = validateBox(box).issues.map((i) => i.message);
    expect(messages).toContain("$item は repeat の面の中でだけ使える");
    expect(messages).toContain("項目 nope がない");
  });

  it("サイコロの面の数を list の長さで縛る", () => {
    const box = clone(missionRoadBox);
    const dice = box.parts.find((p) => p.key === "action-dice")!;
    (dice.fields.faces as unknown[]).pop();
    expect(validateBox(box).issues).toContainEqual({ path: "parts[action-dice].fields.faces", message: "6 件以上" });
  });
});

describe("resolveFaces", () => {
  const vc = indexBox(valuesCardBox);
  const mr = indexBox(missionRoadBox);

  it("Values Card の表は背景・枠・名前のレイヤーで、名前は英語と日本語を並べる", () => {
    const faces = resolveFaces(vc.templateOf("challenge"), vc.part("challenge"), { language: "ja" });
    expect(faces.map((f) => f.name)).toEqual(["front", "back"]);
    const front = faces[0]!;
    expect(front).toMatchObject({ width: 168, height: 244, outline: { shape: "rect" } });
    expect(front.layers[0]).toMatchObject({ kind: "image", src: "asset:vc-challenge", alt: "挑戦" });
    const texts = front.layers.filter((l) => l.kind === "text").map((l) => (l as { text: string }).text);
    // 角のラベル 2 つ(左上・右下)と中央の英語名・日本語名。表示の言語に関わらず同じ
    expect(texts).toEqual(["Challenge 挑戦", "Challenge 挑戦", "Challenge", "挑戦"]);
    const en = resolveFace(vc.templateOf("challenge"), vc.part("challenge"), "front", { language: "en" })!;
    expect(en.layers.filter((l) => l.kind === "text").map((l) => (l as { text: string }).text)).toEqual(texts);
  });

  it("文字の札・回転・字間を解決する", () => {
    const front = resolveFace(vc.templateOf("challenge"), vc.part("challenge"), "front", { language: "ja" })!;
    const [topLeft, bottomRight] = front.layers.filter((l) => l.kind === "text");
    expect(topLeft).toMatchObject({
      plate: {
        fill: "#FFFBED",
        stroke: "#000000",
        strokeWidth: 1,
        radius: [0, -5, 5, -2],
        edges: ["right", "bottom"],
        padding: [3.55, 8.8, 6.125, 2.2],
      },
    });
    expect(topLeft).not.toHaveProperty("rotate");
    expect(bottomRight).toMatchObject({ rotate: 180 });
    expect(front.layers.at(-1)).toMatchObject({ kind: "text", text: "挑戦", letterSpacing: 0.2 });
  });

  it("文字の配列は値の無いものを飛ばしてつなぐ", () => {
    const template = structuredClone(vc.templateOf("challenge"));
    template.faces = [{ name: "front", layers: [
      { kind: "text", text: [{ $field: "name", language: "fr" }, "", { $field: "background_color" }], box: [0, 0, 10, 10], size: 5 },
    ] }];
    const part = structuredClone(vc.part("honesty"));
    const face = resolveFace(template, part, "front", { language: "ja" })!;
    // fr が無ければ表示の言語(ja)、background_color は値が無いので飛ばす
    expect(face.layers).toMatchObject([{ kind: "text", text: "誠実" }]);
  });

  it("札の角丸は 1 つの数なら 4 隅にそろえ、線を引く辺の既定は 4 辺", () => {
    const template = structuredClone(vc.templateOf("challenge"));
    template.faces = [{ name: "front", layers: [
      { kind: "text", text: "x", box: [0, 0, 10, 10], size: 5, plate: { fill: "#FFFFFF", radius: 3 } },
    ] }];
    const face = resolveFace(template, vc.part("honesty"), "front", { language: "ja" })!;
    expect(face.layers[0]).toMatchObject({
      plate: { radius: [3, 3, 3, 3], edges: ["top", "right", "bottom", "left"], strokeWidth: 0 },
    });
  });

  it("塗りも線も無い札は付けない", () => {
    const template = structuredClone(vc.templateOf("challenge"));
    template.faces = [{ name: "front", layers: [
      { kind: "text", text: "x", box: [0, 0, 10, 10], size: 5, plate: { fill: { $field: "background_color" } } },
    ] }];
    const face = resolveFace(template, vc.part("honesty"), "front", { language: "ja" })!;
    expect(face.layers[0]).not.toHaveProperty("plate");
  });

  it("言語が無ければ fallback を使う", () => {
    const front = resolveFace(vc.templateOf("challenge"), vc.part("challenge"), "front", {
      language: "fr",
      fallbackLanguages: ["en", "ja"],
    });
    expect((front!.layers[0] as { alt: string }).alt).toBe("Challenge");
  });

  it("サイコロは list の 1 件ごとに 1 面", () => {
    const faces = resolveFaces(mr.templateOf("action-dice"), mr.part("action-dice"), { language: "ja" });
    expect(faces.map((f) => f.name)).toEqual(["face-1", "face-2", "face-3", "face-4", "face-5", "face-6"]);
    expect(faces[4]!.layers.find((l) => l.kind === "text")).toMatchObject({ text: "助ける", align: "center", shrink: true });
  });

  it("表示条件 when で描くレイヤーを選ぶ", () => {
    const storm = resolveFace(mr.templateOf("event-storm"), mr.part("event-storm"), "front", { language: "ja" })!;
    const bars = storm.layers.filter((l) => l.kind === "shape");
    expect(bars).toHaveLength(1);
    expect(bars[0]).toMatchObject({ fill: "#B8383D" });

    const issue = resolveFace(mr.templateOf("issue"), mr.part("issue"), "front", { language: "ja" })!;
    expect(issue.layers.some((l) => l.kind === "text")).toBe(false); // value が無いので数字を出さない
    const trust = resolveFace(mr.templateOf("trust"), mr.part("trust"), "front", { language: "ja" })!;
    expect(trust.layers.find((l) => l.kind === "text")).toMatchObject({ text: "1" });
  });

  it("持ち主の色で上書きできる(player_set の tintWithOwnerColor)", () => {
    const piece = resolveFace(mr.templateOf("explorer"), mr.part("explorer"), "front", {
      language: "ja",
      overrides: { color: "#E8743B" },
    })!;
    const fills = piece.layers.filter((l) => l.kind === "shape").map((l) => (l as { fill: string }).fill);
    expect(new Set(fills)).toEqual(new Set(["#E8743B"]));
  });
});

describe("sets", () => {
  it("束を枚数ぶん開く", () => {
    const events = indexBox(missionRoadBox).set("events");
    expect(expandSet(events)).toEqual(["event-storm", "event-storm", "event-storm", "event-bridge", "event-bridge"]);
    expect(countSet(indexBox(missionRoadBox).set("tokens"))).toBe(72);
  });

  it("無い key は投げる", () => {
    expect(() => indexBox(valuesCardBox).part("ghost")).toThrow("部品 ghost が箱 values-card にない");
  });
});

describe("embeds", () => {
  it("記法を拾って置き換える", () => {
    const body = "配る ::set[starter] と ::part[issue]、カード ::card[challenge]";
    expect(parseEmbeds(body).map((e) => `${e.kind}:${e.key}`)).toEqual(["set:starter", "part:issue", "card:challenge"]);
    expect(replaceEmbeds(body, (e) => `<${e.kind} ${e.key}>`)).toBe(
      "配る <set starter> と <part issue>、カード <card challenge>",
    );
  });
});
