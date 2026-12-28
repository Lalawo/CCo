import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";
import type { Plugin } from "vite";

/**
 * Writes a .br and a .gz copy next to every built script and stylesheet. The API server sends those copies
 * (middlewares/precompressedAssets.ts), so the strongest compression is paid once, at build time.
 */
export function precompress(): Plugin {
  let assetsDir = "";
  return {
    name: "cco-precompress",
    apply: "build",
    configResolved(config) {
      assetsDir = path.resolve(config.root, config.build.outDir, config.build.assetsDir);
    },
    async closeBundle() {
      const names = (await readdir(assetsDir)).filter((name) => /\.(js|css|svg|json)$/.test(name));
      await Promise.all(names.map(async (name) => {
        const file = path.join(assetsDir, name);
        const source = await readFile(file);
        if (source.length < 1024) return;
        const [br, gz] = await Promise.all([
          promisify(brotliCompress)(source, { params: { [constants.BROTLI_PARAM_SIZE_HINT]: source.length } }),
          promisify(gzip)(source, { level: 9 }),
        ]);
        await Promise.all([writeFile(`${file}.br`, br), writeFile(`${file}.gz`, gz)]);
      }));
    },
  };
}
