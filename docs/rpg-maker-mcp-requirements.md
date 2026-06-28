# RPGツクールMCP 要件定義

## 1. 目的

`.scene` から生成された中間JSONをもとに、RPGツクールプロジェクトへイベントを自動反映する。

MCPは本文・画像の中身を扱わず、RPGツクール構造の操作に限定する。

対象エンジンは RPGツクールMZ とする。

---

# 2. 基本方針

* 本文を読まない
* 画像を解析しない
* `textRef` / `imageId` の参照のみ扱う
* `textRef` / `imageId` の存在確認は専用manifestを参照する
* RPGツクールJSONを直接編集する
* 書き込み前に必ずバックアップする
* 書き込み後にValidatorを通す
* 低レベルJSONをAIに直接触らせない

---

# 3. 対象ファイル

主に以下を扱う。

```text
data/MapXXX.json
data/CommonEvents.json
data/System.json
data/Troops.json
data/Actors.json
data/Switches / Variables 相当情報
```

補助ファイルとして以下を扱う。

```text
mcp/text-manifest.json
mcp/image-manifest.json
mcp/anchor-manifest.json
mcp/project-manifest.json
```

`mcp/` 配下のファイルはゲームデータではなく、Builder / Validator / MCP が共通参照するMCP用データとして扱う。

初期MVPでは `MapXXX.json` のイベント生成に限定する。

---

# 3.1 Manifest要件

manifestは `mcp/` ディレクトリに配置する。

```text
mcp/
    text-manifest.json
    image-manifest.json
    anchor-manifest.json
    project-manifest.json
```

## project-manifest.json

Builder / Validator / MCP が共通参照するプロジェクト仕様情報を持つ。

```json
{
  "schemaVersion": 1,
  "builderVersion": "1.0",
  "validatorVersion": "1.0",
  "dslVersion": "1.0",
  "engine": "RPG Maker MZ",
  "generatedBy": "rpgmaker-mcp"
}
```

DSLやBuilder仕様が将来変更された場合は、`dslVersion` や各ツールバージョンで分岐する。

## text-manifest.json

本文は持たず、`textRef` のID台帳だけを持つ。

```json
{
  "version": 1,
  "texts": {
    "S03_014_LINE_001": {
      "sceneId": "S03_014",
      "speaker": "heroine",
      "status": "active"
    }
  }
}
```

## image-manifest.json

画像内容は持たず、`imageId` のID台帳だけを持つ。

```json
{
  "version": 1,
  "images": {
    "CG_023": {
      "category": "event",
      "status": "active"
    }
  }
}
```

画像パスはMCPがRPGツクールイベント生成に必要な場合のみ持ってよい。ただし画像内容、プレビュー、解析結果は絶対に持たない。

## anchor-manifest.json

AnchorはマップIDごとに管理する。

```json
{
  "version": 1,
  "maps": {
    "12": {
      "bed_side": {
        "x": 10,
        "y": 8,
        "direction": 2
      },
      "door_front": {
        "x": 4,
        "y": 13,
        "direction": 8
      }
    }
  }
}
```

## Manifest生成者

`text-manifest.json` / `image-manifest.json` / `anchor-manifest.json` / `project-manifest.json` は手編集を禁止する。

生成・更新の基本フローは以下とする。

```text
Writer
  -> Format Validator
  -> Builder
  -> Manifest Generator
  -> Validator
```

MCPはmanifestを参照するが、本文や画像実体は参照しない。

---

# 3.2 .scene DSL仕様

`.scene` は Builder の入力であり、Builder / Format Validator / Writer の共通仕様とする。

`.scene` DSLはYAML/JSON寄りではなく、人間・Writer・Reviewerが読み書きしやすいタグ構文とする。

基本形式：

```text
@tag arg1 arg2 ...
```

`.scene` DSLの例：

```text
@scene S03_014
@title 宿屋の夜
@map 12
@anchor bed_side
@trigger autorun
@actors hero heroine

@bgm town_night

@narration
夜の宿屋は静まり返っていた。

@face heroine smile
@say heroine
「おかえり。」

@say hero
「ただいま。」

@move heroine door_front
@se Door1
@wait 30

@label after_talk

@choice
- 「休む」 -> rest
- 「外へ出る」 -> leave

@label rest
@switch 42 true
@jump end

@label leave
@call_common_event CE_LEAVE_INN
@jump end

@label end
@end
```

