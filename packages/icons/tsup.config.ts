import { readdirSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "tsup";

function collectSourceFilesSync(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true, recursive: true });
  return entries
    .filter(
      (entry) =>
        entry.isFile() &&
        /\.tsx?$/.test(entry.name) &&
        !entry.name.endsWith(".d.ts"),
    )
    .map((entry) =>
      path.join(entry.parentPath, entry.name).split(path.sep).join("/"),
    )
    .filter((filePath) => filePath !== "src/types.ts");
}

export default defineConfig({
  entry: collectSourceFilesSync("src"),
  bundle: false,
  format: ["esm"],
  dts: false,
  sourcemap: true,
  clean: true,
});
