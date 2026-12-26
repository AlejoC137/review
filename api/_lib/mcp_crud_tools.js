/**
 * ============================================================================
 * HERRAMIENTAS MCP DE CREACIÓN, ACTUALIZACIÓN Y ELIMINACIÓN (CRUD COMPLETO)
 * PARA TODO EL ECOSISTEMA REVIEW (SUPABASE)
 * ============================================================================
 * Cubre:
 *  - Proyectos y Ciclos de Vida (projects, lifecycles, lifecycle_stages)
 *  - BEP / Pre-BEP Completo (project_general_info, project_objectives,
 *    project_bim_uses, project_software, project_units, bep_team, roles,
 *    specialties, staff, directory_contacts, information_requirements,
 *    project_element_lod_tdi, project_delivery_schedule, pre_bep_config)
 *  - Niveles, Áreas, Sub-proyectos y Espacios con acabados (project_levels,
 *    project_area_details, subProjects, Espacio_Elemento)
 *  - Materiales y Acabados (Materiales)
 *  - Operación (tasks, actions, incidents, bim_plans)
 *  - Upsert universal seguro (tabla_supabase_upsert)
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
 * Resuelve un level_id UUID o nombre de nivel contra `project_levels`
 */
async function resolveLevelId(supabaseFetch, projectId, levelIdOrName) {
  if (!levelIdOrName) return null;
  if (isUuid(levelIdOrName)) return levelIdOrName.trim();
  const query = projectId
    ? `project_levels?select=id,nombre,project_id&project_id=eq.${encodeURIComponent(projectId)}&limit=200`
    : 'project_levels?select=id,nombre,project_id&limit=200';
  const { data: levels } = await supabaseFetch(query);
  const norm = normalizeText(levelIdOrName);
  const found = (levels || []).find(
    (l) =>
      l.id === levelIdOrName ||
      normalizeText(l.nombre) === norm ||
      normalizeText(l.nombre).includes(norm)
  );
  return found ? found.id : null;
}

/**
 * Inserta/actualiza con manejo automático de columnas faltantes (retry estilo lifecycleService)
 */
async function safePostOrUpsert(supabaseFetch, table, payload, { onConflict = null, method = 'POST' } = {}) {
  const isArray = Array.isArray(payload);
  let body = isArray ? payload.map((item) => stripUndefined(item)) : stripUndefined(payload);
  let query = table;
  const preferParts = ['return=representation'];
  if (onConflict) {
    query += `?on_conflict=${encodeURIComponent(onConflict)}`;
    preferParts.push('resolution=merge-duplicates');
  }

  let retries = 4;
  while (retries > 0) {
    const res = await supabaseFetch(query, {
      method,
      headers: { Prefer: preferParts.join(',') },
      body: JSON.stringify(body)
    });

    if (!res.error) return res;

    const match = String(res.error).match(/Could not find the '([^']+)' column/);
    if (match && match[1]) {
      const missingCol = match[1];
      if (isArray) {
        body = body.map((item) => {
          const copy = { ...item };
          delete copy[missingCol];
          return copy;
        });
      } else {
        const copy = { ...body };
        delete copy[missingCol];
        body = copy;
      }
      retries--;
      continue;
    }

    return res;
  }

  return { data: null, error: `No se pudo insertar/actualizar en '${table}' tras reintentos.` };
}

