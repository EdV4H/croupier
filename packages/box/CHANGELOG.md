# @edv4h/croupier-box

## 0.3.0

### Minor Changes

- 4ca6474: 型の項目に Rive のアニメーション(`{ type: "rive" }`)を足す。値は画像と同じく `asset:<id>` か http(s) の URL。見本の Values Card に、引いたときの演出 `rive` と、流すアートボードの名前 `rive_artboard`(どちらも任意)を足す
- ed0ccf3: 文字の札(`plate`)で、角ごとの丸み(負の値で外へ反らせる)・線を引く辺(`edges`)・上下左右の余白(`padding`)を指定できるようにする。box-render は札を塗り(`fillPath`)と線(`strokePath`)のパスで出し、実際の文字幅を測る `measure` を受け取れる。見本の Values Card を atrae-ui の ValuesCard と同じ形(角を切らない外形・枠へなだらかにつながるタブ)にする

## 0.2.0

### Minor Changes

- d6b6c10: 文字のレイヤーで、決まった言語の文字(`{ $field, language }`)・複数の値をつないだ文字(`text` の配列)・字間(`letterSpacing`)・回転(`rotate`)・文字の幅に合わせた札(`plate`)を描けるようにする。box-render は文字の配置を `textGeometry` として出す。見本の Values Card は、文字の無い背景・台紙と罫線・名前を重ねる型にする

## 0.1.0

### Minor Changes

- 2ecec5a: ゲームの箱の中身をデータで持つ `@edv4h/croupier-box`(型・部品・束・説明書・箱の zod スキーマ、参照の検査、面の解決、束の展開、説明書の埋め込み記法)と、部品の面を SVG にする `@edv4h/croupier-box-render` を追加。
