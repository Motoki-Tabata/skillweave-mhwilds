---
paths:
  - apps/web/**
---

# Web / Vue 3 — 既知の落とし穴

版の選定まわりの落とし穴（TypeScript 7 系を使わない理由、jsdom の型定義など）は `apps/web/package.json` とリポジトリ直下の `pnpm-workspace.yaml` の `catalog` に反映済みで、理由は `design/tech-stack.md` の「主な判断」節と「Web（apps/web）と packages」節にある。

## `<script setup>` は名前付き ES module export を含められない
`export const buttonVariants = cva(...)` のような値エクスポートは
プレーンな `<script lang="ts">` ブロックに書き、props 等は
`<script setup lang="ts">` に分ける（shadcn-vue コンポーネントの標準パターン）。
型のみの `export interface` / `export type` は `<script setup>` 内でも可。

## `composite: true` な tsconfig では型を export する
vue-tsc の project references（composite）はコンポーネントの型
（例: `Props` interface）が外部から参照可能である必要がある。
非公開の型を使うと `TS4025` で宣言ファイル生成に失敗する。

## API モジュールを丸ごと `vi.mock` するテストでは、関数の追加とモックの追加をセットで行う
そのモジュールに関数を足したら、既存モックへの追加と既定の `mockResolvedValue` を
セットで行う（素の `vi.fn()` は undefined を返し、`.catch` 呼出しで TypeError になる）。
契約に追加があるタスクは、web-agent による既存テストの追従を計画に含める。

## スケルトンの 300ms 遅延は `useSkeletonDelay` を使う
新しい画面は `lib/useSkeletonDelay.ts` を使い、遅延を手書きしない。

## Combobox を足すとき
- フォームの Enter の横取りから `role=combobox` を除く（候補を選ぶ Enter で送信しない）。
- 入力欄の blur で表示名に戻すなら、候補リストに `mousedown.prevent` を付ける。
  jsdom では再現しないので、入力して絞り込んでから候補をクリックする e2e を通す。

## テストの期待値と既定のモック
- 名前・文言の期待値は固定値にする。`NAMES[id] ?? id` のように辞書や定数へフォールバックする式を期待値に使わない（欠落を隠す）。
- `fakeAuthApi` の既定は未ログインでなく取得不能（`unavailable`）を返す。未ログインを検証するときは
  `fetchCurrentUser` を `{ kind: 'unauthenticated' }` に明示する。

## 契約の型（`lib/api/schema.ts`）を使う境界
`lib/api/schema.ts` を import するのは `lib/api/` の中だけにする。端末に保存する型など、web の型は自前で持つ。
`lib/api/` の要求の型は、`Omit` で差し替えたりキャストしたりせずに契約の型を使い、web の型とのずれを型検査で検出する
（`specs/029-review-carryover/decisions.md` Q120）。

## 外部への送信を表記するときは、本番の画面の通信先を確かめる
アクセス解析の有無など、外部への送信について画面や文書に書くときは、リポジトリの検索だけで決めない。
配信経路（Cloudflare など）が HTML にスクリプトを挿入することがある（Web Analytics のビーコン）。
本番の画面をブラウザで開き、通信先を確かめる。`Accept: text/html` を付けない `curl` の応答には入らないことがある。

## テスト（Vitest・Playwright）の失敗・flake は推定で直さない
切り分けの手順の正は `.claude/skills/tsod-build/references/triage.md`。

## 非同期で内容を読み込むモーダルは、読込中にフォームを描画しない
読込中の状態ではフォームを描画しない（スケルトンの表示有無とは独立に分岐する）。
描画すると前回の値のまま操作でき、遅れて届いた取得結果が入力を上書きする。

## モーダル／ダイアログ系 spec の後始末
`afterEach` は `document.body.innerHTML = ''` だけで済ませず、`wrapper.unmount()` を明示的に呼ぶ。
グローバルな `enableAutoUnmount(afterEach)` は `setupFiles` に置かず、ダイアログ系の spec は各 spec で個別に後始末する。
Dialog 系 spec が `document.body.innerHTML = ''` の後に自動 unmount して失敗するため。DOM だけを消すと、
マウント済みのコンポーネントがタイマーやリスナーを残したまま次のテストへ持ち越されるので、
明示の `unmount()` を必ず呼ぶ。

## Reka UI の Select を開閉するテストは、カバレッジ計測下のタイムアウトを見る
`pnpm test:unit` で通っても、`pnpm test:coverage`（Sonar と同じカバレッジ計測の経路）では
計測のオーバーヘッドで 5000ms を超えることがある。カバレッジ計測下で 5000ms を超えたら、
開閉の回数によらず、そのテストに個別のタイムアウトを明示する。テストの合否は
`pnpm test:unit` と `pnpm test:coverage` の両方で確かめる。

## アイコン（lucide）
アイコンの依存は導入済みである。shadcn-vue の CLI からコピーしたコンポーネントは
`lucide-vue-next` から import しているが、`lucide-vue-next` は deprecated なので、
コピーしたら import を `@lucide/vue` に書き換える。版は `design/tech-stack.md` の
「Web（apps/web）と packages」節の表を見る。

## Sonar で繰り返し出たルールの避け方（web）
このルール群の正はここだけ。

- **`Web:S5256`**: 表の見出しセルはネイティブの `<thead><tr><th scope="col">` で書く。
  `TableHead` 等のラッパー越しだと Sonar の静的解析がコンポーネントの中身を追わず、この指摘が出る。
- **`typescript:S3776`（認知的複雑度）**: 関数が分岐を重ねたら、判定を名前付きの小さな関数に分けるか、
  早期 return にして入れ子を減らす。
- **`role="group"`・`role="status"`・`role="region"`（S6819）**: これらの role はこのルールに当たるので、
  `<fieldset>`・`<output>` で書く。`role="region"` は `<section aria-label>` に代える（暗黙の role が region になる）。
- **`Web:InputWithoutLabelCheck`・`Web:S6853`**: Reka UI の SelectTrigger と shadcn-vue の汎用
  Input・Label への指摘は誤検知である。`ui/` はこの指摘のために直さない（直してよいものは `ui-design.md` のとおり）。抑止するときは
  `sonar-project.properties` の `sonar.issue.ignore.multicriteria` の抑止の規約（同ファイルのコメント）に従う。
  ユーザーの承認を得て、理由を付けて1件ずつ追記する。`// NOSONAR` は使わない。

## ビルド設定とテストの落とし穴
- web から `packages/*` のソースを import するときは、`tsconfig.app.json`・`tsconfig.vitest.json` の
  `include` に足す。足さないと `TS6307` で失敗する。
- shadcn-vue の CLI は、`tsconfig.json` に `paths` が無いと失敗する。`components.json` の未知のキーも拒否する。
- shadcn-vue の CLI（`add`）を実行したら、次の順で後始末をする。
  - CLI が `package.json` に足した `cn` の依存を戻し、部品の import（`"cn"`）を `@/lib/utils` に直す。
  - 既存の部品の上書き確認で止まるときは、その部品を退避してから実行し、実行後に復元する。
  - 実行後に `pnpm install --frozen-lockfile` で node_modules を lockfile に合わせ、`prettier --write` で整形する。
    戻さないと node_modules が lockfile と食い違い、`vitest` のリンク切れなどでテストが一つも走らなくなる。
- vitest 内でリポジトリのファイルを読むときは `import.meta.dirname` を使う。
  `new URL(..., import.meta.url)` は vitest 内で `/@fs/` になり、ファイルパスとして使えない。
- Playwright の `getByRole('heading', { name })` は部分一致である。連番の見出しなど、
  部分一致で別の見出しにも当たるものには `exact: true` を付ける。
  `ExternalTextLink` のリンクは例外で、アクセシブルネームの末尾に sr-only の「（新しいタブで開く）」が付くので、`exact: true` を付けない。
- `locator.filter({ hasNot })` には `page` 起点のロケーターを渡す。`dialog.getByRole(...)` のような親起点のものは
  要素の内側を起点に探され、何も除外しない。
- `getByRole('button', { pressed: false })` のように状態で絞ったロケーターは、クリックの後の確認に使い回さない。
  クリックで状態が変わると、別の要素へ解決し直される。
- `tsconfig.e2e.json` に DOM の型は無い。`locator.evaluate` の中で `window`・`getComputedStyle` などのブラウザ API を使うときは、
  `globalThis` を必要な最小の型にキャストして受ける。DOM の型が無いまま使うと `vue-tsc` が落ち、webServer が起動せず e2e が1件も走らない。
- `test:e2e` の webServer は `SWV_OCR_MEASURE=1` でビルドし、`apps/web/dist` に OCR の測定ページが入る。その後の `dist` は配備に使わない。
- トーストの文言は Reka の通知用 live region にも重複して出るので、`getByText` で探すときは `exact: true` を付ける。
  複数件を続けて登録する e2e は前のトーストが残るので、一覧の件数の見出しを待つか `.first()` を付ける。
- 目的が feasible の検索結果の順序や、装飾品の有無を e2e の前提にしない。どの構成が先に出るかはソルバーの版で変わる。
  前提は、検索の条件から一意に決まる性質に置く。