MVPで扱うタグ：

```text
@scene
@title
@map
@anchor
@trigger
@actors
@say
@narration
@face
@move
@se
@bgm
@wait
@choice
@label
@jump
@call_common_event
@switch
@end
```

読み取り規則：

* `@say actorId` は必ず次行以降の本文ブロックを読む
* `@narration` は必ず次行以降の本文ブロックを読む
* 本文ブロックは次の `@tag` 行、またはEOFまでを対象とする
* `@label` / `@jump` / `@call_common_event` は単行命令とする
* `@choice` は次行以降の `- "label" -> targetLabel` 形式の行を読む
* `@choice` のラベル文字列は ASCII の `"` と日本語の `「」` を許容する
* 複雑な入れ子構造はMVPでは扱わない
* `@end` はscene終端を示す

Builder変換の目安：

```text
@scene             -> sceneId
@title             -> title metadata
@map               -> mapId
@anchor            -> anchor
@trigger           -> trigger
@actors            -> actor validation target
@bgm               -> play_bgm
@narration         -> show_text_ref
@face              -> face
@say               -> show_text_ref
@move              -> move_to
@se                -> play_se
@wait              -> wait
@label             -> label metadata / branch target
@choice            -> choice
@switch            -> switch
@jump              -> jump metadata / branch
@call_common_event -> call_common_event
```

将来拡張タグ：

```text
@if
@else
@endif
@loop
@break
@variable
@picture
@fade_in
@fade_out
```

条件分岐とループはMVPでは扱わない。ただし予約語として扱い、Format Validatorは未知タグとして誤解しないようにする。

`.scene` DSLは本文そのものを持つ側の仕様である。RPGツクールMCPは `.scene` 本文を直接読まず、Builderが生成したEventSpecとmanifestのみを扱う。

Builder入力 `.scene` を正規化した内容をhash対象とする。正規化方式は、改行コード、末尾空白、キー順序などの揺れを排除し、同じ意味の入力が同じhashになるように定義する。

---

# 4. 公開Tool

MCP ToolはAIへ公開する高レベルToolと、MCP内部で使う内部Toolに分ける。

AIには原則として高レベルToolのみを公開する。低レベルJSONやRPGツクールイベントコマンドを直接操作できるToolはAIへ公開しない。

## 読み取り系

```text
read_map(mapId)
list_maps()
list_events(mapId)
list_anchors(mapId)
resolve_anchor(mapId, anchorName)
list_switches()
list_variables()
list_actors()
list_assets()
```

ただし `list_assets()` はファイル名・IDのみ返し、画像の中身やプレビューは返さない。

---

## 書き込み系

```text
create_event(mapId, eventSpec)
update_event(mapId, eventId, eventSpec)
delete_event(mapId, eventId)
create_common_event(commonEventSpec)
update_common_event(commonEventId, commonEventSpec)
save_project()
```

---

## 高レベルTool

AIには基本的にこちらを使わせる。

```text
create_conversation_event(sceneId, mapId, anchorName, eventSpec)
update_scene_event(sceneId, patchSpec)
create_choice_event(sceneId, mapId, anchorName, choices)
create_move_event(sceneId, mapId, actorId, targetAnchor)
create_show_text_ref(textRef)
create_show_picture_ref(imageId)
```

## AI公開Tool MVP

MVPでAIへ公開するToolは以下に限定する。

```text
create_conversation_event(sceneId, mapId, anchorName, eventSpec)
update_scene_event(sceneId, patchSpec)
dry_run_apply(sceneJson)
diff_event(sceneId)
```

## 内部Tool

以下はMCP内部実装用であり、AIへ直接公開しない。

```text
create_event(mapId, eventSpec)
update_event(mapId, eventId, eventSpec)
set_page(eventId, pageSpec)
insert_command(eventId, commandSpec)
write_json(path, json)
backup_json(path)
restore_json(backupId)
```

