import test from "node:test";
import assert from "node:assert/strict";
import { COMMANDS, buildCommand } from "../src/commands.js";
import { sanitizeOutput } from "../src/cli.js";

test("builds sessions command", () => {
  const command = buildCommand("sessions", { limit: "10", format: "json" });
  assert.deepEqual(command, {
    args: ["sessions", "--limit", "10", "--format", "json"],
    parseJson: true
  });
});

test("builds history command with filters", () => {
  const command = buildCommand("history", {
    chatName: "AI交流群",
    limit: "20",
    offset: "5",
    startTime: "2026-04-01",
    endTime: "2026-04-03",
    type: "link",
    media: "true",
    format: "text"
  });

  assert.deepEqual(command.args, [
    "history",
    "AI交流群",
    "--limit",
    "20",
    "--offset",
    "5",
    "--start-time",
    "2026-04-01",
    "--end-time",
    "2026-04-03",
    "--format",
    "text",
    "--type",
    "link",
    "--media"
  ]);
  assert.equal(command.parseJson, false);
});

test("builds search command with multiple chats", () => {
  const command = buildCommand("search", {
    keyword: "报告",
    chat: ["群A", "群B"],
    type: "file"
  });

  assert.deepEqual(command.args, [
    "search",
    "报告",
    "--chat",
    "群A",
    "--chat",
    "群B",
    "--limit",
    "20",
    "--offset",
    "0",
    "--format",
    "json",
    "--type",
    "file"
  ]);
});

test("rejects invalid message type", () => {
  assert.throws(
    () => buildCommand("search", { keyword: "x", type: "unknown" }),
    /type 必须是以下值之一/
  );
});

test("redacts keys and salts from command output", () => {
  const output = sanitizeOutput(
    'enc_key=1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef salt=abcdefabcdefabcdefabcdefabcdefab {"enc_key": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "salt": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}'
  );

  assert.equal(output.includes("1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"), false);
  assert.equal(output.includes("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"), false);
  assert.equal(output.includes("<redacted>"), true);
});

test("documents business commands as POST JSON endpoints", () => {
  const businessCommands = COMMANDS.filter(command => command.path !== "/api/health");
  for (const command of businessCommands) {
    assert.equal(command.method, "POST", `${command.name} should use POST`);
    assert.equal(command.path.includes(":"), false, `${command.name} should not require path params`);
  }
});
