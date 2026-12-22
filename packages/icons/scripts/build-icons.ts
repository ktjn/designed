import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { transform } from "@svgr/core";
import { type CustomPlugin, optimize } from "svgo";

const SVG_DIR = "src/svg";
const OUT_DIR = "src/generated";

const ALLOWED_ELEMENTS = new Set([
  "svg",
  "path",
  "circle",
  "rect",
  "line",
  "polyline",
  "polygon",
  "ellipse",
  "g",
  "defs",
  "clipPath",
  "mask",
  "title",
]);

function toPascalCase(fileName: string): string {
  return fileName
    .replace(/\.svg$/, "")
    .split(/[-_]/)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join("");
}

function hasUnsafeUrl(value: string): boolean {
  const stripped = value.replace(
    /url\s*\(\s*(?:["']\s*#[^\s"'()]+\s*["']|#[^\s"'()]+)\s*\)/gi,
    "",
  );
  return /\burl\s*\(/i.test(stripped);
}

function createAssertSafePlugin(file: string): CustomPlugin {
  return {
    name: "assertSafeSvg",
    fn: () => ({
      instruction: {
        enter: (node) => {
          if (node.name.toLowerCase() === "xml-stylesheet") {
            throw new Error(
              `Refusing to process ${file}: unsafe pattern (disallowed processing instruction <?${node.name}>)`,
            );
          }
        },
      },
      element: {
        enter: (node) => {
          if (!ALLOWED_ELEMENTS.has(node.name)) {
            throw new Error(
              `Refusing to process ${file}: unsafe pattern (disallowed element <${node.name}>)`,
            );
          }
          for (const [attrName, attrValue] of Object.entries(node.attributes)) {
            const lowerName = attrName.toLowerCase();
            const localName = lowerName.includes(":")
              ? lowerName.slice(lowerName.lastIndexOf(":") + 1)
              : lowerName;
            if (localName.startsWith("on")) {
              throw new Error(
                `Refusing to process ${file}: unsafe pattern (disallowed event attribute ${attrName})`,
              );
            }
            if (localName === "style") {
              throw new Error(
                `Refusing to process ${file}: unsafe pattern (disallowed style attribute)`,
              );
            }
            if (localName === "href") {
              throw new Error(
                `Refusing to process ${file}: unsafe pattern (disallowed href attribute ${attrName})`,
              );
            }
            if (hasUnsafeUrl(attrValue)) {
              throw new Error(
                `Refusing to process ${file}: unsafe pattern (disallowed url() reference in ${attrName})`,
              );
            }
          }
        },
      },
    }),
  };
}

function toComponentSource(rawTransform: string, name: string): string {
  const jsxMatch = rawTransform.match(/<svg\b[\s\S]*<\/svg>/);
  if (!jsxMatch) {
    throw new Error(`SVGR output for ${name} did not contain an <svg> element`);
  }
  const svgJsx = jsxMatch[0];
  if (!svgJsx.includes("{...props}")) {
    throw new Error(`SVGR output for ${name} did not contain {...props}`);
  }
  const renderedSvg = svgJsx.replace(
    "{...props}",
    "ref={ref} width={width ?? size} height={height ?? size} {...props}",
  );
  return `import type { IconProps } from "../types.js";

export function ${name}({ size, width, height, ref, ...props }: IconProps) {
  return ${renderedSvg};
}
${name}.displayName = "${name}";
`;
}

async function buildIcon(
  file: string,
  svgDir: string,
  outDir: string,
): Promise<{ name: string; identifier: string }> {
  const source = await readFile(path.join(svgDir, file), "utf8");

  const optimized = optimize(source, {
    plugins: [
      createAssertSafePlugin(file),
      "preset-default",
      "removeDimensions",
      { name: "removeAttrs", params: { attrs: "class" } },
      "removeScripts",
    ],
  });

  const identifier = toPascalCase(file);
  const componentName = `${identifier}Icon`;

  const rawTransform = await transform(
    optimized.data,
    {
      typescript: true,
      plugins: ["@svgr/plugin-jsx"],
      icon: false,
      ref: false,
      titleProp: false,
      expandProps: "end",
    },
    { componentName: `${componentName}Impl` },
  );

  const componentSource = toComponentSource(rawTransform, componentName);
  await writeFile(path.join(outDir, `${componentName}.tsx`), componentSource);

  return { name: componentName, identifier };
}

export async function buildIconsFrom(
  svgDir: string,
  outDir: string,
): Promise<Array<{ name: string; identifier: string }>> {
  await mkdir(outDir, { recursive: true });
  const existingEntries = await readdir(outDir);
  await Promise.all(
    existingEntries
      .filter((entry) => entry.endsWith(".tsx"))
      .map((entry) => rm(path.join(outDir, entry), { force: true })),
  );
  const files = (await readdir(svgDir)).filter((file) => file.endsWith(".svg"));
  const icons = await Promise.all(
    files.map((file) => buildIcon(file, svgDir, outDir)),
  );
  icons.sort((a, b) => a.name.localeCompare(b.name));
  return icons;
}

export async function buildIcons() {
  const icons = await buildIconsFrom(SVG_DIR, OUT_DIR);
  const indexSource = `export type { IconProps } from "./types.js";\n${icons.map((icon) => `export { ${icon.name} } from "./generated/${icon.name}.js";`).join("\n")}\n`;
  await writeFile("src/index.ts", indexSource);
  return icons;
}

const entryPath = process.argv[1];
const isCliInvocation =
  entryPath !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(entryPath)).href;

if (isCliInvocation) {
  buildIcons().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
