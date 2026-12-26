import handler from './mcp.js';
import { EventEmitter } from 'node:events';
import assert from 'node:assert/strict';
import { PROJECT_DATA_UD_NAMES } from './_lib/mcp_project_data_ud.js';

function createMockReqRes(method, body = null, headers = {}) {
  const req = new EventEmitter();
  req.method = method;
  req.url = '/api/mcp';
  req.headers = { 'content-type': 'application/json', ...headers };
  req.body = body;

  const res = {
    statusCode: 200,
    headers: {},
    data: '',
    setHeader(k, v) { this.headers[k] = v; },
    end(d) {
      if (d) this.data = d;
      this.emitEnd?.();
    }
  };

  const promise = new Promise((resolve) => {
    res.emitEnd = () => resolve(res);
  });

  return { req, res, promise };
}

async function callTool(name, args = {}) {
  const { req, res, promise } = createMockReqRes('POST', {
    jsonrpc: '2.0',
    id: Date.now(),
    method: 'tools/call',
    params: { name, arguments: args }
  });
  handler(req, res);
  const result = await promise;
  const parsed = JSON.parse(result.data);
  return parsed.result;
}

async function runFullSuite() {
  console.log('=== TEST 1: tools/list ===');
  const { req, res, promise } = createMockReqRes('POST', {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/list',
    params: {}
  });
  handler(req, res);
  const listResult = await promise;
  const tools = JSON.parse(listResult.data).result.tools;
  console.log(`Total herramientas expuestas: ${tools.length}`);
  tools.forEach((t, i) => console.log(` ${i + 1}. [${t.name}] - ${t.description.slice(0, 75)}...`));

  console.log('\n=== TEST 2: Cuantificación de Pisos ===');
  const pisos = await callTool('pisos_cuantificacion_consultar', { project_id: 'Torre A', agrupar_por: 'material' });
  console.log(pisos.content[0].text);

  console.log('\n=== TEST 3: Cuantificación de Muros / Mampostería ===');
  const muros = await callTool('muros_cuantificacion_consultar', { project_id: 'Torre A', agrupar_por: 'material' });
  console.log(muros.content[0].text);

  console.log('\n=== TEST 4: Cuantificación de Steel Deck ===');
  const steel = await callTool('steel_deck_cuantificacion_consultar', { project_id: 'Torre A' });
  console.log(steel.content[0].text);

  console.log('\n=== TEST 5: Presupuestador de Materiales ===');
  const pres = await callTool('materiales_presupuestar', {
    items: [
      { material: 'Porcelanato 60x60', cantidad: 150 },
      { material: 'Adoquín de Concreto Rectangular', cantidad: 80 },
      { material: 'Ladrillo Farol 6 Huecos', cantidad: 500 }
    ]
  });
  console.log(pres.content[0].text);

  console.log('\n=== TEST 6: Resumen BEP del Proyecto ===');
  const bep = await callTool('bep_resumen_consultar', { project_id: 'Torre A' });
  console.log(bep.content[0].text);

  console.log('\n=== TEST 7: Diagnóstico Global de la Base de Datos ===');
  const diag = await callTool('database_report_resumen', { project_id: 'Torre A' });
  console.log(diag.content[0].text);

  console.log('\n=== TEST 8: Consulta Directa a Tabla Supabase ===');
  const tabla = await callTool('tabla_supabase_consultar', {
    tabla: 'Materiales',
    select: 'id,Nombre,categoria,precio_COP,precio_por_m2',
    limite: 3
  });
  console.log(tabla.content[0].text);

  console.log('\n=== TEST 9: Verificar todas las herramientas PROJECT_DATA_UD_NAMES en tools/list ===');
  const toolNames = new Set(tools.map((t) => t.name));
  const missingUd = [...PROJECT_DATA_UD_NAMES].filter((n) => !toolNames.has(n));
  assert.equal(missingUd.length, 0, `Faltan herramientas UD en tools/list: ${missingUd.join(', ')}`);
  console.log(`OK: ${PROJECT_DATA_UD_NAMES.size}/${PROJECT_DATA_UD_NAMES.size} herramientas PROJECT_DATA_UD_NAMES presentes.`);

  console.log('\n=== TEST 10: resumen_operativo_consultar ===');
  const resumenOp = await callTool('resumen_operativo_consultar', {
    project_id: 'Torre A',
    incluir_registros: false
  });
  assert.equal(resumenOp.isError, false, `resumen_operativo_consultar devolvió error: ${resumenOp.content[0].text}`);
  const resumenData = JSON.parse(resumenOp.content[0].text);
  assert.equal(resumenData.exito, true);
  assert.ok(resumenData.project_id, 'resumen_operativo_consultar debe devolver project_id');
  assert.equal(typeof resumenData.total_registros, 'number');
  console.log(`OK: project_id=${resumenData.project_id}, total_registros=${resumenData.total_registros}, conteos=${JSON.stringify(resumenData.conteos)}`);

  console.log('\n=== TEST 11: dry_run: true en herramientas UD ===');
  const fakeUuid = '00000000-0000-0000-0000-000000000000';
  const dryRunCases = [
    {
      name: 'bep_software_actualizar',
      args: { id: fakeUuid, version_software: '2026', dry_run: true },
      expectedOp: 'PATCH',
      expectedTable: 'project_software'
    },
    {
      name: 'bep_software_eliminar',
      args: { id: fakeUuid, dry_run: true },
      expectedOp: 'DELETE',
      expectedTable: 'project_software'
    },
    {
      name: 'bep_lod_elemento_eliminar',
      args: { project_id: fakeUuid, discipline: 'Arquitectura', element_name: 'Muro Test', dry_run: true },
      expectedOp: 'DELETE',
      expectedTable: 'project_element_lod_tdi'
    },
    {
      name: 'bep_objetivo_eliminar',
      args: { id: fakeUuid, dry_run: true },
      expectedOp: 'DELETE',
      expectedTable: 'project_objectives'
    },
    {
      name: 'bep_entregable_eliminar',
      args: { id: fakeUuid, dry_run: true },
      expectedOp: 'DELETE',
      expectedTable: 'project_delivery_schedule'
    },
    {
      name: 'tabla_supabase_actualizar',
      args: { tabla: 'project_software', filtro_columna: 'id', filtro_valor: fakeUuid, datos: { version_software: '2026' }, dry_run: true },
      expectedOp: 'PATCH',
      expectedTable: 'project_software'
    },
    {
      name: 'tabla_supabase_eliminar',
      args: { tabla: 'project_software', filtro_columna: 'id', filtro_valor: fakeUuid, dry_run: true },
      expectedOp: 'DELETE',
      expectedTable: 'project_software'
    }
  ];

  for (const tc of dryRunCases) {
    const resDry = await callTool(tc.name, tc.args);
    assert.equal(resDry.isError, false, `${tc.name} (dry_run) falló: ${resDry.content[0].text}`);
    const parsedDry = JSON.parse(resDry.content[0].text);
    assert.equal(parsedDry.exito, true, `${tc.name} dry_run exito !== true`);
    assert.equal(parsedDry.dry_run, true, `${tc.name} dry_run !== true`);
    assert.equal(parsedDry.operacion, tc.expectedOp, `${tc.name} operacion inesperada: ${parsedDry.operacion}`);
    assert.equal(parsedDry.tabla, tc.expectedTable, `${tc.name} tabla inesperada: ${parsedDry.tabla}`);
    assert.ok(parsedDry.endpoint, `${tc.name} debe incluir endpoint`);
    if (tc.expectedOp === 'PATCH') {
      assert.ok(parsedDry.payload && typeof parsedDry.payload === 'object', `${tc.name} PATCH dry_run debe incluir payload`);
    }
    console.log(`OK dry_run: ${tc.name} -> ${parsedDry.operacion} ${parsedDry.endpoint}`);
  }

  console.log('\n=== TEST 12: Guardas negativas tabla_supabase_eliminar ===');
  const guardCases = [
    { label: 'sin filtro_columna', args: { tabla: 'project_software', filtro_valor: fakeUuid } },
    { label: 'sin filtro_valor', args: { tabla: 'project_software', filtro_columna: 'id' } },
    { label: 'filtro_valor vacío', args: { tabla: 'project_software', filtro_columna: 'id', filtro_valor: '   ' } },
    { label: 'filtro_columna vacío', args: { tabla: 'project_software', filtro_columna: '', filtro_valor: fakeUuid } }
  ];
  for (const gc of guardCases) {
    const resGuard = await callTool('tabla_supabase_eliminar', gc.args);
    assert.equal(resGuard.isError, true, `tabla_supabase_eliminar (${gc.label}) debió devolver isError: true`);
    console.log(`OK guard (${gc.label}): isError=true -> ${resGuard.content[0].text}`);
  }

  console.log('\n✅ BATERÍA DE PRUEBAS COMPLETADA EXITOSAMENTE');
}

runFullSuite().catch((err) => {
  console.error('❌ FALLO EN PRUEBAS:', err);
  process.exit(1);
});
