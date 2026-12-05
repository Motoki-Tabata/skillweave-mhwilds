# 教訓台帳

`.claude/**`・`CLAUDE.md` への改修要求と作業の教訓を、その場で起票する唯一の台帳です。
書式と行き先の正は `.claude/skills/tsod-workflow/references/lessons-guide.md` です。
項目を直したコミットの中で、直した人が台帳から消します。


## 2026-10-27 Spring Boot の版を上げたコミットで design/tech-stack.md の表が更新されなかった（機能009・区間C）
- 種別: 規律昇華
- 何が起きたか: 3563ad4 で `apps/api/gradle/libs.versions.toml` の Spring Boot を 4.1.2 に上げたが、`design/tech-stack.md` の「更新の方針」の表は 4.1.1 のまま残った（表の修正は教訓の消化の作業で済み）。`@types/node` の行にも同じ取り残しがあった。`drift-checklist.md` の手動の項目だけでは漏れている。
- 提案: 区間 E の drift-scan で、`libs.versions.toml`・`package.json`・`pnpm-workspace.yaml` の版と `design/tech-stack.md` の表の一致を機械的に検査する。スクリプトの機能追加なので、文面の修正の経路 (a) でなく、機能か canon の run で扱う。

## 2026-11-02 解消済みの項目が台帳に残り、古い提案のまま次の作業の判断材料になる（教訓の消化・区間外）
- 種別: 規律昇華
- 何が起きたか: 026 は MASTER.md と `ui/` の食い違いを解消し、spec のスコープ外と plan D3 で台帳の 2026-10-26・2026-10-28 の始末を「区間 E で行う」としたが、区間 E で消されないまま残った。台帳の規律（直したコミットの中で消す）とも合っていなかった。
- 提案: `.claude/skills/tsod-ship/references/drift-checklist.md` の検査項目に、spec・plan が区間 E で始末するとした台帳の項目と、機能が解消した事項が `tasks/lessons.md` に残っていないかを見る1行を足す。

## 2026-11-02 規約を変える提案に、同じ文面を持つ別のファイルが挙がっていない（教訓の消化・区間外）
- 種別: 規律昇華
- 何が起きたか: B／C の判定の項目は `tsod-spec` だけを挙げたが、`tsod-screen-table` の UI 判定にも同じ文があった。`ui/` の扱いの項目は `ui-design.md` だけを挙げたが、`web-agent.md` と `web-vue.md` にも「書かない」「編集禁止」があった。どちらも直す前の grep で分かった。
- 提案: `.claude/skills/tsod-workflow/references/canon-boundary.md` の「同じ規約・同じ手順が…」の項に、`.claude/**` の中の複数のファイルにも同じ文面がありうるので、直す前に grep する、を足す。

## 2026-11-02 数行の文面の修正でも、2 つの Skill にまたがると経路 (b) の条件に当たる（教訓の消化・区間外）
- 種別: 矛盾是正
- 何が起きたか: `canon-boundary.md` の経路 (b) の条件「複数の Skill にまたがる手順の変更」に、試作の位置と B／C の判定の文面の修正が当たった。手順を増やさない各 1〜2 行の修正で、ユーザーの確認のうえ例外として経路 (a) で直した（3b1052e）。
- 提案: 同文書の経路の表で、(a) の条件を「手順を増減しない文面の修正（複数ファイルでも可）」に、(b) の条件を「手順の増減を伴う変更」に改める。

## 2026-11-02 契約の型を使う境界が規約に書かれていない（機能029・区間A）
- 種別: 規律昇華
- 何が起きたか: `lib/weapons/types.ts` の `WeaponPayload.element.type` が `string` のままで契約の列挙とずれ、`lib/api/weapons.ts` の `Omit` の差し替えと `lib/builds/payload.ts` のキャストで吸収していた。`lib/api/schema` の import は事実として `lib/api/` の中だけだが、規約に書かれていない（029 decisions.md Q120）。
- 提案: 029 のマージの後に、`.claude/rules/web-vue.md` に節を足す（経路 (a)）。`lib/api/schema.ts` を import するのは `lib/api/` の中だけにする。端末に保存する型などの web の型は自前で持ち、`lib/api/` の要求の型は差し替えずに契約の型を使って、ずれを型検査で検出する。直す前に `.claude/**` の同じ文面を grep する。


