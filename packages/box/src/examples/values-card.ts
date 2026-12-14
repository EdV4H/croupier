// 見本 1: Values Card を箱にした形(カード 3 枚だけの抜粋。実物は 70 枚)。
//
// 表は「文字の無い背景の絵」「クリーム色の台紙と罫線」「名前」を重ねて描く
// (atrae-ui の @atrae/wevox-values-card と同じ 168 × 244 の判型・配置)。
// 名前は部品の文字なので、絵を描き直さずに直せる。
// 中央は英語名と日本語名を並べ、左上と右下(逆さ)には 2 つをつないだラベルを
// 名前の長さに合わせたタブに載せる。

import type { BoxDocument, Layer } from "../schema.js";

/** 台紙の色(カード実物の紙の色) */
const PAPER = "#FFFBED";
const INK = "#000000";
const W = 168;
const H = 244;
/** 台紙の幅。この内側(窓)から背景の絵が見える */
const MARGIN = 6.24;

/** 角のラベル: 英語名 + 日本語名を、名前の幅に合わせたタブに載せる */
const cornerLabel = (box: [number, number, number, number], rotate?: number): Layer => ({
  kind: "text",
  text: [
    { $field: "name", language: "en" },
    { $field: "name", language: "ja" },
  ],
  box,
  size: 9,
  weight: 700,
  color: INK,
  align: "start",
  shrink: true,
  ...(rotate !== undefined && { rotate }),
  // タブは台紙の続き: 窓の側の右と下だけ線を引き、付け根は窓の罫線へ反らせてつなぐ
  // (外形は罫線の中心。atrae-ui の ValuesCardFrame と同じ寸法)
  plate: {
    fill: PAPER,
    stroke: INK,
    strokeWidth: 1,
    radius: [0, -5, 5, -2],
    edges: ["right", "bottom"],
    padding: [3.55, 8.8, 6.125, 2.2],
  },
});

const valuesCardFront: Layer[] = [
  { kind: "image", src: { $field: "art" }, fit: "cover", alt: { $field: "name" } },
  // 窓の罫線(タブの部分はこの上にタブが載って消える)
  {
    kind: "shape",
    shape: "rect",
    box: [MARGIN + 0.5, MARGIN + 0.5, W - MARGIN * 2 - 1, H - MARGIN * 2 - 1],
    radius: 2,
    stroke: INK,
    strokeWidth: 1,
  },
  cornerLabel([8.94, 10.29, 136.5, 11.7]),
  cornerLabel([22.56, 222.01, 136.5, 11.7], 180),
  // 台紙(窓のまわり 4 辺)
  { kind: "shape", shape: "rect", box: [0, 0, W, MARGIN], fill: PAPER },
  { kind: "shape", shape: "rect", box: [0, H - MARGIN, W, MARGIN], fill: PAPER },
  { kind: "shape", shape: "rect", box: [0, 0, MARGIN, H], fill: PAPER },
  { kind: "shape", shape: "rect", box: [W - MARGIN, 0, MARGIN, H], fill: PAPER },
  // 中央の名前
  {
    kind: "text",
    text: { $field: "name", language: "en" },
    box: [18.24, 103.52, 131.52, 20.8],
    size: 16,
    weight: 700,
    color: INK,
    align: "center",
    shrink: true,
  },
  {
    kind: "text",
    text: { $field: "name", language: "ja" },
    box: [18.24, 128.8, 131.52, 13],
    size: 10,
    weight: 700,
    color: INK,
    align: "center",
    letterSpacing: 0.2,
    shrink: true,
  },
];

export const valuesCardBox: BoxDocument = {
  key: "values-card",
  manifest: {
    title: { ja: "Values Card", en: "Values Card" },
    description: {
      ja: "価値観カードを引いて捨てながら、自分の大切にしたい 5 枚を選ぶ",
      en: "Draw and discard value cards until you keep the five that matter most to you",
    },
    languages: ["ja", "en"],
    players: { min: 2, max: 8 },
    minutes: 30,
    play: { gameId: "values-card", defaultSet: "basic" },
    cover: "asset:vc-cover",
  },
  templates: [
    {
      key: "values-card-face",
      kind: "card",
      size: { w: W, h: H },
      // 角は丸めない(atrae-ui の ValuesCard と同じ。丸めるのは描く側の TradingCard など)
      outline: { shape: "rect" },
      fields: {
        name: { type: "text", i18n: true, maxLength: 32 },
        /** 文字の無い背景の絵 */
        art: { type: "image" },
        animation_type: {
          type: "enum",
          values: ["symbol_spread", "mask_spread", "mask_spread_right", "mask_spread_above", "mask_spread_expansion"],
        },
        animation_art: { type: "image" },
        background_color: { type: "color", optional: true },
        /** 引いたときの Rive の演出(.riv)。無ければ animation_type の演出 */
        rive: { type: "rive", optional: true },
        /** .riv に複数のアートボードがあるときに流すアートボードの名前 */
        rive_artboard: { type: "text", optional: true },
      },
      faces: [
        { name: "front", layers: valuesCardFront },
        { name: "back", layers: [{ kind: "image", src: "asset:vc-back", fit: "cover" }] },
      ],
    },
  ],
  parts: [
    {
      key: "challenge",
      template: "values-card-face",
      fields: {
        art: "asset:vc-challenge",
        animation_type: "symbol_spread",
        animation_art: "asset:vc-challenge-anim",
        background_color: "#E8743B",
      },
      i18n: { ja: { name: "挑戦" }, en: { name: "Challenge" } },
    },
    {
      key: "honesty",
      template: "values-card-face",
      fields: {
        art: "asset:vc-honesty",
        animation_type: "mask_spread",
        animation_art: "asset:vc-honesty-anim",
      },
      i18n: { ja: { name: "誠実" }, en: { name: "Honesty" } },
    },
    {
      key: "growth",
      template: "values-card-face",
      fields: {
        art: "asset:vc-growth",
        animation_type: "mask_spread_above",
        animation_art: "asset:vc-growth-anim",
      },
      i18n: { ja: { name: "成長" }, en: { name: "Growth" } },
    },
  ],
  sets: [
    {
      key: "basic",
      kind: "deck",
      names: { ja: "基本デッキ", en: "Basic deck" },
      settings: { faceDown: true, shuffle: true },
      entries: [
        { part: "challenge", quantity: 1 },
        { part: "honesty", quantity: 1 },
        { part: "growth", quantity: 1 },
      ],
    },
  ],
  pages: [
    {
      slug: "how-to-play",
      language: "ja",
      title: "遊び方",
      body: "# 遊び方\n\n1. 1 人 5 枚ずつ配る\n2. 手番では山札から 1 枚引き、手札から 1 枚捨てる\n3. 山札がなくなったら、残った 5 枚があなたの価値観\n\n::card[challenge]\n",
    },
    {
      slug: "how-to-play",
      language: "en",
      title: "How to play",
      body: "# How to play\n\n1. Deal five cards to each player\n2. On your turn, draw one card and discard one\n3. When the deck runs out, the five you hold are your values\n\n::card[challenge]\n",
    },
    {
      slug: "card-list",
      language: "ja",
      title: "カード一覧",
      body: "::set[basic]\n",
    },
    {
      slug: "card-list",
      language: "en",
      title: "Cards",
      body: "::set[basic]\n",
    },
  ],
};