---

## 検証系

```text
validate_event(eventSpec)
validate_scene_json(sceneJson)
validate_map(mapId)
validate_project()
```

---

## 安全系

```text
backup_project()
restore_backup(backupId)
dry_run_apply(sceneJson)
diff_event(sceneId)
```

MVPのバックアップは変更対象JSON単位で行う。Gitによる差分管理も推奨する。

---

# 5. 禁止Tool

以下は作らない。

```text
read_text(sceneId)
get_scene_text(sceneId)
read_image(imageId)
preview_image(imageId)
describe_image(imageId)
filesystem_read(path)
filesystem_write(path)
```

本文や画像実体を読めるToolは、RPGツクールMCPには持たせない。

---

# 6. EventSpec要件

MCPに渡すイベント仕様は、RPGツクールの生JSONではなく、高レベルな構造にする。

EventSpecは正式なJSON Schemaを持つ。BuilderとValidatorはこのSchemaを共通利用する。

基本構造：

```json
{
  "$schema": "mcp/schemas/event-spec.schema.json",
  "schemaVersion": 1,
  "sceneId": "S03_014",
  "mapId": 12,
  "eventName": "AUTO_S03_014",
  "anchor": "bed_side",
  "trigger": "autorun",
  "source": "story/ch03/S03_014.scene",
  "hash": "e81b...",
  "commands": []
}
```

例：

```json
{
  "$schema": "mcp/schemas/event-spec.schema.json",
  "schemaVersion": 1,
  "sceneId": "S03_014",
  "mapId": 12,
  "eventName": "AUTO_S03_014",
  "anchor": "bed_side",
  "trigger": "autorun",
  "source": "story/ch03/S03_014.scene",
  "hash": "e81b...",
  "commands": [
    {
      "commandId": "CMD_00001",
      "type": "show_text_ref",
      "textRef": "S03_014_LINE_001"
    },
    {
      "commandId": "CMD_00002",
      "type": "move_to",
      "actorId": "heroine",
      "anchor": "door_front"
    },
    {
      "commandId": "CMD_00003",
      "type": "play_se",
      "name": "Door1"
    },
    {
      "commandId": "CMD_00004",
      "type": "switch",
      "switchId": 42,
      "value": true
    }
  ]
}
```

MCP内部でRPGツクールのイベントコマンドへ変換する。

## Command仕様

`commands[].type` は固定列挙とし、Builderは以下以外を出力してはいけない。

```text
show_text_ref
show_picture_ref
move_to
face
wait
play_se
play_bgm
fade_in
fade_out
switch
variable
choice
call_common_event
label
jump
```

各commandは必ず `commandId` を持つ。差分更新は `commandId` を基準に行う。

## ID命名規則

Validatorは以下の命名規則を検証する。

```text
sceneId:   S03_014
textRef:   S03_014_LINE_001
imageId:   CG_023
commandId: CMD_00012
eventName: AUTO_S03_014
actorId:   heroine
```

正規表現の目安：

```text
sceneId:   ^S[0-9]{2}_[0-9]{3}$
textRef:   ^S[0-9]{2}_[0-9]{3}_LINE_[0-9]{3}$
imageId:   ^CG_[0-9]{3}$
commandId: ^CMD_[0-9]{5}$
eventName: ^AUTO_[A-Z0-9_]+$
actorId:   ^[a-z][a-z0-9_]*$
```

---

# 7. Anchor要件

マップ上に演出用Anchorを定義する。

Anchorは `mcp/anchor-manifest.json` で定義する。

Anchor名の例：

```text
door_front
bed_side
window
desk
player_start
```

MCPは `anchorName` を座標へ変換する。

AIに直接 `x, y` を指定させない。

---

# 8. バリデーション要件

書き込み前に確認する。

* mapIdが存在する
* anchorが存在する
* actorIdが存在する
* switchId / variableId が存在する
* textRefが専用manifestに存在する
* imageIdが専用manifestに存在する
* `mcp/project-manifest.json` / `mcp/text-manifest.json` / `mcp/image-manifest.json` / `mcp/anchor-manifest.json` の構造が正しい
* commandsが許可された型だけで構成されている
* commandIdが命名規則に従っている
* eventIdが重複しない
* 自動生成領域以外を上書きしない
* 自動生成イベントのメタコメントが固定フォーマットに従っている
* 既存イベント更新時、メタコメントの `hash` が期待値と一致する

