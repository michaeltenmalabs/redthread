import { execSync } from "child_process";
import { rmSync } from "fs";

// Clean previous build
try {
  rmSync("dist", { recursive: true, force: true });
} catch (e) {
  // Directory doesn't exist, that's fine
}

console.log("Building frontend...");
execSync("vite build --config vite.config.standalone.ts", { stdio: "inherit" });

console.log("Building backend...");
execSync(
  "esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist",
  { stdio: "inherit" }
);

console.log("Build complete!");