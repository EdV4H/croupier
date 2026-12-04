# @edv4h/croupier-box-render

## 0.2.0

### Minor Changes

- d6b6c10: 文字のレイヤーで、決まった言語の文字(`{ $field, language }`)・複数の値をつないだ文字(`text` の配列)・字間(`letterSpacing`)・回転(`rotate`)・文字の幅に合わせた札(`plate`)を描けるようにする。box-render は文字の配置を `textGeometry` として出す。見本の Values Card は、文字の無い背景・台紙と罫線・名前を重ねる型にする

### Patch Changes

- Updated dependencies [d6b6c10]
  - @edv4h/croupier-box@0.2.0

## 0.1.0

### Minor Changes

- 2ecec5a: ゲームの箱の中身をデータで持つ `@edv4h/croupier-box`(型・部品・束・説明書・箱の zod スキーマ、参照の検査、面の解決、束の展開、説明書の埋め込み記法)と、部品の面を SVG にする `@edv4h/croupier-box-render` を追加。

### Patch Changes

- Updated dependencies [2ecec5a]
  - @edv4h/croupier-box@0.1.0