// ============================================================================
// DEFINICIONES DE HERRAMIENTAS CRUD
// ============================================================================
export const CRUD_TOOLS_DEFINITIONS = [
  // --- 11. PROYECTOS Y CICLOS DE VIDA ---
  {
    name: 'proyecto_crear',
    description: "Crea un nuevo proyecto en la tabla 'projects'.",
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Nombre del proyecto' },
        description: { type: 'string', default: '', description: 'Descripción del proyecto' },
        lifecycle_id: { type: 'string', description: 'UUID opcional del ciclo de vida' }
      },
      required: ['name']
    }
  },
  {
    name: 'proyecto_actualizar',
    description: "Actualiza un proyecto existente en la tabla 'projects'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'UUID o nombre del proyecto' },
        name: { type: 'string' },
        description: { type: 'string' },
        lifecycle_id: { type: 'string' }
      },
      required: ['project_id']
    }
  },
  {
    name: 'ciclo_vida_crear',
    description: "Crea un ciclo de vida en la tabla 'lifecycles'.",
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string', default: '' }
      },
      required: ['name']
    }
  },
  {
    name: 'ciclo_vida_etapa_crear',
    description: "Crea una etapa ordenada dentro de un ciclo de vida en 'lifecycle_stages'.",
    inputSchema: {
      type: 'object',
      properties: {
        lifecycle_id: { type: 'string' },
        name: { type: 'string' },
        order_index: { type: 'number', default: 0 },
        estimated_days: { type: 'number', default: 15 },
        color_hex: { type: 'string', default: '#3b82f6' }
      },
      required: ['lifecycle_id', 'name']
    }
  },

  // --- 12. BEP / PRE-BEP COMPLETO ---
  {
    name: 'bep_crear_completo',
    description:
      'Crea o actualiza un BEP / Pre-BEP completo en una sola llamada: información general, objetivos BIM, usos BIM, software, unidades, equipo BEP, requisitos (AIR/EIR/LOIN/MIDP), cronograma de entregas y matriz LOD/TDI.',
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'UUID o nombre del proyecto (si no existe y se envía project_name, se puede crear primero con proyecto_crear)' },
        info_general: { type: 'object', description: 'Campos para project_general_info (client, code, location, scope, typology, modules[], sales_area, built_area, circulation_area, tdi_correlation, oir_pir_compliance, bim_uses[], department, city, occupied_area_plataforma, occupied_area_torre, ic_norma, io_norma_plataforma, io_norma_torre, additional_info)' },
        objetivos: {
          type: 'array',
          description: 'Lista para project_objectives',
          items: {
            type: 'object',
            properties: {
              prioridad: { type: 'number', default: 1 },
              descripcion: { type: 'string' },
              usos_potenciales: { type: 'string', default: '' }
            },
            required: ['descripcion']
          }
        },
        usos_bim: {
          type: 'array',
          description: 'Lista para project_bim_uses',
          items: {
            type: 'object',
            properties: {
              valor: { type: 'string', enum: ['ALTO', 'MEDIO', 'BAJO'], default: 'ALTO' },
              uso: { type: 'string' },
              descripcion: { type: 'string', default: '' }
            },
            required: ['uso']
          }
        },
        software: {
          type: 'array',
          description: 'Lista para project_software',
          items: {
            type: 'object',
            properties: {
              software_principal: { type: 'string' },
              version_software: { type: 'string', default: '2025' },
              uso_del_modelo: { type: 'string', default: 'Coordinación 3D' },
              entorno_comun_de_datos_cde: { type: 'string', default: 'Autodesk Construction Cloud' },
              formatos: { type: 'string', default: '' },
              politica_version: { type: 'string', default: '' },
              es_software_primario: { type: 'boolean', default: false },
              orden: { type: 'number', default: 0 }
            },
            required: ['software_principal']
          }
        },
        unidades: { type: 'object', description: 'Campos para project_units (length_unit, length_precision, area_unit, area_precision, volume_unit, volume_precision, angle_unit, angle_precision, slope_unit, slope_precision, mep_exceptions)' },
        equipo_bep: {
          type: 'array',
          description: 'Lista para bep_team',
          items: {
            type: 'object',
            properties: {
              role_name: { type: 'string' },
              organization: { type: 'string' },
              responsibilities: { type: 'string' },
              bim_uses: { type: 'string', default: '' },
              lod_tdi: { type: 'string', default: '' },
              cde_collaboration: { type: 'string', default: '' },
              staff_ids: { type: 'array', items: { type: 'string' } }
            },
            required: ['role_name', 'organization', 'responsibilities']
          }
        },
        requisitos: {
          type: 'array',
          description: 'Lista para information_requirements (AIR, EIR, LOIN, MIDP, etc.)',
          items: {
            type: 'object',
            properties: {
              req_code: { type: 'string' },
              name: { type: 'string' },
              description: { type: 'string', default: '' },
              format_type: { type: 'string', default: '.PDF' },
              roles: { type: 'string', default: '' },
              category: { type: 'string', default: 'Iniciales' },
              status: { type: 'string', default: 'DRAFT' },
              content: { type: 'object' }
            },
            required: ['req_code', 'name']
          }
        },
        entregables: {
          type: 'array',
          description: 'Lista para project_delivery_schedule',
          items: {
            type: 'object',
            properties: {
              entregable_bim: { type: 'string' },
              responsable: { type: 'string', default: '' },
              fase: { type: 'string', default: '' },
              fecha: { type: 'string', description: 'YYYY-MM-DD' },
              observaciones: { type: 'string', default: '' },
              formato: { type: 'string', default: '.RVT / .IFC / .PDF' }
            },
            required: ['entregable_bim']
          }
        },
        matriz_lod: {
          type: 'array',
          description: 'Lista para project_element_lod_tdi',
          items: {
            type: 'object',
            properties: {
              discipline: { type: 'string', default: 'Arquitectura' },
              element_name: { type: 'string' },
              lod: { type: 'number', enum: [100, 200, 300, 350, 400], default: 200 },
              tdi: { type: 'array', items: { type: 'string' } },
              notes: { type: 'string', default: '' },
              acabado: { type: 'string' },
              construccion: { type: 'string' },
              descripcion: { type: 'string' },
              nivel_id: { type: 'string' }
            },
            required: ['element_name']
          }
        }
      },
      required: ['project_id']
    }
  },
  {
    name: 'bep_info_general_guardar',
    description: "Crea o actualiza (upsert) la información general del BEP en 'project_general_info'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        client: { type: 'string' },
        code: { type: 'string' },
        location: { type: 'string' },
        department: { type: 'string' },
        city: { type: 'string' },
        scope: { type: 'string' },
        typology: { type: 'string' },
        modules: { type: 'array', items: { type: 'string' } },
        sales_area: { type: 'number' },
        built_area: { type: 'number' },
        circulation_area: { type: 'number' },
        occupied_area_plataforma: { type: 'number' },
        occupied_area_torre: { type: 'number' },
        ic_norma: { type: 'number' },
        io_norma_plataforma: { type: 'number' },
        io_norma_torre: { type: 'number' },
        tdi_correlation: { type: 'string' },
        oir_pir_compliance: { type: 'string' },
        bim_uses: { type: 'array', items: { type: 'string' } },
        additional_info: { type: 'string' }
      },
      required: ['project_id']
    }
  },
  {
    name: 'bep_objetivo_crear',
    description: "Crea uno o varios objetivos BIM en 'project_objectives'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        prioridad: { type: 'number', default: 1 },
        descripcion: { type: 'string' },
        usos_potenciales: { type: 'string', default: '' },
        items: { type: 'array', description: 'Opcional: lote de objetivos', items: { type: 'object' } }
      },
      required: ['project_id']
    }
  },
  {
    name: 'bep_uso_bim_crear',
    description: "Crea uno o varios usos BIM en 'project_bim_uses'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        valor: { type: 'string', enum: ['ALTO', 'MEDIO', 'BAJO'], default: 'ALTO' },
        uso: { type: 'string' },
        descripcion: { type: 'string', default: '' },
        items: { type: 'array', description: 'Opcional: lote de usos BIM', items: { type: 'object' } }
      },
      required: ['project_id']
    }
  },
  {
    name: 'bep_software_crear',
    description: "Crea uno o varios registros de software autorizado en 'project_software'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        software_principal: { type: 'string' },
        version_software: { type: 'string', default: '2025' },
        uso_del_modelo: { type: 'string', default: 'Coordinación 3D' },
        entorno_comun_de_datos_cde: { type: 'string', default: 'Autodesk Construction Cloud' },
        formatos: { type: 'string' },
        politica_version: { type: 'string' },
        es_software_primario: { type: 'boolean', default: false },
        orden: { type: 'number', default: 0 },
        items: { type: 'array', description: 'Opcional: lote de software', items: { type: 'object' } }
      },
      required: ['project_id']
    }
  },
  {
    name: 'bep_unidades_guardar',
    description: "Crea o actualiza (upsert) las unidades del proyecto en 'project_units'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        length_unit: { type: 'string', default: 'Metros (m)' },
        length_precision: { type: 'number', default: 2 },
        area_unit: { type: 'string', default: 'Metros cuadrados (m2)' },
        area_precision: { type: 'number', default: 2 },
        volume_unit: { type: 'string', default: 'Metros cúbicos (m3)' },
        volume_precision: { type: 'number', default: 2 },
        angle_unit: { type: 'string', default: 'Grados (°)' },
        angle_precision: { type: 'number', default: 1 },
        slope_unit: { type: 'string', default: 'Porcentaje (%)' },
        slope_precision: { type: 'number', default: 1 },
        mep_exceptions: { type: 'boolean', default: true }
      },
      required: ['project_id']
    }
  },
  {
    name: 'bep_equipo_rol_crear',
    description: "Crea o actualiza (upsert por project_id + role_name) un rol del equipo BEP en 'bep_team' (o varios via 'items').",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        role_name: { type: 'string' },
        organization: { type: 'string' },
        responsibilities: { type: 'string' },
        bim_uses: { type: 'string', default: '' },
        lod_tdi: { type: 'string', default: '' },
        cde_collaboration: { type: 'string', default: '' },
        staff_ids: { type: 'array', items: { type: 'string' } },
        items: { type: 'array', description: 'Opcional: lote de roles BEP', items: { type: 'object' } }
      },
      required: ['project_id']
    }
  },
  {
    name: 'bep_requisito_crear',
    description: "Crea uno o varios requisitos de información (AIR/EIR/LOIN/MIDP) en 'information_requirements'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        req_code: { type: 'string' },
        name: { type: 'string' },
        description: { type: 'string', default: '' },
        format_type: { type: 'string', default: '.PDF' },
        roles: { type: 'string', default: '' },
        category: { type: 'string', default: 'Iniciales' },
        status: { type: 'string', default: 'DRAFT' },
        content: { type: 'object' },
        items: { type: 'array', description: 'Opcional: lote de requisitos', items: { type: 'object' } }
      },
      required: ['project_id']
    }
  },
  {
    name: 'bep_entregable_crear',
    description: "Crea uno o varios entregables en el cronograma BEP ('project_delivery_schedule').",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        entregable_bim: { type: 'string' },
        responsable: { type: 'string', default: '' },
        fase: { type: 'string', default: '' },
        fecha: { type: 'string', description: 'YYYY-MM-DD' },
        observaciones: { type: 'string', default: '' },
        formato: { type: 'string', default: '.RVT / .IFC / .PDF' },
        items: { type: 'array', description: 'Opcional: lote de entregables', items: { type: 'object' } }
      },
      required: ['project_id']
    }
  },
  {
    name: 'bep_lod_elemento_guardar',
    description: "Crea o actualiza (upsert por project_id + discipline + element_name) uno o varios elementos en la matriz LOD/TDI y catálogo de componentes ('project_element_lod_tdi'). Incluye campos de acabado, construcción, descripción y nivel_id.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        discipline: { type: 'string', default: 'Arquitectura' },
        element_name: { type: 'string' },
        lod: { type: 'number', enum: [100, 200, 300, 350, 400], default: 200 },
        tdi: { type: 'array', items: { type: 'string' } },
        notes: { type: 'string', default: '' },
        acabado: { type: 'string' },
        construccion: { type: 'string' },
        descripcion: { type: 'string' },
        nivel_id: { type: 'string' },
        items: { type: 'array', description: 'Opcional: lote de elementos LOD/TDI', items: { type: 'object' } }
      },
      required: ['project_id']
    }
  },
  {
    name: 'rol_crear',
    description: "Crea un rol en la tabla 'roles'.",
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string', default: '' },
        project_id: { type: 'string' }
      },
      required: ['name']
    }
  },
  {
    name: 'especialidad_crear',
    description: "Crea una especialidad técnica en la tabla 'specialties'.",
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        diminutive: { type: 'string', default: '' },
        project_id: { type: 'string', description: 'Opcional; null = global' }
      },
      required: ['name']
    }
  },
  {
    name: 'staff_crear',
    description: "Crea un integrante de personal en la tabla 'staff'.",
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        role_description: { type: 'string', default: '' },
        email: { type: 'string', default: '' },
        color: { type: 'string', default: '#0f4369' },
        project_id: { type: 'string' }
      },
      required: ['name']
    }
  },
  {
    name: 'directorio_contacto_crear',
    description: "Crea un contacto externo en la tabla 'directory_contacts'.",
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        company: { type: 'string', default: '' },
        role: { type: 'string', default: '' },
        email: { type: 'string', default: '' },
        phone: { type: 'string', default: '' },
        specialty: { type: 'string', default: '' },
        project_id: { type: 'string' }
      },
      required: ['name']
    }
  },
  {
    name: 'pre_bep_config_guardar',
    description: "Guarda la configuración de páginas/encuadre del Pre-BEP en 'pre_bep_config'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        page_heights: { type: 'array', items: { type: 'number' }, default: [278.8, 278.8, 278.8, 278.8, 278.8] }
      },
      required: ['project_id']
    }
  },

  // --- 13. NIVELES, ÁREAS, SUB-PROYECTOS Y ESPACIOS ---
  {
    name: 'nivel_crear',
    description: "Crea un nivel/piso en 'project_levels' y opcionalmente sus sub-lotes de área en 'project_area_details'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        nombre: { type: 'string', description: "Ej: 'Nivel 1', 'Sótano 1', 'Cubierta'" },
        elevacion: { type: 'string', default: '+0.00m' },
        descripcion: { type: 'string', default: '' },
        indice: { type: 'number' },
        parent_id: { type: 'string' },
        areas_generales: { type: 'string' },
        sub_unidad_id: { type: 'string' },
        sub_lotes: {
          type: 'array',
          description: 'Opcional: desglose de áreas en project_area_details',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              context_type: { type: 'string', default: 'GENERAL' },
              built_area: { type: 'number', default: 0 },
              uncovered_area: { type: 'number', default: 0 },
              usage_type: { type: 'string' }
            },
            required: ['name']
          }
        }
      },
      required: ['project_id', 'nombre']
    }
  },
  {
    name: 'niveles_crear_lote',
    description: "Crea múltiples niveles en 'project_levels' en una sola llamada.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        niveles: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              nombre: { type: 'string' },
              elevacion: { type: 'string', default: '+0.00m' },
              descripcion: { type: 'string', default: '' },
              indice: { type: 'number' },
              areas_generales: { type: 'string' }
            },
            required: ['nombre']
          }
        }
      },
      required: ['project_id', 'niveles']
    }
  },
  {
    name: 'nivel_actualizar',
    description: "Actualiza un nivel existente en 'project_levels'.",
    inputSchema: {
      type: 'object',
      properties: {
        level_id: { type: 'string' },
        nombre: { type: 'string' },
        elevacion: { type: 'string' },
        descripcion: { type: 'string' },
        indice: { type: 'number' },
        areas_generales: { type: 'string' }
      },
      required: ['level_id']
    }
  },
  {
    name: 'nivel_eliminar',
    description: "Elimina un nivel de 'project_levels' por UUID.",
    inputSchema: {
      type: 'object',
      properties: {
        level_id: { type: 'string' }
      },
      required: ['level_id']
    }
  },
  {
    name: 'area_detalle_guardar',
    description: "Crea o actualiza (upsert por project_id, level_id, context_type, name) uno o varios registros de área en 'project_area_details'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        level_id: { type: 'string', description: 'UUID o nombre del nivel en project_levels' },
        context_type: { type: 'string', default: 'GENERAL', description: "'GENERAL', 'curaduria', 'comercial', 'constructiva'" },
        name: { type: 'string', description: "Nombre del sub-lote o concepto de área" },
        usage_type: { type: 'string' },
        built_area: { type: 'number', default: 0 },
        uncovered_area: { type: 'number', default: 0 },
        items: { type: 'array', description: 'Opcional: lote de áreas', items: { type: 'object' } }
      },
      required: ['project_id']
    }
  },
  {
    name: 'subproyecto_crear',
    description: "Crea un sub-proyecto/unidad/torre en 'subProjects'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        name: { type: 'string' },
        responsable: { type: 'string' },
        Datos: { type: 'string', description: 'Descripción o metadatos' },
        espacios: { type: 'array', items: { type: 'object' } }
      },
      required: ['project_id', 'name']
    }
  },
  {
    name: 'subproyecto_actualizar',
    description: "Actualiza un sub-proyecto en 'subProjects'.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        responsable: { type: 'string' },
        Datos: { type: 'string' }
      },
      required: ['id']
    }
  },
  {
    name: 'espacio_crear',
    description: "Crea un espacio/habitación o elemento en 'Espacio_Elemento' con sus acabados/componentes, nivel, área y categoría de uso. Si subProject_id es null, se crea como plantilla global.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string', description: 'Opcional: para resolver level_id por nombre' },
        subProject_id: { type: 'string', description: 'UUID del sub-proyecto; null = plantilla global' },
        nombre: { type: 'string' },
        tipo: { type: 'string', enum: ['Espacio', 'Elemento'], default: 'Espacio' },
        apellido: { type: 'string', description: 'Código o sufijo del espacio' },
        piso: { type: 'string' },
        level_id: { type: 'string', description: 'UUID o nombre del nivel' },
        area: { type: 'number', default: 0 },
        area_category: { type: 'string', default: 'Construida' },
        categoria_uso: { type: 'string', default: 'General' },
        componentes: { type: 'array', description: 'Acabados y componentes asociados al espacio (piso, muro, cielo raso, carpintería, etc.)', items: { type: 'object' } },
        parent_espacio_id: { type: 'string' },
        phase: { type: 'string' }
      },
      required: ['nombre']
    }
  },
  {
    name: 'espacios_crear_lote',
    description: "Crea múltiples espacios/elementos con sus acabados en 'Espacio_Elemento' en una sola llamada.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        subProject_id: { type: 'string' },
        espacios: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              nombre: { type: 'string' },
              tipo: { type: 'string', default: 'Espacio' },
              apellido: { type: 'string' },
              piso: { type: 'string' },
              level_id: { type: 'string' },
              area: { type: 'number', default: 0 },
              area_category: { type: 'string', default: 'Construida' },
              categoria_uso: { type: 'string', default: 'General' },
              componentes: { type: 'array', items: { type: 'object' } },
              phase: { type: 'string' }
            },
            required: ['nombre']
          }
        }
      },
      required: ['espacios']
    }
  },
  {
    name: 'espacio_actualizar',
    description: "Actualiza un espacio/elemento existente en 'Espacio_Elemento' (incluyendo sus acabados en 'componentes', área, nivel o categoría).",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        nombre: { type: 'string' },
        tipo: { type: 'string' },
        apellido: { type: 'string' },
        piso: { type: 'string' },
        level_id: { type: 'string' },
        area: { type: 'number' },
        area_category: { type: 'string' },
        categoria_uso: { type: 'string' },
        componentes: { type: 'array', items: { type: 'object' } },
        phase: { type: 'string' }
      },
      required: ['id']
    }
  },
  {
    name: 'espacio_eliminar',
    description: "Elimina un espacio/elemento de 'Espacio_Elemento'.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' }
      },
      required: ['id']
    }
  },

  // --- 14. MATERIALES Y ACABADOS ---
  {
    name: 'material_crear',
    description: "Crea un material o acabado en la tabla 'Materiales' con precios (COP, m2, ml), dimensiones, stock, proveedor y especificaciones.",
    inputSchema: {
      type: 'object',
      properties: {
        Nombre: { type: 'string' },
        categoria: { type: 'string', default: 'GENERAL' },
        tipo: { type: 'string', default: '' },
        unidad: { type: 'string', default: 'm2' },
        stock: { type: 'number', default: 0 },
        proveedor: { type: 'string', default: '' },
        precio_COP: { type: 'number', default: 0 },
        precio_por_m2: { type: 'number', default: 0 },
        precio_por_m_lineal: { type: 'number', default: 0 },
        alto_mm: { type: 'number' },
        ancho_mm: { type: 'number' },
        espesor_mm: { type: 'number' },
        largo_m: { type: 'number' },
        area_mm2: { type: 'number' },
        peso_kg_m: { type: 'number' },
        acabado: { type: 'string', default: '' },
        grado: { type: 'string', default: '' },
        uso_recomendado: { type: 'string', default: '' },
        observaciones_tecnicas: { type: 'string', default: '' },
        notas: { type: 'string', default: '' },
        foto_url: { type: 'string', default: '' },
        globalMaterial: { type: 'boolean', default: false },
        project_id: { type: 'string' }
      },
      required: ['Nombre']
    }
  },
  {
    name: 'materiales_crear_lote',
    description: "Crea múltiples materiales o acabados en la tabla 'Materiales' en una sola llamada.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        materiales: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              Nombre: { type: 'string' },
              categoria: { type: 'string' },
              tipo: { type: 'string' },
              unidad: { type: 'string' },
              precio_COP: { type: 'number' },
              precio_por_m2: { type: 'number' },
              precio_por_m_lineal: { type: 'number' },
              acabado: { type: 'string' },
              proveedor: { type: 'string' },
              globalMaterial: { type: 'boolean' }
            },
            required: ['Nombre']
          }
        }
      },
      required: ['materiales']
    }
  },
  {
    name: 'material_actualizar',
    description: "Actualiza un material/acabado existente en 'Materiales' por UUID o Nombre.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'UUID o Nombre del material' },
        Nombre: { type: 'string' },
        categoria: { type: 'string' },
        tipo: { type: 'string' },
        unidad: { type: 'string' },
        stock: { type: 'number' },
        proveedor: { type: 'string' },
        precio_COP: { type: 'number' },
        precio_por_m2: { type: 'number' },
        precio_por_m_lineal: { type: 'number' },
        acabado: { type: 'string' },
        uso_recomendado: { type: 'string' },
        observaciones_tecnicas: { type: 'string' },
        notas: { type: 'string' },
        globalMaterial: { type: 'boolean' }
      },
      required: ['id']
    }
  },
  {
    name: 'material_eliminar',
    description: "Elimina un material de 'Materiales' por UUID o Nombre.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' }
      },
      required: ['id']
    }
  },

  // --- 15. OPERACIÓN: TAREAS, ACCIONES, INCIDENTES, PLANES BIM ---
  {
    name: 'tarea_crear',
    description: "Crea una tarea operativa en 'tasks'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string', default: '' },
        status: { type: 'string', default: 'Pendiente' },
        priority: { type: 'string', default: 'Media' },
        due_date: { type: 'string' },
        staff_id: { type: 'string' },
        subproject_id: { type: 'string' },
        espacio_uuid: { type: 'string' }
      },
      required: ['project_id', 'title']
    }
  },
  {
    name: 'tarea_actualizar',
    description: "Actualiza una tarea existente en 'tasks'.",
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
        status: { type: 'string' },
        priority: { type: 'string' },
        due_date: { type: 'string' },
        staff_id: { type: 'string' }
      },
      required: ['id']
    }
  },
  {
    name: 'accion_crear',
    description: "Crea una sub-tarea / acción de checklist en 'actions'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        task_id: { type: 'string' },
        title: { type: 'string' },
        completed: { type: 'boolean', default: false },
        order: { type: 'number', default: 0 }
      },
      required: ['task_id', 'title']
    }
  },
  {
    name: 'incidente_crear',
    description: "Crea un llamado o incidente QA/QC en 'incidents'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string', default: '' },
        status: { type: 'string', default: 'Abierto' },
        priority: { type: 'string', default: 'Media' },
        reporter_id: { type: 'string' }
      },
      required: ['project_id', 'title']
    }
  },
  {
    name: 'plan_bim_crear',
    description: "Crea un plan de implementación BIM en 'bim_plans'.",
    inputSchema: {
      type: 'object',
      properties: {
        project_id: { type: 'string' },
        name: { type: 'string' },
        description: { type: 'string', default: '' },
        status: { type: 'string', default: 'DRAFT' },
        content: { type: 'object' }
      },
      required: ['project_id', 'name']
    }
  },

  // --- 16. UPSERT UNIVERSAL SEGURO ---
  {
    name: 'tabla_supabase_upsert',
    description:
      'Inserta o actualiza registros en cualquier tabla permitida de Supabase Review (útil para operaciones masivas o tablas auxiliares).',
    inputSchema: {
      type: 'object',
      properties: {
        tabla: { type: 'string', description: 'Nombre exacto de la tabla' },
        datos: {
          description: 'Objeto único o arreglo de objetos a insertar/actualizar'
        },
        on_conflict: {
          type: 'string',
          description: 'Opcional: columnas de conflicto separadas por coma para upsert'
        }
      },
      required: ['tabla', 'datos']
    }
  }
];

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

