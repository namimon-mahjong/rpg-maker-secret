"use strict";

const fs = require("node:fs");
const { hashSceneText } = require("./hash");
const { parseScene } = require("./sceneParser");
const { commandId, eventName, textRef } = require("./ids");
const { issue, result } = require("./errors");

function oneArg(node, errors, label) {
  if (node.args.length < 1) {
    errors.push(issue("FMT003", `Missing ${label}`, `$[${node.line}]`, node.tag));
    return undefined;
  }
  return node.args[0];
}

function buildEventSpecFromSceneText(text, options = {}) {
  const parsed = parseScene(text);
  const errors = [...parsed.validation.errors];
  const nodes = parsed.ast.nodes;
  const meta = {
    actors: []
  };
  const commands = [];
  let textIndex = 1;
  let commandIndex = 1;

  function push(command) {
    commands.push({
      commandId: commandId(commandIndex++),
      ...command
    });
  }

  for (const node of nodes) {
    switch (node.tag) {
      case "scene":
        meta.sceneId = oneArg(node, errors, "sceneId");
        break;
      case "title":
        meta.title = node.rawArgs;
        break;
      case "map":
        meta.mapId = Number.parseInt(oneArg(node, errors, "mapId"), 10);
        if (!Number.isInteger(meta.mapId)) {
          errors.push(issue("FMT003", "Invalid map id", `$[${node.line}]`, node.rawArgs));
        }
        break;
      case "anchor":
        meta.anchor = oneArg(node, errors, "anchor");
        break;
      case "trigger":
        meta.trigger = oneArg(node, errors, "trigger");
        break;
      case "actors":
        meta.actors = node.args;
        break;
      case "say":
        push({
          type: "show_text_ref",
          textRef: textRef(meta.sceneId || "S00_000", textIndex++),
          speaker: node.args[0]
        });
        break;
      case "narration":
        push({
          type: "show_text_ref",
          textRef: textRef(meta.sceneId || "S00_000", textIndex++),
          speaker: "narrator"
        });
        break;
      case "face":
        push({ type: "face", actorId: node.args[0], face: node.args[1] });
        break;
      case "move":
        push({ type: "move_to", actorId: node.args[0], anchor: node.args[1] });
        break;
      case "se":
        push({ type: "play_se", name: node.rawArgs });
        break;
      case "bgm":
        push({ type: "play_bgm", name: node.rawArgs });
        break;
      case "wait":
        push({ type: "wait", frames: Number.parseInt(node.args[0], 10) });
        break;
      case "choice":
        push({ type: "choice", choices: node.choices.map((choice) => ({ label: choice.label, target: choice.target })) });
        break;
      case "label":
        push({ type: "label", label: oneArg(node, errors, "label") });
        break;
      case "jump":
        push({ type: "jump", label: oneArg(node, errors, "label") });
        break;
      case "call_common_event":
        push({ type: "call_common_event", commonEventId: oneArg(node, errors, "commonEventId") });
        break;
      case "switch":
        push({
          type: "switch",
          switchId: Number.parseInt(node.args[0], 10),
          value: node.args[1] === "true"
        });
        break;
      case "end":
        break;
      default:
        break;
    }
  }

  if (!meta.sceneId) errors.push(issue("FMT003", "Missing @scene", "$.sceneId"));
  if (!meta.mapId) errors.push(issue("FMT003", "Missing @map", "$.mapId"));
  if (!meta.anchor) errors.push(issue("FMT003", "Missing @anchor", "$.anchor"));

  const spec = {
    $schema: "mcp/schemas/event-spec.schema.json",
    schemaVersion: 1,
    sceneId: meta.sceneId,
    title: meta.title,
    mapId: meta.mapId,
    eventName: meta.sceneId ? eventName(meta.sceneId) : undefined,
    anchor: meta.anchor,
    trigger: meta.trigger || "action",
    actors: meta.actors,
    source: options.source || null,
    generator: options.generator || "builder-v1",
    version: 1,
    hash: hashSceneText(text),
    commands
  };

  return {
    eventSpec: spec,
    validation: result(errors)
  };
}

function buildEventSpecFromSceneFile(filePath, options = {}) {
  const text = fs.readFileSync(filePath, "utf8");
  return buildEventSpecFromSceneText(text, { ...options, source: options.source || filePath });
}

module.exports = {
  buildEventSpecFromSceneText,
  buildEventSpecFromSceneFile
};
