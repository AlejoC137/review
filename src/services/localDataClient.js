import { supabase } from './supabaseClient';

const VALID_MODES = new Set(['local-first', 'hybrid', 'supabase-only']);
const DEFAULT_LOCAL_SERVER_URL = 'http://localhost:4880';
const LOCAL_TIMEOUT_MS = 1500;
const DEFAULT_PAGE_SIZE = 1000;
const APP_KEY = 'review';

const BOOLEAN_KEYS = new Set([
  'globalMaterial',
  'is_global',
  'is_active',
  'is_public',
  'is_template',
  'active',
  'enabled',
  'completed',
  'required',
  'is_required',
]);

const JSON_KEYS = new Set([
  'componentes',
  'espacios',
  'Tasks',
  'Datos',
  'metadata',
  'content',
  'config',
  'data',
  'tags',
  'allowed_users',
  'shared_with',
  'properties',
  'options',
]);

export function getDataMode() {
  const raw = String(import.meta.env?.VITE_DATA_MODE || 'hybrid').trim().toLowerCase();
  return VALID_MODES.has(raw) ? raw : 'hybrid';
}

export function getLocalServerUrl() {
  const raw = String(import.meta.env?.VITE_LOCAL_SERVER_URL || DEFAULT_LOCAL_SERVER_URL).trim();
  return raw.replace(/\/+$/, '');
}

function parseJsonIfString(value) {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed || (trimmed[0] !== '{' && trimmed[0] !== '[')) return value;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

export function normalizeRow(row) {
  if (!row || typeof row !== 'object') return row;
  const out = { ...row };
  for (const key of Object.keys(out)) {
    const val = out[key];
    if (BOOLEAN_KEYS.has(key)) {
      if (val === 1) out[key] = true;
      else if (val === 0) out[key] = false;
    } else if (JSON_KEYS.has(key) && typeof val === 'string') {
      out[key] = parseJsonIfString(val);
    }
  }
  return out;
}

async function fetchLocalPage(table, { limit = DEFAULT_PAGE_SIZE, offset = 0, timeoutMs = LOCAL_TIMEOUT_MS } = {}) {
  const baseUrl = getLocalServerUrl();
  const url = `${baseUrl}/api/data/${APP_KEY}/${encodeURIComponent(table)}?limit=${limit}&offset=${offset}`;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });
    if (!res.ok) {
      throw new Error(`Local Server HTTP ${res.status}`);
    }
    const payload = await res.json();
    if (!Array.isArray(payload?.rows)) {
      throw new Error('Respuesta local sin arreglo rows');
    }
    return {
      rows: payload.rows,
      total: Number.isFinite(Number(payload?.total)) ? Number(payload.total) : null,
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Paginación automática contra Local Server (`offset` de 1000 en 1000 hasta completar `total`).
 */
export async function fetchAllRows(table, { pageSize = DEFAULT_PAGE_SIZE, timeoutMs = LOCAL_TIMEOUT_MS, normalize = true } = {}) {
  const all = [];
  let offset = 0;

  while (true) {
    const { rows, total } = await fetchLocalPage(table, { limit: pageSize, offset, timeoutMs });
    if (rows.length === 0) break;

    for (const row of rows) {
      all.push(normalize ? normalizeRow(row) : row);
    }

    offset += rows.length;
    if (total !== null && all.length >= total) break;
    if (rows.length < pageSize) break;
  }

  return all;
}

/**
 * Lectura local-first reversible con fallback silencioso a Supabase.
 * - `supabase-only`: va directo a Supabase sin llamar a Local Server.
 * - `hybrid` / `local-first`: consulta Local Server primero y cae a Supabase si falla.
 */
export async function fetchTableLocalFirst(
  table,
  {
    filter = null,
    sort = null,
    fallback = null,
    normalize = true,
  } = {}
) {
  const mode = getDataMode();

  if (mode !== 'supabase-only') {
    try {
      let rows = await fetchAllRows(table, { normalize });
      if (typeof filter === 'function') rows = rows.filter(filter);
      if (typeof sort === 'function') rows = [...rows].sort(sort);
      return { data: rows, error: null, source: 'local' };
    } catch {
      // Fallback silencioso a Supabase
    }
  }

  if (typeof fallback === 'function') {
    const res = await fallback();
    if (res && ('data' in res || 'error' in res)) {
      return { data: res.data ?? [], error: res.error ?? null, source: 'supabase' };
    }
    return { data: res ?? [], error: null, source: 'supabase' };
  }

  const { data, error } = await supabase.from(table).select('*');
  return { data: data || [], error: error || null, source: 'supabase' };
}
