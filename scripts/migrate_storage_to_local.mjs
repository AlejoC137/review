/**
 * Detecta y migra URLs de archivos/imágenes alojadas en Supabase Storage (review)
 * hacia Local Server (G:\Mi unidad\MEDIA\review-galeria y review-bim).
 *
 * Uso:
 *   node scripts/migrate_storage_to_local.mjs          # dry-run (solo audita)
 *   node scripts/migrate_storage_to_local.mjs --apply  # backup + descarga a disco + reemplazo por media://
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REVIEW_ROOT = path.resolve(__dirname, '..');
const APPLY = process.argv.includes('--apply');

const GALLERY_DIR = 'G:\\Mi unidad\\MEDIA\\review-galeria';
const BIM_DIR = 'G:\\Mi unidad\\MEDIA\\review-bim';
const LOCAL_SERVER = process.env.LOCAL_MEDIA_SERVER_URL || 'http://localhost:4880';

function loadEnvFile(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, '').trim();
  }
  return out;
}

const env = loadEnvFile(path.join(REVIEW_ROOT, '.env'));
const SB_URL = process.env.SUPABASE_URL || env.VITE_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_ANON_KEY;

const STORAGE_URL_RE = /https?:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/(?:public|sign)\/[^\s"'<>)]+/gi;
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.bmp', '.svg']);

async function sbFetch(endpoint, options = {}) {
  const res = await fetch(`${SB_URL}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${SB_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${endpoint}: ${text}`);
  return text ? JSON.parse(text) : null;
}

async function main() {
  console.log(`Modo: ${APPLY ? 'APPLY (descarga + backup + reemplazo)' : 'DRY-RUN (solo auditoría)'}`);
  const tables = [
    { name: 'resources', cols: ['image_url', 'url', 'manual', 'description'] },
    { name: 'resource_content_blocks', cols: ['content'] },
    { name: 'roadmap_modules', cols: ['image_url', 'description', 'notes'] }
  ];

  const foundUrls = new Set();
  const snapshots = {};

  for (const t of tables) {
    const rows = await sbFetch(`${t.name}?select=id,${t.cols.join(',')}`);
    snapshots[t.name] = rows;
    for (const r of rows || []) {
      for (const c of t.cols) {
        const val = r[c];
        if (typeof val !== 'string') continue;
        const matches = val.match(STORAGE_URL_RE) || [];
        matches.forEach((u) => foundUrls.add(u));
      }
    }
  }

  console.log(`Total de URLs de Supabase Storage detectadas: ${foundUrls.size}`);
  for (const u of [...foundUrls].slice(0, 20)) console.log(`  - ${u}`);
  if (foundUrls.size > 20) console.log(`  ... y ${foundUrls.size - 20} más.`);

  if (!APPLY || foundUrls.size === 0) {
    console.log(foundUrls.size === 0 ? 'No se encontraron URLs de Supabase Storage en las tablas revisadas.' : 'Usa --apply para descargarlas a Local Server.');
    return;
  }

  const backupDir = path.join(REVIEW_ROOT, 'backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = path.join(backupDir, `storage_migration_backup_${stamp}.json`);
  fs.writeFileSync(backupFile, JSON.stringify(snapshots, null, 2), 'utf8');
  console.log(`Backup guardado en: ${backupFile}`);

  fs.mkdirSync(GALLERY_DIR, { recursive: true });
  fs.mkdirSync(BIM_DIR, { recursive: true });

  const downloaded = [];
  for (const url of foundUrls) {
    try {
      const cleanUrl = url.split('?')[0];
      const fileName = decodeURIComponent(path.basename(cleanUrl)).replace(/[<>:"/\\|?*]/g, '_');
      const ext = path.extname(fileName).toLowerCase();
      const targetDir = IMAGE_EXTS.has(ext) ? GALLERY_DIR : BIM_DIR;
      const dest = path.join(targetDir, fileName);

      const res = await fetch(url);
      if (!res.ok) {
        console.warn(`  [SKIP ${res.status}] ${url}`);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(dest, buf);
      downloaded.push({ url, dest, fileName, kind: IMAGE_EXTS.has(ext) ? 'image' : 'file' });
      console.log(`  [OK] ${fileName} -> ${targetDir}`);
    } catch (err) {
      console.warn(`  [ERR] ${url}: ${err.message}`);
    }
  }

  const mapFile = path.join(backupDir, `storage_url_map_${stamp}.json`);
  fs.writeFileSync(mapFile, JSON.stringify(downloaded, null, 2), 'utf8');
  console.log(`Descargados: ${downloaded.length} archivos. Mapa guardado en: ${mapFile}`);
  console.log(`Siguiente paso: re-escanea Local Server (${LOCAL_SERVER}/api/admin/rescan) para indexar IDs media:// antes de reemplazar en DB.`);
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
