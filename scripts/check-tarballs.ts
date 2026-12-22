import { spawnSync } from "node:child_process";
import {
  access,
  cp,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

interface PackageSpec {
  dir: string;
  name: string;
}

interface PackageManifest {
  version?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

const packages: PackageSpec[] = [
  { dir: "packages/tokens", name: "@ktjn/designed-tokens" },
  { dir: "packages/icons", name: "@ktjn/designed-icons" },
  { dir: "packages/react", name: "@ktjn/designed-react" },
];

function quoteForCmd(arg: string): string {
  if (/^[A-Za-z0-9_./:\\@+-]+$/.test(arg)) {
    return arg;
  }
  const escaped = arg.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, "$1$1");
  return `"${escaped}"`;
}

function run(
  command: string,
  args: string[],
  options: { cwd?: string; stdio?: "inherit" } = {},
): string {
  const result =
    process.platform === "win32"
      ? spawnSync(
          process.env.ComSpec ?? "cmd.exe",
          [
            "/d",
            "/s",
            "/c",
            `"${[command, ...args].map(quoteForCmd).join(" ")}"`,
          ],
          {
            encoding: "utf8",
            windowsVerbatimArguments: true,
            ...options,
          },
        )
      : spawnSync(command, args, {
          encoding: "utf8",
          ...options,
        });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    const stderr = result.stderr?.trim();
    throw new Error(
      stderr
        ? `${command} ${args.join(" ")} failed (${result.status}): ${stderr}`
        : `${command} ${args.join(" ")} failed with exit code ${result.status}`,
    );
  }
  return result.stdout ?? "";
}

async function readManifest(relativePath: string): Promise<PackageManifest> {
  return JSON.parse(
    await readFile(path.join(repoRoot, relativePath), "utf8"),
  ) as PackageManifest;
}

function requireVersion(
  manifest: PackageManifest,
  pkgName: string,
  source: string,
): string {
  const version =
    manifest.dependencies?.[pkgName] ?? manifest.devDependencies?.[pkgName];
  if (!version) {
    throw new Error(`Missing ${pkgName} version in ${source}`);
  }
  return version;
}

