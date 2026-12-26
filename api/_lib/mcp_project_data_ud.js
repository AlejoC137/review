/**
 * ============================================================================
 * HERRAMIENTAS MCP DE RESUMEN OPERATIVO, ACTUALIZACIÓN Y ELIMINACIÓN (UD)
 * PARA LAS 7 SECCIONES DE "DATOS DEL PROYECTO" (BEP) Y CRUD GENÉRICO SEGURO
 * ============================================================================
 * Cubre:
 *  - Resumen Operativo: resumen_operativo_consultar
 *  - Información General (project_general_info): bep_info_general_eliminar
 *  - Software y Plataformas (project_software): bep_software_actualizar, bep_software_eliminar
 *  - Matriz LOD y TDI (project_element_lod_tdi): bep_lod_elemento_eliminar
 *  - Objetivos del Proyecto (project_objectives, project_bim_uses):
 *      bep_objetivo_actualizar, bep_objetivo_eliminar,
 *      bep_uso_bim_actualizar, bep_uso_bim_eliminar
 *  - Unidades y Formatos (project_units): bep_unidades_eliminar
 *  - Cronograma Entregas (project_delivery_schedule):
 *      bep_entregable_actualizar, bep_entregable_eliminar
 *  - Genérico seguro (allowlist): tabla_supabase_actualizar, tabla_supabase_eliminar
 * ============================================================================
 */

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

