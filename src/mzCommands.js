"use strict";

function eventCommand(code, parameters = [], indent = 0) {
  return { code, indent, parameters };
}

function commentLines(text, indent = 0) {
  const lines = String(text).split("\n");
  return lines.map((line, index) => eventCommand(index === 0 ? 108 : 408, [line], indent));
}

function aiMetaCommands(eventSpec) {
  const meta = {
    managedBy: "rpgmaker-mcp",
    sceneId: eventSpec.sceneId,
    source: eventSpec.source,
    generator: eventSpec.generator || "builder-v1",
    version: eventSpec.version || 1,
    hash: eventSpec.hash
  };
  return commentLines(`@AI_META\n${JSON.stringify(meta, null, 2)}`);
}

function annotation(name, payload, indent = 0) {
  return commentLines(`@${name} ${JSON.stringify(payload)}`, indent);
}

function audio(name) {
  return { name, volume: 90, pitch: 100, pan: 0 };
}

function toMzCommands(eventSpec) {
  const commands = [...aiMetaCommands(eventSpec)];

  for (const command of eventSpec.commands || []) {
    switch (command.type) {
      case "show_text_ref":
        commands.push(...annotation("SHOW_TEXT_REF", {
          commandId: command.commandId,
          textRef: command.textRef,
          speaker: command.speaker
        }));
        break;
      case "show_picture_ref":
        commands.push(...annotation("SHOW_PICTURE_REF", {
          commandId: command.commandId,
          imageId: command.imageId
        }));
        break;
      case "face":
        commands.push(...annotation("FACE", {
          commandId: command.commandId,
          actorId: command.actorId,
          face: command.face
        }));
        break;
      case "move_to":
        commands.push(...annotation("MOVE_TO_ANCHOR", {
          commandId: command.commandId,
          actorId: command.actorId,
          anchor: command.anchor
        }));
        break;
      case "play_se":
        commands.push(eventCommand(250, [audio(command.name || "")]));
        break;
      case "play_bgm":
        commands.push(eventCommand(241, [audio(command.name || "")]));
        break;
      case "wait":
        commands.push(eventCommand(230, [Number(command.frames) || 0]));
        break;
      case "switch": {
        const id = Number(command.switchId);
        commands.push(eventCommand(121, [id, id, command.value ? 0 : 1]));
        break;
      }
      case "choice":
        commands.push(eventCommand(102, [(command.choices || []).map((choice) => choice.label), 0, 0, 2, 0]));
        (command.choices || []).forEach((choice, index) => {
          commands.push(eventCommand(402, [index, choice.label]));
          commands.push(eventCommand(119, [choice.target], 1));
        });
        commands.push(eventCommand(404, []));
        break;
      case "label":
        commands.push(eventCommand(118, [command.label]));
        break;
      case "jump":
        commands.push(eventCommand(119, [command.label]));
        break;
      case "call_common_event": {
        const numericId = Number.parseInt(command.commonEventId, 10);
        if (Number.isInteger(numericId) && String(numericId) === String(command.commonEventId)) {
          commands.push(eventCommand(117, [numericId]));
        } else {
          commands.push(...annotation("CALL_COMMON_EVENT_REF", {
            commandId: command.commandId,
            commonEventId: command.commonEventId
          }));
        }
        break;
      }
      default:
        commands.push(...annotation("UNSUPPORTED_COMMAND", command));
        break;
    }
  }

  commands.push(eventCommand(0, []));
  return commands;
}

function triggerToMz(trigger) {
  const map = {
    action: 0,
    player_touch: 1,
    event_touch: 2,
    autorun: 3,
    parallel: 4
  };
  return map[trigger] ?? 0;
}

function makeEvent(eventId, eventSpec, anchor) {
  return {
    id: eventId,
    name: eventSpec.eventName,
    note: "",
    pages: [
      {
        conditions: {
          actorId: 1,
          actorValid: false,
          itemId: 1,
          itemValid: false,
          selfSwitchCh: "A",
          selfSwitchValid: false,
          switch1Id: 1,
          switch1Valid: false,
          switch2Id: 1,
          switch2Valid: false,
          variableId: 1,
          variableValid: false,
          variableValue: 0
        },
        directionFix: false,
        image: {
          characterIndex: 0,
          characterName: "",
          direction: anchor.direction || 2,
          pattern: 1,
          tileId: 0
        },
        list: toMzCommands(eventSpec),
        moveFrequency: 3,
        moveRoute: { list: [{ code: 0, parameters: [] }], repeat: true, skippable: false, wait: false },
        moveSpeed: 3,
        moveType: 0,
        priorityType: 1,
        stepAnime: false,
        through: false,
        trigger: triggerToMz(eventSpec.trigger),
        walkAnime: true
      }
    ],
    x: anchor.x,
    y: anchor.y
  };
}

function extractAiMeta(event) {
  const list = event && event.pages && event.pages[0] && event.pages[0].list;
  if (!Array.isArray(list)) return null;
  const first = list[0];
  if (!first || first.code !== 108 || first.parameters[0] !== "@AI_META") return null;
  const jsonLines = [];
  for (let i = 1; i < list.length; i += 1) {
    if (list[i].code !== 408) break;
    jsonLines.push(list[i].parameters[0]);
  }
  try {
    return JSON.parse(jsonLines.join("\n"));
  } catch {
    return null;
  }
}

module.exports = {
  eventCommand,
  toMzCommands,
  makeEvent,
  extractAiMeta
};