async function main() {
  const [exampleManifest, reactPackageManifest] = await Promise.all([
    readManifest("examples/react/package.json"),
    readManifest("packages/react/package.json"),
  ]);

  const reactVersion = requireVersion(
    exampleManifest,
    "react",
    "examples/react/package.json",
  );
  const reactDomVersion = requireVersion(
    exampleManifest,
    "react-dom",
    "examples/react/package.json",
  );
  const typesReactVersion = requireVersion(
    exampleManifest,
    "@types/react",
    "examples/react/package.json",
  );
  const typesReactDomVersion = requireVersion(
    exampleManifest,
    "@types/react-dom",
    "examples/react/package.json",
  );
  const viteVersion = requireVersion(
    exampleManifest,
    "vite",
    "examples/react/package.json",
  );
  const viteReactPluginVersion = requireVersion(
    exampleManifest,
    "@vitejs/plugin-react",
    "examples/react/package.json",
  );
  const typescriptVersion = requireVersion(
    exampleManifest,
    "typescript",
    "examples/react/package.json",
  );
  const baseUiVersion = requireVersion(
    reactPackageManifest,
    "@base-ui/react",
    "packages/react/package.json",
  );

  const scratchDir = await mkdtemp(path.join(tmpdir(), "check-tarballs-"));
  const tarballPaths: Record<string, string> = {};

  try {
    for (const pkg of packages) {
      const output = run("pnpm", ["pack", "--pack-destination", scratchDir], {
        cwd: path.join(repoRoot, pkg.dir),
      }).trim();
      const tarballFile = output.split("\n").pop()?.trim();
      if (!tarballFile) {
        throw new Error(`pnpm pack produced no tarball path for ${pkg.name}`);
      }
      tarballPaths[pkg.name] = tarballFile;
      console.log(`packed ${pkg.name} -> ${tarballFile}`);
    }

    await writeFile(
      path.join(scratchDir, "package.json"),
      JSON.stringify(
        {
          name: "tarball-consumer",
          version: "0.0.0",
          private: true,
          type: "module",
        },
        null,
        2,
      ),
    );
    run(
      "npm",
      [
        "install",
        "--no-audit",
        "--no-fund",
        "--silent",
        tarballPaths["@ktjn/designed-tokens"] ?? "",
        tarballPaths["@ktjn/designed-icons"] ?? "",
        tarballPaths["@ktjn/designed-react"] ?? "",
        `react@${reactVersion}`,
        `react-dom@${reactDomVersion}`,
        `@types/react@${typesReactVersion}`,
        `@types/react-dom@${typesReactDomVersion}`,
        `vite@${viteVersion}`,
        `@vitejs/plugin-react@${viteReactPluginVersion}`,
        `typescript@${typescriptVersion}`,
      ],
      { cwd: scratchDir, stdio: "inherit" },
    );

    const tokensBaseCss = await readFile(
      path.join(
        scratchDir,
        "node_modules/@ktjn/designed-tokens/dist/css/base.css",
      ),
      "utf8",
    );
    if (!tokensBaseCss.includes("--ds-color-background-default")) {
      throw new Error(
        "@ktjn/designed-tokens tarball is missing expected CSS custom properties",
      );
    }
    console.log(
      "@ktjn/designed-tokens tarball: CSS output present and correct",
    );

    await writeFile(
      path.join(scratchDir, "vite.config.js"),
      `import react from "@vitejs/plugin-react";\nimport { defineConfig } from "vite";\nexport default defineConfig({ plugins: [react()] });\n`,
    );
    await writeFile(
      path.join(scratchDir, "index.html"),
      `<!doctype html><html><body><div id="root"></div><script type="module" src="/main.jsx"></script></body></html>`,
    );
    await writeFile(
      path.join(scratchDir, "main.jsx"),
      `import "@ktjn/designed-tokens/css/all.css";
import { Button } from "@ktjn/designed-react";
import { CloseIcon } from "@ktjn/designed-icons";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
createRoot(document.getElementById("root")).render(
  createElement(Button, { variant: "primary" }, "Save", createElement(CloseIcon, { "aria-hidden": true })),
);
`,
    );
    run("npx", ["vite", "build"], { cwd: scratchDir, stdio: "inherit" });
    const assetsDir = path.join(scratchDir, "dist/assets");
    const assetFiles = await readdir(assetsDir);
    const jsFile = assetFiles.find((file) => file.endsWith(".js"));
    if (!jsFile) {
      throw new Error("Vite build produced no JS asset");
    }
    const builtJs = await readFile(path.join(assetsDir, jsFile), "utf8");
    if (!builtJs.includes("Save")) {
      throw new Error(
        "Vite build output does not contain expected Button text",
      );
    }
    const cssFile = assetFiles.find((file) => file.endsWith(".css"));
    if (!cssFile) {
      throw new Error("Vite build produced no CSS asset");
    }
    const builtCss = await readFile(path.join(assetsDir, cssFile), "utf8");
    if (!builtCss.includes("--ds-color-background-default")) {
      throw new Error(
        "Vite build CSS asset does not contain expected design token custom properties",
      );
    }
    console.log(
      "@ktjn/designed-react + @ktjn/designed-icons tarballs: Vite build succeeds and resolves CSS Modules and token CSS",
    );

    await writeFile(
      path.join(scratchDir, "tsconfig.json"),
      JSON.stringify(
        {
          compilerOptions: {
            target: "ES2022",
            module: "NodeNext",
            moduleResolution: "NodeNext",
            jsx: "react-jsx",
            strict: true,
            noEmit: true,
            skipLibCheck: true,
          },
          include: ["typecheck.tsx"],
        },
        null,
        2,
      ),
    );
    await writeFile(
      path.join(scratchDir, "typecheck.tsx"),
      `import { CloseIcon, type IconProps } from "@ktjn/designed-icons";
import { Button, type ButtonProps } from "@ktjn/designed-react";
import type {
  CssVariableName,
  TokenIdentifier,
} from "@ktjn/designed-tokens/types";

const tokenId: TokenIdentifier = "color.background.default";
const cssVar: CssVariableName = "--ds-color-background-default";
const iconProps: IconProps = { size: 16, "aria-hidden": true };
const buttonProps: ButtonProps = { variant: "primary" };

export function ConsumerCheck() {
  return (
    <Button
      {...buttonProps}
      data-token={tokenId}
      style={{ background: \`var(\${cssVar})\` }}
    >
      <CloseIcon {...iconProps} />
      Save
    </Button>
  );
}
`,
    );
    run("npx", ["tsc", "--noEmit"], { cwd: scratchDir, stdio: "inherit" });
    console.log(
      "@ktjn/designed-tokens/types + @ktjn/designed-icons + @ktjn/designed-react tarballs: consumer TypeScript check succeeds",
    );

    const mixedDir = path.join(scratchDir, "mixed-tokens-consumer");
    const patchedTokensDir = path.join(scratchDir, "patched-tokens");
    const tokensDistSrc = path.join(repoRoot, "packages/tokens");
    await writeFile(
      path.join(scratchDir, "package-mixed.json"),
      JSON.stringify(
        {
          name: "mixed-version-consumer",
          version: "0.0.0",
          private: true,
          type: "module",
        },
        null,
        2,
      ),
    );
    await mkdir(patchedTokensDir, { recursive: true });
    await cp(
      path.join(tokensDistSrc, "dist"),
      path.join(patchedTokensDir, "dist"),
      { recursive: true },
    );
    const tokensManifest = JSON.parse(
      await readFile(path.join(tokensDistSrc, "package.json"), "utf8"),
    ) as { version: string };
    const [major = "0", minor = "0", patch = "0"] =
      tokensManifest.version.split(".");
    const bumpedVersion = `${major}.${minor}.${Number(patch) + 1}`;
    await writeFile(
      path.join(patchedTokensDir, "package.json"),
      JSON.stringify({ ...tokensManifest, version: bumpedVersion }, null, 2),
    );
    const patchedTarball = run(
      "pnpm",
      ["pack", "--pack-destination", scratchDir],
      { cwd: patchedTokensDir },
    )
      .trim()
      .split("\n")
      .pop()
      ?.trim();
    if (!patchedTarball) {
      throw new Error("Failed to pack patched @ktjn/designed-tokens tarball");
    }
    await mkdir(mixedDir, { recursive: true });
    await cp(
      path.join(scratchDir, "package-mixed.json"),
      path.join(mixedDir, "package.json"),
    );
    run(
      "npm",
      [
        "install",
        "--no-audit",
        "--no-fund",
        "--silent",
        patchedTarball,
        tarballPaths["@ktjn/designed-icons"] ?? "",
        tarballPaths["@ktjn/designed-react"] ?? "",
        `react@${reactVersion}`,
        `react-dom@${reactDomVersion}`,
      ],
      { cwd: mixedDir, stdio: "inherit" },
    );
    console.log(
      `@ktjn/designed-react accepts independent @ktjn/designed-tokens patch (${bumpedVersion}) without peer conflicts`,
    );

    const sharedBaseUiDir = path.join(scratchDir, "shared-base-ui-consumer");
    await mkdir(sharedBaseUiDir, { recursive: true });
    await writeFile(
      path.join(sharedBaseUiDir, "package.json"),
      JSON.stringify(
        {
          name: "shared-base-ui-consumer",
          version: "0.0.0",
          private: true,
          type: "module",
        },
        null,
        2,
      ),
    );
    run(
      "npm",
      [
        "install",
        "--no-audit",
        "--no-fund",
        "--silent",
        tarballPaths["@ktjn/designed-tokens"] ?? "",
        tarballPaths["@ktjn/designed-icons"] ?? "",
        tarballPaths["@ktjn/designed-react"] ?? "",
        `@base-ui/react@${baseUiVersion}`,
        `react@${reactVersion}`,
        `react-dom@${reactDomVersion}`,
      ],
      { cwd: sharedBaseUiDir, stdio: "inherit" },
    );
    await access(path.join(sharedBaseUiDir, "node_modules/@base-ui/react"));
    let hasNestedBaseUi = false;
    try {
      await access(
        path.join(
          sharedBaseUiDir,
          "node_modules/@ktjn/designed-react/node_modules/@base-ui/react",
        ),
      );
      hasNestedBaseUi = true;
    } catch {
      hasNestedBaseUi = false;
    }
    if (hasNestedBaseUi) {
      throw new Error(
        `Expected a single deduplicated @base-ui/react installation when consumer also declares @base-ui/react@${baseUiVersion}`,
      );
    }
    console.log(
      "@ktjn/designed-react shares a single @base-ui/react installation with direct consumer dependency",
    );

    const patchedIconsDir = path.join(scratchDir, "patched-icons");
    const iconsSrcDir = path.join(repoRoot, "packages/icons");
    await mkdir(patchedIconsDir, { recursive: true });
    await cp(
      path.join(iconsSrcDir, "dist"),
      path.join(patchedIconsDir, "dist"),
      { recursive: true },
    );
    await cp(
      path.join(iconsSrcDir, "LICENSE-LUCIDE"),
      path.join(patchedIconsDir, "LICENSE-LUCIDE"),
    );
    const iconsManifest = JSON.parse(
      await readFile(path.join(iconsSrcDir, "package.json"), "utf8"),
    ) as { version: string };
    const [iconMajor = "0", iconMinor = "0", iconPatch = "0"] =
      iconsManifest.version.split(".");
    const bumpedIconsVersion = `${iconMajor}.${iconMinor}.${Number(iconPatch) + 1}`;
    await writeFile(
      path.join(patchedIconsDir, "package.json"),
      JSON.stringify(
        { ...iconsManifest, version: bumpedIconsVersion },
        null,
        2,
      ),
    );
    const patchedIconsTarball = run(
      "pnpm",
      ["pack", "--pack-destination", scratchDir],
      { cwd: patchedIconsDir },
    )
      .trim()
      .split("\n")
      .pop()
      ?.trim();
    if (!patchedIconsTarball) {
      throw new Error("Failed to pack patched @ktjn/designed-icons tarball");
    }
    const mixedIconsDir = path.join(scratchDir, "mixed-icons-consumer");
    await mkdir(mixedIconsDir, { recursive: true });
    await writeFile(
      path.join(mixedIconsDir, "package.json"),
      JSON.stringify(
        {
          name: "mixed-icons-consumer",
          version: "0.0.0",
          private: true,
          type: "module",
        },
        null,
        2,
      ),
    );
    run(
      "npm",
      [
        "install",
        "--no-audit",
        "--no-fund",
        "--silent",
        tarballPaths["@ktjn/designed-tokens"] ?? "",
        patchedIconsTarball,
        tarballPaths["@ktjn/designed-react"] ?? "",
        `react@${reactVersion}`,
        `react-dom@${reactDomVersion}`,
      ],
      { cwd: mixedIconsDir, stdio: "inherit" },
    );
    let hasNestedIcons = false;
    try {
      await access(
        path.join(
          mixedIconsDir,
          "node_modules/@ktjn/designed-react/node_modules/@ktjn/designed-icons",
        ),
      );
      hasNestedIcons = true;
    } catch {
      hasNestedIcons = false;
    }
    if (hasNestedIcons) {
      throw new Error(
        `Expected a single deduplicated @ktjn/designed-icons installation for patch ${bumpedIconsVersion}`,
      );
    }
    console.log(
      `@ktjn/designed-react shares independent @ktjn/designed-icons patch (${bumpedIconsVersion}) without duplicate installs`,
    );

    console.log("\nAll packed tarballs install and work correctly.");
  } finally {
    await rm(scratchDir, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