export const CRUD_TOOL_NAMES = new Set(CRUD_TOOLS_DEFINITIONS.map((t) => t.name));

// ============================================================================
// DISPATCHER DE HERRAMIENTAS CRUD
// ============================================================================
export async function handleCrudTool(name, args, supabaseFetch) {
  const now = new Date().toISOString();

  switch (name) {
    // --- PROYECTOS Y CICLOS DE VIDA ---
    case 'proyecto_crear': {
      if (!args.name) throw new Error("El parámetro 'name' es obligatorio.");
      const payload = stripUndefined({
        name: args.name,
        description: args.description || '',
        lifecycle_id: isUuid(args.lifecycle_id) ? args.lifecycle_id : null
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'projects', payload);
      if (error || !data?.[0]) throw new Error(error || 'No se pudo crear el proyecto.');
      return { exito: true, proyecto: data[0] };
    }

    case 'proyecto_actualizar': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const updates = stripUndefined({
        name: args.name,
        description: args.description,
        lifecycle_id: args.lifecycle_id !== undefined ? (isUuid(args.lifecycle_id) ? args.lifecycle_id : null) : undefined
      });
      const { data, error } = await supabaseFetch(`projects?id=eq.${encodeURIComponent(pid)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(updates)
      });
      if (error) throw new Error(error);
      return { exito: true, proyecto: data?.[0] || null };
    }

    case 'ciclo_vida_crear': {
      if (!args.name) throw new Error("El parámetro 'name' es obligatorio.");
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'lifecycles', {
        name: args.name,
        description: args.description || ''
      });
      if (error || !data?.[0]) throw new Error(error || 'No se pudo crear el ciclo de vida.');
      return { exito: true, lifecycle: data[0] };
    }

    case 'ciclo_vida_etapa_crear': {
      if (!args.lifecycle_id || !args.name) throw new Error("'lifecycle_id' y 'name' son obligatorios.");
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'lifecycle_stages', {
        lifecycle_id: args.lifecycle_id,
        name: args.name,
        order_index: Number(args.order_index ?? 0),
        estimated_days: Number(args.estimated_days ?? 15),
        color_hex: args.color_hex || '#3b82f6'
      });
      if (error || !data?.[0]) throw new Error(error || 'No se pudo crear la etapa.');
      return { exito: true, etapa: data[0] };
    }

    // --- BEP COMPLETO ---
    case 'bep_crear_completo': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const resumen = {};
      const errores = {};

      const runStep = async (key, fn) => {
        try {
          resumen[key] = await fn();
        } catch (err) {
          errores[key] = err.message;
        }
      };

      if (args.info_general && typeof args.info_general === 'object') {
        await runStep('info_general', () =>
          handleCrudTool('bep_info_general_guardar', { ...args.info_general, project_id: pid }, supabaseFetch)
        );
      }
      if (Array.isArray(args.objetivos) && args.objetivos.length > 0) {
        await runStep('objetivos', () =>
          handleCrudTool('bep_objetivo_crear', { project_id: pid, items: args.objetivos }, supabaseFetch)
        );
      }
      if (Array.isArray(args.usos_bim) && args.usos_bim.length > 0) {
        await runStep('usos_bim', () =>
          handleCrudTool('bep_uso_bim_crear', { project_id: pid, items: args.usos_bim }, supabaseFetch)
        );
      }
      if (Array.isArray(args.software) && args.software.length > 0) {
        await runStep('software', () =>
          handleCrudTool('bep_software_crear', { project_id: pid, items: args.software }, supabaseFetch)
        );
      }
      if (args.unidades && typeof args.unidades === 'object') {
        await runStep('unidades', () =>
          handleCrudTool('bep_unidades_guardar', { ...args.unidades, project_id: pid }, supabaseFetch)
        );
      }
      if (Array.isArray(args.equipo_bep) && args.equipo_bep.length > 0) {
        await runStep('equipo_bep', () =>
          handleCrudTool('bep_equipo_rol_crear', { project_id: pid, items: args.equipo_bep }, supabaseFetch)
        );
      }
      if (Array.isArray(args.requisitos) && args.requisitos.length > 0) {
        await runStep('requisitos', () =>
          handleCrudTool('bep_requisito_crear', { project_id: pid, items: args.requisitos }, supabaseFetch)
        );
      }
      if (Array.isArray(args.entregables) && args.entregables.length > 0) {
        await runStep('entregables', () =>
          handleCrudTool('bep_entregable_crear', { project_id: pid, items: args.entregables }, supabaseFetch)
        );
      }
      if (Array.isArray(args.matriz_lod) && args.matriz_lod.length > 0) {
        await runStep('matriz_lod', () =>
          handleCrudTool('bep_lod_elemento_guardar', { project_id: pid, items: args.matriz_lod }, supabaseFetch)
        );
      }

      return {
        exito: Object.keys(errores).length === 0,
        project_id: pid,
        secciones_procesadas: Object.keys(resumen),
        errores: Object.keys(errores).length > 0 ? errores : undefined,
        detalle: resumen
      };
    }

    case 'bep_info_general_guardar': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const payload = stripUndefined({
        project_id: pid,
        client: args.client,
        code: args.code,
        location: args.location,
        department: args.department,
        city: args.city,
        scope: args.scope,
        typology: args.typology,
        modules: args.modules,
        sales_area: args.sales_area,
        built_area: args.built_area,
        circulation_area: args.circulation_area,
        occupied_area_plataforma: args.occupied_area_plataforma,
        occupied_area_torre: args.occupied_area_torre,
        ic_norma: args.ic_norma,
        io_norma_plataforma: args.io_norma_plataforma,
        io_norma_torre: args.io_norma_torre,
        tdi_correlation: args.tdi_correlation,
        oir_pir_compliance: args.oir_pir_compliance,
        bim_uses: args.bim_uses,
        additional_info: args.additional_info,
        updated_at: now
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'project_general_info', payload, {
        onConflict: 'project_id'
      });
      if (error) throw new Error(error);
      return { exito: true, info_general: data?.[0] || payload };
    }

    case 'bep_objetivo_crear': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const list = Array.isArray(args.items) && args.items.length > 0 ? args.items : [args];
      const rows = list.map((it, idx) => ({
        project_id: pid,
        prioridad: Number(it.prioridad ?? idx + 1),
        descripcion: it.descripcion,
        usos_potenciales: it.usos_potenciales || '',
        updated_at: now
      }));
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'project_objectives', rows);
      if (error) throw new Error(error);
      return { exito: true, creados: (data || []).length, objetivos: data || [] };
    }

    case 'bep_uso_bim_crear': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const list = Array.isArray(args.items) && args.items.length > 0 ? args.items : [args];
      const rows = list.map((it) => ({
        project_id: pid,
        valor: it.valor || 'ALTO',
        uso: it.uso,
        descripcion: it.descripcion || '',
        updated_at: now
      }));
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'project_bim_uses', rows);
      if (error) throw new Error(error);
      return { exito: true, creados: (data || []).length, usos_bim: data || [] };
    }

    case 'bep_software_crear': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const list = Array.isArray(args.items) && args.items.length > 0 ? args.items : [args];
      const rows = list.map((it, idx) => ({
        project_id: pid,
        software_principal: it.software_principal || 'Revit',
        version_software: it.version_software || '2025',
        uso_del_modelo: it.uso_del_modelo || 'Coordinación 3D',
        entorno_comun_de_datos_cde: it.entorno_comun_de_datos_cde || 'Autodesk Construction Cloud',
        formatos: it.formatos ?? '',
        politica_version: it.politica_version ?? '',
        es_software_primario: Boolean(it.es_software_primario),
        orden: Number(it.orden ?? idx),
        updated_at: now
      }));
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'project_software', rows);
      if (error) throw new Error(error);
      return { exito: true, creados: (data || []).length, software: data || [] };
    }

    case 'bep_unidades_guardar': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const payload = stripUndefined({
        project_id: pid,
        length_unit: args.length_unit ?? 'Metros (m)',
        length_precision: args.length_precision ?? 2,
        area_unit: args.area_unit ?? 'Metros cuadrados (m2)',
        area_precision: args.area_precision ?? 2,
        volume_unit: args.volume_unit ?? 'Metros cúbicos (m3)',
        volume_precision: args.volume_precision ?? 2,
        angle_unit: args.angle_unit ?? 'Grados (°)',
        angle_precision: args.angle_precision ?? 1,
        slope_unit: args.slope_unit ?? 'Porcentaje (%)',
        slope_precision: args.slope_precision ?? 1,
        mep_exceptions: args.mep_exceptions ?? true,
        updated_at: now
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'project_units', payload, {
        onConflict: 'project_id'
      });
      if (error) throw new Error(error);
      return { exito: true, unidades: data?.[0] || payload };
    }

    case 'bep_equipo_rol_crear': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const list = Array.isArray(args.items) && args.items.length > 0 ? args.items : [args];
      const rows = list.map((it) => ({
        project_id: pid,
        role_name: it.role_name,
        organization: it.organization || 'Sin especificar',
        responsibilities: it.responsibilities || '',
        bim_uses: it.bim_uses || '',
        lod_tdi: it.lod_tdi || '',
        cde_collaboration: it.cde_collaboration || '',
        staff_ids: Array.isArray(it.staff_ids) ? it.staff_ids.filter(isUuid) : [],
        updated_at: now
      }));
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'bep_team', rows, {
        onConflict: 'project_id,role_name'
      });
      if (error) throw new Error(error);
      return { exito: true, guardados: (data || []).length, equipo: data || [] };
    }

    case 'bep_requisito_crear': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const list = Array.isArray(args.items) && args.items.length > 0 ? args.items : [args];
      const rows = list.map((it) => ({
        project_id: pid,
        req_code: it.req_code,
        name: it.name,
        description: it.description || '',
        format_type: it.format_type || '.PDF',
        roles: it.roles || '',
        category: it.category || 'Iniciales',
        status: it.status || 'DRAFT',
        content: it.content && typeof it.content === 'object' ? it.content : {},
        updated_at: now
      }));
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'information_requirements', rows);
      if (error) throw new Error(error);
      return { exito: true, creados: (data || []).length, requisitos: data || [] };
    }

    case 'bep_entregable_crear': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const list = Array.isArray(args.items) && args.items.length > 0 ? args.items : [args];
      const rows = list.map((it) =>
        stripUndefined({
          project_id: pid,
          entregable_bim: it.entregable_bim,
          responsable: it.responsable || '',
          fase: it.fase || '',
          fecha: it.fecha || null,
          observaciones: it.observaciones || '',
          formato: it.formato || '.RVT / .IFC / .PDF',
          updated_at: now
        })
      );
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'project_delivery_schedule', rows);
      if (error) throw new Error(error);
      return { exito: true, creados: (data || []).length, entregables: data || [] };
    }

    case 'bep_lod_elemento_guardar': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const list = Array.isArray(args.items) && args.items.length > 0 ? args.items : [args];
      const validLods = new Set([100, 200, 300, 350, 400]);
      const rows = list.map((it) => {
        const lodNum = Number(it.lod ?? 200);
        return stripUndefined({
          project_id: pid,
          discipline: it.discipline || 'Arquitectura',
          element_name: it.element_name,
          lod: validLods.has(lodNum) ? lodNum : 200,
          tdi: Array.isArray(it.tdi) ? it.tdi : [],
          notes: it.notes || '',
          acabado: it.acabado,
          construccion: it.construccion,
          descripcion: it.descripcion,
          nivel_id: isUuid(it.nivel_id) ? it.nivel_id : null,
          updated_at: now
        });
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'project_element_lod_tdi', rows, {
        onConflict: 'project_id,discipline,element_name'
      });
      if (error) throw new Error(error);
      return { exito: true, guardados: (data || []).length, elementos: data || [] };
    }

    case 'rol_crear': {
      const pid = args.project_id ? await resolveProjectId(supabaseFetch, args.project_id) : null;
      const payload = stripUndefined({
        name: args.name,
        description: args.description || '',
        project_id: isUuid(pid) ? pid : null
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'roles', payload);
      if (error) throw new Error(error);
      return { exito: true, rol: data?.[0] || payload };
    }

    case 'especialidad_crear': {
      const pid = args.project_id ? await resolveProjectId(supabaseFetch, args.project_id) : null;
      const payload = stripUndefined({
        name: args.name,
        diminutive: args.diminutive || '',
        project_id: isUuid(pid) ? pid : null
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'specialties', payload);
      if (error) throw new Error(error);
      return { exito: true, especialidad: data?.[0] || payload };
    }

    case 'staff_crear': {
      const pid = args.project_id ? await resolveProjectId(supabaseFetch, args.project_id) : null;
      const payload = stripUndefined({
        name: args.name,
        role_description: args.role_description || '',
        email: args.email || '',
        color: args.color || '#0f4369',
        project_id: isUuid(pid) ? pid : null
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'staff', payload);
      if (error) throw new Error(error);
      return { exito: true, staff: data?.[0] || payload };
    }

    case 'directorio_contacto_crear': {
      const pid = args.project_id ? await resolveProjectId(supabaseFetch, args.project_id) : null;
      const payload = stripUndefined({
        name: args.name,
        company: args.company || '',
        role: args.role || '',
        email: args.email || '',
        phone: args.phone || '',
        specialty: args.specialty || '',
        project_id: isUuid(pid) ? pid : null
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'directory_contacts', payload);
      if (error) throw new Error(error);
      return { exito: true, contacto: data?.[0] || payload };
    }

    case 'pre_bep_config_guardar': {
      if (!args.project_id) throw new Error("El parámetro 'project_id' es obligatorio.");
      const payload = {
        project_id: String(args.project_id),
        page_heights: Array.isArray(args.page_heights)
          ? args.page_heights
          : [278.8, 278.8, 278.8, 278.8, 278.8],
        updated_at: now
      };
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'pre_bep_config', payload);
      if (error) throw new Error(error);
      return { exito: true, config: data?.[0] || payload };
    }

    // --- NIVELES, ÁREAS, SUB-PROYECTOS Y ESPACIOS ---
    case 'nivel_crear': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid || !args.nombre) throw new Error("'project_id' y 'nombre' son obligatorios.");
      const levelPayload = stripUndefined({
        project_id: String(pid),
        nombre: args.nombre,
        elevacion: args.elevacion ?? '+0.00m',
        descripcion: args.descripcion ?? '',
        indice: args.indice !== undefined ? Number(args.indice) : undefined,
        parent_id: isUuid(args.parent_id) ? args.parent_id : undefined,
        areas_generales: args.areas_generales,
        sub_unidad_id: args.sub_unidad_id,
        updated_at: now
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'project_levels', levelPayload);
      if (error || !data?.[0]) throw new Error(error || 'No se pudo crear el nivel.');
      const newLevel = data[0];

      let areasCreadas = [];
      if (Array.isArray(args.sub_lotes) && args.sub_lotes.length > 0) {
        const areaRows = args.sub_lotes.map((l) => ({
          project_id: isUuid(pid) ? pid : newLevel.project_id,
          level_id: newLevel.id,
          context_type: l.context_type || 'GENERAL',
          name: l.name || 'Sin Nombre',
          usage_type: l.usage_type || null,
          built_area: Number(l.built_area) || 0,
          uncovered_area: Number(l.uncovered_area) || 0,
          updated_at: now
        }));
        const areaRes = await safePostOrUpsert(supabaseFetch, 'project_area_details', areaRows, {
          onConflict: 'project_id,level_id,context_type,name'
        });
        if (!areaRes.error && areaRes.data) areasCreadas = areaRes.data;
      }

      return { exito: true, nivel: newLevel, areas_creadas: areasCreadas.length, areas: areasCreadas };
    }

    case 'niveles_crear_lote': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid || !Array.isArray(args.niveles) || args.niveles.length === 0) {
        throw new Error("'project_id' y 'niveles' (arreglo no vacío) son obligatorios.");
      }
      const rows = args.niveles.map((n, idx) =>
        stripUndefined({
          project_id: String(pid),
          nombre: n.nombre,
          elevacion: n.elevacion ?? '+0.00m',
          descripcion: n.descripcion ?? '',
          indice: n.indice !== undefined ? Number(n.indice) : idx,
          areas_generales: n.areas_generales,
          updated_at: now
        })
      );
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'project_levels', rows);
      if (error) throw new Error(error);
      return { exito: true, creados: (data || []).length, niveles: data || [] };
    }

    case 'nivel_actualizar': {
      if (!args.level_id) throw new Error("El parámetro 'level_id' es obligatorio.");
      const updates = stripUndefined({
        nombre: args.nombre,
        elevacion: args.elevacion,
        descripcion: args.descripcion,
        indice: args.indice !== undefined ? Number(args.indice) : undefined,
        areas_generales: args.areas_generales,
        updated_at: now
      });
      const { data, error } = await supabaseFetch(`project_levels?id=eq.${encodeURIComponent(args.level_id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(updates)
      });
      if (error) throw new Error(error);
      return { exito: true, nivel: data?.[0] || null };
    }

    case 'nivel_eliminar': {
      if (!args.level_id) throw new Error("El parámetro 'level_id' es obligatorio.");
      const { error } = await supabaseFetch(`project_levels?id=eq.${encodeURIComponent(args.level_id)}`, {
        method: 'DELETE'
      });
      if (error) throw new Error(error);
      return { exito: true, level_id_eliminado: args.level_id };
    }

    case 'area_detalle_guardar': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid) throw new Error("El parámetro 'project_id' es obligatorio.");
      const list = Array.isArray(args.items) && args.items.length > 0 ? args.items : [args];
      const rows = [];
      for (const it of list) {
        const lid = await resolveLevelId(supabaseFetch, pid, it.level_id);
        rows.push(
          stripUndefined({
            project_id: pid,
            level_id: lid,
            context_type: it.context_type || 'GENERAL',
            name: it.name || 'Sin Nombre',
            usage_type: it.usage_type || null,
            built_area: Number(it.built_area) || 0,
            uncovered_area: Number(it.uncovered_area) || 0,
            updated_at: now
          })
        );
      }
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'project_area_details', rows, {
        onConflict: 'project_id,level_id,context_type,name'
      });
      if (error) throw new Error(error);
      return { exito: true, guardados: (data || []).length, areas: data || [] };
    }

    case 'subproyecto_crear': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid || !args.name) throw new Error("'project_id' y 'name' son obligatorios.");
      const payload = stripUndefined({
        project_id: pid,
        name: args.name,
        responsable: args.responsable || null,
        Datos: args.Datos || null,
        espacios: Array.isArray(args.espacios) ? args.espacios : [],
        Tasks: []
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'subProjects', payload);
      if (error) throw new Error(error);
      return { exito: true, subproyecto: data?.[0] || payload };
    }

    case 'subproyecto_actualizar': {
      if (!args.id) throw new Error("El parámetro 'id' es obligatorio.");
      const updates = stripUndefined({
        name: args.name,
        responsable: args.responsable,
        Datos: args.Datos
      });
      const { data, error } = await supabaseFetch(`subProjects?id=eq.${encodeURIComponent(args.id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(updates)
      });
      if (error) throw new Error(error);
      return { exito: true, subproyecto: data?.[0] || null };
    }

    case 'espacio_crear': {
      const pid = args.project_id ? await resolveProjectId(supabaseFetch, args.project_id) : null;
      const lid = args.level_id ? await resolveLevelId(supabaseFetch, pid, args.level_id) : null;
      const payload = stripUndefined({
        nombre: args.nombre,
        tipo: args.tipo || 'Espacio',
        apellido: args.apellido ?? null,
        piso: args.piso ?? null,
        level_id: lid,
        area: Number(args.area) || 0,
        area_category: args.area_category || 'Construida',
        categoria_uso: args.categoria_uso || 'General',
        subProject_id: args.subProject_id || null,
        componentes: Array.isArray(args.componentes) ? args.componentes : [],
        parent_espacio_id: isUuid(args.parent_espacio_id) ? args.parent_espacio_id : null,
        phase: args.phase ?? null
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'Espacio_Elemento', payload);
      if (error) throw new Error(error);
      return { exito: true, espacio: data?.[0] || payload };
    }

    case 'espacios_crear_lote': {
      if (!Array.isArray(args.espacios) || args.espacios.length === 0) {
        throw new Error("El parámetro 'espacios' debe ser un arreglo no vacío.");
      }
      const pid = args.project_id ? await resolveProjectId(supabaseFetch, args.project_id) : null;
      const rows = [];
      for (const e of args.espacios) {
        const lid = e.level_id ? await resolveLevelId(supabaseFetch, pid, e.level_id) : null;
        rows.push(
          stripUndefined({
            nombre: e.nombre,
            tipo: e.tipo || 'Espacio',
            apellido: e.apellido ?? null,
            piso: e.piso ?? null,
            level_id: lid,
            area: Number(e.area) || 0,
            area_category: e.area_category || 'Construida',
            categoria_uso: e.categoria_uso || 'General',
            subProject_id: e.subProject_id || args.subProject_id || null,
            componentes: Array.isArray(e.componentes) ? e.componentes : [],
            phase: e.phase ?? null
          })
        );
      }
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'Espacio_Elemento', rows);
      if (error) throw new Error(error);
      return { exito: true, creados: (data || []).length, espacios: data || [] };
    }

    case 'espacio_actualizar': {
      if (!args.id) throw new Error("El parámetro 'id' es obligatorio.");
      const lid = args.level_id ? await resolveLevelId(supabaseFetch, null, args.level_id) : undefined;
      const updates = stripUndefined({
        nombre: args.nombre,
        tipo: args.tipo,
        apellido: args.apellido,
        piso: args.piso,
        level_id: lid,
        area: args.area !== undefined ? Number(args.area) : undefined,
        area_category: args.area_category,
        categoria_uso: args.categoria_uso,
        componentes: args.componentes,
        phase: args.phase
      });
      const { data, error } = await supabaseFetch(`Espacio_Elemento?id=eq.${encodeURIComponent(args.id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(updates)
      });
      if (error) throw new Error(error);
      return { exito: true, espacio: data?.[0] || null };
    }

    case 'espacio_eliminar': {
      if (!args.id) throw new Error("El parámetro 'id' es obligatorio.");
      const { error } = await supabaseFetch(`Espacio_Elemento?id=eq.${encodeURIComponent(args.id)}`, {
        method: 'DELETE'
      });
      if (error) throw new Error(error);
      return { exito: true, id_eliminado: args.id };
    }

    // --- MATERIALES Y ACABADOS ---
    case 'material_crear': {
      if (!args.Nombre) throw new Error("El parámetro 'Nombre' es obligatorio.");
      const pid = args.project_id ? await resolveProjectId(supabaseFetch, args.project_id) : null;
      const payload = stripUndefined({
        Nombre: args.Nombre,
        categoria: args.categoria || 'GENERAL',
        tipo: args.tipo || '',
        unidad: args.unidad || 'm2',
        stock: Number(args.stock ?? 0),
        proveedor: args.proveedor || '',
        precio_COP: Number(args.precio_COP ?? 0),
        precio_por_m2: Number(args.precio_por_m2 ?? 0),
        precio_por_m_lineal: Number(args.precio_por_m_lineal ?? 0),
        alto_mm: args.alto_mm,
        ancho_mm: args.ancho_mm,
        espesor_mm: args.espesor_mm,
        largo_m: args.largo_m,
        area_mm2: args.area_mm2,
        peso_kg_m: args.peso_kg_m,
        acabado: args.acabado || '',
        grado: args.grado || '',
        uso_recomendado: args.uso_recomendado || '',
        observaciones_tecnicas: args.observaciones_tecnicas || '',
        notas: args.notas || '',
        foto_url: args.foto_url || '',
        globalMaterial: Boolean(args.globalMaterial),
        project_id: isUuid(pid) ? pid : null,
        ultima_actualizacion: now
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'Materiales', payload);
      if (error) throw new Error(error);
      return { exito: true, material: data?.[0] || payload };
    }

    case 'materiales_crear_lote': {
      if (!Array.isArray(args.materiales) || args.materiales.length === 0) {
        throw new Error("El parámetro 'materiales' debe ser un arreglo no vacío.");
      }
      const pid = args.project_id ? await resolveProjectId(supabaseFetch, args.project_id) : null;
      const rows = args.materiales.map((m) =>
        stripUndefined({
          ...m,
          project_id: m.project_id || (isUuid(pid) ? pid : null),
          ultima_actualizacion: now
        })
      );
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'Materiales', rows);
      if (error) throw new Error(error);
      return { exito: true, creados: (data || []).length, materiales: data || [] };
    }

    case 'material_actualizar': {
      if (!args.id) throw new Error("El parámetro 'id' es obligatorio.");
      const updates = stripUndefined({
        Nombre: args.Nombre,
        categoria: args.categoria,
        tipo: args.tipo,
        unidad: args.unidad,
        stock: args.stock,
        proveedor: args.proveedor,
        precio_COP: args.precio_COP,
        precio_por_m2: args.precio_por_m2,
        precio_por_m_lineal: args.precio_por_m_lineal,
        acabado: args.acabado,
        uso_recomendado: args.uso_recomendado,
        observaciones_tecnicas: args.observaciones_tecnicas,
        notas: args.notas,
        globalMaterial: args.globalMaterial,
        ultima_actualizacion: now
      });
      const filter = isUuid(args.id)
        ? `id=eq.${encodeURIComponent(args.id)}`
        : `Nombre=eq.${encodeURIComponent(args.id)}`;
      const { data, error } = await supabaseFetch(`Materiales?${filter}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(updates)
      });
      if (error) throw new Error(error);
      return { exito: true, material: data?.[0] || null };
    }

    case 'material_eliminar': {
      if (!args.id) throw new Error("El parámetro 'id' es obligatorio.");
      const filter = isUuid(args.id)
        ? `id=eq.${encodeURIComponent(args.id)}`
        : `Nombre=eq.${encodeURIComponent(args.id)}`;
      const { error } = await supabaseFetch(`Materiales?${filter}`, { method: 'DELETE' });
      if (error) throw new Error(error);
      return { exito: true, id_eliminado: args.id };
    }

    // --- OPERACIÓN ---
    case 'tarea_crear': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid || !args.title) throw new Error("'project_id' y 'title' son obligatorios.");
      const payload = stripUndefined({
        project_id: pid,
        title: args.title,
        description: args.description || '',
        status: args.status || 'Pendiente',
        priority: args.priority || 'Media',
        due_date: args.due_date || null,
        staff_id: isUuid(args.staff_id) ? args.staff_id : null,
        subproject_id: isUuid(args.subproject_id) ? args.subproject_id : null,
        espacio_uuid: isUuid(args.espacio_uuid) ? args.espacio_uuid : null
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'tasks', payload);
      if (error) throw new Error(error);
      return { exito: true, tarea: data?.[0] || payload };
    }

    case 'tarea_actualizar': {
      if (!args.id) throw new Error("El parámetro 'id' es obligatorio.");
      const updates = stripUndefined({
        title: args.title,
        description: args.description,
        status: args.status,
        priority: args.priority,
        due_date: args.due_date,
        staff_id: args.staff_id
      });
      const { data, error } = await supabaseFetch(`tasks?id=eq.${encodeURIComponent(args.id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(updates)
      });
      if (error) throw new Error(error);
      return { exito: true, tarea: data?.[0] || null };
    }

    case 'accion_crear': {
      if (!args.task_id || !args.title) throw new Error("'task_id' y 'title' son obligatorios.");
      const pid = args.project_id ? await resolveProjectId(supabaseFetch, args.project_id) : null;
      const payload = stripUndefined({
        project_id: isUuid(pid) ? pid : null,
        task_id: args.task_id,
        title: args.title,
        completed: Boolean(args.completed),
        order: Number(args.order ?? 0)
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'actions', payload);
      if (error) throw new Error(error);
      return { exito: true, accion: data?.[0] || payload };
    }

    case 'incidente_crear': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid || !args.title) throw new Error("'project_id' y 'title' son obligatorios.");
      const payload = stripUndefined({
        project_id: pid,
        title: args.title,
        description: args.description || '',
        status: args.status || 'Abierto',
        priority: args.priority || 'Media',
        reporter_id: isUuid(args.reporter_id) ? args.reporter_id : null
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'incidents', payload);
      if (error) throw new Error(error);
      return { exito: true, incidente: data?.[0] || payload };
    }

    case 'plan_bim_crear': {
      const pid = await resolveProjectId(supabaseFetch, args.project_id);
      if (!pid || !args.name) throw new Error("'project_id' y 'name' son obligatorios.");
      const payload = stripUndefined({
        project_id: pid,
        name: args.name,
        description: args.description || '',
        status: args.status || 'DRAFT',
        content: args.content && typeof args.content === 'object' ? args.content : {}
      });
      const { data, error } = await safePostOrUpsert(supabaseFetch, 'bim_plans', payload);
      if (error) throw new Error(error);
      return { exito: true, plan_bim: data?.[0] || payload };
    }

    // --- UPSERT UNIVERSAL ---
    case 'tabla_supabase_upsert': {
      if (!args.tabla || args.datos === undefined) {
        throw new Error("Los parámetros 'tabla' y 'datos' son obligatorios.");
      }
      if (!ALLOWED_UPSERT_TABLES.has(args.tabla)) {
        throw new Error(
          `Tabla '${args.tabla}' no permitida. Tablas permitidas: ${Array.from(ALLOWED_UPSERT_TABLES).join(', ')}`
        );
      }
      const { data, error } = await safePostOrUpsert(supabaseFetch, args.tabla, args.datos, {
        onConflict: args.on_conflict || null
      });
      if (error) throw new Error(error);
      return {
        exito: true,
        tabla: args.tabla,
        registros_afectados: Array.isArray(data) ? data.length : data ? 1 : 0,
        datos: data || []
      };
    }

    default:
      throw new Error(`Herramienta CRUD '${name}' no reconocida.`);
  }
}
