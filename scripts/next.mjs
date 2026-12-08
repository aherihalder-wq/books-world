/**
 * Runs Next.js with its WebAssembly compiler.
 *
 * Why: on this computer, Windows "Application Control" blocks Next's native compiler
 * (next-swc.win32-x64-msvc.node). The WebAssembly version does the same job and is not blocked.
 * Only needed on Windows: on the hosting server (Linux) the normal, faster compiler is used.
 * Usage (via package.json): npm run dev / npm run build / npm start
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const nextBin = require.resolve("next/dist/bin/next");
const env = { ...process.env };
if (process.platform === "win32") {
  env.NEXT_TEST_WASM_DIR = path.dirname(require.resolve("@next/swc-wasm-nodejs/package.json"));
}

const child = spawn(process.execPath, [nextBin, ...process.argv.slice(2)], { stdio: "inherit", env });
child.on("exit", (code) => process.exit(code ?? 0));
