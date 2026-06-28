#!/usr/bin/env node
"use strict";

const { validateEventSpec } = require("./validator");
const { readMap } = require("./mapStore");
const { listMaps, listEvents, listAnchors, resolveAnchor, applyEventSpec, dryRunApply, diffEvent, backupProject, restoreBackup, saveProject } = require("./project");

const tools = [
  {
    name: "create_conversation_event",
    description: "Build and apply one managed RPG Maker MZ event from EventSpec.",
    inputSchema: {
      type: "object",
      properties: { projectRoot: { type: "string" }, eventSpec: { type: "object" }, force: { type: "boolean" } },
      required: ["projectRoot", "eventSpec"]
    }
  },
  {
    name: "update_scene_event",
    description: "Apply an updated EventSpec to an existing managed scene event.",
    inputSchema: {
      type: "object",
      properties: { projectRoot: { type: "string" }, eventSpec: { type: "object" }, force: { type: "boolean" } },
      required: ["projectRoot", "eventSpec"]
    }
  },
  {
    name: "dry_run_apply",
    description: "Validate and preview applying an EventSpec.",
    inputSchema: {
      type: "object",
      properties: { projectRoot: { type: "string" }, eventSpec: { type: "object" } },
      required: ["projectRoot", "eventSpec"]
    }
  },
  {
    name: "diff_event",
    description: "Return a compact diff summary for a managed scene event.",
    inputSchema: {
      type: "object",
      properties: { projectRoot: { type: "string" }, eventSpec: { type: "object" } },
      required: ["projectRoot", "eventSpec"]
    }
  },
  {
    name: "read_map",
    description: "Read RPG Maker map JSON.",
    inputSchema: { type: "object", properties: { projectRoot: { type: "string" }, mapId: { type: "number" } }, required: ["projectRoot", "mapId"] }
  },
  {
    name: "list_maps",
    description: "List map ids available in data/MapXXX.json.",
    inputSchema: { type: "object", properties: { projectRoot: { type: "string" } }, required: ["projectRoot"] }
  },
  {
    name: "list_events",
    description: "List map events with AI metadata.",
    inputSchema: { type: "object", properties: { projectRoot: { type: "string" }, mapId: { type: "number" } }, required: ["projectRoot", "mapId"] }
  },
  {
    name: "validate_event",
    description: "Validate an EventSpec against schemas and manifests.",
    inputSchema: { type: "object", properties: { projectRoot: { type: "string" }, eventSpec: { type: "object" } }, required: ["projectRoot", "eventSpec"] }
  },
  {
    name: "backup_project",
    description: "Backup one changed MapXXX.json file for MVP.",
    inputSchema: { type: "object", properties: { projectRoot: { type: "string" }, mapId: { type: "number" } }, required: ["projectRoot", "mapId"] }
  },
  {
    name: "restore_backup",
    description: "Restore a JSON backup created by backup_project or apply.",
    inputSchema: { type: "object", properties: { projectRoot: { type: "string" }, backupId: { type: "string" } }, required: ["projectRoot", "backupId"] }
  },
  {
    name: "save_project",
    description: "No-op acknowledgement because writes are flushed immediately.",
    inputSchema: { type: "object", properties: {} }
  },
  {
    name: "list_anchors",
    description: "List anchor names for a map.",
    inputSchema: { type: "object", properties: { projectRoot: { type: "string" }, mapId: { type: "number" } }, required: ["projectRoot", "mapId"] }
  },
  {
    name: "resolve_anchor",
    description: "Resolve one anchor name to coordinates.",
    inputSchema: { type: "object", properties: { projectRoot: { type: "string" }, mapId: { type: "number" }, anchorName: { type: "string" } }, required: ["projectRoot", "mapId", "anchorName"] }
  }
];

function jsonContent(value) {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }] };
}

function callTool(name, args) {
  switch (name) {
    case "create_conversation_event":
    case "update_scene_event":
      return applyEventSpec(args.projectRoot, args.eventSpec, { force: Boolean(args.force) });
    case "dry_run_apply":
      return dryRunApply(args.projectRoot, args.eventSpec);
    case "diff_event":
      return diffEvent(args.projectRoot, args.eventSpec);
    case "read_map":
      return readMap(args.projectRoot, args.mapId);
    case "list_maps":
      return listMaps(args.projectRoot);
    case "list_events":
      return listEvents(args.projectRoot, args.mapId);
    case "list_anchors":
      return listAnchors(args.projectRoot, args.mapId);
    case "resolve_anchor":
      return resolveAnchor(args.projectRoot, args.mapId, args.anchorName);
    case "validate_event":
      return validateEventSpec(args.eventSpec, { projectRoot: args.projectRoot });
    case "backup_project":
      return backupProject(args.projectRoot, args.mapId);
    case "restore_backup":
      return restoreBackup(args.projectRoot, args.backupId);
    case "save_project":
      return saveProject();
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

let buffer = Buffer.alloc(0);

function send(message) {
  const body = Buffer.from(JSON.stringify(message), "utf8");
  process.stdout.write(`Content-Length: ${body.length}\r\n\r\n`);
  process.stdout.write(body);
}

function handle(request) {
  try {
    if (request.method === "initialize") {
      send({ jsonrpc: "2.0", id: request.id, result: { protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "rpgmaker-mcp", version: "0.1.0" } } });
      return;
    }
    if (request.method === "tools/list") {
      send({ jsonrpc: "2.0", id: request.id, result: { tools } });
      return;
    }
    if (request.method === "tools/call") {
      const result = callTool(request.params.name, request.params.arguments || {});
      send({ jsonrpc: "2.0", id: request.id, result: jsonContent(result) });
      return;
    }
    if (request.id !== undefined) {
      send({ jsonrpc: "2.0", id: request.id, result: {} });
    }
  } catch (err) {
    send({ jsonrpc: "2.0", id: request.id, error: { code: -32000, message: err.message, data: err.validation || err.code } });
  }
}

function pump() {
  while (true) {
    const headerEnd = buffer.indexOf("\r\n\r\n");
    if (headerEnd === -1) return;
    const header = buffer.slice(0, headerEnd).toString("utf8");
    const match = header.match(/Content-Length:\s*([0-9]+)/i);
    if (!match) {
      buffer = buffer.slice(headerEnd + 4);
      continue;
    }
    const length = Number(match[1]);
    const start = headerEnd + 4;
    const end = start + length;
    if (buffer.length < end) return;
    const body = buffer.slice(start, end).toString("utf8");
    buffer = buffer.slice(end);
    handle(JSON.parse(body));
  }
}

process.stdin.on("data", (chunk) => {
  buffer = Buffer.concat([buffer, chunk]);
  pump();
});
