/**
 * ============================================================================
 * HERRAMIENTAS MCP PARA MODELING RULES (Simbiosis Local Server <-> review)
 * ============================================================================
 * Expone:
 *  - modeling_rules_consultar
 *  - modeling_rules_guardar
 *  - modeling_rules_prestar
 *  - modeling_rules_clonar
 *  - protocolo_agregar_bloque_regla
 * ============================================================================
 */

const DEFAULT_LOCAL_SERVER_URL = 'http://localhost:4880';

const isUuid = (val) =>
  typeof val === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim());

function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

async function resolveProject(supabaseFetch, projectIdOrName) {
  if (!projectIdOrName) return { id: null, name: '' };
  const { data: projs } = await supabaseFetch('projects?select=id,name&limit=100');
  const list = projs || [];
  if (isUuid(projectIdOrName)) {
    const found = list.find((p) => p.id === projectIdOrName.trim());
    return { id: projectIdOrName.trim(), name: found?.name || '' };
  }
  const norm = normalizeText(projectIdOrName);
  const found = list.find(
    (p) =>
      p.id === projectIdOrName ||
      normalizeText(p.name) === norm ||
      normalizeText(p.name).includes(norm) ||
      norm.includes(normalizeText(p.name))
  );
  return found ? { id: found.id, name: found.name || '' } : { id: projectIdOrName, name: '' };
}

async function resolveLocalServerUrl(supabaseFetch) {
  if (process.env.LOCAL_SERVER_URL) {
    return process.env.LOCAL_SERVER_URL.trim().replace(/\/+$/, '');
  }
  try {
    const { data } = await supabaseFetch('media_server_config?select=public_url&id=eq.default&limit=1');
    if (Array.isArray(data) && data[0]?.public_url) {
      return String(data[0].public_url).trim().replace(/\/+$/, '');
    }
  } catch {
    // fallback to localhost
  }
  return DEFAULT_LOCAL_SERVER_URL;
}