function stripUndefined(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

/**
 * Resuelve un project_id UUID o nombre de proyecto contra la tabla `projects`
 */
async function resolveProjectId(supabaseFetch, projectIdOrName) {
  if (!projectIdOrName) return null;
  if (isUuid(projectIdOrName)) return projectIdOrName.trim();

  const { data: projs } = await supabaseFetch('projects?select=id,name&limit=100');
  const norm = normalizeText(projectIdOrName);
  const found = (projs || []).find(
    (p) =>
      p.id === projectIdOrName ||
      normalizeText(p.name) === norm ||
      normalizeText(p.name).includes(norm) ||
      norm.includes(normalizeText(p.name))
  );
  return found ? found.id : projectIdOrName;
}

/**
 * Allowlist idéntica a ALLOWED_UPSERT_TABLES en mcp_crud_tools.js
 */
const ALLOWED_UPSERT_TABLES = new Set([
  'projects',
  'project_general_info',
  'project_objectives',
  'project_bim_uses',
  'project_software',
  'project_units',
  'subProjects',
  'Espacio_Elemento',
  'bep_team',
  'roles',
  'specialties',
  'staff',
  'directory_contacts',
  'information_requirements',
  'project_element_lod_tdi',
  'project_delivery_schedule',
  'pre_bep_config',
  'project_levels',
  'project_area_details',
  'Materiales',
  'tasks',
  'actions',
  'incidents',
  'bim_plans',
  'lifecycles',
  'lifecycle_stages',
  'resources',
  'resource_content_blocks',
  'admin_documents',
  'esquemas',
  'esquema_nodes',
  'esquema_nodes_resources',
  'bim_dictionary'
]);

const RESUMEN_TABLES = [
  'project_general_info',
  'project_objectives',
  'project_bim_uses',
  'project_software',
  'project_units',
  'project_element_lod_tdi',
  'project_delivery_schedule',
  'bep_team',
  'information_requirements',
  'project_levels',
  'project_area_details',
  'tasks',
  'incidents'
];

// ============================================================================
// DEFINICIONES DE HERRAMIENTAS UD + RESUMEN OPERATIVO
// ============================================================================
export const PROJECT_DATA_UD_DEFINITIONS = [
  // --- RESUMEN OPERATIVO ---
  {
    name: 'resumen_operativo_consultar',
    description:
      'Consulta el resumen operativo consolidado de un proyecto (conteos y registros reales) en las 13 tablas clave de DATOS DEL PROYECTO, BEP, niveles, áreas y operación.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'UUID o nombre del proyecto' },
        incluir_registros: {
          type: 'boolean',
          default: true,
          description: 'Si es false, devuelve únicamente los conteos por tabla.'
        },
        limite_por_tabla: {
          type: 'number',
          default: 200,
          description: 'Límite máximo de registros a consultar por tabla (1-500).'
        }
      },
      required: ['project_id']
    }
  },

  // --- INFORMACIÓN GENERAL ---
  {
    name: 'bep_info_general_eliminar',
    description: "Elimina la información general del BEP en 'project_general_info' para un proyecto.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'UUID o nombre del proyecto' },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la eliminación sin modificar Supabase.' }
      },
      required: ['project_id']
    }
  },

  // --- SOFTWARE Y PLATAFORMAS ---
  {
    name: 'bep_software_actualizar',
    description: "Actualiza un registro de software autorizado en 'project_software' por UUID.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'UUID del registro en project_software' },
        software_principal: { type: 'string' },
        version_software: { type: 'string' },
        uso_del_modelo: { type: 'string' },
        entorno_comun_de_datos_cde: { type: 'string' },
        formatos: { type: 'string' },
        politica_version: { type: 'string' },
        es_software_primario: { type: 'boolean' },
        orden: { type: 'number' },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la actualización sin modificar Supabase.' }
      },
      required: ['id']
    }
  },
  {
    name: 'bep_software_eliminar',
    description: "Elimina un registro de software autorizado en 'project_software' por UUID.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'UUID del registro en project_software' },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la eliminación sin modificar Supabase.' }
      },
      required: ['id']
    }
  },

  // --- MATRIZ LOD Y TDI ---
  {
    name: 'bep_lod_elemento_eliminar',
    description:
      "Elimina un elemento de la matriz LOD/TDI en 'project_element_lod_tdi' por 'id' (UUID) o por clave compuesta ('project_id' + 'discipline' + 'element_name').",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'UUID del registro en project_element_lod_tdi (opcional si se envía clave compuesta)' },
        project_id: { type: 'string', description: 'UUID o nombre del proyecto (requerido si no se envía id)' },
        discipline: { type: 'string', description: 'Disciplina (requerida si no se envía id)' },
        element_name: { type: 'string', description: 'Nombre del elemento (requerido si no se envía id)' },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la eliminación sin modificar Supabase.' }
      }
    }
  },

  // --- OBJETIVOS DEL PROYECTO ---
  {
    name: 'bep_objetivo_actualizar',
    description: "Actualiza un objetivo BIM en 'project_objectives' por UUID.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'UUID del objetivo en project_objectives' },
        prioridad: { type: 'number' },
        descripcion: { type: 'string' },
        usos_potenciales: { type: 'string' },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la actualización sin modificar Supabase.' }
      },
      required: ['id']
    }
  },
  {
    name: 'bep_objetivo_eliminar',
    description: "Elimina un objetivo BIM en 'project_objectives' por UUID.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'UUID del objetivo en project_objectives' },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la eliminación sin modificar Supabase.' }
      },
      required: ['id']
    }
  },
  {
    name: 'bep_uso_bim_actualizar',
    description: "Actualiza un uso BIM en 'project_bim_uses' por UUID.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'UUID del uso BIM en project_bim_uses' },
        valor: { type: 'string', enum: ['ALTO', 'MEDIO', 'BAJO'] },
        uso: { type: 'string' },
        descripcion: { type: 'string' },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la actualización sin modificar Supabase.' }
      },
      required: ['id']
    }
  },
  {
    name: 'bep_uso_bim_eliminar',
    description: "Elimina un uso BIM en 'project_bim_uses' por UUID.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'UUID del uso BIM en project_bim_uses' },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la eliminación sin modificar Supabase.' }
      },
      required: ['id']
    }
  },

  // --- UNIDADES Y FORMATOS ---
  {
    name: 'bep_unidades_eliminar',
    description: "Elimina la configuración de unidades del proyecto en 'project_units'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'UUID o nombre del proyecto' },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la eliminación sin modificar Supabase.' }
      },
      required: ['project_id']
    }
  },

  // --- CRONOGRAMA ENTREGAS ---
  {
    name: 'bep_entregable_actualizar',
    description: "Actualiza un entregable del cronograma BEP en 'project_delivery_schedule' por UUID.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'UUID del entregable en project_delivery_schedule' },
        entregable_bim: { type: 'string' },
        responsable: { type: 'string' },
        fase: { type: 'string' },
        fecha: { type: 'string', description: 'YYYY-MM-DD' },
        observaciones: { type: 'string' },
        formato: { type: 'string' },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la actualización sin modificar Supabase.' }
      },
      required: ['id']
    }
  },
  {
    name: 'bep_entregable_eliminar',
    description: "Elimina un entregable del cronograma BEP en 'project_delivery_schedule' por UUID.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'UUID del entregable en project_delivery_schedule' },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la eliminación sin modificar Supabase.' }
      },
      required: ['id']
    }
  },

  // --- CRUD GENÉRICO SEGURO (ALLOWLIST) ---
  {
    name: 'tabla_supabase_actualizar',
    description:
      'Actualiza registros en cualquier tabla permitida de Supabase Review usando un filtro exacto obligatorio (filtro_columna = filtro_valor). Nunca permite UPDATE sin filtro.',
    inputSchema: {
      type: 'object',
      properties: {
        tabla: { type: 'string', description: 'Nombre exacto de la tabla permitida' },
        filtro_columna: { type: 'string', description: 'Nombre de la columna para el filtro de igualdad (obligatorio)' },
        filtro_valor: {
          description: 'Valor exacto para el filtro de igualdad (obligatorio y no vacío)'
        },
        datos: {
          type: 'object',
          description: 'Objeto con las columnas y valores a actualizar'
        },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la actualización sin modificar Supabase.' }
      },
      required: ['tabla', 'filtro_columna', 'filtro_valor', 'datos']
    }
  },
  {
    name: 'tabla_supabase_eliminar',
    description:
      'Elimina registros en cualquier tabla permitida de Supabase Review usando un filtro exacto obligatorio (filtro_columna = filtro_valor). Nunca permite DELETE sin filtro.',
    inputSchema: {
      type: 'object',
      properties: {
        tabla: { type: 'string', description: 'Nombre exacto de la tabla permitida' },
        filtro_columna: { type: 'string', description: 'Nombre de la columna para el filtro de igualdad (obligatorio)' },
        filtro_valor: {
          description: 'Valor exacto para el filtro de igualdad (obligatorio y no vacío)'
        },
        dry_run: { type: 'boolean', default: false, description: 'Si es true, simula la eliminación sin modificar Supabase.' }
      },
      required: ['tabla', 'filtro_columna', 'filtro_valor']
    }
  }
];