## 2026-11-02 @MockitoSpyBean の Spring Data リポジトリでは callRealMethod が使えず、楽観ロックの競合テストの作り方が規約に無い（機能029・区間D）
- 種別: 規律昇華
- 何が起きたか: plan D1 の主案（`doAnswer` で `saveAndFlush` の直前に `version` を進めて `callRealMethod()`）は、リポジトリがインターフェースのプロキシのため `Cannot call abstract real method on java object!` で動かなかった。レビューで、detach 済みの実体を finder から取り、jdbc で `version` を進め、finder を `doReturn(Optional.of(古い実体))` で差し替える形なら本物の楽観ロックの失敗を起こせると分かった（078c7c5）。
- 提案: `.claude/rules/api-spring.md` に、楽観ロックの競合は `doThrow` で模擬せず、finder 差し替えで本物の失敗を起こす（`callRealMethod` は使えない）、と足す（経路 (a)）。直す前に `.claude/**` の同じ文面を grep する。

## 2026-11-02 apps/web/tsconfig.e2e.json に DOM 型が無く、evaluate 内のブラウザ API で e2e 全体が起動しない（機能029・区間D）
- 種別: 規律昇華
- 何が起きたか: `locator.evaluate` の中で `window`・`getComputedStyle` を使うと `vue-tsc` が落ち、webServer が exit 2 で起動せず e2e が全件走らない。029 の `md-outline-hover.spec.ts` は `globalThis` を最小の型にキャストして回避した。
- 提案: `.claude/rules/web-vue.md` の E2E の節に、`evaluate` 内でブラウザ API を使うときは最小の型で受ける（`tsconfig.e2e.json` に DOM 型は無い）と足す。型の置き場を `e2e/support/` の補助にするか `lib: ["DOM"]` を足すかは、次に必要になった機能で決める。

## 2026-11-02 MASTER.md の「小見出し（刻印風）」が実装に1か所も無く、既存の h3 と標準が食い違っている（機能022・区間B）
- 種別: 矛盾是正
- 何が起きたか: `design-system/skillweave/MASTER.md`「小見出し（刻印風）」は角と線の付いた形を定めるが、`apps/web/src/main` に実装は無く、既存の h3（`RequiredSkillsCard.vue`・`SkillDialog.vue` のフッター・`ExcludeCard.vue`）は `text-xs font-bold` の文字だけである。026 の整合でも対象にならなかった。022 の画面設計は分類の見出しに標準の形を採ったので、同じダイアログのフッターの h3 と形が違う状態になる。
- 提案: 既存の h3 を標準の形へ揃えるか、MASTER.md の節を「区切りが要る一覧の見出しだけに使う」と狭めるかを決める（行き先: `design-system/skillweave/MASTER.md`「小見出し（刻印風）」、揃えるなら別の機能として起票する）。022 ではどちらも変えない。

## 2026-11-02 Playwright の `hasNot` と `pressed: false` のロケーターで E2E の期待が空振りした（機能022・区間D）
- 種別: 規律昇華
- 何が起きたか: `locator.filter({ hasNot })` に `dialog.getByRole(...)` のような親起点のロケーターを渡すと、要素の内側を起点に探されて何も除外されなかった。`getByRole('button', { pressed: false }).first()` を変数に持つと、クリック後に別のボタンへ解決し直された。どちらも `apps/web/e2e/skill-category.spec.ts` の初回の実行で落ちて分かった（e2e-agent の完了報告）。
- 提案: `.claude/rules/web-vue.md` の E2E の項に、`hasNot` には `page` 起点のロケーターを渡す、状態で絞ったロケーターはクリック後の確認に使い回さない、の2行を足す。

