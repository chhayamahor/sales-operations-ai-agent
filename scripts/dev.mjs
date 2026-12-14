import { spawn } from "node:child_process";

const children = [
  spawn("npm", ["run", "start:dev"], {
    cwd: new URL("../backend", import.meta.url),
    stdio: "inherit",
  }),
  spawn("npm", ["run", "dev"], {
    cwd: new URL("../frontend", import.meta.url),
    stdio: "inherit",
  }),
];

function shutdown(code = 0) {
  for (const child of children) {
    if (!child.killed) child.kill("SIGTERM");
  }
  process.exit(code);
}

for (const child of children) {
  child.on("exit", (code) => {
    if (code && code !== 0) shutdown(code);
  });
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
