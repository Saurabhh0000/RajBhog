import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const pkg = JSON.parse(
  fs.readFileSync(new URL("./package.json", import.meta.url), "utf-8")
);

function resolveGitCommit() {
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return process.env.COMMIT_REF?.slice(0, 7) || "local";
  }
}

const appVersion = pkg.version || "1.0.0";
const appCommit = resolveGitCommit();
const appBuildTime = new Date().toISOString();

function emitVersionJson() {
  return {
    name: "emit-version-json",
    closeBundle() {
      const outDir = path.resolve(process.cwd(), "dist");
      if (!fs.existsSync(outDir)) return;
      fs.writeFileSync(
        path.join(outDir, "version.json"),
        JSON.stringify(
          {
            name: pkg.name,
            version: appVersion,
            commit: appCommit,
            buildTime: appBuildTime,
          },
          null,
          2
        )
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), emitVersionJson()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
    __APP_COMMIT__: JSON.stringify(appCommit),
    __APP_BUILD_TIME__: JSON.stringify(appBuildTime),
  },
});
