import {
  type BoxIndex,
  type FieldValue,
  type ResolvedFace,
  type Template,
  resolveFaces,
} from "@edv4h/croupier-box";

/** 部品の全部の面。文字は language、無ければ箱の対応言語の順に探す。 */
export function facesOf(
  box: BoxIndex,
  partKey: string,
  language: string,
  overrides?: Record<string, FieldValue>,
): ResolvedFace[] {
  return resolveFaces(box.templateOf(partKey), box.part(partKey), {
    language,
    fallbackLanguages: box.box.manifest.languages,
    ...(overrides && { overrides }),
  });
}

/** 部品の呼び名。型の i18n 文字の最初の項目(name / title など)、無ければ key。 */
export function partLabel(box: BoxIndex, partKey: string, language: string): string {
  const part = box.part(partKey);
  const template = box.templateOf(partKey);
  const languages = [language, ...box.box.manifest.languages];
  for (const [name, field] of Object.entries(template.fields)) {
    if (field.type !== "text" || !field.i18n) continue;
    for (const lang of languages) {
      const v = part.i18n?.[lang]?.[name];
      if (v) return v;
    }
  }
  return partKey;
}

/** 言語ごとの文字から 1 つ選ぶ。 */
export function pick(text: Record<string, string> | undefined, language: string): string | undefined {
  if (!text) return undefined;
  return text[language] ?? Object.values(text)[0];
}

/** maxW × maxH の枠に収まる出力の幅。 */
export function fitWidth(face: Pick<ResolvedFace, "width" | "height">, maxW: number, maxH: number): number {
  return Math.round(Math.min(maxW, (maxH * face.width) / face.height));
}

/** 持ち主の色で塗る: 型の color 項目を全部その色にする。 */
export function tintOverrides(template: Template, color: string): Record<string, FieldValue> {
  return Object.fromEntries(
    Object.entries(template.fields)
      .filter(([, f]) => f.type === "color")
      .map(([name]) => [name, color]),
  );
}

export function shuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export const KIND_LABEL: Record<string, string> = {
  card: "Card",
  token: "Token",
  piece: "Piece",
  board: "Board",
  dice: "Dice",
  deck: "Deck",
  stock: "Stock",
  player_set: "Player set",
  board_setup: "Board setup",
};

export const KIND_COLOR: Record<string, string> = {
  card: "#6366f1",
  token: "#14b8a6",
  piece: "#f59e0b",
  board: "#22c55e",
  dice: "#ec4899",
  deck: "#6366f1",
  stock: "#14b8a6",
  player_set: "#f59e0b",
  board_setup: "#22c55e",
};
