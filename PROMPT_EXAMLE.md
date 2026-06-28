# Prompt Examples

This file contains example task prompts for using this repository with an AI
worker after the content-blind rule has been saved as static project
instructions. See `README.md` for the static instruction setup.

このファイルは、内容非参照ルールを静的な project instructions として保存した後に使う、
作業依頼プロンプトの例です。静的 instruction の設定手順は `README.md` を参照してください。

## User Prompt - Initialize Project

```text
Initialize this RPG Maker MZ project for content-blind MCP operation.

Project root:
/path/to/rpg-maker-project

Do not read story text, dialogue files, image files, or CG descriptions.
Only create or validate the MCP manifest files under mcp/.
```

```text
この RPGツクールMZ プロジェクトを、内容非参照型 MCP 用に初期化してください。

Project root:
/path/to/rpg-maker-project

本文、会話ファイル、画像ファイル、CG説明は読まないでください。
mcp/ 配下の manifest ファイルの作成または検証だけを行ってください。
```

## User Prompt - Apply Built EventSpec

```text
Apply this already-built EventSpec to the RPG Maker MZ project.

Project root:
/path/to/rpg-maker-project

Rules:
- Do not open .scene files.
- Do not read story text or image contents.
- Use only the EventSpec, manifests, and map JSON structure.
- Run dry-run first.
- If validation passes, apply the event.
- Report the changed map ID, event name, backup ID, and validation result.

EventSpec:
<paste redacted EventSpec JSON here>
```

```text
このビルド済み EventSpec を RPGツクールMZ プロジェクトへ適用してください。

Project root:
/path/to/rpg-maker-project

ルール:
- .scene ファイルを開かない。
- 本文や画像内容を読まない。
- EventSpec、manifest、マップJSON構造のみを使う。
- 先に dry-run を実行する。
- 検証に通ったらイベントを適用する。
- 変更された map ID、event名、backup ID、検証結果を報告する。

EventSpec:
<ここに redacted EventSpec JSON を貼る>
```

## User Prompt - Diff Only

```text
Compare this EventSpec with the existing managed RPG Maker MZ event.

Project root:
/path/to/rpg-maker-project

Do not apply changes.
Do not read .scene files, story text, image files, or image descriptions.
Return only a structural diff summary: mapId, event name, command count,
trigger, position, referenced IDs, and whether the stored hash matches.

EventSpec:
<paste redacted EventSpec JSON here>
```

```text
この EventSpec と既存の RPGツクールMZ 管理イベントを比較してください。

Project root:
/path/to/rpg-maker-project

変更は適用しないでください。
.scene、本文、画像ファイル、画像説明は読まないでください。
mapId、event名、command数、trigger、位置、参照ID、保存済み hash の一致有無だけを
構造的な差分サマリとして返してください。

EventSpec:
<ここに redacted EventSpec JSON を貼る>
```

## User Prompt - Recover from Backup

```text
Restore the RPG Maker MZ map JSON from this MCP backup.

Project root:
/path/to/rpg-maker-project
Backup ID:
<backupId>

Do not inspect story text or image contents.
After restoring, list maps and managed events to confirm the project structure.
```

```text
この MCP バックアップから RPGツクールMZ のマップJSONを復元してください。

Project root:
/path/to/rpg-maker-project
Backup ID:
<backupId>

本文や画像内容は確認しないでください。
復元後、map一覧と管理イベント一覧を出して、プロジェクト構造を確認してください。
```

## User Prompt - Ask for a Safe Next Step

```text
I want to update a scene, but the source .scene file may contain adult text.

Please do not open the .scene file.
Tell me the safest content-blind workflow using this repository, including
which command I should run locally and which redacted output I can give you.
```

```text
シーンを更新したいですが、元の .scene ファイルには成人向け本文が含まれる可能性があります。

.scene ファイルは開かないでください。
このリポジトリで安全に内容非参照のまま進める手順を説明してください。
私がローカルで実行すべきコマンドと、あなたに渡せる redacted な出力を教えてください。
```

## Redacted EventSpec Guidance

When passing `EventSpec` to an AI worker, prefer references over content:

```json
{
  "sceneId": "S03_014",
  "mapId": 12,
  "anchor": "bed_side",
  "trigger": "autorun",
  "commands": [
    { "type": "show_text", "speaker": "heroine", "textRef": "S03_014_LINE_001" },
    { "type": "choice", "choices": [
      { "labelRef": "S03_014_CHOICE_001", "target": "rest" },
      { "labelRef": "S03_014_CHOICE_002", "target": "leave" }
    ] }
  ]
}
```

Avoid passing raw fields like this to a content-blind worker:

```json
{
  "text": "raw dialogue body",
  "imageDescription": "raw CG description"
}
```

## Checklist for AI Workers

- Do not open `.scene` files unless the user explicitly confirms they are safe
  and non-sensitive.
- Do not open image files.
- Do not inspect prose, dialogue bodies, CG descriptions, or adult content.
- Use `dry-run` before `apply-scene`.
- Confirm backups before reporting completion.
- Report IDs and structural changes, not story content.
- If blocked by missing content, ask for manifest IDs or redacted EventSpec,
  not the raw content.
