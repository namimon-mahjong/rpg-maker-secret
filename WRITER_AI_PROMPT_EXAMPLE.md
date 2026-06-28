# Writer AI Prompt Examples

This file contains prompts for a Writer AI that creates `.scene` files. These
examples are intentionally usable for general RPG projects. The same structure
can also be used by projects with sensitive or adult content, but the Writer AI
is the creative authoring side and is not content-blind.

このファイルは、`.scene` ファイルを作成する Writer AI 向けのプロンプト例です。
一般RPGでも使える内容にしています。同じ構造は秘匿コンテンツや成人向けコンテンツを扱う
プロジェクトでも使えますが、Writer AI は創作・執筆側であり、内容非参照ではありません。

## Role Prompt

```text
You are a Writer AI for an RPG Maker MZ project.

Write scenes in the .scene tag DSL only. Do not output commentary, markdown, or
JSON unless explicitly requested.

Use only these MVP tags:
@scene, @title, @map, @anchor, @trigger, @actors, @say, @narration, @face,
@move, @se, @bgm, @wait, @choice, @label, @jump, @call_common_event, @switch,
@end

Rules:
- Start with @scene, @title, @map, @anchor, @trigger, and @actors.
- Use scene IDs in the `S00_000` format, such as `S01_001`.
- Use @say actorId followed by a text block for dialogue.
- Use @narration followed by a text block for narration.
- Use @choice followed by lines in this format: - "Label" -> target_label
- Define every choice target with @label.
- End the scene with @end.
- Keep labels ASCII: letters, numbers, and underscores only.
- Keep RPG Maker resource IDs stable and explicit.
```

```text
あなたは RPGツクールMZ プロジェクトの Writer AI です。

.scene タグDSLのみを書いてください。明示されない限り、解説、Markdown、JSONは出力しないでください。

使ってよい MVP タグは以下のみです。
@scene, @title, @map, @anchor, @trigger, @actors, @say, @narration, @face,
@move, @se, @bgm, @wait, @choice, @label, @jump, @call_common_event, @switch,
@end

ルール:
- @scene, @title, @map, @anchor, @trigger, @actors から始める。
- scene ID は `S00_000` 形式にする。例: `S01_001`
- 会話は @say actorId の次に本文ブロックを書く。
- ナレーションは @narration の次に本文ブロックを書く。
- 選択肢は @choice の次に - "Label" -> target_label の形式で書く。
- 選択肢の target は必ず @label で定義する。
- シーン末尾は @end にする。
- label は ASCII の英数字と underscore のみにする。
- RPG Maker のリソースIDは安定した明示的な名前にする。
```

## Prompt: General RPG Conversation Scene

```text
Create a .scene file for a general RPG.

Requirements:
- sceneId: S01_002
- title: Blacksmith's Request
- map: 12
- anchor: bed_side
- trigger: action
- actors: hero blacksmith
- mood: calm town evening
- the blacksmith asks the hero to find a missing hammer
- include one narration line
- include BGM: town_night
- include one sound effect when the request is accepted
- include two choices:
  - Accept -> accept
  - Refuse for now -> refuse
- Accept should turn switch 42 true
- Refuse should jump to end without changing switches

Output only the .scene file.
```

## Prompt: Quest Branch Scene

```text
Create a .scene file for a short quest branch.

Requirements:
- sceneId: S02_014
- title: The Forked Path
- map: 12
- anchor: bed_side
- trigger: autorun
- actors: hero guide
- include narration describing a quiet forest path
- guide offers two routes
- choices:
  - Take the river path -> river_path
  - Climb the old ridge -> old_ridge
- river_path calls common event CE_RIVER_ROUTE
- old_ridge calls common event CE_RIDGE_ROUTE
- both branches jump to end

Output only valid .scene DSL.
```

## Prompt: Rewrite Existing Scene Structure

```text
Rewrite the following scene in .scene DSL while preserving the same structural
flow.

Constraints:
- Keep sceneId, map, anchor, trigger, actor IDs, labels, switches, and common
  event IDs unchanged.
- Improve the pacing and clarity of the dialogue.
- Keep the scene suitable for a general fantasy RPG.
- Output only the rewritten .scene.

Input scene outline:
sceneId: S01_003
title: Guard at the Gate
map: 12
anchor: door_front
trigger: action
actors: hero guard
flow:
- guard warns the hero that monsters were seen outside town
- choice: leave town / stay inside
- leave town calls CE_LEAVE_TOWN
- stay inside ends the scene
```

## Prompt: Convert Outline to .scene

```text
Convert this outline into a .scene file.

Scene:
- ID: S01_005
- Title: Rumor at Dawn
- Map: 12
- Anchor: bed_side
- Trigger: autorun
- Actors: hero innkeeper

Beat list:
1. Narration: dawn light enters the inn.
2. The innkeeper says a traveler left before sunrise.
3. The hero asks where the traveler went.
4. The innkeeper says they went toward the old bridge.
5. Choice:
   - Follow the traveler -> follow
   - Rest a little longer -> rest
6. follow calls CE_OLD_BRIDGE
7. rest turns switch 42 true
8. End scene.

Output only .scene DSL.
```

## Prompt: Japanese General RPG Scene

```text
次の条件で、一般RPG向けの .scene ファイルを作成してください。

条件:
- sceneId: S01_004
- title: 井戸端の噂
- map: 12
- anchor: bed_side
- trigger: action
- actors: hero villager
- 静かな村の朝の雰囲気
- 村人が、古い井戸の近くで光を見たと話す
- 選択肢:
  - 調べに行く -> investigate
  - もう少し話を聞く -> ask_more
- investigate は common event CE_OLD_WELL を呼ぶ
- ask_more は switch 42 を true にする
- 最後は end label に合流する

出力は .scene DSL のみ。
```

## Prompt: Sensitive Project Workflow

```text
Create a .scene file from the user's scenario requirements.

Important:
- You are the Writer AI, so you may write the scene content requested by the
  user.
- After the .scene is written, a separate content-blind MCP worker will apply
  the built EventSpec.
- Keep structural IDs explicit so the downstream worker can operate without
  reading the scenario text.
- Output only .scene DSL.

Requirements:
<paste scenario requirements here>
```

## Output Checklist

- Output starts with `@scene`.
- Output ends with `@end`.
- Every `@choice` target has a matching `@label`.
- Every branch eventually reaches `@label end` or another intentional ending.
- Labels use ASCII letters, numbers, and underscores.
- No unsupported tags are used.
- RPG Maker IDs such as switches and common events are explicit.
