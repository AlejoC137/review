import {
  discoverMediaServer,
  getActiveMediaBaseUrl,
  LOCAL_MEDIA_SERVER_URL
} from './mediaServerService';

export const RULE_TYPE_META = {
  geometry_constraint: {
    label: 'Restricción Geométrica',
    shortLabel: 'Geometría',
    color: 'bg-sky-50 text-sky-800 border-sky-200'
  },
  parameter_requirement: {
    label: 'Requisito de Parámetro',
    shortLabel: 'Parámetro',
    color: 'bg-violet-50 text-violet-800 border-violet-200'
  },
  family_standard: {
    label: 'Estándar de Familias',
    shortLabel: 'Familias',
    color: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  modeling_practice: {
    label: 'Práctica de Modelado',
    shortLabel: 'Práctica',
    color: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  element_relationship: {
    label: 'Relación entre Elementos',
    shortLabel: 'Relación',
    color: 'bg-indigo-50 text-indigo-800 border-indigo-200'
  }
};

export const SEVERITY_META = {
  P0_BLOCKER: {
    label: 'P0 Bloqueante',
    badgeClass: 'bg-red-50 text-red-700 border-red-200'
  },
  P1_WARNING: {
    label: 'P1 Advertencia',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  P2_INFO: {
    label: 'P2 Informativa',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200'
  }
};

export const LOCAL_PRESETS_FALLBACK = [
  {
    key: 'wall_to_soffit_unconnected',
    code: 'MR-ARQ-WALL-01',
    name: 'Muro hasta cara inferior de losa/viga (Sin Attach)',
    description:
      'Los muros interiores/particiones deben llegar hasta la cara inferior de la losa o viga estructural usando Unconnected Height, sin usar Attach Top/Base.',
    discipline: 'Interiorismo',
    lod_element_name: 'Particiones',
    min_lod: 300,
    rule_type: 'geometry_constraint',
    severity: 'P0_BLOCKER',
    autofix_supported: true,
    scope: {
      categories: ['OST_Walls'],
      family_patterns: [],
      type_patterns: [],
      when_params: {}
    },
    spec: {
      kind: 'wall_vertical_constraint',
      base_mode: 'structural_level',
      base_offset_mm: 0,
      top_mode: 'unconnected_to_soffit',
      soffit_target_categories: ['OST_Floors', 'OST_StructuralFraming'],
      allow_top_attach: false,
      soffit_clearance_mm: 0,
      tolerance_mm: 5
    }
  },
  {
    key: 'wall_up_to_next_level_offset',
    code: 'MR-ARQ-WALL-02',
    name: 'Muro conectado a siguiente nivel + Top Offset',
    description:
      'Los muros deben conectarse al nivel superior inmediato (Up to Next Level) con un Top Offset negativo equivalente al espesor de losa, sin Top Attach.',
    discipline: 'Arquitectura',
    lod_element_name: 'Muros',
    min_lod: 300,
    rule_type: 'geometry_constraint',
    severity: 'P1_WARNING',
    autofix_supported: true,
    scope: {
      categories: ['OST_Walls'],
      family_patterns: [],
      type_patterns: [],
      when_params: {}
    },
    spec: {
      kind: 'wall_vertical_constraint',
      base_mode: 'level',
      base_offset_mm: 0,
      top_mode: 'up_to_next_level',
      top_offset_mm: -200,
      allow_top_attach: false,
      tolerance_mm: 5
    }
  },
  {
    key: 'required_assembly_code_lod300',
    code: 'MR-GEN-PARAM-01',
    name: 'Parámetro obligatorio Assembly Code / Código de partida',
    description:
      'Todo elemento modelado en LOD 300+ debe tener diligenciado el parámetro de clasificación (Assembly Code o Keynote).',
    discipline: 'Arquitectura',
    lod_element_name: 'Muros',
    min_lod: 300,
    rule_type: 'parameter_requirement',
    severity: 'P1_WARNING',
    autofix_supported: false,
    scope: {
      categories: ['OST_Walls', 'OST_Floors', 'OST_Doors', 'OST_Windows'],
      family_patterns: [],
      type_patterns: [],
      when_params: {}
    },
    spec: {
      kind: 'parameter_requirement',
      parameter_name: 'Assembly Code',
      target_level: 'type',
      operator: 'not_empty',
      expected_value: '',
      default_value: ''
    }
  },
  {
    key: 'forbid_in_place_families',
    code: 'MR-GEN-FAM-01',
    name: 'Prohibición de familias Model-In-Place',
    description:
      'Se prohíbe el uso de componentes Model-In-Place salvo aprobación explícita del BIM Manager; usar familias cargables estandarizadas.',
    discipline: 'Arquitectura',
    lod_element_name: 'Mobiliario',
    min_lod: 200,
    rule_type: 'family_standard',
    severity: 'P0_BLOCKER',
    autofix_supported: false,
    scope: {
      categories: ['OST_GenericModel', 'OST_Furniture', 'OST_Casework', 'OST_Walls'],
      family_patterns: [],
      type_patterns: [],
      when_params: {}
    },
    spec: {
      kind: 'family_standard',
      forbid_in_place: true,
      allowed_prefixes: [],
      forbidden_patterns: ['Generic', 'In-Place']
    }
  },
  {
    key: 'wall_room_bounding_practice',
    code: 'MR-ARQ-PRAC-01',
    name: 'Muros delimitadores de habitación (Room Bounding)',
    description:
      'Los muros arquitectónicos y particiones principales deben tener activada la propiedad Room Bounding para cuantificación exacta de espacios.',
    discipline: 'Interiorismo',
    lod_element_name: 'Particiones',
    min_lod: 200,
    rule_type: 'modeling_practice',
    severity: 'P1_WARNING',
    autofix_supported: true,
    scope: {
      categories: ['OST_Walls'],
      family_patterns: [],
      type_patterns: [],
      when_params: {}
    },
    spec: {
      kind: 'modeling_practice',
      practice_kind: 'room_bounding',
      require_room_bounding: true
    }
  },
  {
    preset_id: 'stair_slab_opening_match',
    key: 'stair_slab_opening_match',
    code: 'MR-EST-STAIR-OPEN-01',
    name: 'Escalera / Rampa ↔ Vano de losa superior (Cero huecos en esquina)',
    description:
      'El vano o abertura en la losa/cubierta del nivel de llegada debe ajustarse exactamente a la huella de la escalera/rampa y su cerramiento, sin dejar huecos abiertos en esquinas ni bloquear el paso libre.',
    discipline: 'Estructura',
    lod_element_name: 'Escaleras',
    min_lod: 300,
    rule_type: 'element_relationship',
    severity: 'P0_BLOCKER',
    autofix_supported: false,
    scope: {
      categories: ['OST_Stairs', 'OST_Ramps'],
      family_patterns: [],
      type_patterns: [],
      when_params: {}
    },
    spec: {
      kind: 'opening_geometry_match',
      source_categories: ['OST_Stairs', 'OST_Ramps'],
      target_categories: ['OST_Floors', 'OST_Roofs'],
      enclosure_categories: ['OST_Walls'],
      check_level: 'top_level',
      match_footprint_shape: true,
      max_corner_gap_mm: 25,
      min_headroom_mm: 2100,
      tolerance_mm: 15
    }
  },
  {
    preset_id: 'furniture_host_finished_floor',
    key: 'furniture_host_finished_floor',
    code: 'MR-INT-FURN-HOST-01',
    name: 'Mobiliario ↔ Piso Acabado / Nivel Arquitectónico',
    description:
      'El mobiliario debe estar hospedado o apoyado sobre piso acabado (y asociado al nivel arquitectónico correspondiente), con separación vertical máxima de 5 mm.',
    discipline: 'Interiorismo',
    lod_element_name: 'Mobiliario',
    min_lod: 300,
    rule_type: 'element_relationship',
    severity: 'P1_WARNING',
    autofix_supported: true,
    scope: {
      categories: ['OST_Furniture'],
      family_patterns: [],
      type_patterns: [],
      when_params: {}
    },
    spec: {
      kind: 'host_and_level_relationship',
      required_host_categories: ['OST_Floors'],
      required_host_type_patterns: ['*Acabado*', '*Piso*', '*Finish*'],
      required_level_name_patterns: ['*Arq*', '*ARQ*', '*Acabado*'],
      require_explicit_host: false,
      allow_face_support_fallback: true,
      max_vertical_gap_mm: 5,
      autofix_snap_to_host: true
    }
  }
];

async function resolveBaseUrl() {
  const active = getActiveMediaBaseUrl();
  if (active) return active.replace(/\/+$/, '');
  const state = await discoverMediaServer();
  if (state?.baseUrl) return state.baseUrl.replace(/\/+$/, '');
  return LOCAL_MEDIA_SERVER_URL;
}

async function fetchJson(path, options = {}, timeoutMs = 8000) {
  const baseUrl = await resolveBaseUrl();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const url = `${baseUrl}${path}`;

  try {
    const isAdminStored =
      typeof localStorage !== 'undefined' &&
      localStorage.getItem('custom_user_admin') === 'true';
    const adminMail =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem('custom_user_mail') || ''
        : '';
    const headers = {
      'Content-Type': 'application/json',
      ...(isAdminStored ? { 'X-Review-Admin': 'true' } : {}),
      ...(adminMail ? { 'X-Admin-User': adminMail } : {}),
      ...(options.headers || {})
    };
    const res = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }

    if (!res.ok) {
      const err = new Error(
        json?.error || json?.message || `Error HTTP ${res.status} en Local Server`
      );
      err.status = res.status;
      err.payload = json;
      throw err;
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

export function formatRuleSpecSummary(rule) {
  if (!rule) return [];
  const spec = rule.spec || {};
  const lines = [];

  if (rule.rule_type === 'geometry_constraint') {
    if (spec.kind === 'wall_vertical_constraint' || spec.top_mode) {
      const baseLabel =
        spec.base_mode === 'structural_level'
          ? 'Nivel estructural'
          : spec.base_mode === 'finish_floor'
            ? 'Nivel de piso acabado'
            : 'Nivel base';
      lines.push(`Base: ${baseLabel} (Offset: ${spec.base_offset_mm ?? 0} mm)`);

      if (spec.top_mode === 'unconnected_to_soffit') {
        const targets = Array.isArray(spec.soffit_target_categories) && spec.soffit_target_categories.length > 0
          ? spec.soffit_target_categories.join(', ')
          : 'Losas / Vigas';
        lines.push(`Tope: Unconnected Height hasta cara inferior de [${targets}]`);
        if (spec.soffit_clearance_mm) {
          lines.push(`Holgura bajo losa: ${spec.soffit_clearance_mm} mm`);
        }
      } else if (spec.top_mode === 'up_to_next_level') {
        lines.push(`Tope: Conectado al siguiente nivel (Top Offset: ${spec.top_offset_mm ?? 0} mm)`);
      } else if (spec.top_mode === 'unconnected_fixed') {
        lines.push(`Tope: Altura desconectada fija (${spec.unconnected_height_mm ?? 0} mm)`);
      }

      if (spec.allow_top_attach === false) {
        lines.push('Prohibido usar Top Attach (Attach Top/Base = No)');
      } else if (spec.allow_top_attach === true) {
        lines.push('Top Attach permitido');
      }

      if (spec.tolerance_mm !== undefined && spec.tolerance_mm !== null) {
        lines.push(`Tolerancia geométrica: ±${spec.tolerance_mm} mm`);
      }
    }
  } else if (rule.rule_type === 'parameter_requirement') {
    const target = spec.target_level === 'type' ? 'Tipo' : 'Instancia';
    const opMap = {
      not_empty: 'No vacío (obligatorio)',
      equals: `Igual a "${spec.expected_value ?? ''}"`,
      regex: `Coincide con patrón /${spec.pattern || spec.expected_value || ''}/`,
      in_list: `En lista [${Array.isArray(spec.allowed_values) ? spec.allowed_values.join(', ') : spec.expected_value || ''}]`,
      range: `Rango [${spec.min_value ?? '-∞'} .. ${spec.max_value ?? '+∞'}]`
    };
    if (spec.parameter_name) {
      lines.push(`Parámetro (${target}): "${spec.parameter_name}" → ${opMap[spec.operator] || spec.operator || 'obligatorio'}`);
    }
    if (Array.isArray(spec.parameters) && spec.parameters.length > 0) {
      spec.parameters.forEach((p) => {
        const pTarget = p.target === 'type' ? 'Tipo' : 'Instancia';
        const pRule = p.pattern
          ? `patrón /${p.pattern}/`
          : p.required === false
            ? 'opcional'
            : 'obligatorio';
        lines.push(`Parámetro (${pTarget}): "${p.name}" → ${pRule}`);
      });
    }
    if (spec.default_value) {
      lines.push(`Valor por defecto (Auto-Fix): "${spec.default_value}"`);
    }
  } else if (rule.rule_type === 'family_standard') {
    if (spec.forbid_in_place) {
      lines.push('Prohibidas familias Model-In-Place');
    }
    if (Array.isArray(spec.allowed_prefixes) && spec.allowed_prefixes.length > 0) {
      lines.push(`Prefijos permitidos: ${spec.allowed_prefixes.join(', ')}`);
    }
    if (Array.isArray(spec.forbidden_patterns) && spec.forbidden_patterns.length > 0) {
      lines.push(`Patrones prohibidos: ${spec.forbidden_patterns.join(', ')}`);
    }
  } else if (rule.rule_type === 'modeling_practice') {
    if (spec.practice_kind === 'room_bounding' || spec.require_room_bounding !== undefined) {
      lines.push(`Room Bounding: ${spec.require_room_bounding === false ? 'Desactivado' : 'Obligatorio (Activo)'}`);
    }
    if (spec.practice_kind === 'join_geometry' || (Array.isArray(spec.join_target_categories) && spec.join_target_categories.length > 0)) {
      lines.push(`Unión JoinGeometry con: ${(spec.join_target_categories || []).join(', ') || 'Elementos estructurales'}`);
    }
    if (spec.notes) {
      lines.push(spec.notes);
    }
  } else if (rule.rule_type === 'element_relationship') {
    if (spec.kind === 'opening_geometry_match') {
      const src = (spec.source_categories || rule.scope?.categories || ['OST_Stairs']).join(', ');
      const tgt = (spec.target_categories || ['OST_Floors']).join(', ');
      lines.push(`Relación de vano: [${src}] ↔ [${tgt}] (Nivel: ${spec.check_level || 'top_level'})`);
      if (Array.isArray(spec.enclosure_categories) && spec.enclosure_categories.length > 0) {
        lines.push(`Cerramiento considerado: ${spec.enclosure_categories.join(', ')}`);
      }
      if (spec.match_footprint_shape !== false) {
        lines.push(`Ajuste exacto de huella/geometría (hueco máx. en esquina: ${spec.max_corner_gap_mm ?? 25} mm)`);
      }
      if (spec.min_headroom_mm) {
        lines.push(`Altura libre mínima (headroom): ${spec.min_headroom_mm} mm`);
      }
      if (spec.tolerance_mm !== undefined && spec.tolerance_mm !== null) {
        lines.push(`Tolerancia geométrica: ±${spec.tolerance_mm} mm`);
      }
    } else if (spec.kind === 'host_and_level_relationship') {
      const src = (rule.scope?.categories || ['Elemento']).join(', ');
      const hosts = (spec.required_host_categories || ['OST_Floors']).join(', ');
      lines.push(`Hospedaje requerido: [${src}] → [${hosts}]`);
      if (Array.isArray(spec.required_host_type_patterns) && spec.required_host_type_patterns.length > 0) {
        lines.push(`Patrones de tipo de host: ${spec.required_host_type_patterns.join(', ')}`);
      }
      if (Array.isArray(spec.required_level_name_patterns) && spec.required_level_name_patterns.length > 0) {
        lines.push(`Patrones de nivel permitido: ${spec.required_level_name_patterns.join(', ')}`);
      }
      const hostMode = spec.require_explicit_host
        ? 'Host explícito obligatorio (FamilyInstance.Host)'
        : spec.allow_face_support_fallback !== false
          ? 'Permite apoyo directo sobre cara superior (fallback)'
          : 'Verificación de hospedaje estándar';
      lines.push(`${hostMode} · Brecha vertical máx.: ${spec.max_vertical_gap_mm ?? 5} mm`);
      if (spec.autofix_snap_to_host) {
        lines.push('Auto-Fix: Ajustar/asentar automáticamente sobre la cara superior del host');
      }
    }
  }

  if (lines.length === 0 && Object.keys(spec).length > 0) {
    Object.entries(spec).forEach(([k, v]) => {
      if (v !== '' && v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0)) {
        lines.push(`${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`);
      }
    });
  }

  return lines;
}

export const modelingRulesService = {
  async listRules(projectId, filters = {}) {
    if (!projectId) return { project_id: '', count: 0, rules: [] };
    const params = new URLSearchParams();
    params.set('project_id', projectId);
    if (filters.discipline) params.set('discipline', filters.discipline);
    if (filters.min_lod) params.set('min_lod', String(filters.min_lod));
    if (filters.category) params.set('category', filters.category);
    if (filters.enabled !== undefined && filters.enabled !== '') {
      params.set('enabled', String(filters.enabled));
    }
    params.set(
      'include_borrowed',
      filters.include_borrowed === false ? 'false' : 'true'
    );
    return fetchJson(`/api/modeling-rules?${params.toString()}`);
  },

  async getRule(ruleId, projectId) {
    const qs = projectId ? `?project_id=${encodeURIComponent(projectId)}` : '';
    return fetchJson(`/api/modeling-rules/${encodeURIComponent(ruleId)}${qs}`);
  },

  async getCatalog({ exclude_project_id = '' } = {}) {
    const params = new URLSearchParams();
    if (exclude_project_id) params.set('exclude_project_id', exclude_project_id);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return fetchJson(`/api/modeling-rules/catalog${qs}`);
  },

  async getPresets() {
    try {
      const data = await fetchJson('/api/modeling-rules/presets');
      if (Array.isArray(data?.presets) && data.presets.length > 0) {
        return data.presets;
      }
      return LOCAL_PRESETS_FALLBACK;
    } catch {
      return LOCAL_PRESETS_FALLBACK;
    }
  },

  async resolveRules(payload) {
    return fetchJson('/api/modeling-rules/resolve', {
      method: 'POST',
      body: JSON.stringify(payload || {})
    });
  },

  async createRule(payload) {
    return fetchJson('/api/modeling-rules', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async updateRule(ruleId, payload) {
    return fetchJson(`/api/modeling-rules/${encodeURIComponent(ruleId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  async deleteRule(ruleId, projectId) {
    const qs = projectId ? `?project_id=${encodeURIComponent(projectId)}` : '';
    return fetchJson(`/api/modeling-rules/${encodeURIComponent(ruleId)}${qs}`, {
      method: 'DELETE'
    });
  },

  async lendRule(ruleId, { target_project_id, granted_by = '' }) {
    return fetchJson(`/api/modeling-rules/${encodeURIComponent(ruleId)}/lend`, {
      method: 'POST',
      body: JSON.stringify({ target_project_id, granted_by })
    });
  },

  async unlendRule(ruleId, targetProjectId) {
    return fetchJson(
      `/api/modeling-rules/${encodeURIComponent(ruleId)}/lend/${encodeURIComponent(targetProjectId)}`,
      { method: 'DELETE' }
    );
  },

  async toggleLoan(ruleId, targetProjectId, enabled) {
    return fetchJson(
      `/api/modeling-rules/${encodeURIComponent(ruleId)}/lend/${encodeURIComponent(targetProjectId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ enabled: Boolean(enabled) })
      }
    );
  },

  async cloneRule(ruleId, { target_project_id, target_project_name = '', replace_loan = true, updated_by = '' }) {
    return fetchJson(`/api/modeling-rules/${encodeURIComponent(ruleId)}/clone`, {
      method: 'POST',
      body: JSON.stringify({
        target_project_id,
        target_project_name,
        replace_loan,
        updated_by
      })
    });
  },

  async getAudits(projectId) {
    if (!projectId) return { audits: [] };
    return fetchJson(
      `/api/modeling-rules/audits?project_id=${encodeURIComponent(projectId)}`
    );
  }
};

export default modelingRulesService;
