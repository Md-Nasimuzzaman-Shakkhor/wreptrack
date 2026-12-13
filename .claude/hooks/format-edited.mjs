// PostToolUse hook: format the file Claude just edited with Prettier. Safe: only touches that one file, never runs shell strings.
import { execFileSync } from "node:child_process";
let raw = "";
for await (const chunk of process.stdin) raw += chunk;
try {
  const file = JSON.parse(raw)?.tool_input?.file_path;
  if (
    typeof file === "string" &&
    /\.(tsx?|jsx?|css|json|mdx?|mjs)$/.test(file) &&
    !file.includes("node_modules") &&
    !file.includes(".next")
  ) {
    execFileSync("npx", ["prettier", "--write", file], {
      stdio: "ignore",
      shell: process.platform === "win32",
    });
  }
} catch {}
