"use strict";

const crypto = require("node:crypto");

function normalizeSceneText(text) {
  return String(text)
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .replace(/\n+$/g, "\n");
}

function sha256Hex(text) {
  return crypto.createHash("sha256").update(text, "utf8").digest("hex");
}

function hashSceneText(text) {
  return sha256Hex(normalizeSceneText(text));
}

module.exports = {
  normalizeSceneText,
  sha256Hex,
  hashSceneText
};
