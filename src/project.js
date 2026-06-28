"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { loadManifests } = require("./manifests");
const { validateEventSpec } = require("./validator");
const { mapPath, readMap, writeMap, upsertEvent, listEvents, listMaps } = require("./mapStore");

function listAnchors(projectRoot, mapId) {
  const manifests = loadManifests(projectRoot);
  return Object.keys(manifests.anchors.maps[String(mapId)] || {});
}

function resolveAnchor(projectRoot, mapId, anchorName) {
  const manifests = loadManifests(projectRoot);
  return (manifests.anchors.maps[String(mapId)] || {})[anchorName] || null;
}

function backupJson(projectRoot, filePath) {
  const backupDir = path.join(projectRoot, "mcp", "backups");
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupId = `${stamp}-${path.basename(filePath)}`;
  const target = path.join(backupDir, backupId);
  fs.copyFileSync(filePath, target);
  return { backupId, path: target };
}

function backupProject(projectRoot, mapId) {
  return backupJson(projectRoot, mapPath(projectRoot, mapId));
}

function restoreBackup(projectRoot, backupId) {
  const backupPath = path.join(projectRoot, "mcp", "backups", backupId);
  if (!fs.existsSync(backupPath)) {
    const err = new Error("Backup not found");
    err.code = "MCP006";
    throw err;
  }
  const match = backupId.match(/-(Map[0-9]{3}\.json)$/);
  if (!match) {
    const err = new Error("Unsupported backup id");
    err.code = "MCP007";
    throw err;
  }
  const target = path.join(projectRoot, "data", match[1]);
  fs.copyFileSync(backupPath, target);
  return { ok: true, restored: target };
}

function saveProject() {
  return { ok: true, message: "Project JSON writes are flushed immediately." };
}

function applyEventSpec(projectRoot, eventSpec, options = {}) {
  const validation = validateEventSpec(eventSpec, { projectRoot });
  if (!validation.ok) {
    const err = new Error("EventSpec validation failed");
    err.code = "JSON001";
    err.validation = validation;
    throw err;
  }
  const anchor = resolveAnchor(projectRoot, eventSpec.mapId, eventSpec.anchor);
  const filePath = mapPath(projectRoot, eventSpec.mapId);
  const mapData = readMap(projectRoot, eventSpec.mapId);
  const before = JSON.stringify(mapData, null, 2);
  const event = upsertEvent(mapData, eventSpec, anchor, options);
  const after = JSON.stringify(mapData, null, 2);
  if (options.dryRun) {
    return { dryRun: true, changed: before !== after, event };
  }
  const backup = backupJson(projectRoot, filePath);
  writeMap(projectRoot, eventSpec.mapId, mapData);
  return { dryRun: false, changed: before !== after, event, backupId: backup.backupId };
}

function dryRunApply(projectRoot, eventSpec) {
  return applyEventSpec(projectRoot, eventSpec, { dryRun: true });
}

function diffEvent(projectRoot, eventSpec) {
  const result = dryRunApply(projectRoot, eventSpec);
  return {
    changed: result.changed,
    eventId: result.event.id,
    eventName: result.event.name
  };
}

module.exports = {
  listMaps,
  listEvents,
  listAnchors,
  resolveAnchor,
  backupJson,
  backupProject,
  restoreBackup,
  saveProject,
  applyEventSpec,
  dryRunApply,
  diffEvent
};
