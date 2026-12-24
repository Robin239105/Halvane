/** Runs after `npm install`: copies the body-tracking engine for the fitting room out of its package, so it is served from our own site. */
import fs from "node:fs";

const from = "node_modules/@mediapipe/tasks-vision/wasm", to = "public/models/wasm";
fs.mkdirSync(to, { recursive: true });
for (const f of fs.readdirSync(from)) if (f.startsWith("vision_wasm_")) fs.copyFileSync(`${from}/${f}`, `${to}/${f}`);
