"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseScene, buildEventSpecFromSceneText } = require("../src");

const scenePath = path.join(__dirname, "..", "fixtures", "story", "ch03", "S03_014.scene");

test("parses tag DSL with text blocks and choices", () => {
  const text = fs.readFileSync(scenePath, "utf8");
  const parsed = parseScene(text);
  assert.equal(parsed.validation.ok, true);
  assert.equal(parsed.ast.nodes[0].tag, "scene");
  assert.equal(parsed.ast.nodes.some((node) => node.tag === "choice" && node.choices.length === 2), true);
});

test("builds EventSpec without embedding body text", () => {
  const text = fs.readFileSync(scenePath, "utf8");
  const built = buildEventSpecFromSceneText(text, { source: "story/ch03/S03_014.scene" });
  assert.equal(built.validation.ok, true);
  assert.equal(built.eventSpec.sceneId, "S03_014");
  assert.equal(built.eventSpec.eventName, "AUTO_S03_014");
  assert.equal(built.eventSpec.commands[1].type, "show_text_ref");
  assert.equal(built.eventSpec.commands[1].textRef, "S03_014_LINE_001");
  assert.equal(JSON.stringify(built.eventSpec).includes("夜の宿屋"), false);
});
