"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { readJson } = require("./manifests");
const { makeEvent, extractAiMeta } = require("./mzCommands");

function mapFileName(mapId) {
  return `Map${String(mapId).padStart(3, "0")}.json`;
}

function mapPath(projectRoot, mapId) {
  return path.join(projectRoot, "data", mapFileName(mapId));
}

function readMap(projectRoot, mapId) {
  return readJson(mapPath(projectRoot, mapId));
}

function listMaps(projectRoot) {
  const dataDir = path.join(projectRoot, "data");
  if (!fs.existsSync(dataDir)) return [];
  return fs.readdirSync(dataDir)
    .map((name) => name.match(/^Map([0-9]{3})\.json$/))
    .filter(Boolean)
    .map((match) => Number.parseInt(match[1], 10))
    .sort((a, b) => a - b);
}

function writeMap(projectRoot, mapId, mapData) {
  fs.writeFileSync(mapPath(projectRoot, mapId), `${JSON.stringify(mapData, null, 2)}\n`);
}

function listEvents(projectRoot, mapId) {
  const map = readMap(projectRoot, mapId);
  return (map.events || [])
    .filter(Boolean)
    .map((event) => ({
      id: event.id,
      name: event.name,
      x: event.x,
      y: event.y,
      aiMeta: extractAiMeta(event)
    }));
}

function nextEventId(mapData) {
  const events = mapData.events || [];
  for (let i = 1; i < events.length; i += 1) {
    if (!events[i]) return i;
  }
  return events.length;
}

function findManagedEvent(mapData, sceneId) {
  return (mapData.events || []).find((event) => {
    if (!event) return false;
    const meta = extractAiMeta(event);
    return event.name === `AUTO_${sceneId}` && meta && meta.managedBy === "rpgmaker-mcp" && meta.sceneId === sceneId;
  });
}

function ensureWritableExisting(existing, expectedHash, force) {
  if (!existing) return;
  const meta = extractAiMeta(existing);
  if (!meta || meta.managedBy !== "rpgmaker-mcp") {
    const err = new Error("Protected manual event");
    err.code = "MCP001";
    throw err;
  }
  if (!force && expectedHash && meta.hash !== expectedHash) {
    const err = new Error("Hash mismatch");
    err.code = "MCP002";
    err.meta = meta;
    throw err;
  }
}

function upsertEvent(mapData, eventSpec, anchor, options = {}) {
  if (!Array.isArray(mapData.events)) mapData.events = [null];
  const existing = findManagedEvent(mapData, eventSpec.sceneId);
  ensureWritableExisting(existing, eventSpec.hash, options.force);
  const id = existing ? existing.id : nextEventId(mapData);
  const event = makeEvent(id, eventSpec, anchor);
  mapData.events[id] = event;
  return event;
}

module.exports = {
  mapFileName,
  mapPath,
  listMaps,
  readMap,
  writeMap,
  listEvents,
  upsertEvent,
  extractAiMeta
};