---

# 8.1 エラーコード要件

Validatorが返すエラーは番号化する。

エラーコードはPMや自動修正プロセスが扱いやすいよう、カテゴリ接頭辞を持つ。

```text
FMT001 Unknown tag
FMT002 Missing speaker
FMT003 Invalid DSL syntax

JSON001 Invalid EventSpec schema
JSON002 Unknown command type
JSON003 Unknown actorId
JSON004 Unknown anchor
JSON005 Duplicate commandId
JSON006 Unknown textRef
JSON007 Unknown imageId
JSON008 Invalid id format

MCP001 Protected manual event
MCP002 Hash mismatch
MCP003 Missing AI meta
MCP004 Invalid AI meta format
MCP005 Backup failed
```

Validatorの返却形式は以下を基本とする。

```json
{
  "ok": false,
  "errors": [
    {
      "code": "JSON004",
      "message": "Unknown anchor",
      "path": "$.anchor",
      "value": "bed_side"
    }
  ]
}
```

---

# 9. 自動生成領域

MCPが編集してよいイベントは明示する。

自動生成イベントは、イベント名とメタコメントの二重管理で識別する。

例：

```text
AUTO_S03_014
AUTO_CHAPTER03_*
```

手作業イベントは触らない。

例：

```text
MANUAL_BOSS_EVENT
MANUAL_GIMMICK_001
```

イベントの先頭には固定フォーマットのメタコメントを埋め込む。

```text
@AI_META
{
  "managedBy": "rpgmaker-mcp",
  "sceneId": "S03_014",
  "source": "story/ch03/S03_014.scene",
  "generator": "builder-v1",
  "version": 1,
  "hash": "e81b..."
}
```

メタコメントは Builder / Validator / MCP が読むため、形式を固定する。

各フィールドの意味：

* `managedBy`: MCP管理イベントであることを示す。値は `rpgmaker-mcp` とする
* `sceneId`: 生成元scene ID
* `source`: 生成元 `.scene` ファイルへの参照パス
* `generator`: 生成したBuilderの名前・バージョン
* `version`: メタコメント仕様のバージョン
* `hash`: 正規化済みBuilder入力 `.scene` を識別するハッシュ

`hash` が現在の正規化済みBuilder入力 `.scene` と一致しない場合、MCPは生成元変更または人間による手編集の可能性があると判断し、無条件に上書きしない。

---

# 10. 差分更新要件

全再生成ではなく、差分更新を基本とする。

```json
{
  "sceneId": "S03_014",
  "changes": [
    {
      "op": "replace_command",
      "commandId": "CMD_00008",
      "value": {
        "type": "play_se",
        "name": "Door2"
      }
    }
  ]
}
```

セリフ変更はRPGツクールイベントを変更せず、`textRef` 側の内容更新で対応する。

---

# 11. ログ要件

各操作をログに残す。

* 実行時刻
* 操作Tool
* 対象mapId
* 対象eventId
* sceneId
* 成功/失敗
* エラー内容
* backupId

---

# 12. MVP範囲

最初に作るべき最小構成。

```text
read_map()
list_events()
list_anchors()
resolve_anchor()
create_event()
update_event()
validate_event()
backup_project()
save_project()
```

最初の目標は、1つの `.scene` から1つのイベントを自動生成できること。

---

# 13. 将来拡張

* CommonEvent生成
* 選択肢の高度化
* 条件分岐
* 変数操作
* セルフスイッチ
* 戦闘イベント
* マップ間移動
* プラグインコマンド
* Project Validator
* Skill MCP連携
* Git差分表示
* 自動テストプレイ起動

---

# 14. 最重要制約

RPGツクールMCPは、**ゲーム構造を組み立てるTool**であり、本文や画像を解釈するToolではない。

成人向けコンテンツの実体は、RPGツクールMCPの外側に隔離する。
