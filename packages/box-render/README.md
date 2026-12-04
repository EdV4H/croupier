# @edv4h/croupier-box-render

`@edv4h/croupier-box` の部品の面を SVG の文字列にします。ブラウザでもサーバーでも同じ結果になります(DOM を使いません)。

```typescript
import { indexBox } from "@edv4h/croupier-box";
import { renderPartSvg } from "@edv4h/croupier-box-render";

const box = indexBox(json);
const svg = renderPartSvg(box.templateOf("challenge"), box.part("challenge"), "front", { language: "ja" }, {
  resolveAsset: (src) => src.replace(/^asset:/, "https://assets.example.com/"),
  fonts: { heading: "Zen Kaku Gothic New" },
  width: 240,
});
```

- 外形(角丸の長方形・円・六角形)で全体を切り、レイヤーを順に重ねます
- 画像は `fit: cover` ならはみ出しを切り、`contain` なら全体を収めます
- 文字は箱の幅で折り返し、`shrink: true` なら箱に収まるまで小さくします(下限は元の半分)。文字幅はフォントを読まずに見積もります(全角 1em・半角 0.55em)
- 文字の `plate`(後ろの札)は文字の幅に `padding`(上・右・下・左)を足した大きさ、`rotate` は箱の中心が軸、`letterSpacing` は em です
- 札の `radius` は 4 つの角(左上・右上・右下・左下)ごとに指定でき、負の値は角を外へ反らせます(タブが枠へなだらかにつながる形)。`edges` で線を引く辺を選ぶと、引かない辺は塗りを線の幅の半分だけ外へ伸ばして下の線を隠します
- ブラウザでは `measure`(実際の文字幅を返す関数)を渡すと、見積もりの代わりに測った幅で折り返し・札の幅を決めます
- React などで要素を組むときは `textGeometry(layer, { measure })` で同じ位置(行の基準線・札の塗り `fillPath` と線 `strokePath`・回転)を受け取れます

PNG への書き出しはまだありません。

## License

MIT
