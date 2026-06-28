#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { buildEventSpecFromSceneFile } = require("./builder");
const { validateEventSpec } = require("./validator");
const { writeDefaultManifests } = require("./manifests");
const { mergeTextManifestFromEventSpec } = require("./manifestGenerator");
const { applyEventSpec, dryRunApply, diffEvent, listMaps, listEvents, listAnchors, resolveAnchor, backupProject, restoreBackup, saveProject } = require("./project");
const { readMap } = require("./mapStore");

function print(value) {
  process.stdout.write(`${typeof value === "string" ? value : JSON.stringify(value, null, 2)}\n`);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i];
    if (item.startsWith("--")) {
      const key = item.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        args[key] = true;
      } else {
        args[key] = next;
        i += 1;
      }
    } else {
      args._.push(item);
    }
  }
  return args;
}

function usage() {
  print(`Usage:
  rpgmaker-mcp init --project <project>
  rpgmaker-mcp build-scene <scene> --project <project> [--out <file>] [--update-manifest]
  rpgmaker-mcp validate-event <eventSpec.json> --project <project>
  rpgmaker-mcp apply-scene <scene> --project <project> [--force]
  rpgmaker-mcp dry-run <scene> --project <project>
  rpgmaker-mcp diff <scene> --project <project>
  rpgmaker-mcp read-map --project <project> --map <id>
  rpgmaker-mcp list-maps --project <project>
  rpgmaker-mcp list-events --project <project> --map <id>
  rpgmaker-mcp list-anchors --project <project> --map <id>
  rpgmaker-mcp resolve-anchor <anchor> --project <project> --map <id>
  rpgmaker-mcp backup-project --project <project> --map <id>
  rpgmaker-mcp restore-backup <backupId> --project <project>
  rpgmaker-mcp save-project`);
}

function requireProject(args) {
  if (!args.project) throw new Error("--project is required");
  return path.resolve(args.project);
}

function build(scenePath, args) {
  const source = path.relative(process.cwd(), path.resolve(scenePath));
  const built = buildEventSpecFromSceneFile(scenePath, { source });
  if (!built.validation.ok) return built;
  if (args["update-manifest"]) {
    mergeTextManifestFromEventSpec(requireProject(args), built.eventSpec);
  }
  return built;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0];
  try {
    if (!command || command === "help" || args.help) {
      usage();
      return;
    }
    if (command === "init") {
      writeDefaultManifests(requireProject(args));
      print({ ok: true });
      return;
    }
    if (command === "build-scene") {
      const scene = args._[1];
      const built = build(scene, args);
      if (!built.validation.ok) {
        print(built.validation);
        process.exitCode = 1;
        return;
      }
      if (args.out) {
        fs.writeFileSync(args.out, `${JSON.stringify(built.eventSpec, null, 2)}\n`);
      }
      print(built.eventSpec);
      return;
    }
    if (command === "validate-event") {
      const spec = JSON.parse(fs.readFileSync(args._[1], "utf8"));
      const validation = validateEventSpec(spec, { projectRoot: requireProject(args) });
      print(validation);
      process.exitCode = validation.ok ? 0 : 1;
      return;
    }
    if (command === "apply-scene" || command === "dry-run" || command === "diff") {
      const scene = args._[1];
      args["update-manifest"] = true;
      const built = build(scene, args);
      if (!built.validation.ok) {
        print(built.validation);
        process.exitCode = 1;
        return;
      }
      const projectRoot = requireProject(args);
      const output = command === "apply-scene"
        ? applyEventSpec(projectRoot, built.eventSpec, { force: Boolean(args.force) })
        : command === "dry-run"
          ? dryRunApply(projectRoot, built.eventSpec)
          : diffEvent(projectRoot, built.eventSpec);
      print(output);
      return;
    }
    if (command === "list-events") {
      print(listEvents(requireProject(args), Number(args.map)));
      return;
    }
    if (command === "read-map") {
      print(readMap(requireProject(args), Number(args.map)));
      return;
    }
    if (command === "list-maps") {
      print(listMaps(requireProject(args)));
      return;
    }
    if (command === "list-anchors") {
      print(listAnchors(requireProject(args), Number(args.map)));
      return;
    }
    if (command === "resolve-anchor") {
      print(resolveAnchor(requireProject(args), Number(args.map), args._[1]));
      return;
    }
    if (command === "backup-project") {
      print(backupProject(requireProject(args), Number(args.map)));
      return;
    }
    if (command === "restore-backup") {
      print(restoreBackup(requireProject(args), args._[1]));
      return;
    }
    if (command === "save-project") {
      print(saveProject());
      return;
    }
    usage();
    process.exitCode = 1;
  } catch (err) {
    print({ ok: false, code: err.code || "ERR", message: err.message, validation: err.validation });
    process.exitCode = 1;
  }
}

if (require.main === module) main();
