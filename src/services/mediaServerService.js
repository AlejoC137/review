import { supabase } from './supabaseClient';

export const LOCAL_MEDIA_SERVER_URL = 'http://localhost:4880';

/**
 * Matches Personal Media Server URLs:
 * - media://img/<id>, media://thumb/<id>, media://file/<id>
 * - https://<subdominio>.trycloudflare.com/media/(img|thumb|file)/<id>
 * - http://localhost:4880/media/(img|thumb|file)/<id>
 */
const HTTP_MEDIA_URL_REGEX =
  /^https?:\/\/(?:[a-z0-9-]+\.trycloudflare\.com|localhost:4880|127\.0\.0\.1:4880)\/media\/(img|thumb|file)\/([a-f0-9]+)(\?.*)?$/i;

const PROTOCOL_MEDIA_URL_REGEX = /^media:\/\/(img|thumb|file)\/([a-f0-9]+)(\?.*)?$/i;

let cachedState = {
  baseUrl: '',
  online: false,
  source: 'none', // 'tunnel' | 'local' | 'none'
  config: null,
  health: null,
  resolvedAt: 0
};

let inflightDiscovery = null;
const listeners = new Set();

function notifyListeners() {
  const snapshot = { ...cachedState };
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // ignore subscriber errors
    }
  });
}

export function subscribeMediaServer(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function getMediaServerState() {
  return { ...cachedState };
}

export function getActiveMediaBaseUrl() {
  return cachedState.baseUrl || '';
}

function normalizeBaseUrl(url) {
  if (!url || typeof url !== 'string') return '';
  return url.trim().replace(/\/+$/, '');
}

function isLocalHostname() {
  if (typeof window === 'undefined') return false;
  const host = window.location?.hostname || '';
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function parseMediaServerUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  const match = trimmed.match(HTTP_MEDIA_URL_REGEX) || trimmed.match(PROTOCOL_MEDIA_URL_REGEX);
  if (!match) return null;
  return {
    kind: match[1].toLowerCase(),
    id: match[2],
    query: match[3] || ''
  };
}

export function isMediaServerUrl(url) {
  return parseMediaServerUrl(url) !== null;
}

/**
 * Resuelve media://img/<id>, media://thumb/<id> o media://file/<id>
 * contra la baseUrl activa del Personal Media Server.
 */
export function resolveMediaUrl(url, activeBaseUrl = getActiveMediaBaseUrl()) {
  if (!url || typeof url !== 'string') return url;
  const parsed = parseMediaServerUrl(url);
  if (!parsed) return url;
  const cleanBase = normalizeBaseUrl(activeBaseUrl);
  if (!cleanBase) return url;
  return `${cleanBase}/media/${parsed.kind}/${parsed.id}${parsed.query}`;
}

export function resolveMediaThumbUrl(url, activeBaseUrl = getActiveMediaBaseUrl()) {
  const parsed = parseMediaServerUrl(url);
  if (!parsed) return url;
  const cleanBase = normalizeBaseUrl(activeBaseUrl);
  if (!cleanBase) return url;
  return `${cleanBase}/media/thumb/${parsed.id}${parsed.query}`;
}

export function resolveFileUrl(fileIdOrUri, activeBaseUrl = getActiveMediaBaseUrl()) {
  if (!fileIdOrUri) return '';
  if (String(fileIdOrUri).startsWith('media://') || String(fileIdOrUri).startsWith('http')) {
    return resolveMediaUrl(fileIdOrUri, activeBaseUrl);
  }
  const cleanBase = normalizeBaseUrl(activeBaseUrl);
  if (!cleanBase) return `media://file/${fileIdOrUri}`;
  return `${cleanBase}/media/file/${fileIdOrUri}`;
}

async function checkHealth(baseUrl) {
  const clean = normalizeBaseUrl(baseUrl);
  if (!clean) return null;
  try {
    const res = await fetchWithTimeout(`${clean}/api/health`, {}, 3500);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function discoverMediaServer({ force = false } = {}) {
  const now = Date.now();
  if (!force && cachedState.resolvedAt && now - cachedState.resolvedAt < 60000) {
    return { ...cachedState };
  }
  if (inflightDiscovery) return inflightDiscovery;

  inflightDiscovery = (async () => {
    let config = null;
    try {
      const { data, error } = await supabase
        .from('media_server_config')
        .select('*')
        .eq('id', 'default')
        .maybeSingle();
      if (!error && data) config = data;
    } catch {
      // table might not exist yet before running SQL
    }

    // 1. Preferir localhost si el navegador corre en el mismo PC
    if (isLocalHostname()) {
      const localHealth = await checkHealth(LOCAL_MEDIA_SERVER_URL);
      if (localHealth) {
        cachedState = {
          baseUrl: LOCAL_MEDIA_SERVER_URL,
          online: true,
          source: 'local',
          config,
          health: localHealth,
          resolvedAt: Date.now()
        };
        notifyListeners();
        return { ...cachedState };
      }
    }

    // 2. Descubrimiento vía túnel Cloudflare publicado en Supabase
    if (config?.public_url) {
      const tunnelBase = normalizeBaseUrl(config.public_url);
      const tunnelHealth = await checkHealth(tunnelBase);
      if (tunnelHealth) {
        cachedState = {
          baseUrl: tunnelBase,
          online: true,
          source: 'tunnel',
          config,
          health: tunnelHealth,
          resolvedAt: Date.now()
        };
        notifyListeners();
        return { ...cachedState };
      }
    }

    cachedState = {
      baseUrl: config?.public_url ? normalizeBaseUrl(config.public_url) : (isLocalHostname() ? LOCAL_MEDIA_SERVER_URL : ''),
      online: false,
      source: 'none',
      config,
      health: null,
      resolvedAt: Date.now()
    };
    notifyListeners();
    return { ...cachedState };
  })();

  try {
    return await inflightDiscovery;
  } finally {
    inflightDiscovery = null;
  }
}

/**
 * Lista archivos pesados BIM/Revit alojados en el Personal Media Server.
 */
export async function listBimFiles({ q = '', project = '', ext = '' } = {}) {
  const state = cachedState.baseUrl ? cachedState : await discoverMediaServer();
  if (!state.baseUrl) return [];
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (project) params.set('project', project);
  if (ext) params.set('ext', ext);
  const res = await fetchWithTimeout(`${state.baseUrl}/api/files?${params.toString()}`, {}, 8000);
  if (!res.ok) return [];
  const json = await res.json();
  return Array.isArray(json.items) ? json.items : [];
}

/**
 * Sube un archivo pesado BIM/Revit por streaming (sin cargarlo en RAM del servidor).
 * Requiere apiKey solo si se usa desde consola admin.
 */
export async function uploadBimFile(file, { project = '', subfolder = '', apiKey = '' } = {}) {
  const state = cachedState.baseUrl ? cachedState : await discoverMediaServer();
  if (!state.baseUrl) throw new Error('Personal Media Server no está conectado.');

  const formData = new FormData();
  formData.append('file', file);
  if (project || subfolder) formData.append('subfolder', project || subfolder);

  const headers = {};
  if (apiKey) headers['X-API-Key'] = apiKey;

  const res = await fetch(`${state.baseUrl}/api/files/upload`, {
    method: 'POST',
    headers,
    body: formData
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error || `Error al subir archivo (${res.status})`);
  return json;
}