async function localServerFetch(supabaseFetch, path, options = {}) {
  const baseUrl = await resolveLocalServerUrl(supabaseFetch);
  const url = `${baseUrl}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(process.env.LOCAL_SERVER_API_KEY ? { 'X-API-Key': process.env.LOCAL_SERVER_API_KEY } : {}),
    ...(options.headers || {})
  };
  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(json?.error || json?.message || `Local Server HTTP ${res.status} (${url})`);
  }
  return json;
}

export const MODELING_RULES_TOOL_DEFINITIONS = [
  {
    name: 'modeling_rules_consultar',
    description:
      'Consulta las reglas de modelado BIM (ModelingRules) activas para un proyecto desde Local Server, incluyendo reglas propias y prestadas (solo lectura), con filtros opcionales por disciplina, LOD mínimo y categoría Revit.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'UUID o nombre del proyecto BIM' },
        discipline: { type: 'string', description: 'Filtro opcional de disciplina (ej: Arquitectura, Interiorismo, Estructura)' },
        min_lod: { type: 'number', description: 'Filtro opcional de LOD mínimo (100, 200, 300, 350, 400)' },
        category: { type: 'string', description: 'Filtro opcional de categoría Revit (ej: OST_Walls)' },
        include_borrowed: { type: 'boolean', default: true, description: 'Incluir reglas prestadas de otros proyectos' }
      },
      required: ['project_id']
    }
  },
  {
    name: 'modeling_rules_guardar',
    description:
      'Crea o actualiza una regla de modelado BIM (ModelingRule) propiedad de un proyecto en Local Server. Si se pasa rule_id, actualiza la regla (solo permitido en su proyecto propietario); si se omite, crea una nueva regla.',
    inputSchema: {
      type: 'object',
      properties: {
        rule_id: { type: 'string', description: 'UUID de la regla existente para actualizar (omitir para crear)' },
        project_id: { type: 'string', description: 'UUID o nombre del proyecto propietario' },
        code: { type: 'string', description: 'Código único legible (ej: MR-ARQ-WALL-01)' },
        name: { type: 'string', description: 'Nombre de la regla' },
        description: { type: 'string', description: 'Descripción técnica para Protocolo / Pre-BEP' },
        discipline: { type: 'string', description: 'Disciplina BIM' },
        lod_element_name: { type: 'string', description: 'Elemento asociado en la Matriz LOD/TDI (ej: Muros, Particiones)' },
        min_lod: { type: 'number', description: 'LOD mínimo aplicable (100, 200, 300, 350, 400)' },
        rule_type: {
          type: 'string',
          enum: ['geometry_constraint', 'parameter_requirement', 'family_standard', 'modeling_practice', 'element_relationship'],
          description: 'Tipo de regla estructurada'
        },
        scope: { type: 'object', description: 'Alcance Revit: { categories, family_patterns, type_patterns, when_params }' },
        spec: { type: 'object', description: 'Especificación paramétrica ejecutable por Revit y renderizable en review' },
        severity: { type: 'string', enum: ['P0_BLOCKER', 'P1_WARNING', 'P2_INFO'] },
        autofix_supported: { type: 'boolean' },
        enabled: { type: 'boolean' },
        is_shareable: { type: 'boolean', description: 'Solo Admin: habilita visibilidad en catálogo compartido' },
        updated_by: { type: 'string' }
      },
      required: ['project_id', 'code', 'name', 'rule_type']
    }
  },
  {
    name: 'modeling_rules_prestar',
    description:
      'Administra préstamos de solo lectura (loans) de una regla de modelado hacia otro proyecto/BEP. Permite prestar (lend), revocar (revoke) o pausar/reactivar (toggle).',
    inputSchema: {
      type: 'object',
      properties: {
        rule_id: { type: 'string', description: 'UUID de la regla original' },
        target_project_id: { type: 'string', description: 'UUID o nombre del proyecto destino' },
        action: { type: 'string', enum: ['lend', 'revoke', 'toggle'], default: 'lend' },
        enabled: { type: 'boolean', description: 'Solo para action=toggle: true activa, false pausa' },
        granted_by: { type: 'string', description: 'Email o nombre del admin que otorga el préstamo' }
      },
      required: ['rule_id', 'target_project_id']
    }
  },
  {
    name: 'modeling_rules_clonar',
    description:
      'Clona una regla (prestada o del catálogo de otro proyecto) como una copia independiente y 100% editable propiedad del proyecto destino.',
    inputSchema: {
      type: 'object',
      properties: {
        rule_id: { type: 'string', description: 'UUID de la regla origen a clonar' },
        target_project_id: { type: 'string', description: 'UUID o nombre del proyecto destino' },
        replace_loan: { type: 'boolean', default: true, description: 'Si existe préstamo activo en el proyecto destino, lo reemplaza para evitar duplicados' },
        updated_by: { type: 'string' }
      },
      required: ['rule_id', 'target_project_id']
    }
  },
  {
    name: 'protocolo_agregar_bloque_regla',
    description:
      'Inserta un bloque vivo de tipo modeling-rule en un Protocolo o Manual (resource_content_blocks en Supabase) referenciando un rule_id o un grupo dinámico sin duplicar texto plano.',
    inputSchema: {
      type: 'object',
      properties: {
        resource_id: { type: 'string', description: 'UUID del recurso/protocolo/manual en Supabase (tabla resources)' },
        mode: { type: 'string', enum: ['single', 'group'], default: 'single' },
        rule_id: { type: 'string', description: 'UUID de la regla (requerido si mode=single)' },
        discipline: { type: 'string', description: 'Filtro disciplina (para mode=group)' },
        min_lod: { type: 'number', description: 'Filtro LOD mínimo (para mode=group)' },
        category: { type: 'string', description: 'Filtro categoría Revit (para mode=group)' },
        display: { type: 'string', enum: ['card', 'table', 'compact'], default: 'card' },
        title: { type: 'string', description: 'Título opcional del bloque en el protocolo' }
      },
      required: ['resource_id']
    }
  }
];

export const MODELING_RULES_TOOL_NAMES = new Set(MODELING_RULES_TOOL_DEFINITIONS.map((t) => t.name));

export async function handleModelingRulesTool(name, args = {}, supabaseFetch) {
  switch (name) {
    case 'modeling_rules_consultar': {
      const proj = await resolveProject(supabaseFetch, args.project_id);
      if (!proj.id) throw new Error('Se requiere project_id válido.');
      const params = new URLSearchParams();
      params.set('project_id', proj.id);
      if (args.discipline) params.set('discipline', args.discipline);
      if (args.min_lod) params.set('min_lod', String(args.min_lod));
      if (args.category) params.set('category', args.category);
      params.set('include_borrowed', args.include_borrowed === false ? 'false' : 'true');
      return localServerFetch(supabaseFetch, `/api/modeling-rules?${params.toString()}`);
    }

    case 'modeling_rules_guardar': {
      const proj = await resolveProject(supabaseFetch, args.project_id);
      if (!proj.id) throw new Error('Se requiere project_id válido.');
      const payload = {
        project_id: proj.id,
        owner_project_id: proj.id,
        owner_project_name: proj.name || args.owner_project_name || '',
        code: args.code,
        name: args.name,
        description: args.description || '',
        discipline: args.discipline || 'Arquitectura',
        lod_element_name: args.lod_element_name || '',
        min_lod: args.min_lod || 300,
        rule_type: args.rule_type,
        scope: args.scope || {},
        spec: args.spec || {},
        severity: args.severity || 'P1_WARNING',
        autofix_supported: Boolean(args.autofix_supported),
        enabled: args.enabled !== false,
        ...(args.is_shareable !== undefined ? { is_shareable: Boolean(args.is_shareable) } : {}),
        updated_by: args.updated_by || 'review-mcp'
      };
      if (args.rule_id) {
        return localServerFetch(supabaseFetch, `/api/modeling-rules/${encodeURIComponent(args.rule_id)}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      }
      return localServerFetch(supabaseFetch, '/api/modeling-rules', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    }

    case 'modeling_rules_prestar': {
      const targetProj = await resolveProject(supabaseFetch, args.target_project_id);
      if (!targetProj.id) throw new Error('Se requiere target_project_id válido.');
      const action = args.action || 'lend';
      const ruleId = encodeURIComponent(args.rule_id);
      const targetId = encodeURIComponent(targetProj.id);

      if (action === 'revoke') {
        return localServerFetch(supabaseFetch, `/api/modeling-rules/${ruleId}/lend/${targetId}`, {
          method: 'DELETE'
        });
      }
      if (action === 'toggle') {
        return localServerFetch(supabaseFetch, `/api/modeling-rules/${ruleId}/lend/${targetId}`, {
          method: 'PATCH',
          body: JSON.stringify({ enabled: Boolean(args.enabled) })
        });
      }
      return localServerFetch(supabaseFetch, `/api/modeling-rules/${ruleId}/lend`, {
        method: 'POST',
        body: JSON.stringify({
          target_project_id: targetProj.id,
          granted_by: args.granted_by || 'review-mcp'
        })
      });
    }

    case 'modeling_rules_clonar': {
      const targetProj = await resolveProject(supabaseFetch, args.target_project_id);
      if (!targetProj.id) throw new Error('Se requiere target_project_id válido.');
      return localServerFetch(supabaseFetch, `/api/modeling-rules/${encodeURIComponent(args.rule_id)}/clone`, {
        method: 'POST',
        body: JSON.stringify({
          target_project_id: targetProj.id,
          target_project_name: targetProj.name || '',
          replace_loan: args.replace_loan !== false,
          updated_by: args.updated_by || 'review-mcp'
        })
      });
    }

    case 'protocolo_agregar_bloque_regla': {
      const resourceId = args.resource_id;
      if (!resourceId) throw new Error('Se requiere resource_id.');
      const mode = args.mode || (args.rule_id ? 'single' : 'group');
      if (mode === 'single' && !args.rule_id) {
        throw new Error('Se requiere rule_id cuando mode="single".');
      }

      const { data: existingBlocks } = await supabaseFetch(
        `resource_content_blocks?select=sort_order&resource_id=eq.${encodeURIComponent(resourceId)}&order=sort_order.desc&limit=1`
      );
      const nextSortOrder =
        Array.isArray(existingBlocks) && existingBlocks.length > 0
          ? Number(existingBlocks[0].sort_order || 0) + 1
          : 0;

      const blockConfig = {
        mode,
        rule_id: args.rule_id || '',
        discipline: args.discipline || '',
        min_lod: args.min_lod || '',
        category: args.category || '',
        display: args.display || 'card',
        title: args.title || ''
      };

      const { data, error } = await supabaseFetch('resource_content_blocks', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          resource_id: resourceId,
          type: 'modeling-rule',
          content: JSON.stringify(blockConfig),
          sort_order: nextSortOrder
        })
      });

      if (error) {
        throw new Error(
          `${error} (Si el error menciona CHECK constraint, ejecuta supabase_resource_blocks_v7_modeling_rules.sql en Supabase)`
        );
      }

      return {
        status: 'ok',
        message: 'Bloque vivo modeling-rule insertado en el protocolo sin duplicar texto.',
        block: Array.isArray(data) ? data[0] : data
      };
    }

    default:
      throw new Error(`Herramienta ModelingRules '${name}' no reconocida.`);
  }
}
