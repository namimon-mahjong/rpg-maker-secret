"use strict";

const { PATTERNS } = require("./ids");
const { issue, result } = require("./errors");
const { loadManifests, assertManifestShapes } = require("./manifests");

const COMMAND_TYPES = new Set([
  "show_text_ref",
  "show_picture_ref",
  "move_to",
  "face",
  "wait",
  "play_se",
  "play_bgm",
  "fade_in",
  "fade_out",
  "switch",
  "variable",
  "choice",
  "call_common_event",
  "label",
  "jump"
]);

function validateId(name, value, errors, path) {
  if (!PATTERNS[name].test(String(value || ""))) {
    errors.push(issue("JSON008", `Invalid ${name} format`, path, value));
  }
}

function validateEventSpec(eventSpec, options = {}) {
  const errors = [];
  const projectRoot = options.projectRoot || null;
  const manifests = projectRoot ? loadManifests(projectRoot) : null;
  if (manifests) assertManifestShapes(manifests, errors);

  if (!eventSpec || typeof eventSpec !== "object") {
    return result([issue("JSON001", "Invalid EventSpec schema", "$", eventSpec)]);
  }

  validateId("sceneId", eventSpec.sceneId, errors, "$.sceneId");
  validateId("eventName", eventSpec.eventName, errors, "$.eventName");
  if (!Number.isInteger(eventSpec.mapId)) {
    errors.push(issue("JSON001", "mapId must be integer", "$.mapId", eventSpec.mapId));
  }
  if (!eventSpec.anchor) {
    errors.push(issue("JSON004", "Unknown anchor", "$.anchor", eventSpec.anchor));
  }

  if (manifests && eventSpec.mapId && eventSpec.anchor) {
    const mapAnchors = manifests.anchors.maps[String(eventSpec.mapId)] || {};
    if (!mapAnchors[eventSpec.anchor]) {
      errors.push(issue("JSON004", "Unknown anchor", "$.anchor", eventSpec.anchor));
    }
  }

  const knownActors = new Set(eventSpec.actors || []);
  const seenCommands = new Set();
  if (!Array.isArray(eventSpec.commands)) {
    errors.push(issue("JSON001", "commands must be array", "$.commands", eventSpec.commands));
  } else {
    eventSpec.commands.forEach((command, index) => {
      const base = `$.commands[${index}]`;
      validateId("commandId", command.commandId, errors, `${base}.commandId`);
      if (seenCommands.has(command.commandId)) {
        errors.push(issue("JSON005", "Duplicate commandId", `${base}.commandId`, command.commandId));
      }
      seenCommands.add(command.commandId);
      if (!COMMAND_TYPES.has(command.type)) {
        errors.push(issue("JSON002", "Unknown command type", `${base}.type`, command.type));
      }
      if (command.actorId) {
        validateId("actorId", command.actorId, errors, `${base}.actorId`);
        if (knownActors.size && !knownActors.has(command.actorId)) {
          errors.push(issue("JSON003", "Unknown actorId", `${base}.actorId`, command.actorId));
        }
      }
      if (command.speaker && command.speaker !== "narrator") {
        validateId("actorId", command.speaker, errors, `${base}.speaker`);
        if (knownActors.size && !knownActors.has(command.speaker)) {
          errors.push(issue("JSON003", "Unknown actorId", `${base}.speaker`, command.speaker));
        }
      }
      if (command.textRef) {
        validateId("textRef", command.textRef, errors, `${base}.textRef`);
        if (manifests && !manifests.texts.texts[command.textRef]) {
          errors.push(issue("JSON006", "Unknown textRef", `${base}.textRef`, command.textRef));
        }
      }
      if (command.imageId) {
        validateId("imageId", command.imageId, errors, `${base}.imageId`);
        if (manifests && !manifests.images.images[command.imageId]) {
          errors.push(issue("JSON007", "Unknown imageId", `${base}.imageId`, command.imageId));
        }
      }
      if (command.anchor && manifests && eventSpec.mapId) {
        const mapAnchors = manifests.anchors.maps[String(eventSpec.mapId)] || {};
        if (!mapAnchors[command.anchor]) {
          errors.push(issue("JSON004", "Unknown anchor", `${base}.anchor`, command.anchor));
        }
      }
      if (command.type === "wait" && (!Number.isInteger(command.frames) || command.frames < 0)) {
        errors.push(issue("JSON001", "Invalid wait frames", `${base}.frames`, command.frames));
      }
      if (command.type === "switch" && !Number.isInteger(command.switchId)) {
        errors.push(issue("JSON001", "Invalid switchId", `${base}.switchId`, command.switchId));
      }
      if ((command.type === "label" || command.type === "jump") && !PATTERNS.label.test(String(command.label || ""))) {
        errors.push(issue("JSON008", "Invalid label format", `${base}.label`, command.label));
      }
      if (command.type === "choice") {
        if (!Array.isArray(command.choices) || command.choices.length === 0) {
          errors.push(issue("JSON001", "Choice requires items", `${base}.choices`, command.choices));
        } else {
          command.choices.forEach((choice, choiceIndex) => {
            if (!choice.label) {
              errors.push(issue("JSON001", "Choice label is required", `${base}.choices[${choiceIndex}].label`, choice.label));
            }
            if (!PATTERNS.label.test(String(choice.target || ""))) {
              errors.push(issue("JSON008", "Invalid choice target label", `${base}.choices[${choiceIndex}].target`, choice.target));
            }
          });
        }
      }
      if (command.type === "call_common_event" && !PATTERNS.commonEventRef.test(String(command.commonEventId || ""))) {
        errors.push(issue("JSON008", "Invalid common event reference", `${base}.commonEventId`, command.commonEventId));
      }
    });
  }

  return result(errors);
}

module.exports = {
  COMMAND_TYPES,
  validateEventSpec
};
