// 見本の箱の画像は `asset:<id>` だけで、実物の絵はまだ無い。
// デモでは id から色と絵文字を決めた仮の絵(SVG の data: URI)を作って差し込む。
// 本番では SvgRenderOptions.resolveAsset で資材置き場の URL に置き換える。

const GLYPHS: Record<string, string> = {
  board: "🗺️",
  explorer: "🧍",
  trust: "🤝",
  issue: "⚠️",
  star: "⭐",
  step: "👣",
  talk: "💬",
  help: "🫱",
  rest: "☕",
  storm: "⛈️",
  bridge: "🌉",
  navigator: "🧭",
  challenge: "🔥",
  honesty: "🤍",
  growth: "🌱",
  cover: "📦",
};

/** トークンやサイコロの上に載る小さい印。背景を敷かずに絵文字だけを描く。 */
const ICONS = new Set(["explorer", "trust", "issue", "star", "step", "talk", "help", "rest"]);

const cache = new Map<string, string>();

/** `asset:<id>` を仮の絵の data: URI にする。http(s) の URL はそのまま返す。 */
export function placeholderAsset(src: string): string {
  if (!src.startsWith("asset:")) return src;
  const hit = cache.get(src);
  if (hit) return hit;
  const uri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(placeholderSvg(src.slice("asset:".length)))}`;
  cache.set(src, uri);
  return uri;
}

export function placeholderSvg(id: string): string {
  const hue = hash(id) % 360;
  const words = id.split(/[-_.]/).filter(Boolean);
  // 箱ごとの頭(mr- / vc-)と、小さい版(-s)・動き(-anim)の後ろは飛ばして絵を決める
  const subject = words.filter((w) => !["mr", "vc", "s", "anim"].includes(w));
  const isBack = subject.includes("back");
  const glyph = subject.map((w) => GLYPHS[w]).find(Boolean);
  const label = subject.join(" ") || id;

  if (glyph && subject.length === 1 && ICONS.has(subject[0]!)) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><text x="200" y="300" font-size="280" text-anchor="middle">${glyph}</text></svg>`;
  }

  const bg =
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="hsl(${hue} 60% 62%)"/>` +
    `<stop offset="1" stop-color="hsl(${(hue + 40) % 360} 55% 38%)"/>` +
    `</linearGradient>` +
    `<pattern id="p" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
    `<rect width="20" height="40" fill="hsl(${hue} 50% 30%)" fill-opacity="0.35"/></pattern></defs>` +
    `<rect width="400" height="400" fill="url(#g)"/>`;

  const body = isBack
    ? `<rect width="400" height="400" fill="url(#p)"/>` +
      `<rect x="40" y="40" width="320" height="320" rx="24" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="8"/>` +
      `<circle cx="200" cy="200" r="70" fill="#ffffff" fill-opacity="0.2"/>`
    : `<circle cx="200" cy="180" r="120" fill="#ffffff" fill-opacity="0.18"/>` +
      (glyph
        ? `<text x="200" y="230" font-size="150" text-anchor="middle">${glyph}</text>`
        : `<text x="200" y="225" font-size="140" font-weight="bold" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif">${escape(label.charAt(0).toUpperCase())}</text>`);

  const caption =
    `<text x="200" y="370" font-size="30" text-anchor="middle" fill="#ffffff" fill-opacity="0.85" font-family="ui-monospace, monospace">${escape(id)}</text>`;

  // 仮の絵は正方形。置き場所(縦長のカード・横長の盤)いっぱいに広げ、はみ出しは切る
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice">${bg}${body}${caption}</svg>`;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function escape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
