# 教訓台帳

`.claude/**`・`CLAUDE.md` への改修要求と作業の教訓を、その場で起票する唯一の台帳です。
書式と行き先の正は `.claude/skills/tsod-workflow/references/lessons-guide.md` です。
項目を直したコミットの中で、直した人が台帳から消します。

## 2026-10-27 Spring Boot の版を上げたコミットで design/tech-stack.md の表が更新されなかった（機能009・区間C）
- 種別: 規律昇華
- 何が起きたか: 3563ad4 で `apps/api/gradle/libs.versions.toml` の Spring Boot を 4.1.2 に上げたが、`design/tech-stack.md` の「更新の方針」の表は 4.1.1 のまま残った（表の修正は教訓の消化の作業で済み）。`@types/node` の行にも同じ取り残しがあった。`drift-checklist.md` の手動の項目だけでは漏れている。
- 提案: 区間 E の drift-scan で、`libs.versions.toml`・`package.json`・`pnpm-workspace.yaml` の版と `design/tech-stack.md` の表の一致を機械的に検査する。スクリプトの機能追加なので、文面の修正の経路 (a) でなく、機能か canon の run で扱う。

## 2026-11-02 数行の文面の修正でも、2 つの Skill にまたがると経路 (b) の条件に当たる（教訓の消化・区間外）
- 種別: 矛盾是正
- 何が起きたか: `canon-boundary.md` の経路 (b) の条件「複数の Skill にまたがる手順の変更」に、試作の位置と B／C の判定の文面の修正が当たった。手順を増やさない各 1〜2 行の修正で、ユーザーの確認のうえ例外として経路 (a) で直した（3b1052e）。
- 提案: 同文書の経路の表で、(a) の条件を「手順を増減しない文面の修正（複数ファイルでも可）」に、(b) の条件を「手順の増減を伴う変更」に改める。

## 2026-11-02 MASTER.md の「小見出し（刻印風）」が実装に1か所も無く、既存の h3 と標準が食い違っている（機能022・区間B）
- 種別: 矛盾是正
- 何が起きたか: `design-system/skillweave/MASTER.md`「小見出し（刻印風）」は角と線の付いた形を定めるが、`apps/web/src/main` に実装は無く、既存の h3（`RequiredSkillsCard.vue`・`SkillDialog.vue` のフッター・`ExcludeCard.vue`）は `text-xs font-bold` の文字だけである。026 の整合でも対象にならなかった。022 の画面設計は分類の見出しに標準の形を採ったので、同じダイアログのフッターの h3 と形が違う状態になる。
- 提案: 既存の h3 を標準の形へ揃えるか、MASTER.md の節を「区切りが要る一覧の見出しだけに使う」と狭めるかを決める（行き先: `design-system/skillweave/MASTER.md`「小見出し（刻印風）」、揃えるなら別の機能として起票する）。022 ではどちらも変えない。

## 2026-11-07 憲法の「http.ts を使う」規定が apps/web/worker/** に及ぶかが書かれていない（機能034・区間D）
- 種別: 矛盾是正
- 何が起きたか: `CLAUDE.md` の憲法は Web の HTTP クライアントに `apps/web/src/main/lib/http.ts` を使うと定める。Worker（031・034）は素の `fetch` を使い、`tsconfig.node.json` の include の制約（`specs/034-api-proxy-id-token/plan.md` の D3）で `http.ts` を import できない。reviewer が適用範囲を判断できなかった。
- 提案: `CLAUDE.md` の該当の憲法に、適用は `apps/web/src/main/**`（ブラウザ）で、`apps/web/worker/**` は素の `fetch` を使う、と明記する（人間の明示指示を要する。経路 (a)）。

## 2026-11-18 Sonar の領域モード（web）は apps/web/worker を解析しない（機能042・区間C）
- 種別: 矛盾是正
- 何が起きたか: 042 は `sonar-project.properties` の `sonar.sources` に `apps/web/worker` を足すが、`scripts/sonar-local.sh` の `--area web` は対象のパス（`AREA_PATHS`）と `-Dsonar.sources` を `apps/web/src/main`・`apps/web/src/test`・`apps/web/e2e` に固定しているので、`verify.mjs --sonar-area web` の 0 件は Worker を含まない。042 は plan の D9 で、メインの全体解析（`--sonar`）で凌ぐ。
- 提案: `scripts/sonar-local.sh` の web の `AREA_PATHS` と `-Dsonar.sources` に `apps/web/worker` を足す（検査機構なので人間の明示指示を要する。区間の外の `chore/*` で行う）。