## 2026-11-03 未登録のビルドスクリプトを持つ依存があると、allowBuilds がマップ形式でも pnpm add が pnpm-workspace.yaml を書き足す（公開作業・区間外）
- 種別: 規律昇華
- 何が起きたか: wrangler 4.153.0 を `pnpm add` したとき、`allowBuilds` が正しいマップ形式でも、ビルドスクリプトを持つ未登録の依存（`esbuild`・`workerd`）について、pnpm が `pnpm-workspace.yaml` に `set this to true or false` を書き足した。`pnpm-workspace.md` の「`allowBuilds` はマップ形式」節は、リスト形式で書いたときの現象としてしか書いていない。確認して両方を `false` にした（PR #82）。
- 提案: `.claude/rules/pnpm-workspace.md` の「`allowBuilds` はマップ形式」節に、形式が正しくても、依存の追加で未登録のビルドスクリプトを持つ依存が入ると書き足されることがある、と足す。`pnpm add` の後に `git diff pnpm-workspace.yaml` で確かめ、`set this to true or false` が残っていれば、依存ごとに真偽を決める（経路 (a)）。

## 2026-11-03 test:e2e のビルドには OCR の測定ページが入るので、その後の dist はデプロイに使えない（公開作業・区間外）
- 種別: 規律昇華
- 何が起きたか: `apps/web/playwright.config.ts` の `webServer` は `SWV_OCR_MEASURE=1` でビルドし、`apps/web/vite.config.ts` がこのとき測定用のページ（`e2e/measure/charm-ocr/index.html`）を入力に足す。`pnpm --filter @swv/web run test:e2e` の後の `apps/web/dist` には、そのページが入っている。
- 提案: 公開の手順（Q88 で `design/` に記録する）に、デプロイの直前に `pnpm build` をやり直す、を入れる。`.claude/rules/web-vue.md` の E2E の項にも、`test:e2e` の後の `dist` は配備物でない、と足す（経路 (a)）。

## 2026-11-03 oauth2Login は接続元のアドレスを認証の詳細としてセッションの行に保存する（機能030・区間A）
- 種別: 規律昇華
- 何が起きたか: `OAuth2LoginAuthenticationFilter` が `WebAuthenticationDetails`（`remoteAddress` を含む）を認証に付けるので、Spring Session JDBC では `spring_session_attributes` の `SPRING_SECURITY_CONTEXT` に入る。一時テストで実際の行を確認した（`specs/030-privacy-notice/decisions.md` Q137）。「DB に書かない」は `users` だけを見ると誤り、`DiscordOAuth2UserService` のコメントも表示名について同じ誤りをしていた。
- 提案: `.claude/rules/api-spring.md` に、セッションへ入れる主体と認証の詳細はそのまま DB に直列化されるので、DB に何が残るかを述べるときはセッションの行も確かめる、と足す（経路 (a)）。

## 2026-11-03 配信経路が挿入するスクリプトは、リポジトリの検索では見つからない（公開作業・区間外）
- 種別: 規律昇華
- 何が起きたか: 030 は「アクセス解析を入れていない」を `apps/web` の検索で確かめて `/privacy` に書いたが、デプロイすると Cloudflare がビーコン（`static.cloudflareinsights.com/beacon.min.js`）を HTML に挿入し、ブラウザが `/cdn-cgi/rum` へ計測値を送った。`Accept: text/html` を付けない `curl` の応答には入らず、ブラウザの通信先を見て分かった。
- 提案: 外部への送信について表記するときは、配信経路を通した本番の画面で、ブラウザの通信先を確かめる、を行き先のルールに足す（行き先: `.claude/rules/web-vue.md`。経路 (a)）。

## 2026-11-03 ExternalTextLink のリンクは exact: true で探すと見つからない（機能032・区間D）
- 種別: 規律昇華
- 何が起きたか: e2e で `getByRole('link', { name, exact: true })` を使ったところ、`ExternalTextLink.vue` が末尾に sr-only の「（新しいタブで開く）」を付けるためアクセシブルネームが完全一致せず落ちた。部分一致に直して通った。
- 提案: `.claude/rules/web-vue.md` の Playwright の `exact: true` の注意に、`ExternalTextLink` のリンクは例外（アクセシブルネームに「（新しいタブで開く）」が付く）、と足す（経路 (a)）。直す前に `.claude/**` の同じ文面を grep する。

