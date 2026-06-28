"use strict";

const fs = require("node:fs");
const path = require("node:path");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function optionalJson(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  return readJson(filePath);
}

function mcpPath(projectRoot, name) {
  return path.join(projectRoot, "mcp", name);
}

function loadManifests(projectRoot) {
  return {
    project: optionalJson(mcpPath(projectRoot, "project-manifest.json"), null),
    texts: optionalJson(mcpPath(projectRoot, "text-manifest.json"), { version: 1, texts: {} }),
    images: optionalJson(mcpPath(projectRoot, "image-manifest.json"), { version: 1, images: {} }),
    anchors: optionalJson(mcpPath(projectRoot, "anchor-manifest.json"), { version: 1, maps: {} })
  };
}

function assertManifestShapes(manifests, errors) {
  if (!manifests.project || manifests.project.engine !== "RPG Maker MZ") {
    errors.push({ code: "JSON001", message: "Invalid project manifest", path: "$.project" });
  }
  if (!manifests.texts || typeof manifests.texts.texts !== "object") {
    errors.push({ code: "JSON001", message: "Invalid text manifest", path: "$.texts" });
  }
  if (!manifests.images || typeof manifests.images.images !== "object") {
    errors.push({ code: "JSON001", message: "Invalid image manifest", path: "$.images" });
  }
  if (!manifests.anchors || typeof manifests.anchors.maps !== "object") {
    errors.push({ code: "JSON001", message: "Invalid anchor manifest", path: "$.anchors" });
  }
}

function writeDefaultManifests(projectRoot) {
  const dir = path.join(projectRoot, "mcp");
  fs.mkdirSync(dir, { recursive: true });
  const files = {
    "project-manifest.json": {
      schemaVersion: 1,
      builderVersion: "1.0",
      validatorVersion: "1.0",
      dslVersion: "1.0",
      engine: "RPG Maker MZ",
      generatedBy: "rpgmaker-mcp"
    },
    "text-manifest.json": { version: 1, texts: {} },
    "image-manifest.json": { version: 1, images: {} },
    "anchor-manifest.json": { version: 1, maps: {} }
  };
  for (const [name, content] of Object.entries(files)) {
    const filePath = path.join(dir, name);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, `${JSON.stringify(content, null, 2)}\n`);
    }
  }
}

module.exports = {
  readJson,
  optionalJson,
  loadManifests,
  assertManifestShapes,
  writeDefaultManifests
};