export const PROJECT_DATA_UD_NAMES = new Set(PROJECT_DATA_UD_DEFINITIONS.map((t) => t.name));

// ============================================================================
// HELPERS INTERNOS
// ============================================================================
function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`El parámetro '${fieldName}' es obligatorio y no puede estar vacío.`);
  }
  return value.trim();
}

function assertNonEmptyFilterValue(value) {
  if (value === undefined || value === null) {
    throw new Error("El parámetro 'filtro_valor' es obligatorio y no puede estar vacío.");
  }
  const str = String(value).trim();
  if (!str) {
    throw new Error("El parámetro 'filtro_valor' es obligatorio y no puede estar vacío.");
  }
  return str;
}

function assertSafeColumnName(col) {
  const trimmed = assertNonEmptyString(col, 'filtro_columna');
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(trimmed)) {
    throw new Error(`Nombre de columna inválido en 'filtro_columna': '${trimmed}'.`);
  }
  return trimmed;
}

function assertAllowedTable(tabla) {
  const trimmed = assertNonEmptyString(tabla, 'tabla');
  if (!ALLOWED_UPSERT_TABLES.has(trimmed)) {
    throw new Error(
      `Tabla '${trimmed}' no permitida. Tablas permitidas: ${Array.from(ALLOWED_UPSERT_TABLES).join(', ')}`
    );
  }
  return trimmed;
}

async function executePatch(supabaseFetch, { tabla, endpoint, payload, dry_run = false }) {
  if (!payload || Object.keys(payload).length === 0) {
    throw new Error('No se proporcionaron campos válidos para actualizar.');
  }
  if (dry_run) {
    return {
      exito: true,
      dry_run: true,
      tabla,
      operacion: 'PATCH',
      endpoint,
      payload
    };
  }
  const { data, error } = await supabaseFetch(endpoint, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify(payload)
  });
  if (error) throw new Error(error);
  return {
    exito: true,
    tabla,
    operacion: 'PATCH',
    registros_afectados: Array.isArray(data) ? data.length : data ? 1 : 0,
    datos: data || []
  };
}

async function executeDelete(supabaseFetch, { tabla, endpoint, dry_run = false }) {
  if (dry_run) {
    return {
      exito: true,
      dry_run: true,
      tabla,
      operacion: 'DELETE',
      endpoint
    };
  }
  const { data, error } = await supabaseFetch(endpoint, {
    method: 'DELETE',
    headers: { Prefer: 'return=representation' }
  });
  if (error) throw new Error(error);
  return {
    exito: true,
    tabla,
    operacion: 'DELETE',
    registros_afectados: Array.isArray(data) ? data.length : data ? 1 : 0,
    datos: data || []
  };
}

