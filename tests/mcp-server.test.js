"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawn } = require("node:child_process");

function encode(message) {
  const body = Buffer.from(JSON.stringify(message), "utf8");
  return `Content-Length: ${body.length}\r\n\r\n${body}`;
}

function waitForMessage(child) {
  return new Promise((resolve, reject) => {
    let buffer = Buffer.alloc(0);
    const timer = setTimeout(() => reject(new Error("Timed out waiting for MCP response")), 3000);
    child.stdout.on("data", function onData(chunk) {
      buffer = Buffer.concat([buffer, chunk]);
      const headerEnd = buffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) return;
      const header = buffer.slice(0, headerEnd).toString("utf8");
      const match = header.match(/Content-Length:\s*([0-9]+)/i);
      if (!match) return;
      const length = Number(match[1]);
      const start = headerEnd + 4;
      const end = start + length;
      if (buffer.length < end) return;
      clearTimeout(timer);
      child.stdout.off("data", onData);
      resolve(JSON.parse(buffer.slice(start, end).toString("utf8")));
    });
  });
}

test("MCP server lists tools over stdio framing", async () => {
  const child = spawn(process.execPath, [path.join(__dirname, "..", "src", "mcp-server.js")], {
    cwd: path.join(__dirname, ".."),
    stdio: ["pipe", "pipe", "pipe"]
  });
  try {
    child.stdin.write(encode({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }));
    const initialized = await waitForMessage(child);
    assert.equal(initialized.result.serverInfo.name, "rpgmaker-mcp");

    child.stdin.write(encode({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }));
    const listed = await waitForMessage(child);
    const names = listed.result.tools.map((tool) => tool.name);
    assert.equal(names.includes("create_conversation_event"), true);
    assert.equal(names.includes("validate_event"), true);
  } finally {
    child.kill();
  }
});
