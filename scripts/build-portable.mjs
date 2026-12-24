import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const target = "x86_64-pc-windows-msvc";
execFileSync(
  process.execPath,
  [
    require.resolve("@tauri-apps/cli/tauri.js"),
    "build",
    "--no-bundle",
    "--target",
    target,
    "--",
    "--locked",
  ],
  {
    stdio: "inherit",
    env: { ...process.env, CARGO_TARGET_DIR: resolve("src-tauri/target") },
  }
);

const directory = "build/portable";
const executable = `${directory}/TrMenu Editor.exe`;
mkdirSync(directory, { recursive: true });
copyFileSync(
  `src-tauri/target/${target}/release/trmenu-editor.exe`,
  executable
);
console.log(resolve(executable));
