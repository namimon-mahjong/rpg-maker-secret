"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { buildEventSpecFromSceneFile, validateEventSpec } = require("../src");
const { applyEventSpec, dryRunApply, listMaps, listEvents, resolveAnchor, backupProject, restoreBackup } = require("../src/project");

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

function tempProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rpgmaker-mcp-test-"));
  copyDir(path.join(__dirname, "..", "fixtures", "project"), root);
  return root;
}

const scenePath = path.join(__dirname, "..", "fixtures", "story", "ch03", "S03_014.scene");

test("validates EventSpec against manifests", () => {
  const projectRoot = tempProject();
  const built = buildEventSpecFromSceneFile(scenePath, { source: "story/ch03/S03_014.scene" });
  const validation = validateEventSpec(built.eventSpec, { projectRoot });
  assert.equal(validation.ok, true);
});

test("dry-run creates managed event without writing", () => {
  const projectRoot = tempProject();
  const built = buildEventSpecFromSceneFile(scenePath, { source: "story/ch03/S03_014.scene" });
  const result = dryRunApply(projectRoot, built.eventSpec);
  assert.equal(result.dryRun, true);
  assert.equal(result.event.name, "AUTO_S03_014");
  assert.deepEqual(listMaps(projectRoot), [12]);
  assert.deepEqual(resolveAnchor(projectRoot, 12, "bed_side"), { x: 10, y: 8, direction: 2 });
  assert.equal(listEvents(projectRoot, 12).length, 0);
});

test("apply writes map event and creates backup", () => {
  const projectRoot = tempProject();
  const built = buildEventSpecFromSceneFile(scenePath, { source: "story/ch03/S03_014.scene" });
  const result = applyEventSpec(projectRoot, built.eventSpec);
  assert.equal(result.dryRun, false);
  assert.match(result.backupId, /Map012\.json$/);
  const events = listEvents(projectRoot, 12);
  assert.equal(events.length, 1);
  assert.equal(events[0].name, "AUTO_S03_014");
  assert.equal(events[0].aiMeta.sceneId, "S03_014");
});

test("hash mismatch protects managed event unless forced", () => {
  const projectRoot = tempProject();
  const built = buildEventSpecFromSceneFile(scenePath, { source: "story/ch03/S03_014.scene" });
  applyEventSpec(projectRoot, built.eventSpec);
  const changed = { ...built.eventSpec, hash: "different" };
  assert.throws(() => applyEventSpec(projectRoot, changed), /Hash mismatch/);
  const forced = applyEventSpec(projectRoot, changed, { force: true });
  assert.equal(forced.event.name, "AUTO_S03_014");
});

test("backs up and restores changed map JSON", () => {
  const projectRoot = tempProject();
  const mapPath = path.join(projectRoot, "data", "Map012.json");
  const original = fs.readFileSync(mapPath, "utf8");
  const backup = backupProject(projectRoot, 12);
  const changed = JSON.parse(original);
  changed.displayName = "Changed";
  fs.writeFileSync(mapPath, `${JSON.stringify(changed, null, 2)}\n`);
  restoreBackup(projectRoot, backup.backupId);
  assert.equal(JSON.parse(fs.readFileSync(mapPath, "utf8")).displayName, "Inn");
});