// ============================================================================
// DISPATCHER DE HERRAMIENTAS
// ============================================================================
export async function handleProjectDataUdTool(name, args = {}, supabaseFetch) {
  const now = new Date().toISOString();
  const dryRun = Boolean(args.dry_run);

  switch (name) {
    // --- RESUMEN OPERATIVO ---
    case 'resumen_operativo_consultar': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const incluirRegistros = args.incluir_registros !== false;
      const limit = Math.min(Math.max(Number(args.limite_por_tabla) || 200, 1), 500);

      const results = await Promise.all(
        RESUMEN_TABLES.map(async (tabla) => {
          const endpoint = `${tabla}?select=*&project_id=eq.${encodeURIComponent(pid)}&limit=${encodeURIComponent(String(limit))}`;
          try {
            const { data, error } = await supabaseFetch(endpoint);
            if (error) {
              return { tabla, count: 0, records: [], error };
            }
            const rows = Array.isArray(data) ? data : [];
            return { tabla, count: rows.length, records: rows, error: null };
          } catch (err) {
            return { tabla, count: 0, records: [], error: err.message };
          }
        })
      );

      const conteos = {};
      const secciones = {};
      const errores = {};
      let totalRegistros = 0;

      for (const r of results) {
        conteos[r.tabla] = r.count;
        totalRegistros += r.count;
        if (incluirRegistros) {
          secciones[r.tabla] = r.records;
        }
        if (r.error) {
          errores[r.tabla] = r.error;
        }
      }

      return {
        exito: true,
        project_id: pid,
        total_registros: totalRegistros,
        conteos,
        ...(incluirRegistros ? { secciones } : {}),
        ...(Object.keys(errores).length > 0 ? { errores } : {})
      };
    }

    // --- INFORMACIÓN GENERAL ---
    case 'bep_info_general_eliminar': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const endpoint = `project_general_info?project_id=eq.${encodeURIComponent(pid)}`;
      return executeDelete(supabaseFetch, {
        tabla: 'project_general_info',
        endpoint,
        dry_run: dryRun
      });
    }

    // --- SOFTWARE Y PLATAFORMAS ---
    case 'bep_software_actualizar': {
      const id = assertNonEmptyString(args.id, 'id');
      const payload = stripUndefined({
        software_principal: args.software_principal,
        version_software: args.version_software,
        uso_del_modelo: args.uso_del_modelo,
        entorno_comun_de_datos_cde: args.entorno_comun_de_datos_cde,
        formatos: args.formatos,
        politica_version: args.politica_version,
        es_software_primario: args.es_software_primario,
        orden: args.orden !== undefined ? Number(args.orden) : undefined,
        updated_at: now
      });
      const endpoint = `project_software?id=eq.${encodeURIComponent(id)}`;
      return executePatch(supabaseFetch, {
        tabla: 'project_software',
        endpoint,
        payload,
        dry_run: dryRun
      });
    }

    case 'bep_software_eliminar': {
      const id = assertNonEmptyString(args.id, 'id');
      const endpoint = `project_software?id=eq.${encodeURIComponent(id)}`;
      return executeDelete(supabaseFetch, {
        tabla: 'project_software',
        endpoint,
        dry_run: dryRun
      });
    }

    // --- MATRIZ LOD Y TDI ---
    case 'bep_lod_elemento_eliminar': {
      let endpoint;
      if (args.id && String(args.id).trim()) {
        endpoint = `project_element_lod_tdi?id=eq.${encodeURIComponent(String(args.id).trim())}`;
      } else {
        const pid = await resolveProjectId(supabaseFetch, args.project_id);
        const discipline = assertNonEmptyString(args.discipline, 'discipline');
        const elementName = assertNonEmptyString(args.element_name, 'element_name');
        if (!pid) {
          throw new Error("Debe proporcionar 'id' o la clave compuesta ('project_id', 'discipline', 'element_name').");
        }
        endpoint = `project_element_lod_tdi?project_id=eq.${encodeURIComponent(pid)}&discipline=eq.${encodeURIComponent(discipline)}&element_name=eq.${encodeURIComponent(elementName)}`;
      }
      return executeDelete(supabaseFetch, {
        tabla: 'project_element_lod_tdi',
        endpoint,
        dry_run: dryRun
      });
    }

    // --- OBJETIVOS DEL PROYECTO ---
    case 'bep_objetivo_actualizar': {
      const id = assertNonEmptyString(args.id, 'id');
      const payload = stripUndefined({
        prioridad: args.prioridad !== undefined ? Number(args.prioridad) : undefined,
        descripcion: args.descripcion,
        usos_potenciales: args.usos_potenciales,
        updated_at: now
      });
      const endpoint = `project_objectives?id=eq.${encodeURIComponent(id)}`;
      return executePatch(supabaseFetch, {
        tabla: 'project_objectives',
        endpoint,
        payload,
        dry_run: dryRun
      });
    }

    case 'bep_objetivo_eliminar': {
      const id = assertNonEmptyString(args.id, 'id');
      const endpoint = `project_objectives?id=eq.${encodeURIComponent(id)}`;
      return executeDelete(supabaseFetch, {
        tabla: 'project_objectives',
        endpoint,
        dry_run: dryRun
      });
    }

    case 'bep_uso_bim_actualizar': {
      const id = assertNonEmptyString(args.id, 'id');
      const payload = stripUndefined({
        valor: args.valor,
        uso: args.uso,
        descripcion: args.descripcion,
        updated_at: now
      });
      const endpoint = `project_bim_uses?id=eq.${encodeURIComponent(id)}`;
      return executePatch(supabaseFetch, {
        tabla: 'project_bim_uses',
        endpoint,
        payload,
        dry_run: dryRun
      });
    }

    case 'bep_uso_bim_eliminar': {
      const id = assertNonEmptyString(args.id, 'id');
      const endpoint = `project_bim_uses?id=eq.${encodeURIComponent(id)}`;
      return executeDelete(supabaseFetch, {
        tabla: 'project_bim_uses',
        endpoint,
        dry_run: dryRun
      });
    }

    // --- UNIDADES Y FORMATOS ---
    case 'bep_unidades_eliminar': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const endpoint = `project_units?project_id=eq.${encodeURIComponent(pid)}`;
      return executeDelete(supabaseFetch, {
        tabla: 'project_units',
        endpoint,
        dry_run: dryRun
      });
    }

    // --- CRONOGRAMA ENTREGAS ---
    case 'bep_entregable_actualizar': {
      const id = assertNonEmptyString(args.id, 'id');
      const payload = stripUndefined({
        entregable_bim: args.entregable_bim,
        responsable: args.responsable,
        fase: args.fase,
        fecha: args.fecha,
        observaciones: args.observaciones,
        formato: args.formato,
        updated_at: now
      });
      const endpoint = `project_delivery_schedule?id=eq.${encodeURIComponent(id)}`;
      return executePatch(supabaseFetch, {
        tabla: 'project_delivery_schedule',
        endpoint,
        payload,
        dry_run: dryRun
      });
    }

    case 'bep_entregable_eliminar': {
      const id = assertNonEmptyString(args.id, 'id');
      const endpoint = `project_delivery_schedule?id=eq.${encodeURIComponent(id)}`;
      return executeDelete(supabaseFetch, {
        tabla: 'project_delivery_schedule',
        endpoint,
        dry_run: dryRun
      });
    }

    // --- CRUD GENÉRICO SEGURO ---
    case 'tabla_supabase_actualizar': {
      const tabla = assertAllowedTable(args.tabla);
      const filtroColumna = assertSafeColumnName(args.filtro_columna);
      const filtroValor = assertNonEmptyFilterValue(args.filtro_valor);
      if (!args.datos || typeof args.datos !== 'object' || Array.isArray(args.datos)) {
        throw new Error("El parámetro 'datos' debe ser un objeto con las columnas a actualizar.");
      }
      const payload = stripUndefined(args.datos);
      const endpoint = `${tabla}?${encodeURIComponent(filtroColumna)}=eq.${encodeURIComponent(filtroValor)}`;
      return executePatch(supabaseFetch, {
        tabla,
        endpoint,
        payload,
        dry_run: dryRun
      });
    }

    case 'tabla_supabase_eliminar': {
      const tabla = assertAllowedTable(args.tabla);
      const filtroColumna = assertSafeColumnName(args.filtro_columna);
      const filtroValor = assertNonEmptyFilterValue(args.filtro_valor);
      const endpoint = `${tabla}?${encodeURIComponent(filtroColumna)}=eq.${encodeURIComponent(filtroValor)}`;
      return executeDelete(supabaseFetch, {
        tabla,
        endpoint,
        dry_run: dryRun
      });
    }

    default:
      throw new Error(`Herramienta UD '${name}' no reconocida.`);
  }
}
