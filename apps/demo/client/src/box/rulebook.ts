// 説明書(Markdown)をデモで描くための、ごく小さい読み取り。
//
// 見本の説明書が使う分だけを読む: 見出し(#)・番号付きの列(1.)・点の列(- / *)・段落。
// 部品や束の埋め込み(::part[key] など)は croupier-box の parseEmbeds で拾う。
// HTML の文字列は作らず、描く側(React)が要素にする。

import { type Embed, parseEmbeds } from "@edv4h/croupier-box";

export type Inline = { type: "text"; text: string } | { type: "embed"; embed: Embed };

export type Block =
  | { type: "heading"; level: number; inlines: Inline[] }
  | { type: "list"; ordered: boolean; items: Inline[][] }
  | { type: "paragraph"; lines: Inline[][] }
  /** 1 行まるごと埋め込みだけの行。大きく見せる。 */
  | { type: "embed"; embed: Embed };

export function parseRulebook(body: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: Inline[][] | null = null;
  let list: { ordered: boolean; items: Inline[][] } | null = null;

  const close = () => {
    if (paragraph) blocks.push({ type: "paragraph", lines: paragraph });
    if (list) blocks.push({ type: "list", ...list });
    paragraph = null;
    list = null;
  };

  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === "") {
      close();
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      close();
      blocks.push({ type: "heading", level: heading[1]!.length, inlines: parseInline(heading[2]!) });
      continue;
    }

    const item = /^(?:(\d+)\.|[-*])\s+(.*)$/.exec(line);
    if (item) {
      const ordered = item[1] !== undefined;
      if (paragraph || (list && list.ordered !== ordered)) close();
      list ??= { ordered, items: [] };
      list.items.push(parseInline(item[2]!));
      continue;
    }

    const embeds = parseEmbeds(line);
    if (embeds.length === 1 && embeds[0]!.raw === line) {
      close();
      blocks.push({ type: "embed", embed: embeds[0]! });
      continue;
    }

    if (list) close();
    paragraph ??= [];
    paragraph.push(parseInline(line));
  }
  close();
  return blocks;
}

/** 1 行を、文字と埋め込みの並びに分ける。 */
export function parseInline(line: string): Inline[] {
  const out: Inline[] = [];
  let at = 0;
  for (const embed of parseEmbeds(line)) {
    if (embed.index > at) out.push({ type: "text", text: line.slice(at, embed.index) });
    out.push({ type: "embed", embed });
    at = embed.index + embed.raw.length;
  }
  if (at < line.length) out.push({ type: "text", text: line.slice(at) });
  return out;
}
