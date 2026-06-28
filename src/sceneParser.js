"use strict";

const { ValidationError, issue, result } = require("./errors");

const MVP_TAGS = new Set([
  "scene",
  "title",
  "map",
  "anchor",
  "trigger",
  "actors",
  "say",
  "narration",
  "face",
  "move",
  "se",
  "bgm",
  "wait",
  "choice",
  "label",
  "jump",
  "call_common_event",
  "switch",
  "end"
]);

const RESERVED_TAGS = new Set([
  "if",
  "else",
  "endif",
  "loop",
  "break",
  "variable",
  "picture",
  "fade_in",
  "fade_out"
]);

function parseTagLine(line, lineNo) {
  const trimmed = line.trim();
  const match = trimmed.match(/^@([a-z_][a-z0-9_]*)(?:\s+(.*))?$/);
  if (!match) {
    throw new ValidationError("FMT003", "Invalid tag syntax", `$[${lineNo}]`, line);
  }
  return {
    tag: match[1],
    args: match[2] ? match[2].trim().split(/\s+/) : [],
    rawArgs: match[2] ? match[2].trim() : "",
    line: lineNo
  };
}

function isTagLine(line) {
  return /^@[a-z_][a-z0-9_]*(?:\s|$)/.test(line.trim());
}

function parseChoiceLine(line, lineNo) {
  const trimmed = line.trim();
  const match = trimmed.match(/^-\s*(?:"([^"]+)"|「([^」]+)」)\s*->\s*([A-Za-z_][A-Za-z0-9_]*)$/);
  if (!match) {
    throw new ValidationError("FMT003", "Invalid choice item syntax", `$[${lineNo}]`, line);
  }
  return {
    label: match[1] || match[2],
    target: match[3],
    line: lineNo
  };
}

function parseScene(text) {
  const lines = String(text).replace(/\r\n?/g, "\n").split("\n");
  const nodes = [];
  const errors = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const lineNo = i + 1;
    if (!raw.trim()) {
      i += 1;
      continue;
    }
    if (!isTagLine(raw)) {
      errors.push(issue("FMT003", "Expected tag line", `$[${lineNo}]`, raw));
      i += 1;
      continue;
    }

    let tagNode;
    try {
      tagNode = parseTagLine(raw, lineNo);
    } catch (err) {
      if (err instanceof ValidationError) {
        errors.push(issue(err.code, err.message, err.path, err.value));
        i += 1;
        continue;
      }
      throw err;
    }

    if (!MVP_TAGS.has(tagNode.tag)) {
      const code = RESERVED_TAGS.has(tagNode.tag) ? "FMT004" : "FMT001";
      const message = RESERVED_TAGS.has(tagNode.tag) ? "Reserved tag is not supported in MVP" : "Unknown tag";
      errors.push(issue(code, message, `$[${lineNo}]`, tagNode.tag));
      i += 1;
      continue;
    }

    if (tagNode.tag === "say" || tagNode.tag === "narration") {
      const body = [];
      i += 1;
      while (i < lines.length && !isTagLine(lines[i])) {
        body.push(lines[i]);
        i += 1;
      }
      tagNode.body = body.join("\n").replace(/\n+$/g, "");
      if (!tagNode.body.trim()) {
        errors.push(issue("FMT003", "Missing text block", `$[${lineNo}]`, tagNode.tag));
      }
      if (tagNode.tag === "say" && tagNode.args.length !== 1) {
        errors.push(issue("FMT002", "Missing speaker", `$[${lineNo}]`, tagNode.rawArgs));
      }
      nodes.push(tagNode);
      continue;
    }

    if (tagNode.tag === "choice") {
      const choices = [];
      i += 1;
      while (i < lines.length && !isTagLine(lines[i])) {
        if (lines[i].trim()) {
          try {
            choices.push(parseChoiceLine(lines[i], i + 1));
          } catch (err) {
            if (err instanceof ValidationError) {
              errors.push(issue(err.code, err.message, err.path, err.value));
            } else {
              throw err;
            }
          }
        }
        i += 1;
      }
      if (choices.length === 0) {
        errors.push(issue("FMT003", "Choice requires at least one item", `$[${lineNo}]`));
      }
      tagNode.choices = choices;
      nodes.push(tagNode);
      continue;
    }

    nodes.push(tagNode);
    i += 1;
  }

  return {
    ast: { type: "SceneDocument", nodes },
    validation: result(errors)
  };
}

module.exports = {
  MVP_TAGS,
  parseScene
};
