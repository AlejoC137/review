/**
 * Migra Esquemas Revit desde Supabase (markDown) hacia Supabase (review).
 * Uso:
 *   node scripts/migrate_revit_esquemas_from_markdown.mjs          # dry-run (solo muestra)
 *   node scripts/migrate_revit_esquemas_from_markdown.mjs --apply  # backup + upsert en review
 *   node scripts/migrate_revit_esquemas_from_markdown.mjs --all    # incluye todos los esquemas
 *
 * Lee credenciales desde ../markDown/.env y ./.env (sin hardcodear llaves).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REVIEW_ROOT = path.resolve(__dirname, '..');
const MARKDOWN_ROOT = path.resolve(REVIEW_ROOT, '..', 'markDown');

const APPLY = process.argv.includes('--apply');
const INCLUDE_ALL = process.argv.includes('--all');

function loadEnvFile(filePath) {
  const out = {};
  if (!fs.existsSync(filePath)) return out;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, '').trim();
  }
  return out;
}

const mdEnv = loadEnvFile(path.join(MARKDOWN_ROOT, '.env'));
const revEnv = loadEnvFile(path.join(REVIEW_ROOT, '.env'));

const MD_URL = process.env.MARKDOWN_SUPABASE_URL || mdEnv.VITE_SUPABASE_URL;
const MD_KEY = process.env.MARKDOWN_SUPABASE_KEY || mdEnv.VITE_SUPABASE_SERVICE_ROLE_KEY || mdEnv.VITE_SUPABASE_PUBLISHABLE_KEY || mdEnv.VITE_SUPABASE_ANON_KEY;
const REV_URL = process.env.REVIEW_SUPABASE_URL || revEnv.VITE_SUPABASE_URL;
const REV_KEY = process.env.REVIEW_SUPABASE_KEY || revEnv.SUPABASE_SERVICE_ROLE_KEY || revEnv.VITE_SUPABASE_ANON_KEY;

if (!MD_URL || !MD_KEY || !REV_URL || !REV_KEY) {
  console.error('Faltan credenciales en .env de markDown o review.');
  process.exit(1);
}

async function sbFetch(baseUrl, key, endpoint, options = {}) {
  const res = await fetch(`${baseUrl}/rest/v1/${endpoint}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${endpoint}: ${text}`);
  return text ? JSON.parse(text) : null;
}

function isRevitEsquema(esq, nodesForEsq) {
  const title = `${esq.name || ''} ${esq.description || ''}`.toLowerCase();
  if (title.includes('revit') || title.includes('bim')) return true;
  return (nodesForEsq || []).some((n) => String(n.type || '').startsWith('revit_'));
}

async function main() {
  console.log(`Modo: ${APPLY ? 'APPLY (escritura con backup)' : 'DRY-RUN (solo lectura)'}`);
  const [esquemas, allNodes] = await Promise.all([
    sbFetch(MD_URL, MD_KEY, 'esquemas?select=*'),
    sbFetch(MD_URL, MD_KEY, 'esquema_nodes?select=*')
  ]);

  const nodesByEsq = new Map();
  for (const n of allNodes || []) {
    if (!nodesByEsq.has(n.esquema_id)) nodesByEsq.set(n.esquema_id, []);
    nodesByEsq.get(n.esquema_id).push(n);
  }

  const selected = (esquemas || []).filter((e) => INCLUDE_ALL || isRevitEsquema(e, nodesByEsq.get(e.id)));
  console.log(`Esquemas en markDown: ${(esquemas || []).length} | Seleccionados para migrar: ${selected.length}`);

  for (const e of selected) {
    const nCount = (nodesByEsq.get(e.id) || []).length;
    console.log(`  - [${e.id}] ${e.name} (${nCount} nodos)`);
  }

  if (!APPLY || selected.length === 0) {
    console.log(selected.length === 0 ? 'No hay esquemas que migrar.' : 'Usa --apply para ejecutar la migración.');
    return;
  }

  // Backup local antes de escribir
  const backupDir = path.join(REVIEW_ROOT, 'backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = path.join(backupDir, `migration_esquemas_${stamp}.json`);
  const payloadNodes = selected.flatMap((e) => nodesByEsq.get(e.id) || []);
  fs.writeFileSync(backupFile, JSON.stringify({ esquemas: selected, esquema_nodes: payloadNodes }, null, 2), 'utf8');
  console.log(`Backup guardado en: ${backupFile}`);

  // Upsert esquemas
  await sbFetch(REV_URL, REV_KEY, 'esquemas?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(selected.map(({ id, name, description, map_data }) => ({ id, name, description, map_data })))
  });

  // Upsert nodos por lotes
  const chunkSize = 100;
  for (let i = 0; i < payloadNodes.length; i += chunkSize) {
    const chunk = payloadNodes.slice(i, i + chunkSize).map((n) => ({
      id: n.id,
      esquema_id: n.esquema_id,
      parent_id: n.parent_id,
      name: n.name,
      description: n.description,
      type: n.type || 'text',
      depth: n.depth ?? 0,
      is_root: Boolean(n.is_root),
      is_branch_expanded: n.is_branch_expanded ?? true,
      is_text_expanded: n.is_text_expanded ?? true,
      x: n.x ?? 80,
      y: n.y ?? 80,
      width: n.width ?? 340,
      height: n.height ?? 180,
      external_links: n.external_links || []
    }));
    await sbFetch(REV_URL, REV_KEY, 'esquema_nodes?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(chunk)
    });
  }

  console.log(`Migración completada: ${selected.length} esquemas y ${payloadNodes.length} nodos.`);
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
