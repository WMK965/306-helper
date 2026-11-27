import { access, cp, mkdir, readFile, readdir, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import type { Plugin } from "vite";

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

async function filesUnder(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...await filesUnder(path));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

export function sites(): Plugin {
  let root = process.cwd();
  return {
    name: "sites",
    apply: "build",
    configResolved(config) {
      root = config.root;
    },
    async closeBundle() {
      const outputDirectory = resolve(root, "dist", ".openai");
      const hostingConfig = resolve(root, ".openai", "hosting.json");
      const publicDirectory = resolve(root, "public");
      const delivery = JSON.parse(await readFile(resolve(root, "src", "data", "asset-delivery.json"), "utf8")) as {
        bundledPrefixes: string[];
      };
      if (!delivery.bundledPrefixes?.length) throw new Error("No bundled asset prefixes configured");

      // The frontend and Sites build share one explicit delivery manifest.
      // Bundled category directories ship with the Site; all other public
      // assets remain on the configured external asset base.
      for (const prefix of delivery.bundledPrefixes) {
        const sourceDirectory = resolve(publicDirectory, prefix);
        if (!await exists(sourceDirectory)) {
          throw new Error(`Bundled asset directory is missing: ${prefix}`);
        }
        const files = await filesUnder(sourceDirectory);
        if (!files.length) throw new Error(`Bundled asset directory is empty: ${prefix}`);
        for (const source of files) {
          const relative = source.slice(publicDirectory.length + 1).replaceAll("\\", "/");
          const target = resolve(root, "dist", "client", relative);
          await mkdir(dirname(target), { recursive: true });
          await cp(source, target);
        }
      }
      const drizzleSource = resolve(root, "drizzle");
      await rm(outputDirectory, { recursive: true, force: true });
      await mkdir(outputDirectory, { recursive: true });
      if (await exists(hostingConfig)) await cp(hostingConfig, resolve(outputDirectory, "hosting.json"));
      if (await exists(drizzleSource)) await cp(drizzleSource, resolve(outputDirectory, "drizzle"), { recursive: true });
    },
  };
}
