/**
 * Reemplaza las URLs antiguas de Supabase Storage en review por URIs canónicas media://img/<id>
 * usando el índice actual de Local Server (http://localhost:4880).
 *
 * Uso:
 *   node scripts/replace_storage_urls_with_media_uri.mjs          # dry-run
 *   node scripts/replace_storage_urls_with_media_uri.mjs --apply  # aplica PATCH en Supabase
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REVIEW_ROOT = path.resolve(__dirname, '..');
const LOCAL_SERVER_ROOT = path.resolve(REVIEW_ROOT, '..', 'Local Server');
const APPLY = process.argv.includes('--apply');
const LOCAL_SERVER_URL = process.env.LOCAL_MEDIA_SERVER_URL || 'http://localhost:4880';

function loadEnvFile(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, '').trim();
  }
  return out;
}

const revEnv = loadEnvFile(path.join(REVIEW_ROOT, '.env'));
const lsEnv = loadEnvFile(path.join(LOCAL_SERVER_ROOT, '.env'));

const SB_URL = process.env.SUPABASE_URL || revEnv.VITE_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || revEnv.SUPABASE_SERVICE_ROLE_KEY || revEnv.VITE_SUPABASE_ANON_KEY;
const LS_API_KEY = lsEnv.API_KEY || '';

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
  const backupDir = path.join(REVIEW_ROOT, 'backups');
  const mapFiles = fs.readdirSync(backupDir).filter((f) => f.startsWith('storage_url_map_') && f.endsWith('.json')).sort();
  if (mapFiles.length === 0) throw new Error('No se encontró ningún storage_url_map_*.json en backups/.');
  const latestMapFile = path.join(backupDir, mapFiles[mapFiles.length - 1]);
  const urlMapEntries = JSON.parse(fs.readFileSync(latestMapFile, 'utf8'));

  // 1. Trigger rescan in Local Server (best effort)
  if (LS_API_KEY) {
    await fetch(`${LOCAL_SERVER_URL}/api/admin/rescan`, {
      method: 'POST',
      headers: { 'X-API-Key': LS_API_KEY }
    }).catch(() => {});
  }

  // 2. Fetch indexed images from Local Server (paginated, preferring folder=review-galeria)
  const fetchAllImages = async (folderQuery = '') => {
    const out = [];
    let page = 1;
    while (true) {
      const qs = `limit=200&page=${page}${folderQuery ? `&folder=${encodeURIComponent(folderQuery)}` : ''}`;
      const imgRes = await fetch(`${LOCAL_SERVER_URL}/api/images?${qs}`);
      if (!imgRes.ok) throw new Error(`Local Server no respondió /api/images (${imgRes.status}).`);
      const imgJson = await imgRes.json();
      const batch = imgJson.items || imgJson.images || [];
      out.push(...batch);
      if (batch.length < 200) break;
      page += 1;
    }
    return out;
  };

  let images = await fetchAllImages('review-galeria');
  if (images.length === 0) images = await fetchAllImages('');
  const byFileName = new Map();
  for (const img of images) {
    const name = img.fileName || img.name;
    if (name && img.id) byFileName.set(name.toLowerCase(), `media://img/${img.id}`);
  }

  // Build exact oldUrl -> media://img/<id>
  const replacements = new Map();
  const missing = [];
  for (const entry of urlMapEntries) {
    const uri = byFileName.get(String(entry.fileName || '').toLowerCase());
    if (uri) {
      replacements.set(entry.url, uri);
    } else {
      missing.push(entry.fileName);
    }
  }

  console.log(`Modo: ${APPLY ? 'APPLY (PATCH en Supabase)' : 'DRY-RUN (solo vista previa)'}`);
  console.log(`Mapa: ${path.basename(latestMapFile)} | Indexadas en Local Server: ${replacements.size}/${urlMapEntries.length}`);
  if (missing.length > 0) {
    console.warn(`Faltan por indexar en Local Server (${missing.length}): ${missing.slice(0, 5).join(', ')}...`);
    console.warn('Asegúrate de reiniciar Local Server para que cargue review-galeria de folders.json.');
  }

  const tables = [
    { name: 'resources', cols: ['image_url', 'url', 'manual', 'description'] },
    { name: 'resource_content_blocks', cols: ['content'] },
    { name: 'roadmap_modules', cols: ['image_url', 'description', 'notes'] }
  ];

  let totalUpdates = 0;
  for (const t of tables) {
    const rows = await sbFetch(`${t.name}?select=id,${t.cols.join(',')}`);
    for (const r of rows || []) {
      const updates = {};
      for (const c of t.cols) {
        const val = r[c];
        if (typeof val !== 'string' || !val) continue;
        let nextVal = val;
        for (const [oldUrl, newUri] of replacements.entries()) {
          if (nextVal.includes(oldUrl)) {
            nextVal = nextVal.split(oldUrl).join(newUri);
          }
        }
        if (nextVal !== val) updates[c] = nextVal;
      }
      if (Object.keys(updates).length > 0) {
        totalUpdates++;
        console.log(`  [${t.name}] id=${r.id} cols=${Object.keys(updates).join(',')}`);
        if (APPLY) {
          await sbFetch(`${t.name}?id=eq.${encodeURIComponent(r.id)}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify(updates)
          });
        }
      }
    }
  }

  console.log(`Total de filas ${APPLY ? 'actualizadas' : 'a actualizar'}: ${totalUpdates}`);
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
