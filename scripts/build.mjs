import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const rootDir = path.resolve(import.meta.dirname, "..");
const target = process.env.TARGET === "firefox" ? "firefox" : "chrome";
const outDir = path.join(rootDir, target === "firefox" ? "dist-firefox" : "dist");

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/**
 * Generates a crisp emerald/dark-slate growth-chart PNG icon without native deps.
 */
function createPngIcon(size) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.45;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter type None
    for (let x = 0; x < size; x++) {
      const px = rowStart + 1 + x * 4;
      // Rounded square mask
      const dx = Math.max(0, Math.abs(x - cx + 0.5) - (radius - size * 0.18));
      const dy = Math.max(0, Math.abs(y - cy + 0.5) - (radius - size * 0.18));
      const cornerDist = Math.hypot(dx, dy);
      const inside = cornerDist <= size * 0.18;

      if (!inside) {
        raw[px] = 0;
        raw[px + 1] = 0;
        raw[px + 2] = 0;
        raw[px + 3] = 0;
        continue;
      }

      // Background dark slate gradient (#0f172a -> #064e3b)
      const t = (x + y) / (2 * size);
      let r = Math.round(15 * (1 - t) + 6 * t);
      let g = Math.round(23 * (1 - t) + 78 * t);
      let b = Math.round(42 * (1 - t) + 59 * t);

      // Draw rising trend line (#34d399)
      const nx = x / size;
      const ny = y / size;
      // Piecewise trend line: (0.22, 0.70) -> (0.44, 0.52) -> (0.58, 0.58) -> (0.78, 0.28)
      const segs = [
        [0.22, 0.7, 0.44, 0.52],
        [0.44, 0.52, 0.58, 0.58],
        [0.58, 0.58, 0.78, 0.28],
      ];
      let minDist = 999;
      for (const [x1, y1, x2, y2] of segs) {
        const vx = x2 - x1;
        const vy = y2 - y1;
        const wx = nx - x1;
        const wy = ny - y1;
        const len2 = vx * vx + vy * vy;
        const proj = Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2));
        const d = Math.hypot(nx - (x1 + proj * vx), ny - (y1 + proj * vy));
        if (d < minDist) minDist = d;
      }

      // Arrowhead dot at (0.78, 0.28)
      const dotDist = Math.hypot(nx - 0.78, ny - 0.28);

      if (minDist < 0.055 || dotDist < 0.075) {
        r = 52;
        g = 211;
        b = 153;
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

function writeManifest() {
  const baseManifest = JSON.parse(
    fs.readFileSync(path.join(rootDir, "manifest.base.json"), "utf8"),
  );

  if (target === "firefox") {
    baseManifest.background = {
      scripts: ["background.js"],
      type: "module",
    };
    baseManifest.browser_specific_settings = {
      gecko: {
        id: "invest-instead@wwd.extension",
        strict_min_version: "109.0",
      },
    };
  } else {
    baseManifest.background = {
      service_worker: "background.js",
      type: "module",
    };
  }

  fs.writeFileSync(
    path.join(outDir, "manifest.json"),
    JSON.stringify(baseManifest, null, 2),
  );
}

async function run() {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, "icons"), { recursive: true });

  // 1. Build popup HTML + JS + CSS
  await build({
    root: rootDir,
    plugins: [react()],
    base: "./",
    build: {
      outDir,
      emptyOutDir: false,
      rollupOptions: {
        input: {
          popup: path.join(rootDir, "popup.html"),
        },
        output: {
          entryFileNames: "[name].js",
          chunkFileNames: "chunks/[name]-[hash].js",
          assetFileNames: "assets/[name]-[hash][extname]",
        },
      },
    },
  });

  // 2. Build background script as a single self-contained ES bundle
  await build({
    root: rootDir,
    build: {
      outDir,
      emptyOutDir: false,
      lib: {
        entry: path.join(rootDir, "src/background/index.ts"),
        name: "WwdBackground",
        formats: ["es"],
        fileName: () => "background.js",
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
    },
  });

  // 3. Build content script as a single self-contained IIFE bundle (with inlined CSS)
  await build({
    root: rootDir,
    plugins: [react()],
    build: {
      outDir,
      emptyOutDir: false,
      lib: {
        entry: path.join(rootDir, "src/content/index.tsx"),
        name: "WwdContent",
        formats: ["iife"],
        fileName: () => "content.js",
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
    },
  });

  // 4. Generate icons & manifest.json
  for (const size of [16, 48, 128]) {
    fs.writeFileSync(
      path.join(outDir, "icons", `icon${size}.png`),
      createPngIcon(size),
    );
  }
  writeManifest();

  console.log(`\nBuilt ${target} extension successfully at ${outDir}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
