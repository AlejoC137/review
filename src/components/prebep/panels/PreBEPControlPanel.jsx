import React from 'react';
import {
  ChevronUp, ChevronDown, ChevronRight, Book, X, Search, Database, LayoutGrid
} from 'lucide-react';
import { TABLE_METADATA } from '../../../services/databaseReportService';
import { PROJECT_TABS_OPTIONS } from '../utils/preBepHelpers';

import SubproyectosTable from '../tables/SubproyectosTable';
import EquipoTable from '../tables/EquipoTable';
import DirectorioTable from '../tables/DirectorioTable';
import LodMatrixTable from '../tables/LodMatrixTable';
import MaterialesTable from '../tables/MaterialesTable';
import CalendarioTable from '../tables/CalendarioTable';
import SoftwareTable from '../tables/SoftwareTable';
import ObjetivosTable from '../tables/ObjetivosTable';
import UsosBIMTable from '../tables/UsosBIMTable';
import EntregasTable from '../tables/EntregasTable';

export const PreBEPControlPanel = ({
  projectId,
  chapterOrder,
  chapterVisibility,
  handleChapterVisibilityChange,
  handleOrderChange,
  getChapterLabel,
  customSections,
  handleRemoveCustomSection,
  // Protocols
  orderedProtocols,
  showFullProtocols,
  toggleProtocolsDisplay,
  expandedProtocols,
  toggleProtocol,
  expandedSubItems,
  toggleSubItem,
  handleProtocolOrderChange,
  // Custom section importer
  customImportTable,
  setCustomImportTable,
  customImportSelectedIds,
  setCustomImportSelectedIds,
  customImportSearchQuery,
  setCustomImportSearchQuery,
  handleAddCustomSection,
  availableTables,
  dbData,
  // Column config
  activeConfigTab,
  setActiveConfigTab,
  subproyectosVisibleColumns,
  handleSubproyectosColumnToggle,
  equipoVisibleColumns,
  handleEquipoColumnToggle,
  directorioVisibleColumns,
  handleDirectorioColumnToggle,
  softwareVisibleColumns,
  handleSoftwareColumnToggle,
  lodVisibleColumns,
  handleLodColumnToggle,
  lodExpandedDisciplines,
  toggleLodDiscipline,
  materialesVisibleColumns,
  handleMaterialesColumnToggle,
  calendarioVisibleColumns,
  handleCalendarioColumnToggle,
  objetivosVisibleColumns,
  handleObjetivosColumnToggle,
  entregasVisibleColumns,
  handleEntregasColumnToggle,
  // Data props for preview tables
  spaces,
  bepTeam,
  staff,
  contacts,
  software,
  lodTdi,
  specialties,
  materials,
  tasks,
  objectives,
  bimUses,
  deliverables
}) => {
  return (
    <div className="flex-1 overflow-y-auto w-full py-8 px-4 md:px-6 flex flex-col items-center bg-[#fcf9f4]">
      <div className="w-full max-w-5xl space-y-6">

        {/* Gestor de Capítulos */}
        <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2.5 pb-3 mb-2 border-b border-[#1c1c19]/10">
            <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
              <LayoutGrid size={16} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1c1c19] tracking-tight">
                Visibilidad y Orden de Capítulos
              </h2>
              <p className="text-xs text-[#72777f]">
                Activa, desactiva o reordena las secciones del documento impreso.
              </p>
            </div>
          </div>

          <div className="space-y-2 mt-4">
            {chapterOrder.map((key, index) => {
              const isCustom = key.startsWith('custom_');
              const isVisible = !!chapterVisibility[key];
              return (
                <div
                  key={key}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border transition-all ${
                    isVisible
                      ? 'bg-white border-[#1c1c19]/12 shadow-sm'
                      : 'bg-[#f6f3ee]/60 border-[#1c1c19]/8 opacity-65'
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={isVisible}
                      onChange={(e) => handleChapterVisibilityChange(key, e.target.checked)}
                      className="w-4 h-4 accent-[#0f4369] cursor-pointer rounded"
                    />
                    <span className="font-mono text-xs font-semibold text-[#72777f] w-6">
                      {(index + 1).toString().padStart(2, '0')}
                    </span>
                    <span className="font-semibold text-xs text-[#1c1c19] truncate">
                      {getChapterLabel(key)}
                    </span>
                    {isCustom && (
                      <span className="text-[11px] bg-amber-50 text-amber-700 font-semibold px-2 py-0.5 rounded-md border border-amber-200">
                        Importado
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOrderChange(key, index - 1)}
                      disabled={index === 0}
                      className="p-1.5 rounded-md border border-[#1c1c19]/12 bg-[#fcf9f4] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-colors disabled:opacity-30 disabled:hover:bg-[#fcf9f4] disabled:hover:text-[#1c1c19]"
                      title="Subir"
                    >
                      <ChevronUp size={14} />
                    </button>
                    <button
                      onClick={() => handleOrderChange(key, index + 1)}
                      disabled={index === chapterOrder.length - 1}
                      className="p-1.5 rounded-md border border-[#1c1c19]/12 bg-[#fcf9f4] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-colors disabled:opacity-30 disabled:hover:bg-[#fcf9f4] disabled:hover:text-[#1c1c19]"
                      title="Bajar"
                    >
                      <ChevronDown size={14} />
                    </button>
                    {isCustom && (
                      <button
                        onClick={() => handleRemoveCustomSection(key)}
                        className="p-1.5 rounded-md border border-red-200 text-red-500 hover:bg-red-500 hover:text-white transition-colors ml-1.5"
                        title="Eliminar sección personalizada"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gestor y Visualización de Protocolos */}
        <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm">
          <div className="flex flex-wrap justify-between items-center gap-3 pb-3 mb-2 border-b border-[#1c1c19]/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
                <Book size={16} />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#1c1c19] tracking-tight">
                  Visibilidad y Orden de Protocolos
                </h2>
                <p className="text-xs text-[#72777f]">
                  Controla qué protocolos o ítems específicos se muestran desplegados y su orden en el documento.
                </p>
              </div>
            </div>
            <button
              onClick={toggleProtocolsDisplay}
              className="text-xs font-semibold px-3.5 py-2 rounded-lg border border-[#1c1c19]/12 bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-all shadow-sm"
            >
              {showFullProtocols ? 'Colapsar Todo' : 'Expandir Todo'}
            </button>
          </div>

          {chapterVisibility.protocolos && (
            <div className="space-y-2.5 mt-4">
              {orderedProtocols.length === 0 ? (
                <p className="text-xs text-[#72777f] p-4 bg-[#fcf9f4] border border-dashed border-[#1c1c19]/15 rounded-xl text-center">
                  No hay protocolos registrados en este proyecto.
                </p>
              ) : (
                orderedProtocols.map((proto, pIdx) => {
                  const isExpanded = expandedProtocols[proto.id] ?? showFullProtocols;
                  return (
                    <div key={proto.id || pIdx} className="border border-[#1c1c19]/12 rounded-xl bg-[#fcf9f4] p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={isExpanded}
                            onChange={() => toggleProtocol(proto.id)}
                            className="w-4 h-4 accent-[#0f4369] cursor-pointer flex-shrink-0"
                          />
                          <span className="font-mono text-xs font-semibold text-[#72777f]">
                            {(pIdx + 1).toString().padStart(2, '0')}
                          </span>
                          <span className="font-bold text-xs text-[#0f4369] truncate">
                            {proto.codigo || proto.code || `PROT-${pIdx + 1}`}: {proto.nombre || proto.name || proto.titulo}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => handleProtocolOrderChange(proto.id, pIdx - 1)}
                            disabled={pIdx === 0}
                            className="p-1.5 rounded-md border border-[#1c1c19]/12 bg-white text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-colors disabled:opacity-30"
                          >
                            <ChevronUp size={13} />
                          </button>
                          <button
                            onClick={() => handleProtocolOrderChange(proto.id, pIdx + 1)}
                            disabled={pIdx === orderedProtocols.length - 1}
                            className="p-1.5 rounded-md border border-[#1c1c19]/12 bg-white text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-colors disabled:opacity-30"
                          >
                            <ChevronDown size={13} />
                          </button>
                        </div>
                      </div>

                      {proto.children && proto.children.length > 0 && isExpanded && (
                        <div className="pl-6 pt-3 mt-2.5 border-t border-[#1c1c19]/10 space-y-1.5">
                          <div className="text-[11px] font-semibold text-[#72777f]">Sub-secciones / Ítems:</div>
                          {proto.children.map((child, cIdx) => {
                            const isChildExpanded = expandedSubItems[child.id] ?? showFullProtocols;
                            return (
                              <label key={child.id || cIdx} className="flex items-center gap-2 cursor-pointer py-0.5">
                                <input
                                  type="checkbox"
                                  checked={isChildExpanded}
                                  onChange={() => toggleSubItem(child.id)}
                                  className="w-3.5 h-3.5 accent-[#0f4369] flex-shrink-0"
                                />
                                <span className="text-xs text-[#1c1c19] truncate">
                                  {child.codigo || `${cIdx + 1}.`} {child.nombre || child.titulo}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Importador de Secciones Adicionales */}
        <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-[#1c1c19]/10">
            <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
              <Database size={16} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1c1c19] tracking-tight">
                Importador de Secciones Adicionales
              </h2>
              <p className="text-xs text-[#72777f]">
                Busca entradas en tu proyecto para añadirlas como secciones independientes en el documento continuo.
              </p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-4 mb-5">
            <div className="flex-1 space-y-1.5">
              <label className="block text-xs font-semibold text-[#0f4369]">Tabla Origen</label>
              <select
                value={customImportTable}
                onChange={(e) => {
                  setCustomImportTable(e.target.value);
                  setCustomImportSelectedIds([]);
                  setCustomImportSearchQuery('');
                }}
                className="w-full px-3.5 py-2.5 border border-[#1c1c19]/15 rounded-lg text-sm font-medium bg-[#fcf9f4] text-[#1c1c19] focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none"
              >
                <option value="">Seleccione una tabla...</option>
                {availableTables.map(t => (
                  <option key={t.id || t} value={t.id || t}>
                    {TABLE_METADATA[t.id || t]?.displayName || t.name || t.id || t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {customImportTable && (
            <div className="mb-5 border border-[#1c1c19]/12 rounded-xl bg-[#fcf9f4] p-4 space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <label className="text-xs font-semibold text-[#0f4369]">
                  Selecciona los registros a importar
                </label>
                <button
                  onClick={() => handleAddCustomSection(dbData[customImportTable] || [])}
                  disabled={customImportSelectedIds.length === 0}
                  className="py-1.5 px-4 bg-[#0f4369] text-white rounded-lg text-xs font-semibold hover:bg-[#0c3654] transition-colors disabled:opacity-50"
                >
                  Añadir Seleccionados ({customImportSelectedIds.length})
                </button>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" size={14} />
                <input
                  type="text"
                  placeholder="Buscar por nombre o descripción..."
                  value={customImportSearchQuery}
                  onChange={(e) => setCustomImportSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white border border-[#1c1c19]/12 rounded-lg text-xs outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                />
              </div>

              <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                {(Array.isArray(dbData[customImportTable]) ? dbData[customImportTable] : (dbData[customImportTable]?.records || [])).filter(r => {
                  if (!customImportSearchQuery) return true;
                  const label = String(r.name || r.title || r.Nombre || r.tarea || r.descripcion || r.id).toLowerCase();
                  return label.includes(customImportSearchQuery.toLowerCase());
                }).map(r => {
                  const isSelected = customImportSelectedIds.includes(r.id);
                  return (
                    <label
                      key={r.id}
                      className={`flex items-start gap-3 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-[#0f4369]/40 bg-[#0f4369]/5'
                          : 'bg-white border-[#1c1c19]/10 hover:border-[#1c1c19]/25'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setCustomImportSelectedIds(prev => [...prev, r.id]);
                          } else {
                            setCustomImportSelectedIds(prev => prev.filter(id => id !== r.id));
                          }
                        }}
                        className="mt-0.5 w-4 h-4 accent-[#0f4369]"
                      />
                      <div className="flex flex-col flex-1 min-w-0">
                        <span className="text-xs font-semibold text-[#1c1c19] truncate">
                          {r.name || r.title || r.Nombre || r.tarea || r.descripcion || r.id}
                        </span>
                        <span className="text-[11px] text-[#72777f] font-mono truncate">{r.id}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {customSections.length > 0 && (
            <div className="mt-5 border-t border-[#1c1c19]/10 pt-4">
              <h3 className="text-xs font-bold text-[#1c1c19] mb-2.5">Secciones Importadas</h3>
              <ul className="space-y-2">
                {customSections.map(sec => (
                  <li key={sec.id} className="flex items-center justify-between px-3.5 py-2 bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg">
                    <span className="text-xs font-semibold text-[#0f4369] truncate flex-1 pr-4">{sec.title}</span>
                    <span className="text-[11px] text-[#72777f] font-mono px-2 hidden md:block">
                      {TABLE_METADATA[sec.tableId || sec.table]?.displayName || sec.tableId || sec.table}
                    </span>
                    <button
                      onClick={() => handleRemoveCustomSection(sec.id)}
                      className="text-red-500 hover:bg-red-50 p-1 rounded-md flex-shrink-0 transition-colors"
                      title="Eliminar sección"
                    >
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Gestor de Columnas Visibles */}
        <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-[#1c1c19]/10">
            <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
              <LayoutGrid size={16} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1c1c19] tracking-tight">
                Personalización de Columnas por Tabla
              </h2>
              <p className="text-xs text-[#72777f]">
                Selecciona las columnas visibles para optimizar el encuadre en el documento.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-5">
            {[
              { id: 'subproyectos', label: '2. Sub Proyectos', show: chapterVisibility.unidades },
              { id: 'equipo', label: '3. Equipo BIM', show: chapterVisibility.directorio },
              { id: 'directorio', label: '3. Directorio', show: chapterVisibility.directorio },
              { id: 'software', label: '4. Software', show: chapterVisibility.software },
              { id: 'lod_tdi', label: '6. LOD / TDI', show: chapterVisibility.lod_tdi },
              { id: 'materiales', label: '9. Materiales', show: chapterVisibility.materiales },
              { id: 'calendario', label: '11. Calendario', show: chapterVisibility.calendario },
              { id: 'objetivos', label: '13. Objetivos', show: chapterVisibility.objetivos },
              { id: 'cronograma', label: '14. Cronograma', show: chapterVisibility.cronograma_entregas }
            ].filter(t => t.show).map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveConfigTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                  activeConfigTab === tab.id
                    ? 'bg-[#0f4369] text-white border-[#0f4369] shadow-sm'
                    : 'bg-[#f6f3ee] text-[#72777f] border-[#1c1c19]/12 hover:text-[#1c1c19] hover:bg-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-xl p-4">
            {activeConfigTab === 'subproyectos' && chapterVisibility.unidades && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {['codigo', 'nombre', 'descripcion', 'estado'].map(col => (
                    <label key={col} className="flex items-center gap-2 text-[11px] font-medium text-[#1c1c19] cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/12 hover:bg-[#f6f3ee] transition-colors">
                      <input type="checkbox" checked={subproyectosVisibleColumns.includes(col)} onChange={() => handleSubproyectosColumnToggle(col)} className="w-3.5 h-3.5 cursor-pointer accent-[#0f4369]" />
                      {col}
                    </label>
                  ))}
                </div>
                <div className="max-h-96 overflow-y-auto bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm">
                  <SubproyectosTable spaces={spaces} visibleColumns={subproyectosVisibleColumns} />
                </div>
              </div>
            )}

            {activeConfigTab === 'equipo' && chapterVisibility.directorio && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {['rol_bep', 'nombre', 'empresa', 'email', 'telefono'].map(col => (
                    <label key={col} className="flex items-center gap-2 text-[11px] font-medium text-[#1c1c19] cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/12 hover:bg-[#f6f3ee] transition-colors">
                      <input type="checkbox" checked={equipoVisibleColumns.includes(col)} onChange={() => handleEquipoColumnToggle(col)} className="w-3.5 h-3.5 cursor-pointer accent-[#0f4369]" />
                      {col}
                    </label>
                  ))}
                </div>
                <div className="max-h-96 overflow-y-auto bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm">
                  <EquipoTable bepTeam={bepTeam} staff={staff} visibleColumns={equipoVisibleColumns} />
                </div>
              </div>
            )}

            {activeConfigTab === 'directorio' && chapterVisibility.directorio && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {['nombre', 'empresa', 'disciplina', 'email', 'telefono'].map(col => (
                    <label key={col} className="flex items-center gap-2 text-[11px] font-medium text-[#1c1c19] cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/12 hover:bg-[#f6f3ee] transition-colors">
                      <input type="checkbox" checked={directorioVisibleColumns.includes(col)} onChange={() => handleDirectorioColumnToggle(col)} className="w-3.5 h-3.5 cursor-pointer accent-[#0f4369]" />
                      {col}
                    </label>
                  ))}
                </div>
                <div className="max-h-96 overflow-y-auto bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm flex flex-col p-4 gap-4">
                  <div className="font-semibold text-xs text-[#72777f]">Directorio de Personal Interno (Staff)</div>
                  <DirectorioTable dataArray={staff} tableId="directorio_staff" visibleColumns={directorioVisibleColumns} />
                  <div className="font-semibold text-xs text-[#72777f] mt-2">Directorio de Contactos Externos</div>
                  <DirectorioTable dataArray={contacts} tableId="directorio_contactos" visibleColumns={directorioVisibleColumns} />
                </div>
              </div>
            )}

            {activeConfigTab === 'software' && chapterVisibility.software && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {['software', 'version', 'disciplina', 'formato_nativo', 'formato_intercambio'].map(col => (
                    <label key={col} className="flex items-center gap-2 text-[11px] font-medium text-[#1c1c19] cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/12 hover:bg-[#f6f3ee] transition-colors">
                      <input type="checkbox" checked={softwareVisibleColumns.includes(col)} onChange={() => handleSoftwareColumnToggle(col)} className="w-3.5 h-3.5 cursor-pointer accent-[#0f4369]" />
                      {col}
                    </label>
                  ))}
                </div>
                <div className="max-h-96 overflow-y-auto bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm">
                  <SoftwareTable software={software} visibleColumns={softwareVisibleColumns} />
                </div>
              </div>
            )}

            {activeConfigTab === 'lod_tdi' && chapterVisibility.lod_tdi && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {['disciplina', 'elemento', 'tdi', 'lod', 'formato', 'fase_conceptual', 'fase_anteproyecto', 'fase_detallado', 'fase_documentacion', 'notas'].map(col => (
                    <label key={col} className="flex items-center gap-2 text-[11px] font-medium text-[#1c1c19] cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/12 hover:bg-[#f6f3ee] transition-colors">
                      <input type="checkbox" checked={lodVisibleColumns.includes(col)} onChange={() => handleLodColumnToggle(col)} className="w-3.5 h-3.5 cursor-pointer accent-[#0f4369]" />
                      {col}
                    </label>
                  ))}
                </div>
                <div className="max-h-96 overflow-y-auto bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm">
                  <LodMatrixTable
                    lodTdi={lodTdi}
                    specialties={specialties}
                    visibleColumns={lodVisibleColumns}
                    lodExpandedDisciplines={lodExpandedDisciplines}
                    toggleLodDiscipline={toggleLodDiscipline}
                  />
                </div>
              </div>
            )}

            {activeConfigTab === 'materiales' && chapterVisibility.materiales && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {['codigo', 'nombre', 'categoria', 'marca', 'modelo', 'unidad', 'descripcion'].map(col => (
                    <label key={col} className="flex items-center gap-2 text-[11px] font-medium text-[#1c1c19] cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/12 hover:bg-[#f6f3ee] transition-colors">
                      <input type="checkbox" checked={materialesVisibleColumns.includes(col)} onChange={() => handleMaterialesColumnToggle(col)} className="w-3.5 h-3.5 cursor-pointer accent-[#0f4369]" />
                      {col}
                    </label>
                  ))}
                </div>
                <div className="max-h-96 overflow-y-auto bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm">
                  <MaterialesTable materials={materials} visibleColumns={materialesVisibleColumns} />
                </div>
              </div>
            )}

            {activeConfigTab === 'calendario' && chapterVisibility.calendario && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {['mes', 'fase', 'actividades_principales', 'hitos'].map(col => (
                    <label key={col} className="flex items-center gap-2 text-[11px] font-medium text-[#1c1c19] cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/12 hover:bg-[#f6f3ee] transition-colors">
                      <input type="checkbox" checked={calendarioVisibleColumns.includes(col)} onChange={() => handleCalendarioColumnToggle(col)} className="w-3.5 h-3.5 cursor-pointer accent-[#0f4369]" />
                      {col}
                    </label>
                  ))}
                </div>
                <div className="max-h-96 overflow-y-auto bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm">
                  <CalendarioTable tasks={tasks} visibleColumns={calendarioVisibleColumns} />
                </div>
              </div>
            )}

            {activeConfigTab === 'objetivos' && chapterVisibility.objetivos && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {['codigo', 'prioridad', 'objetivo_cliente', 'objetivo_proyecto', 'usos_bim_asociados'].map(col => (
                    <label key={col} className="flex items-center gap-2 text-[11px] font-medium text-[#1c1c19] cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/12 hover:bg-[#f6f3ee] transition-colors">
                      <input type="checkbox" checked={objetivosVisibleColumns.includes(col)} onChange={() => handleObjetivosColumnToggle(col)} className="w-3.5 h-3.5 cursor-pointer accent-[#0f4369]" />
                      {col}
                    </label>
                  ))}
                </div>
                <div className="max-h-96 overflow-y-auto bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm flex flex-col p-4 gap-4">
                  <div className="font-semibold text-xs text-[#72777f]">Objetivos del Proyecto</div>
                  <ObjetivosTable objectives={objectives} bimUses={bimUses} visibleColumns={objetivosVisibleColumns} />
                  <div className="font-semibold text-xs text-[#72777f] mt-2">Usos BIM</div>
                  <UsosBIMTable bimUses={bimUses} />
                </div>
              </div>
            )}

            {activeConfigTab === 'cronograma' && chapterVisibility.cronograma_entregas && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  {['codigo', 'fase', 'fecha_entrega', 'entregables_modelo', 'entregables_documentos', 'responsable'].map(col => (
                    <label key={col} className="flex items-center gap-2 text-[11px] font-medium text-[#1c1c19] cursor-pointer bg-white px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/12 hover:bg-[#f6f3ee] transition-colors">
                      <input type="checkbox" checked={entregasVisibleColumns.includes(col)} onChange={() => handleEntregasColumnToggle(col)} className="w-3.5 h-3.5 cursor-pointer accent-[#0f4369]" />
                      {col}
                    </label>
                  ))}
                </div>
                <div className="max-h-96 overflow-y-auto bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm">
                  <EntregasTable deliverables={deliverables} visibleColumns={entregasVisibleColumns} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Enlaces de Edición de Tablas */}
        <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2.5 pb-3 mb-4 border-b border-[#1c1c19]/10">
            <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
              <Database size={16} />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1c1c19] tracking-tight">
                Edición de Tablas
              </h2>
              <p className="text-xs text-[#72777f]">
                Accede directamente a los formularios para editar la información de cada sección.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {PROJECT_TABS_OPTIONS.filter(opt => opt.value && opt.value !== '').map((opt, i) => {
              const href = opt.value.startsWith('?') ? `/projects/${projectId}${opt.value}` : opt.value;
              return (
                <a
                  key={i}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 border border-[#1c1c19]/12 rounded-xl bg-[#fcf9f4] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-all flex items-center justify-between gap-2 group shadow-sm"
                >
                  <span className="text-xs font-semibold">{opt.label}</span>
                  <ChevronRight size={15} className="text-[#72777f] group-hover:text-white transition-colors shrink-0" />
                </a>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};
export default PreBEPControlPanel;
