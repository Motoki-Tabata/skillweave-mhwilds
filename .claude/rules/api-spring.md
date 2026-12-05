---
paths:
  - apps/api/**
---

# API / Spring Boot 4.1 — 既知の落とし穴

Java パッケージは `io.github.motokitabata.skillweave`。依存・座標まわりの選定（Testcontainers の artifact 座標、`flyway-database-postgresql`、contractTest が契約を swagger-core 3 で読むことなど）は `apps/api/build.gradle.kts` と `apps/api/gradle/libs.versions.toml` に反映済みで、理由は `design/tech-stack.md` の「API（apps/api）」節にある。

## `TestRestTemplate` は `@SpringBootTest(webEnvironment=RANDOM_PORT)` だけでは自動配線されない
Boot 3.x は暗黙で bean 登録されていたが、Boot 4 では
`@AutoConfigureTestRestTemplate`
（`org.springframework.boot.resttestclient.autoconfigure` パッケージ）を
明示しないと `NoSuchBeanDefinitionException` になる。

## Boot 4 で移動したパッケージ
`JdbcSessionProperties` は `org.springframework.boot.session.jdbc.autoconfigure`、
`ConfigDataApplicationContextInitializer` は `org.springframework.boot.test.context` にある。

## Jackson 3（`tools.jackson.databind.ObjectMapper`）へのパッケージ移行
旧 `com.fasterxml.jackson.databind.ObjectMapper` ではなく
`tools.jackson.databind.ObjectMapper` を使う。`com.fasterxml.jackson.*` の
コピペ import は静かに旧世代の互換パッケージへ解決されることがあるため、
import 元パッケージを都度確認する。

## Jackson 3 の要求の読み方
- 既定では `"rarity":"8"` や `8.5` を 8 に変換する。`application.yml` の
  `spring.jackson.mapper.allow-coercion-of-scalars: false` と
  `spring.jackson.deserialization.accept-float-as-int: false` で 400 にしている。全 API に効く。
- `@JsonTypeInfo(use = DEDUCTION)` は、複数の型に当たる値を曖昧として拒否しない。
  `@JsonIgnoreProperties(ignoreUnknown = false)` は既定値と区別できず、`FAIL_ON_UNKNOWN_PROPERTIES=false` を上書きできない。
  型ごとに未知の項目を 400 にするには、record に `@JsonIgnore @JsonAnySetter @Size(max = 0) Map<String, Object> unknown` を持たせる。
- record の省略可能な項目で明示の null だけを拒否するときは、`@JsonSetter(nulls = FAIL)` を使わない（省略まで拒否される）。
  `getNullValue` で拒否し `getAbsentValue` で null を返す deserializer にする。
- plan で Jackson の挙動を決めるときは、区間 C で省略と null の両方を実測する。

## 依存の更新で失敗したら、推移的依存のメジャーの変化を先に確かめる
Dependabot の gradle のまとめ PR は、パッチの更新でも推移的依存のメジャーを引き上げることがある
（springdoc 3.2.1 が swagger-core を 3.0.0 に上げた）。失敗したら、`./gradlew dependencyInsight --dependency <座標>` で
解決された版と、どの依存が引き上げたかを先に確かめる。

## application*.yml のキーは spring-configuration-metadata.json で実在・非推奨を確認する
`application.yml`・`application-*.yml` のキーを追加・変更するときは、該当 jar の
`META-INF/spring-configuration-metadata.json`（`deprecation.level` を含む）で実在と非推奨を
確認する。`level: error` のキーは読まれず、起動も失敗しない（黙って無効化される）。

## 依存の jar とソースは Gradle のキャッシュから探す
依存の jar は `~/.gradle/caches/modules-2/files-2.1/<group>/<artifact>/<version>/<hash>/` にある
（`*-sources.jar` があればソース）。`unzip -l <jar>` で中身を一覧し、`unzip -p <jar> <entry>` で
`META-INF/spring-configuration-metadata.json` などを読む。`Glob` で `<artifact>-<version>*.jar` を探せば、
ハッシュのディレクトリを辿らずに場所が分かる。

## 必須の環境変数は `${VAR:}` で受けて起動時の検証で止める
`${VAR}`（既定値なし）は、未設定でも未解決のプレースホルダが文字列のまま値に入り、アプリが起動する。
必須の環境変数は `${VAR:}`（空の既定値）で受け、起動時の検証（`InitializingBean`・`Assert.hasText`）で
空なら起動を止める。

## 一括 UPDATE（`@Modifying`）の後に読み直すときは flush と clear を付ける
一括 UPDATE の後、同じトランザクションで読み直すときは
`@Modifying(flushAutomatically = true, clearAutomatically = true)` を付ける。
付けないと、0件更新の後の読み直しで永続化コンテキストの古いエンティティを見る。

## `@Version` 付きエンティティの一括 UPDATE と getter
一括 UPDATE は `@Version` を進めないので、`version = version + 1` を明示する。
進めないと、同時の更新が古いスナップショットで削除を上書きし、行を生き返らせる。
`@Version` の getter は `Integer` にする（`int` にすると Spring Data の新規判定で NPE になる）。

## 楽観ロックの競合のテストは、finder を差し替えて本物の失敗を起こす
`doThrow` で `ObjectOptimisticLockingFailureException` を模擬しない。`@MockitoSpyBean` の Spring Data リポジトリは
インターフェースのプロキシなので、`doAnswer` の中の `callRealMethod()` は `Cannot call abstract real method` で動かない。
finder から detach 済みの実体を取り、jdbc で行の `version` を進め、finder を `doReturn(Optional.of(古い実体))` で差し替えると、
`saveAndFlush` で本物の楽観ロックの失敗が起きる。

## セッションの行には、認証の主体と詳細がそのまま入る
Spring Session JDBC は、`SPRING_SECURITY_CONTEXT` を `spring_session_attributes` に直列化する。
`oauth2Login` は `WebAuthenticationDetails`（接続元のアドレスを含む）を認証に付けるので、それもセッションの行に残る。
「DB に何を書くか」を画面や文書に書くときは、`users` などのテーブルだけでなく、セッションの行も確かめる。

## ログの形式を確かめるテストは、前のテストが残す System プロパティを消す
`@SpringBootTest` の prod（構造化ログ）が先に走ると、`CONSOLE_LOG_STRUCTURED_FORMAT`・`FILE_LOG_STRUCTURED_FORMAT` の
System プロパティが残り、同じ JVM の次の起動まで構造化ログになる。`logging.structured.format.console` を設定しないプロファイルは
これを消さない。ログの形式を確かめるテストは、`@BeforeEach` で両方を `System.clearProperty` し、`SpringApplication.run` を明示して起動する
（キャッシュしたコンテキストはログの仕組みを作り直さない）。テスト下ではメインクラスが `GradleWorkerMain` と推定されるので、
起動メッセージは `Starting SkillweaveApplication` でなく `using Java` で照合する。

## 404・409 の例外は機能名を付けず共有する
機能ごとに例外クラスと `ApiExceptionHandler` のハンドラを足さない。
`common/exception` の `ResourceNotFoundException`・`ResourceConflictException` を使う。

## クライアント採番の ID の作成で、主キー違反だけを 409 にする
作成の `saveAndFlush` を `catch (DataIntegrityViolationException e)` で丸ごと捕まえて 409 にしない。
外部キー・CHECK・文字コード（SQLState 22021・22P05）の拒否まで「ID の衝突」に化ける。
主キーの制約名（`pk_<table>_id`）か SQLState 23505 で主キー違反だけを 409 にし、それ以外は投げ直す
（判定は `common/util/PrimaryKeyViolations`）。主キー違反以外が 409 にならないことを Testcontainers のテストで固定する。

## Spring Security の独自 RequestMatcher は `PathPatternRequestMatcher` を使う
Spring Security を導入する機能（認証の機能）から適用する。パスを照合するときは
`PathPatternRequestMatcher` を使い、`request.getRequestURI()`（未デコード）の文字列比較をしない。
Spring MVC はデコード後のパスで照合するため、パーセントエンコードで認可をすり抜けうる。
メソッドの指定は GET と HEAD をそろえる。認可の迂回テスト（エンコードしたパス・HEAD）を必ず置く。
拒否の期待値はステータスを1つに固定する（`isIn(400, 401, 403, 404)` のような幅のある期待値は、
`permitAll` の拡大を見逃す）。`anyRequest().denyAll()` は ERROR ディスパッチにもかかり、ログイン中の
404・500 が 403 に化けるので、ERROR ディスパッチを許可し、化けないことをテストで固定する。
同じパスをメソッド別に複数回書くときの書き方は「Sonar で繰り返し出たルールの避け方（api）」節を参照する。

## エンコード済みパスを送るテストは `URI` で渡す
`TestRestTemplate` に文字列で渡さず `URI` で渡す（文字列だと `%73` が `%2573` に
二重エンコードされる）。テストが狙った形でサーバーに届いているかを確かめる。

## Sonar で繰り返し出たルールの避け方（api）
このルール群の正はここだけ。

- **`java:S1192`（重複リテラル）を URI の定数化で直すと `java:S1075`（URI のハードコード）になる。**
  同じパスを HTTP メソッド別に複数回書くときは、定数ではなく、メソッドとパスを受けて
  `PathPatternRequestMatcher.withDefaults().matcher(method, path)` を返すヘルパーに集約する。
  `requestMatchers(HttpMethod.GET, path)` は HEAD にマッチしないので、HEAD を別行で明示する。
- **`java:S7467`**: 使わない例外パラメータは無名変数 `_` にする（Java 22 以降の書き方）。
- **`java:S5976`**: 入力だけが違う同形のテストは `@ParameterizedTest` にまとめる。

## 最終検証はキャッシュを無効化して実行する
`./gradlew` はタスク結果を `UP-TO-DATE` として再利用するため、直前の
コード変更が反映されないまま緑色の結果を得てしまうことがある。最終検証コマンドは
`--rerun-tasks` 等でキャッシュを無効化して実行し、`UP-TO-DATE` を green と誤認しない。

`--rerun-tasks` が無効化するのは Gradle のタスクキャッシュだけで、**テスト用コンテナに
残ったデータは消えない**。Testcontainers のコンテナは同一実行内で複数のテストクラスが
共有し、前回の実行で作られた行が残っていることもある。起動時の投入処理・初期データが絡む
変更をしたときは、**コンテナを落としてから**
（`docker compose -f docker/compose.yaml down` 相当で、テスト用コンテナも再作成される状態にしてから）
最終検証を1回実行する。まっさらな DB でしか出ない失敗は、そうしないと CI で初めて分かる。