## 2026-11-03 テスト配置の規約が apps/web/worker のテストに当てはまらない（機能031・区間C）
- 種別: 矛盾是正
- 何が起きたか: `.claude/skills/impact-scope/conventions.md` の web 単体の規約は、`src/main` と同じ相対パスに置くことと `@/` での import を前提にしている。`apps/web/worker/**` は `src/main` の外で `@/` が届かない。031 は `specs/031-api-proxy/plan.md` の D8 で、`apps/web/src/test/worker/` に置いて相対パスで import すると決めた。
- 提案: `conventions.md` の web 単体の項に、`apps/web/worker/**` のテストの置き場所と import の形を足す（経路 (a)）。

## 2026-11-04 Google Cloud の料金ページは WebFetch で本文が取れない（公開作業・区間外）
- 種別: 規律昇華
- 何が起きたか: `cloud.google.com/*/pricing` は WebFetch だとタイトルだけが返るが、`curl` で取った HTML には本文と地域ごとの単価（埋め込みの JSON）が入っている。既定の表示は `us-central1` の単価で、Singapore は Tier 2 で約 1.4 倍だった。plan.md は「料金ページの本文を読めていない」のまま残っていた。
- 提案: `.claude/skills/tsod-workflow/references/judgment.md` に、WebFetch で本文が空のときは HTML を直接取って確かめること、料金表は対象の地域の値を読むことを足す。

## 2026-11-07 憲法の「http.ts を使う」規定が apps/web/worker/** に及ぶかが書かれていない（機能034・区間D）
- 種別: 矛盾是正
- 何が起きたか: `CLAUDE.md` の憲法は Web の HTTP クライアントに `apps/web/src/main/lib/http.ts` を使うと定める。Worker（031・034）は素の `fetch` を使い、`tsconfig.node.json` の include の制約（`specs/034-api-proxy-id-token/plan.md` の D3）で `http.ts` を import できない。reviewer が適用範囲を判断できなかった。
- 提案: `CLAUDE.md` の該当の憲法に、適用は `apps/web/src/main/**`（ブラウザ）で、`apps/web/worker/**` は素の `fetch` を使う、と明記する（人間の明示指示を要する。経路 (a)）。

## 2026-11-07 ローカルの SonarQube の DB が、compose のイメージの版と合わず起動しない（機能034・区間D）
- 種別: 規律昇華
- 何が起きたか: `scripts/sonar-local.sh` がイメージを引き直したところ、2026-10-04 に作った組込み DB が新しい版（`docker/compose.sonar.yaml` の `sonarqube:26.10.0.133078-community`）に合わず `DB_MIGRATION_NEEDED` で止まった。組込み DB は移行できない（`/api/system/migrate_db` が `NOT_SUPPORTED`）。ユーザーの承認のうえ `docker compose -f docker/compose.sonar.yaml down -v` で作り直して直った。web-agent は原因を環境と見て報告したが、メインでの復旧に時間がかかった。
- 提案: `.claude/skills/tsod-verify/` の注意書きに、`--sonar-area` が「DB の移行が要る」で落ちたら `down -v` で作り直す（ローカルの解析履歴が消えるのでユーザーの承認を取る）手順を足す（経路 (a)）。

## 2026-11-15 solver の src/main に ES2023 の配列メソッドを使うと、solver 単体は通っても web の type-check・build が落ちる（機能017・区間D）
- 種別: 規律昇華
- 何が起きたか: solver-agent が `reverseLookup.ts` で `toSorted` を使った。solver の `lib` は ES2024 で solver 単体の検証は通ったが、web の `tsconfig.app.json` の `lib` が es2023 未満で、web の型検査が solver のソースも読むため `vue-tsc --build` が落ちた。メインが `[...candidates].sort` に直した（直接修正）。
- 提案: `.claude/rules/solver.md` に、`packages/solver/src/main` は web の型検査も通る（web の `lib` に合わせる）ので、ES2023 以降の標準ライブラリ（`toSorted` など）を使わない、と足す（経路 (a)）。直す前に `.claude/**` の同じ文面を grep する。

