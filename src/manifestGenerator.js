"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { loadManifests } = require("./manifests");

function mergeTextManifestFromEventSpec(projectRoot, eventSpec) {
  const manifests = loadManifests(projectRoot);
  const texts = manifests.texts;
  for (const command of eventSpec.commands || []) {
    if (command.type === "show_text_ref" && command.textRef) {
      texts.texts[command.textRef] = {
        sceneId: eventSpec.sceneId,
        speaker: command.speaker || "narrator",
        status: "active"
      };
    }
  }
  const filePath = path.join(projectRoot, "mcp", "text-manifest.json");
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(texts, null, 2)}\n`);
  return texts;
}

module.exports = {
  mergeTextManifestFromEventSpec
};
