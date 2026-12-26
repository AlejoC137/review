-- ==============================================================================
-- SEED COMPLETO: Proyecto "Hotel Park 10" (HPK)
-- Fuente: BEP_HPK.pdf (NotebookLM: "Park 10 Hotel - BEP + Protocolo BIM 360")
-- Fecha de generación: 2026-12-26
--
-- NOTA: Script idempotente (ON CONFLICT / DELETE scoped a HPK) pensado para
-- ejecutarse en el SQL Editor de Supabase (el rol anon no tiene permisos de
-- escritura por RLS en las tablas del proyecto).
-- ==============================================================================

DO $$
DECLARE
    v_project_id UUID := 'b47d1000-0000-4000-8000-000000000001';
    v_lifecycle_id UUID;
    v_jhon_id UUID := 'b47d1000-0000-4000-8000-000000000101';
    v_ximena_id UUID := 'b47d1000-0000-4000-8000-000000000102';
    v_mayra_id UUID := 'b47d1000-0000-4000-8000-000000000103';
    v_sebastian_id UUID := 'b47d1000-0000-4000-8000-000000000104';
    v_report_id UUID := 'b47d1000-0000-4000-8000-000000000201';
BEGIN
    -- Intentar reutilizar el ciclo de vida existente si existe
    SELECT id INTO v_lifecycle_id FROM public.lifecycles WHERE id = 'c3b4a20b-04f7-4a0d-be94-1a92da6f0b81' LIMIT 1;
    IF v_lifecycle_id IS NULL THEN
        SELECT id INTO v_lifecycle_id FROM public.lifecycles LIMIT 1;
    END IF;

    -- --------------------------------------------------------------------------
    -- 1. PROYECTO (projects)
    -- --------------------------------------------------------------------------
    INSERT INTO public.projects (
        id, name, description, lifecycle_id, responsible_party, status, data
    ) VALUES (
        v_project_id,
        'Hotel Park 10 (HPK)',
        'Renovación y ampliación del Hotel Park 10 en El Poblado, Medellín. Combina preservación del carácter patrimonial del edificio existente con una ampliación contemporánea en estructura metálica, modernización integral de sistemas MEP y nuevos espacios para eventos.',
        v_lifecycle_id,
        'Five Pack Alliance (5PA)',
        'active',
        jsonb_build_object(
            'source', 'BEP_HPK.pdf (NotebookLM)',
            'project_code', 'HPK',
            'standard', 'ISO 19650 - Level Of Information Need',
            'sustainability_certification', 'NO',
            'bep_cover_date', '2025-10-14',
            'bep_internal_note_date', '2025-10-24',
            'revit_version_conflict', 'Portada: Revit 2023 | Sec 6.1: Autodesk Revit 2025',
            'crs', 'MAGNA-SIRGAS/Colombia Bogotá Zone',
            'reference_point', 'N1183108 E833624',
            'reference_elevation_m', 1488,
            'project_north', 'PENDIENTE'
        )
    )
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        lifecycle_id = EXCLUDED.lifecycle_id,
        responsible_party = EXCLUDED.responsible_party,
        status = EXCLUDED.status,
        data = EXCLUDED.data;

    -- --------------------------------------------------------------------------
    -- 2. INFORMACIÓN GENERAL (project_general_info)
    -- --------------------------------------------------------------------------
    INSERT INTO public.project_general_info (
        project_id, client, code, location, department, city,
        scope, typology, modules,
        lot_area, circulation_area, occupied_area_plataforma, occupied_area_torre,
        ic_norma, io_norma_plataforma, io_norma_torre,
        additional_info, tdi_correlation, oir_pir_compliance, bim_uses
    ) VALUES (
        v_project_id,
        'Five Pack Alliance (5PA)',
        'HPK',
        'Carrera 36b #11-12, El Poblado, Medellín',
        'Antioquia',
        'Medellín',
        'Renovación, restauración patrimonial y ampliación del Hotel Park 10 (estructura metálica contemporánea, nuevos espacios de reuniones/eventos, bienestar del personal y modernización de sistemas MEP). Estado: Pre-construcción / planificación BIM.',
        'Hotel',
        ARRAY['AHP - Ampliación Hotel Park 10', 'SAR - Sala de Artes'],
        0, 0, 0, 0,
        0, 0, 0,
        'Estándar: ISO 19650 - Level Of Information Need. Certificación de sostenibilidad: NO. CRS: MAGNA-SIRGAS/Colombia Bogotá Zone (N1183108 E833624, Elevación ref: 1488 m). Norte del proyecto: PENDIENTE. Fases: PENDIENTE. Áreas (lote/circulación/ocupada) e índices IC/IO no especificados en BEP_HPK.pdf. Alerta: la Sec 3.6.1 conserva referencia residual a "Centro de Eventos La Macarena" y la portada/Sec 6.1 difieren en versión de Revit (2023 vs 2025) y fecha (14/10/25 vs 24/10/25).',
        'No especificado en BEP_HPK.pdf (se menciona LOIN pero sin matriz TDI ni parámetros compartidos).',
        'OIR, PIR y EIR definidos conceptualmente en Secciones 1–3 según ISO 19650 (Five Pack Alliance). AIR y Protocolo de Información legal referenciados pero sin anexo detallado.',
        ARRAY[
            'Coordinación 3D y Detección de Interferencias',
            'Documentación Técnica y Planos As-Built',
            'Extracción de Cantidades y Presupuesto (5D)',
            'Planificación y Programación de Obra (4D)',
            'Revisión de Diseño y Constructibilidad',
            'Operación, Mantenimiento y Preservación Patrimonial'
        ]
    )
    ON CONFLICT (project_id) DO UPDATE SET
        client = EXCLUDED.client,
        code = EXCLUDED.code,
        location = EXCLUDED.location,
        department = EXCLUDED.department,
        city = EXCLUDED.city,
        scope = EXCLUDED.scope,
        typology = EXCLUDED.typology,
        modules = EXCLUDED.modules,
        additional_info = EXCLUDED.additional_info,
        tdi_correlation = EXCLUDED.tdi_correlation,
        oir_pir_compliance = EXCLUDED.oir_pir_compliance,
        bim_uses = EXCLUDED.bim_uses;

    -- --------------------------------------------------------------------------
    -- 3. OBJETIVOS BIM (project_objectives) - Sec 2.1 y 3.6.5
    -- --------------------------------------------------------------------------
    DELETE FROM public.project_objectives WHERE project_id = v_project_id;
    INSERT INTO public.project_objectives (project_id, prioridad, descripcion, usos_potenciales) VALUES
    (v_project_id, 1, 'Técnicos: 100% de coordinación BIM interdisciplinaria, 0% de interferencias críticas en modelo federado, LOD 400 en disciplinas principales (NOTA: conflicto con matriz Sec 6.2 que llega a LOD 350), aprobación patrimonial en primera revisión y 100% cumplimiento normativo local.', 'Coordinación 3D, Clash Detection, Auditoría Normativa'),
    (v_project_id, 2, 'Capacidad: Incrementar 30% aforo total, habilitar 3 salones principales divisibles, aumentar 40% áreas de servicio, ampliar 25% zonas de apoyo técnico e implementar 2 accesos principales independientes.', 'Análisis de Espacios, Revisión de Diseño'),
    (v_project_id, 3, 'Plazo: Diseño en 6 meses, licencia en enero, construcción en 18 meses, cumplimiento de hitos según cronograma maestro y entrega As-Built máximo 1 mes post-construcción.', 'Programación 4D, Control de Hitos'),
    (v_project_id, 4, 'Calidad: 100% elementos patrimoniales protegidos, 95% submittals aprobados en primera revisión, 90% satisfacción en pruebas de sistemas, cero no conformidades mayores y 100% especificaciones técnicas.', 'Control de Calidad QA/QC, Preservación Patrimonial'),
    (v_project_id, 5, 'Funcionales: Operación simultánea de 3 eventos, reducir 40% tiempos de montaje/desmontaje, mejorar 50% flujos de circulación, nuevos diseños MEP en edificación complementaria y tecnología audiovisual en espacios principales.', 'Simulación Operativa, Coordinación MEP'),
    (v_project_id, 6, 'Gestión/Sostenibilidad del Proyecto: Desviación máxima 5% en presupuesto, 95% hitos en fecha, resolver 100% RFIs en máximo 48h (NOTA: conflicto con Sec 3.7.2 que exige 24h), rotación personal clave <10% y cero accidentes en obra.', 'Cuantificación 5D, Gestión de RFIs y Riesgos');

    -- --------------------------------------------------------------------------
    -- 4. USOS BIM (project_bim_uses) - Sec 2.1, 4 y 5
    -- --------------------------------------------------------------------------
    DELETE FROM public.project_bim_uses WHERE project_id = v_project_id;
    INSERT INTO public.project_bim_uses (project_id, valor, uso, descripcion) VALUES
    (v_project_id, 'ALTO', 'Coordinación 3D y Detección de Interferencias', 'Coordinación federada semanal con objetivo de 0% de interferencias críticas y resolución en 48h (Sec 3.6.5 y 3.7.2).'),
    (v_project_id, 'ALTO', 'Modelado de Condiciones Existentes / Patrimonio', 'Levantamiento con nube de puntos (.LAS), registro de intervenciones reversibles y preservación de elementos patrimoniales.'),
    (v_project_id, 'ALTO', 'Cuantificación y Presupuesto (5D)', 'Modelos totalizados por disciplina, memorias de cantidades en tablas dinámicas y presupuesto con incertidumbre máxima del 5% (Act 3.4).'),
    (v_project_id, 'MEDIO', 'Planificación y Cronograma (4D)', 'Estructura de programación por actividades vinculada al presupuesto y flujo de caja (Act 3.4).'),
    (v_project_id, 'ALTO', 'Documentación de Diseño y As-Built', 'Plantas, alzados, secciones, detalles constructivos, memorias de cálculo y planos As-Built en BIM (máx 1 mes post-obra).'),
    (v_project_id, 'MEDIO', 'Operación y Mantenimiento (AIM)', 'Manuales de O&M, gestión de espacios y documentación de garantías (Sec 4 - Propósitos de Operación).');

    -- --------------------------------------------------------------------------
    -- 5. SOFTWARE Y CDE (project_software) - Sec 6.1 y Portada
    -- --------------------------------------------------------------------------
    DELETE FROM public.project_software WHERE project_id = v_project_id;
    INSERT INTO public.project_software (
        project_id, software_principal, version_software, uso_del_modelo,
        entorno_comun_de_datos_cde, es_software_primario, orden, formatos, politica_version
    ) VALUES
    (v_project_id, 'Autodesk Revit', '2025 (CONFLICTO: Portada indica 2023)', 'Modelado BIM multidisciplinar (ARQ, EST, MEP/RHS), extracción de cantidades y planos.', 'Autodesk Construction Cloud (ACC)', true, 1, '.rvt, .rfa, .rte', 'PENDIENTE unificar versión: portada indica Revit 2023, Sec 6.1 indica Revit 2025 y Act 2.2 solicita confirmar versión estructural.'),
    (v_project_id, 'Autodesk Construction Cloud (ACC) / BIM 360', 'Cloud', 'Coordinación federada, control de versiones, entregas PDF y respaldo.', 'ACC / BIM 360', false, 2, '.rvt, .nwc, .pdf', 'Actualización periódica semanal. ACLARAR si el proyecto opera en ACC, BIM 360 o ambos.'),
    (v_project_id, 'Navisworks Manage', 'Por definir', 'Integración de especialidades, modelo federado y reportes de interferencias (Act 3.2).', 'ACC / BIM 360', false, 3, '.nwc, .nwd', 'Versión no especificada en BEP_HPK.pdf.'),
    (v_project_id, 'Google Drive', 'Cloud', 'Documentación complementaria y repositorio de entregables (Sec 6.1).', 'Google Drive', false, 4, '.pdf, .xlsx, .docx', 'Convivencia con ACC/BIM 360 requiere protocolo de única fuente de verdad (SSOT).'),
    (v_project_id, 'AutoCAD', 'Por definir', 'Planos 2D extraídos de Revit y documentación técnica (Act 3.2).', 'ACC / Google Drive', false, 5, '.dwg, .dwf, .pdf', 'Versión no especificada en BEP_HPK.pdf.'),
    (v_project_id, 'Plannerly', 'Cloud', 'Aclaraciones, preguntas y comentarios sobre requisitos PIR/EIR (Sec 2.2).', 'Plannerly', false, 6, 'Web', 'Canal declarado para dudas sobre requisitos de información.');

    -- --------------------------------------------------------------------------
    -- 6. UNIDADES DEL PROYECTO (project_units)
    --    NOTA: El BEP NO especifica precisión decimal ni excepciones MEP.
    -- --------------------------------------------------------------------------
    INSERT INTO public.project_units (
        project_id, length_unit, length_precision, area_unit, area_precision,
        volume_unit, volume_precision, angle_unit, angle_precision,
        slope_unit, slope_precision, mep_exceptions
    ) VALUES (
        v_project_id, 'Metros (m)', 2, 'Metros cuadrados (m2)', 2,
        'Metros cúbicos (m3)', 2, 'Grados (°)', 1,
        'Porcentaje (%)', 1, true
    )
    ON CONFLICT (project_id) DO NOTHING;

    -- --------------------------------------------------------------------------
    -- 7. DIRECTORIO / STAFF (staff) - Sec 3.4
    -- --------------------------------------------------------------------------
    INSERT INTO public.staff (id, name, email, phone, role_description, color, especialidad, compania, project_id)
    VALUES
        (v_jhon_id, 'Jhon Gomez', 'John@5pa.co', '3104963403', 'BIM Manager', '#0f4369', 'Gestión BIM', '5PA', v_project_id),
        (v_ximena_id, 'María Ximena Palacio', 'coordinacionbim@5pa.co', '3226279341', 'Coo_BIM', '#0284c7', 'Coordinación BIM', '5PA', v_project_id),
        (v_mayra_id, 'Mayra Bronstein', 'mbronsteinr@gmail.com', '3153002330', 'Coo_BIM', '#7c3aed', 'Coordinación BIM', '5PA', v_project_id),
        (v_sebastian_id, 'Sebastian', 'arq.sebastianm@gmail.com', '', 'Director Creativo', '#d97706', 'Arquitectura', 'Cauce Arq', v_project_id)
    ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        email = EXCLUDED.email,
        phone = EXCLUDED.phone,
        role_description = EXCLUDED.role_description,
        compania = EXCLUDED.compania,
        project_id = EXCLUDED.project_id;

    -- --------------------------------------------------------------------------
    -- 8. EQUIPO BEP (bep_team) - Sec 3.4 y 3.7.3
    -- --------------------------------------------------------------------------
    INSERT INTO public.bep_team (
        project_id, role_name, organization, responsibilities, bim_uses, lod_tdi, cde_collaboration, staff_ids
    ) VALUES
    (
        v_project_id, 'BIM Manager', '5PA (Five Pack Alliance)',
        'Impacto Alto. Liderar implementación ISO 19650 (OIR/PIR/EIR/BEP), coordinación técnica general y gobernanza de información.',
        'Gestión BIM, Coordinación 3D, Control de Entregables', 'Por definir (pendiente matriz LOIN/TDI completa).',
        'Administrador CDE (ACC / BIM 360 / Google Drive) - pendiente unificar.', ARRAY[v_jhon_id]
    ),
    (
        v_project_id, 'Coordinadores BIM', '5PA (Five Pack Alliance)',
        'Impacto Medio. Revisión de modelos, federación semanal y seguimiento a interferencias (48h).',
        'Coordinación 3D, Detección de Interferencias, QA/QC', 'Auditar LOD 200/350 (ARC) y resolver conflicto LOD 400.',
        'Gestión de entregas semanales en ACC / BIM 360.', ARRAY[v_ximena_id, v_mayra_id]
    ),
    (
        v_project_id, 'Dirección Creativa / Arquitectura', 'Cauce Arq',
        'Impacto Alto. Estudios y diseños arquitectónicos (Actividad 1.1–1.4), preservación patrimonial y propuesta contemporánea.',
        'Modelado Arquitectónico, Documentación Técnica', 'ARC LOD 200 (Anteproyecto) / LOD 350 (matriz) vs LOD 400 (texto).',
        'Entrega de modelos .rvt, .nwc y planos .dwg/.pdf.', ARRAY[v_sebastian_id]
    ),
    (
        v_project_id, 'Especialistas sin asignar (EST, MEP, Acústica, Iluminación, Interiores)', 'Por designar',
        'Roles mencionados en Sec 3.7.3 pero SIN nombres ni datos de contacto en el directorio de Sec 3.4.',
        'Diseño estructural NSR-10, MEP, Acústica (>50 dB), Iluminación, Interiorismo', 'EST LOD 100-200 / 250-300 (Act 2.1–2.2). MEP/RHS/HVAC/ELE: sin matriz LOD.',
        'Por asignar permisos CDE.', '{}'::uuid[]
    )
    ON CONFLICT (project_id, role_name) DO UPDATE SET
        organization = EXCLUDED.organization,
        responsibilities = EXCLUDED.responsibilities,
        bim_uses = EXCLUDED.bim_uses,
        lod_tdi = EXCLUDED.lod_tdi,
        cde_collaboration = EXCLUDED.cde_collaboration,
        staff_ids = EXCLUDED.staff_ids;

    -- --------------------------------------------------------------------------
    -- 9. NIVELES (project_levels)
    --    ⚠️ ADVERTENCIA: BEP_HPK.pdf NO incluye tabla de niveles ni alturas.
    --    Solo se registran la cota de referencia geodésica y los 2 nombres
    --    citados como ejemplo en nomenclatura (sin inventar cotas).
    -- --------------------------------------------------------------------------
    DELETE FROM public.project_levels WHERE project_id = v_project_id::text;
    INSERT INTO public.project_levels (project_id, nombre, elevacion, descripcion, indice) VALUES
    (v_project_id::text, 'Cota Referencia Geodésica (MAGNA-SIRGAS)', '1488.00 m', 'Única elevación numérica presente en BEP_HPK.pdf (Sec 6.1 - Punto N1183108 E833624). NO reemplaza los niveles arquitectónicos.', 0),
    (v_project_id::text, 'Nivel 1 (PENDIENTE COTA)', 'PENDIENTE', 'Mencionado únicamente como ejemplo de nomenclatura en Sec 6.2 (HPK_RHS_ECO_Nivel 1). Falta definir altura real y nivel estructural vs acabado.', 1),
    (v_project_id::text, 'Nivel 2 (PENDIENTE COTA)', 'PENDIENTE', 'Mencionado únicamente como ejemplo de nomenclatura en Sec 6.2 (HPK_ARQ_MAC_Nivel 2). Falta definir altura real y listado completo de pisos/sótanos/cubiertas.', 2);

    -- --------------------------------------------------------------------------
    -- 10. MATRIZ LOD / LOIN (project_element_lod_tdi)
    --     Extraído de las 2 capturas de Sec 6.2 (13 elementos ARC) + Estructura
    --     (Act 2.1–2.2). TDI vacío porque el BEP NO define parámetros TDI.
    -- --------------------------------------------------------------------------
    DELETE FROM public.project_element_lod_tdi WHERE project_id = v_project_id;
    INSERT INTO public.project_element_lod_tdi (project_id, discipline, element_name, lod, tdi, notes, descripcion) VALUES
    -- Arquitectura (13 elementos exactos de las 2 capturas de Sec 6.2)
    (v_project_id, 'Arquitectura', 'Interior Walls', 350, ARRAY[]::text[], '{"esquema":{"aem":"ARC","lod":200},"anteproyecto":{"aem":"ARC","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 1 Sec 6.2. Icono doc en LOD 200. Sin parámetros TDI/LOIN."}', 'Muros interiores - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    (v_project_id, 'Arquitectura', 'Partition Walls', 350, ARRAY[]::text[], '{"esquema":{"aem":"ARC","lod":200},"anteproyecto":{"aem":"ARC","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 1 Sec 6.2. Icono doc en LOD 200. Sin parámetros TDI/LOIN."}', 'Muros divisorios / particiones - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    (v_project_id, 'Arquitectura', 'Interior Doors', 350, ARRAY[]::text[], '{"esquema":{"aem":"ARC","lod":200},"anteproyecto":{"aem":"ARC","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 1 Sec 6.2. Icono doc en LOD 200. Sin parámetros TDI/LOIN."}', 'Puertas interiores - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    (v_project_id, 'Arquitectura', 'Elevator Doors', 350, ARRAY[]::text[], '{"esquema":{"aem":"ARC","lod":200},"anteproyecto":{"aem":"ARC","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 1 Sec 6.2. Icono doc en LOD 200. Sin parámetros TDI/LOIN."}', 'Puertas de ascensor - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    (v_project_id, 'Arquitectura', 'Tile Flooring', 350, ARRAY[]::text[], '{"esquema":{"aem":"ARC","lod":200},"anteproyecto":{"aem":"ARC","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 1 Sec 6.2. Sin parámetros TDI/LOIN."}', 'Pisos en baldosa/enchape - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    (v_project_id, 'Arquitectura', 'Restroom Flooring', 350, ARRAY[]::text[], '{"esquema":{"aem":"ARC","lod":200},"anteproyecto":{"aem":"ARC","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 1 Sec 6.2. Sin parámetros TDI/LOIN."}', 'Pisos de baños - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    (v_project_id, 'Arquitectura', 'Specialty Flooring', 350, ARRAY[]::text[], '{"esquema":{"aem":"ARC","lod":200},"anteproyecto":{"aem":"ARC","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 1 Sec 6.2. Sin parámetros TDI/LOIN."}', 'Pisos especiales - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    (v_project_id, 'Arquitectura', 'Carpet Floors', 350, ARRAY[]::text[], '{"esquema":{"aem":"ARC","lod":200},"anteproyecto":{"aem":"ARC","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 1 Sec 6.2. Sin parámetros TDI/LOIN."}', 'Pisos en alfombra - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    (v_project_id, 'Arquitectura', 'Canopy Roofing', 350, ARRAY[]::text[], '{"esquema":{"aem":"","lod":200},"anteproyecto":{"aem":"","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 1 Sec 6.2. Sin etiqueta ARC en LOD 200. Sin parámetros TDI/LOIN."}', 'Cubierta / marquesina - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    (v_project_id, 'Arquitectura', 'Roofing Supports', 350, ARRAY[]::text[], '{"esquema":{"aem":"","lod":200},"anteproyecto":{"aem":"","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 1 Sec 6.2. Sin etiqueta ARC en LOD 200. Sin parámetros TDI/LOIN."}', 'Soportes de cubierta - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    (v_project_id, 'Arquitectura', 'Ceilings', 350, ARRAY[]::text[], '{"esquema":{"aem":"ARC","lod":200},"anteproyecto":{"aem":"ARC","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 2 Sec 6.2. Sin parámetros TDI/LOIN."}', 'Cielorrasos - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    (v_project_id, 'Arquitectura', 'Interior Railings', 350, ARRAY[]::text[], '{"esquema":{"aem":"","lod":200},"anteproyecto":{"aem":"","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 2 Sec 6.2. Sin etiqueta ARC en LOD 200. Sin parámetros TDI/LOIN."}', 'Barandas interiores - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    (v_project_id, 'Arquitectura', 'Curtain Walls', 350, ARRAY[]::text[], '{"esquema":{"aem":"ARC","lod":200},"anteproyecto":{"aem":"ARC","lod":200},"finales":{"aem":"ARC","lod":350},"text":"Captura 2 Sec 6.2. Sin parámetros TDI/LOIN."}', 'Muros cortina - extraído de imagen Sec 6.2 BEP_HPK.pdf'),
    -- Estructura (solo rango general en texto de Act 2.1 y 2.2)
    (v_project_id, 'Estructura', 'Modelo Estructural General (ref. Act 2.1–2.2)', 300, ARRAY[]::text[], '{"esquema":{"aem":"EST","lod":200},"anteproyecto":{"aem":"EST","lod":200},"finales":{"aem":"EST","lod":300},"text":"BEP texto pide LOD 100-200 en Act 2.1 y LOD 250-300 en Act 2.2 (constraint BD permite 100/200/300/350/400). Sin desglose por elemento."}', 'Requisito general de texto; falta desglose de cimentación, columnas, vigas, placas, muros y estructura metálica');

    -- --------------------------------------------------------------------------
    -- 11. CRONOGRAMA DE ENTREGAS / HITOS (project_delivery_schedule) - Sec 5
    --     Sin fechas exactas en el BEP (fecha = NULL).
    -- --------------------------------------------------------------------------
    DELETE FROM public.project_delivery_schedule WHERE project_id = v_project_id;
    INSERT INTO public.project_delivery_schedule (project_id, entregable_bim, responsable, fase, fecha, observaciones, formato) VALUES
    (v_project_id, 'Act 1.1: Esquemas arquitectónicos, zonificación, cuadro de áreas (4 entregables)', 'Cauce Arq (ARQ)', 'Esquema / Anteproyecto', NULL, 'Sin fecha específica en BEP_HPK.pdf.', 'RVT / PDF'),
    (v_project_id, 'Act 1.2: Modelos y planos para curaduría (4 entregables)', 'Cauce Arq (ARQ)', 'Curaduría', NULL, 'Licencia referida a "enero" sin año exacto.', 'RVT / PDF'),
    (v_project_id, 'Act 1.3: Modelos detallados para colisiones, cielos, pisos, carpinterías (9 entregables)', 'Cauce Arq (ARQ)', 'Coordinación', NULL, 'Pre-construcción. LOD objetivo en conflicto (350 vs 400).', 'RVT / NWC / DWG / PDF'),
    (v_project_id, 'Act 1.4: Proyecto constructivo final, presupuesto y cantidades (12 entregables)', 'Cauce Arq (ARQ)', 'Proyecto Ejecutivo', NULL, 'Incluye cartilla de detalles y mobiliario.', 'RVT / NWC / DWG / PPD / PDF'),
    (v_project_id, 'Act 2.1: BOD estructural, avalúo cargas, modelo LOD 100-200 / 200 (5 entregables)', 'Estructura (EST) - sin asignar', 'Anteproyecto', NULL, 'BEP pide informar qué versión de Revit utilizará.', 'RVT / PDF'),
    (v_project_id, 'Act 2.2: Análisis sísmico NSR-10, modelo LOD 250-300, despieces (9 entregables)', 'Estructura (EST) - sin asignar', 'Diseño Detallado', NULL, 'Incluye elementos no estructurales NSR-10 Título A.9.', 'RVT / DWG / PDF'),
    (v_project_id, 'Act 2.3: Memorias y planos para radicación (8 entregables)', 'Estructura (EST) - sin asignar', 'Radicación', NULL, '1 copia impresa + digital para interventoría.', 'PDF / Impreso'),
    (v_project_id, 'Act 2.4: Actualización memorias y revisión resistencia al fuego (8 entregables)', 'Estructura (EST) - sin asignar', 'Cierre Diseño', NULL, 'Incluye ascensores, pozos eyectores y cuartos técnicos.', 'RVT / PDF'),
    (v_project_id, 'Act 3.1: Geología, geotecnia, topografía LAS, SCI, PASAO E2 (30 entregables)', 'Especialistas varios - sin asignar', 'Estudios Técnicos', NULL, 'Sin matriz LOD ni responsables nombrados.', 'LAS / DWG / SHAPE / XML / PDF'),
    (v_project_id, 'Act 3.2: MEP (ELE, RHS, HVAC), paisajismo, interiorismo, coordinación Navisworks, señalización (58 entregables)', 'Especialistas MEP / COO - sin asignar', 'Diseño Detallado', NULL, 'Sin matriz LOD para MEP en Sec 6.2.', 'RVT / NWC / DWG / DWF / PDF'),
    (v_project_id, 'Act 3.3: Recomendaciones cubierta/metalmecánica y cantidades (3 entregables)', 'Estructura / Metalmecánica - sin asignar', 'Proyecto Ejecutivo', NULL, 'Falta responsable y fecha.', 'DWG / PDF / XLSX'),
    (v_project_id, 'Act 3.4: Presupuesto detallado (incertidumbre máx 5%), APUs, AIU, programación 4D, flujo de caja (9 entregables)', 'Costos / Programación - sin asignar', 'Presupuesto y Obra', NULL, 'Basado en modelos totalizados por disciplina.', 'XLSX / PDF');

    -- --------------------------------------------------------------------------
    -- 12. INFORME EN LA PLATAFORMA (resources)
    --     Auditoría de creabilidad, brechas e inconsistencias de BEP_HPK.pdf
    -- --------------------------------------------------------------------------
    INSERT INTO public.resources (
        id, title, description, category, image_url, url, manual, sort_order, published, project_id
    ) VALUES (
        v_report_id,
        'Informe de Auditoría y Brechas BEP — Hotel Park 10 (HPK)',
        'Checklist de creabilidad en plataforma, inconsistencias detectadas en BEP_HPK.pdf, especificaciones pendientes y protocolos BIM faltantes respecto a ISO 19650 y el estándar de la plataforma.',
        'Informe',
        NULL,
        'https://notebook.google.com/notebook/bcf14d5b-3ab9-4c69-9392-a9d4b8b6dba2',
        E'# Informe de Auditoría y Brechas BEP — Hotel Park 10 (HPK)\n\n' ||
        E'**Fuente analizada:** `BEP_HPK.pdf` (NotebookLM: *Park 10 Hotel - BEP + Protocolo BIM 360*)\n' ||
        E'**Estándar declarado:** ISO 19650 – Level Of Information Need\n' ||
        E'**Fecha de auditoría:** 2026-12-26\n\n' ||
        E'---\n\n' ||
        E'## 1. Checklist de Creabilidad en la Plataforma\n\n' ||
        E'| Módulo en Plataforma | Estado | Evidencia en `BEP_HPK.pdf` | Observación |\n' ||
        E'| :--- | :---: | :--- | :--- |\n' ||
        E'| **Proyecto (`projects`)** | ✅ Creable | Nombre, código `HPK`, dirección, cliente `5PA`, alcance | Creado con metadatos base y alertas. |\n' ||
        E'| **Info General (`project_general_info`)** | ⚠️ Parcial | Cliente, ubicación, tipología `Hotel`, módulos `AHP` y `SAR` | Faltan áreas (lote, construida, circulación) e índices IC/IO. |\n' ||
        E'| **Objetivos BIM (`project_objectives`)** | ✅ Creable | 6 categorías cuantificables en Sec 3.6.5 + Sec 2.1 | Cargados con alertas de conflicto (LOD y RFI). |\n' ||
        E'| **Usos BIM (`project_bim_uses`)** | ✅ Creable | Se deducen de Sec 2.1, 3.6.5, 4 y 5 | Cargados 6 usos prioritarios. |\n' ||
        E'| **Software y CDE (`project_software`)** | ⚠️ Parcial | Revit, ACC, BIM 360, Drive, Navisworks, AutoCAD, Plannerly | **Conflicto crítico:** Portada dice Revit `2023`, Sec 6.1 dice `2025`. Falta unificar CDE. |\n' ||
        E'| **Unidades (`project_units`)** | ⚠️ Parcial | No se especifican unidades ni tolerancias | Se usaron defaults métricos (m, m², m³); falta validar excepciones MEP. |\n' ||
        E'| **Directorio y Equipo (`staff`, `bep_team`)** | ⚠️ Parcial | 4 contactos en Sec 3.4 (Jhon Gomez, María Ximena, Mayra, Sebastian) | Faltan contactos de EST, MEP (RHS/HVAC/ELE/SCI), Acústica, Iluminación, Interventoría y Costos. |\n' ||
        E'| **Niveles (`project_levels`)** | ❌ No creable (real) | **Sin tabla de niveles ni alturas.** Solo cota `1488` y ejemplos `Nivel 1`/`Nivel 2` | Solo se crearon registros marcados como `PENDIENTE` para no inventar cotas. |\n' ||
        E'| **Matriz LOD/LOIN (`project_element_lod_tdi`)** | ⚠️ Parcial | 2 capturas de pantalla en Sec 6.2 con **13 elementos `ARC`** (LOD 200→350) | **No incluye LOIN/TDI alfanumérico**, ni matriz para EST, MEP, cimentación o cubierta metálica. |\n' ||
        E'| **Cronograma / MIDP (`project_delivery_schedule`)** | ⚠️ Parcial | Actividades 1.1–3.4 con conteo de entregables en Sec 5 | **No hay fechas exactas** (solo "6 meses diseño", "licencia en enero", "18 meses obra"). |\n' ||
        E'| **Fases del Modelo** | ❌ No creable | Sec 6.1 dice explícitamente **`PENDIENTE`** | Requiere definir fases Revit (Existente, Demolición, Nueva Construcción). |\n' ||
        E'| **Georreferencia y Norte** | ⚠️ Parcial | `MAGNA-SIRGAS/Colombia Bogotá Zone`, `N1183108 E833624`, Elevación `1488` | **Norte del proyecto:** `[orientación pendiente]`. |\n\n' ||
        E'---\n\n' ||
        E'## 2. Inconsistencias Críticas Detectadas en `BEP_HPK.pdf`\n\n' ||
        E'1. **Rastros de plantilla de otro proyecto (La Macarena):** La Sección 3.6.1 dice textualmente *"La renovación del Centro de Eventos La Macarena responde a necesidades empresariales críticas"*. Además, los ejemplos de nomenclatura usan códigos `ECO` y `MAC` no definidos.\n' ||
        E'2. **Versión de Revit contradictoria:** La portada indica **Revit 2023**, la Sección 6.1 exige **Autodesk Revit 2025** y la Actividad 2.2 pide *"informar qué versión del programa se utilizará"*.\n' ||
        E'3. **Fecha de actualización contradictoria:** Portada indica `14/10/25`, nota interna indica `24/10/2025`.\n' ||
        E'4. **LOD contradictorio entre secciones:**\n' ||
        E'   - Sec 3.6.5 y 6.1 (Proyecto Ejecutivo) exigen **LOD 400** en disciplinas principales.\n' ||
        E'   - Matriz visual de Sec 6.2 solo llega hasta **LOD 350** (y solo para 13 elementos `ARC`).\n' ||
        E'   - Actividad 2.2 (Estructura) solo exige **LOD 250–300**.\n' ||
        E'5. **SLA de RFIs contradictorio:** Sec 3.6.5 exige **máximo 48 horas**, mientras Sec 3.7.2 exige **máximo 24 horas**.\n' ||
        E'6. **Ambigüedad de CDE (Única Fuente de Verdad):** Se mencionan simultáneamente **Autodesk Construction Cloud (ACC)**, **BIM 360**, **Google Drive** y **Plannerly** sin matriz de qué va en cada plataforma.\n' ||
        E'7. **Errores de codificación y numeración:**\n' ||
        E'   - El numeral **`6.2`** está duplicado (*Definición de LOD y LOIN* y *Nomenclatura de archivos*).\n' ||
        E'   - El código **`ACU`** (*Acústica*) aparece duplicado en Sec 6.3.\n' ||
        E'   - **`UTAR`** y **`PTAR`** aparecen sin definición.\n' ||
        E'   - La regla define edificios `AHP` y `SAR`, pero los ejemplos usan `ECO` y `MAC`.\n\n' ||
        E'---\n\n' ||
        E'## 3. Qué Falta por Especificar Antes de Modelar\n\n' ||
        E'- **Tabla oficial de Niveles:** Nombre exacto, cota N.A. (acabado) y N.E. (estructural), alturas de entrepiso, sótanos y cubiertas.\n' ||
        E'- **Orientación del Norte del Proyecto** respecto al Norte Verdadero (`[orientación pendiente]`) y rotación.\n' ||
        E'- **Definición de Fases en Revit** (`PENDIENTE` en Sec 6.1): Existente (patrimonial), Demolición, Ampliación/Nueva Obra.\n' ||
        E'- **Unificación de versión de software** (Revit 2023 vs 2025, Navisworks, AutoCAD).\n' ||
        E'- **Matriz LOIN / TDI completa:** Definir parámetros alfanuméricos obligatorios (TDI A–O) y archivo maestro de parámetros compartidos (`.txt`).\n' ||
        E'- **Matriz LOD por disciplina faltante:** Estructura (cimentación, columnas, vigas, placas, metalmecánica), Arquitectura completa (fachadas, escaleras, cubiertas, exteriores), MEP completo (`RHS`, `HVAC`, `ELE`, `SCI`, `EXT`, `SDA`, `DOM`, `AUD`).\n' ||
        E'- **Cuadro de áreas e índices urbanísticos** (lote, área construida, circulación, ocupación POT Medellín).\n' ||
        E'- **MIDP con fechas reales:** Fechas calendario por hito, formato de intercambio, responsable nombrado y estado de aprobación.\n' ||
        E'- **Tolerancias de modelado y Clash Detection** (ej. tolerancia en cm/mm y matriz de prioridades de interferencia).\n' ||
        E'- **Directorio completo** de todos los roles listados en Sec 3.7.3.\n\n' ||
        E'---\n\n' ||
        E'## 4. Protocolos Faltantes (Comparado con ISO 19650 y Plataforma Review)\n\n' ||
        E'Tomando como referencia los protocolos base de la plataforma (*Ágora Click Clack*) y los requisitos de `BEP_HPK.pdf`:\n\n' ||
        E'1. **Protocolo de Modelado y LOIN (LOD + TDI):** Cómo modelar familias de sistema/cargables/in-situ y cómo inyectar datos alfanuméricos.\n' ||
        E'2. **Protocolo de Coordinación Multidisciplinar y Clash Detection:** Reglas de federación semanal, tolerancias geométricas, matriz de prioridades, flujo de incidencias y minutas de comité.\n' ||
        E'3. **Protocolo de CDE (ISO 19650):** Flujo de estados `01_WIP → 02_SHARED → 03_PUBLISHED → 04_ARCHIVED`, permisos y separación clara entre ACC / BIM 360 / Google Drive.\n' ||
        E'4. **Protocolo de Nomenclatura de Familias, Vistas, Planos y Parámetros Compartidos:** Extender la nomenclatura de archivos (Sec 6.2) a familias `.rfa`, vistas, láminas y código ISO 19650 completo.\n' ||
        E'5. **Protocolo de Control de Calidad (QA/QC):** Checklist auditable pre-entrega (warnings, purgado, coordenadas compartidas, duplicados, verificación LOD/TDI).\n' ||
        E'6. **Protocolo de Intervención y Preservación Patrimonial:** Trazabilidad de elementos existentes, registro fotográfico, intervenciones reversibles y criterios de aceptación (mencionado en Sec 3.7.1 pero sin protocolo operativo).\n' ||
        E'7. **Protocolo de Extracción de Cantidades 5D y Presupuesto:** Reglas de modelado para cuantificación confiable y validación contra la meta de incertidumbre ≤ 5%.\n' ||
        E'8. **Protocolo As-Built y Entrega para Operación y Mantenimiento (AIM):** Requisitos COBie/fichas técnicas/garantías para la entrega a 1 mes post-construcción.\n' ||
        E'9. **Protocolo Legal de Información (ISO 19650):** Anexo contractual citado en Sec 3.2 (*"Protocolo de Información"*) pero ausente en el PDF.\n',
        1,
        true,
        v_project_id
    )
    ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        description = EXCLUDED.description,
        category = EXCLUDED.category,
        url = EXCLUDED.url,
        manual = EXCLUDED.manual,
        published = EXCLUDED.published,
        project_id = EXCLUDED.project_id;

END $$;