## 2026-11-16 薄仕様の受入基準が、後の機能で改めた性能の基準（006 Q36）を引いたまま承認された（機能038・区間C）
- 種別: 規律昇華
- 何が起きたか: 038 の spec.md AC-10 は「火力の最大化の検索 1 回の合計時間の最大が 3 秒を超えたら止める（006 decisions.md Q36）」とした。画面の基準は 024 decisions.md Q50 で「1 件目までの時間の最大。届かなければ 5 秒に読み替え。合計時間は基準にしない」に改められており、現行の記録（`design/tech-stack.md` の 024 の節）でも合計時間は 30 秒の打ち切りに達している。字義どおりでは測る前から止まるため、区間 C の plan D16 で Q50 の基準に読み替え、ゲート C-1 で承認を取った。
- 提案: `.claude/skills/tsod-spec/` の受入基準を書く手順に、過去の decisions.md の基準（性能の目標など）を引くときは、`design/tech-stack.md` の最新の記録と後の機能の decisions.md で改定されていないかを grep で確かめる、と足す（経路 (a)）。

## 2026-11-17 構造化ログの形式を確かめるテストは、先に走った prod の起動が残す System プロパティで平文の起動まで JSON になる（機能041・区間D）
- 種別: 規律昇華
- 何が起きたか: `StructuredLogRequestTest`（`@SpringBootTest` の prod）が先に走ると、同じ JVM の次の `SpringApplication.run`（training・local）が構造化ログになった。`logging.structured.format.console` を設定しないプロファイルでは `LoggingSystemProperties` が System プロパティ `CONSOLE_LOG_STRUCTURED_FORMAT` を消さないため。`StructuredLogStartupTest` の `@BeforeEach` で `CONSOLE_LOG_STRUCTURED_FORMAT`・`FILE_LOG_STRUCTURED_FORMAT` を `System.clearProperty` して直した（api-agent の報告）。また、テスト下ではメインクラスが `GradleWorkerMain` と推定され、起動メッセージが `Starting SkillweaveApplication` にならない。
- 提案: `.claude/rules/api-spring.md` に、ログの形式を確かめるテストは `SpringApplication.run` を明示して起動し、前に `CONSOLE_LOG_STRUCTURED_FORMAT`・`FILE_LOG_STRUCTURED_FORMAT` を消す。キャッシュしたコンテキストはログの仕組みを作り直さない。起動メッセージの照合は `using Java` にする、と足す（経路 (a)）。

## 2026-11-18 Sonar の領域モード（web）は apps/web/worker を解析しない（機能042・区間C）
- 種別: 矛盾是正
- 何が起きたか: 042 は `sonar-project.properties` の `sonar.sources` に `apps/web/worker` を足すが、`scripts/sonar-local.sh` の `--area web` は対象のパス（`AREA_PATHS`）と `-Dsonar.sources` を `apps/web/src/main`・`apps/web/src/test`・`apps/web/e2e` に固定しているので、`verify.mjs --sonar-area web` の 0 件は Worker を含まない。042 は plan の D9 で、メインの全体解析（`--sonar`）で凌ぐ。
- 提案: `scripts/sonar-local.sh` の web の `AREA_PATHS` と `-Dsonar.sources` に `apps/web/worker` を足す（検査機構なので人間の明示指示を要する。区間の外の `chore/*` で行う）。

## 2026-11-19 総当たりと比べるソルバーのテストは、全構成を配列で持つとスタックが溢れ、件数の比較は組の数で崩れる（機能023・区間D）
- 種別: 規律昇華
- 何が起きたか: solver-agent の報告。`support/bruteForce.ts` で全構成を配列に持ち続け `Math.max(...全件)` で最大を取ると、候補が多いときに「Maximum call stack size exceeded」になった。防具と護石の組ごとに要約してから比べて直した。また、総当たりとの比較で、組の数が `maxResults`（30）を超えると件数が一致しない。件数の比較は `min(組の数, maxResults)` にする。
- 提案: `.claude/rules/solver.md` に、総当たりの比較テストは、全件を配列に持って `Math.max(...)` を取らず（組ごとに要約する）、件数は `min(組の数, maxResults)` で比べる、と足す（経路 (a)）。

