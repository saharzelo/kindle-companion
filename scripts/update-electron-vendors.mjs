import { writeFileSync } from "fs";
import path from "path";

// Normally run inside Electron (ELECTRON_RUN_AS_NODE). If the Electron binary can't start
// (Electron 20 crashes on current macOS CI runners), package.json reruns this with plain Node,
// and we use the versions bundled with the pinned Electron 20.1.3.
const ELECTRON_20_VERSIONS = { node: "16.15.0", v8: "10.4.132.20-electron.0" };
const electronRelease = process.versions.electron ? process.versions : ELECTRON_20_VERSIONS;

const node = electronRelease.node.split(".")[0];
const chrome = electronRelease.v8.split(".").splice(0, 2).join("");

const browserslistrcPath = path.resolve(process.cwd(), ".browserslistrc");

writeFileSync(
    "./.electron-vendors.cache.json",
    JSON.stringify({ chrome, node })
);
writeFileSync(browserslistrcPath, `Chrome ${chrome}`, "utf8");
