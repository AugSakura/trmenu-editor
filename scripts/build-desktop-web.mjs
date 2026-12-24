import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
execFileSync(
  process.execPath,
  [require.resolve("next/dist/bin/next"), "build"],
  {
    env: { ...process.env, NEXT_PUBLIC_APP_TARGET: "desktop" },
    stdio: "inherit",
  }
);

const monaco = "node_modules/monaco-editor";
const destination = "build/desktop-web/monaco";
cpSync(join(monaco, "min", "vs"), join(destination, "vs"), { recursive: true });
for (const name of ["LICENSE", "ThirdPartyNotices.txt"]) {
  copyFileSync(join(monaco, name), join(destination, name));
}