## 2026-12-05 目的が feasible の検索結果の先頭に頼る e2e が、highs の版上げで壊れた（Dependabot の取り込み・区間外）
- 種別: 規律昇華
- 何が起きたか: Dependabot の #172・#173 で `highs` が 1.15.4 → 1.16.0 に上がり、`apps/web/e2e/armor-lock-exclude.spec.ts` の AC-11(c) がタイムアウトした。テストは「除外前の先頭の構成に装飾品が付く」ことを前提にしていたが、1.16.0 では同じ条件の 10 構成すべてが防具だけで条件を満たした。どちらの版の解も、独立の検算で違反は無かった（ブランチ `chore/020-e2e-exclude-solver-agnostic` で是正）。
- 提案: `.claude/rules/web-vue.md` の「ビルド設定とテストの落とし穴」節に、目的が feasible の検索結果の順序・装飾品の有無を e2e の前提にしない、前提は条件から一意に決まる性質に置く、と足す（経路 (a)）。直す前に `.claude/**` の同じ文面を grep する。

## 2026-12-05 Dependabot で @playwright/test が上がると、手元の e2e がブラウザ未導入で起動しない（Dependabot の取り込み・区間外）
- 種別: 規律昇華
- 何が起きたか: #173 の手元の再現で、`@playwright/test` 1.65.1 が使う `chromium_headless_shell-1255` が `~/.cache/ms-playwright/` に無く、e2e が起動しなかった。`playwright install chromium` で解消した。
- 提案: `.claude/skills/tsod-workflow/references/deps-review.md` の「Dependabot の PR」節に、`@playwright/test` の版が変わる PR を手元で検証するときは `pnpm --filter @swv/web exec playwright install chromium` を先に実行する、と足す（経路 (a)）。

## 2026-12-05 springdoc のパッチが推移的に swagger-core のメジャーを引き上げ、contractTest が壊れた（依存更新の棚卸し 2026Q4・区間外）
- 種別: 規律昇華
- 何が起きたか: springdoc 3.2.0→3.2.1 で依存が `swagger-core-jakarta` 2.2.55 から `swagger-core` 3.0.0（Jackson 3）に変わり、swagger-parser 2.1.x が要求する `swagger-core` 2.2.x と同じ座標で競合して 3.0.0 に解決された。Jackson 2 の `JavaTimeModule` が消え、`OpenAPIV3Parser` の初期化で `NoClassDefFoundError`（#171）。Dependabot のパッチのまとめ PR でも推移的依存のメジャーが入りうる。
- 提案: `.claude/rules/api-spring.md` に、Gradle のまとめ PR で失敗したら `./gradlew dependencyInsight --dependency <座標>` で推移的依存のメジャーの変化を先に確かめる、を足す（経路 (a)）。

## 2026-12-06 highs のマイナー（1.16.0）で、画面の expectedDamage の 1 件目までが 5 秒の基準を割った。週次の PR では測っていなかった（依存更新の棚卸し 2026Q4・区間外）
- 種別: 規律昇華
- 何が起きたか: Dependabot のまとめ PR（#173）で `highs` が 1.15.4 → 1.16.0 に上がり、CI は緑でマージされた。棚卸しで画面の測定を新旧交互に 2 組取ると、1.16.0 は `expectedDamage` の 1 件目までの最大が 7476・7461 ms（1.15.4 は 4363・4882 ms）で 5 秒の基準を割った。Node の測定（`solveBuilds.measure.ts`）では逆に 1.16.0 がやや速く、Node だけでは見逃していた。1.15.4 に戻し、Dependabot で highs を止めた（design/tech-stack.md「HiGHS 1.16.0 のブラウザの Worker での再測定」）。
- 提案: `.claude/skills/tsod-workflow/references/deps-review.md` に、highs の版を変える PR は Dependabot から来ない（ignore 済み）ので、棚卸しで画面の測定（`pnpm --filter @swv/web run measure --workers=1`）を新旧の版で交互に取ってから上げる、Node の測定だけで判断しない、と足す（経路 (a)）。
