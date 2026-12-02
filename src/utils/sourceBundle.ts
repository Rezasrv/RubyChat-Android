import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export interface CollectedProjectFile {
  relativePath: string;
  data: Buffer;
  bytes: number;
}

const ROOT_PROJECT_FILES = [
  'package.json',
  'index.html',
  'vite.config.ts',
  'tsconfig.json',
  'metadata.json',
  'eslint.config.js',
  'firestore.rules',
  'firestore.rules.test.ts',
  'firebase-applet-config.json',
  'firebase-blueprint.json',
  'security_spec.md',
  '.env.example',
  'server.ts',
];

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  'dev-dist',
  '.git',
  '.playwright-cli',
  '.aistudio',
  'workspace',
]);

const PRECOMPRESSED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.mp4',
  '.webm',
  '.mp3',
  '.woff',
  '.woff2',
  '.zip',
]);

function walkDirectoryFiles(
  dir: string,
  rootDir: string,
  out: string[],
  skipRelativePrefixes: string[] = []
): void {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    if (entry.name === '.DS_Store' || entry.name === 'Thumbs.db') {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    const rel = path.relative(rootDir, fullPath).split(path.sep).join('/');
    if (skipRelativePrefixes.some((prefix) => rel === prefix || rel.startsWith(`${prefix}/`))) {
      continue;
    }
    if (entry.isDirectory()) {
      walkDirectoryFiles(fullPath, rootDir, out, skipRelativePrefixes);
      continue;
    }
    if (!entry.isFile()) continue;
    out.push(rel);
  }
}

export function collectAllProjectFiles(
  rootDir: string,
  options?: { includeTests?: boolean }
): CollectedProjectFile[] {
  const includeTests = options?.includeTests ?? true;
  const orderedPaths: string[] = [];
  const seen = new Set<string>();

  for (const rel of ROOT_PROJECT_FILES) {
    if (!includeTests && (rel.endsWith('.test.ts') || rel.endsWith('.test.tsx'))) {
      continue;
    }
    const abs = path.join(rootDir, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile() && !seen.has(rel)) {
      seen.add(rel);
      orderedPaths.push(rel);
    }
  }

  const folderPaths: string[] = [];
  walkDirectoryFiles(path.join(rootDir, 'src'), rootDir, folderPaths);
  // Include app public icons/assets while excluding AI Studio chat attachment cache
  walkDirectoryFiles(path.join(rootDir, 'public'), rootDir, folderPaths, ['public/assets/aistudio']);

  folderPaths.sort((a, b) => a.localeCompare(b));

  for (const rel of folderPaths) {
    if (!includeTests && (rel.endsWith('.test.ts') || rel.endsWith('.test.tsx'))) {
      continue;
    }
    if (!seen.has(rel)) {
      seen.add(rel);
      orderedPaths.push(rel);
    }
  }

  return orderedPaths.map((relativePath) => {
    const abs = path.join(rootDir, relativePath);
    const data = fs.readFileSync(abs);
    return {
      relativePath,
      data,
      bytes: data.length,
    };
  });
}

let crcTableCache: Uint32Array | null = null;
function getCrc32Table(): Uint32Array {
  if (crcTableCache) return crcTableCache;
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  crcTableCache = table;
  return table;
}

export function computeCrc32(buf: Buffer): number {
  const table = getCrc32Table();
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildZipArchive(entries: Array<{ name: string; data: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  const now = new Date();
  const dosTime =
    ((now.getHours() & 0x1f) << 11) |
    ((now.getMinutes() & 0x3f) << 5) |
    ((now.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
    (((now.getMonth() + 1) & 0x0f) << 5) |
    (now.getDate() & 0x1f);

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const rawBuf = entry.data;
    const ext = path.extname(entry.name).toLowerCase();
    const skipDeflate = PRECOMPRESSED_EXTENSIONS.has(ext) || rawBuf.length === 0;
    const compressedBuf = skipDeflate ? rawBuf : zlib.deflateRawSync(rawBuf, { level: 6 });
    const useDeflate = !skipDeflate && compressedBuf.length < rawBuf.length;
    const payload = useDeflate ? compressedBuf : rawBuf;
    const method = useDeflate ? 8 : 0;
    const crc = computeCrc32(rawBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(rawBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

export function buildProjectZipBuffer(rootDir: string): Buffer {
  const projectFiles = collectAllProjectFiles(rootDir, { includeTests: true });
  const zipEntries: Array<{ name: string; data: Buffer }> = projectFiles.map((f) => ({
    name: f.relativePath,
    data: f.data,
  }));

  return buildZipArchive(zipEntries);
}
