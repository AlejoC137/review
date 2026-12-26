import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { pluginDataService } from '../services/pluginDataService';
import { supabase } from '../services/supabaseClient';
import {
  Database, RefreshCw, Trash2, Eye, MapPin, Layers,
  Box, Mail, FileText, Search, AlertCircle, CheckCircle,
  Code, PaintBucket, FolderGit2, Link2, ExternalLink,
  CheckCircle2, Building, Sparkles, X
} from 'lucide-react';
import MaterialSyncEditor from '../components/MaterialSyncEditor';

export default function FromPlugInView() {
  const navigate = useNavigate();
  const [exportsList, setExportsList] = useState([]);
  const [projectsList, setProjectsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [activeTab, setActiveTab] = useState('summary'); // 'summary', 'levels', 'rooms', 'categories', 'elements', 'materials', 'json'
  const [errorMsg, setErrorMsg] = useState(null);

  // Estado para el modal de asignación y adopción
  const [assignModalItem, setAssignModalItem] = useState(null);
  const [targetProjectId, setTargetProjectId] = useState('');
  const [syncOptions, setSyncOptions] = useState({
    syncGeneralInfo: true,
    syncLevels: true,
    syncRooms: true,
    syncMaterials: true
  });
  const [isAdopting, setIsAdopting] = useState(false);
  const [adoptionResult, setAdoptionResult] = useState(null);

  const fetchExports = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await pluginDataService.getAllPluginExports();
      setExportsList(data);
    } catch (err) {
      setErrorMsg(err.message || 'Error al conectar con Supabase. Verifica si ejecutaste el script SQL supabase_plugin_project_data.sql');
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('id, name, description')
        .order('name', { ascending: true });
      if (error) throw error;
      setProjectsList(data || []);
    } catch (err) {
      console.warn('Error al cargar lista de proyectos:', err);
    }
  };

  useEffect(() => {
    fetchExports();
    fetchProjects();
  }, []);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('¿Deseas eliminar este registro de prueba?')) return;
    try {
      await pluginDataService.deleteExport(id);
      setExportsList(prev => prev.filter(item => item.id !== id));
      if (selectedItem?.id === id) setSelectedItem(null);
    } catch (err) {
      alert('Error al eliminar: ' + err.message);
    }
  };

  // Obtiene el proyecto asignado a un item
  const getAssignedProject = (item) => {
    const assignedId = item.project_id || item.project_info?.review_project_id;
    if (!assignedId) return null;
    const found = projectsList.find(p => p.id === assignedId);
    if (found) return found;
    return {
      id: assignedId,
      name: item.project_info?.review_project_name || 'Proyecto vinculado'
    };
  };

  // Abrir modal de asignación / adopción
  const handleOpenAssignModal = (item, e) => {
    if (e) e.stopPropagation();
    setAssignModalItem(item);
    setAdoptionResult(null);

    // Sugerir proyecto: si ya tiene uno asignado, o por coincidencia de nombre
    const assignedId = item.project_id || item.project_info?.review_project_id;
    if (assignedId) {
      setTargetProjectId(assignedId);
    } else {
      const revitName = (item.project_name || '').toLowerCase().trim();
      const matched = projectsList.find(p => {
        const pName = (p.name || '').toLowerCase().trim();
        return revitName && (pName.includes(revitName) || revitName.includes(pName));
      });
      setTargetProjectId(matched ? matched.id : (projectsList[0]?.id || ''));
    }
  };

  // Desasignar proyecto
  const handleUnassign = async (item, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm('¿Desvincular esta exportación del proyecto asignado?')) return;

    try {
      await pluginDataService.unassignProjectFromExport(item.id);

      // Actualizar estado local
      const updatedItem = {
        ...item,
        project_id: null,
        project_info: {
          ...(item.project_info || {}),
          review_project_id: null,
          review_project_name: null
        }
      };
      setExportsList(prev => prev.map(exp => exp.id === item.id ? updatedItem : exp));
      if (selectedItem?.id === item.id) setSelectedItem(updatedItem);
      alert('Se ha desvinculado la recepción del proyecto.');
    } catch (err) {
      alert('Error al desvincular: ' + err.message);
    }
  };

  // Ejecutar adopción de datos en el proyecto
  const handleConfirmAdoption = async () => {
    if (!targetProjectId || !assignModalItem) return;
    setIsAdopting(true);
    setAdoptionResult(null);

    const targetProject = projectsList.find(p => p.id === targetProjectId);
    const targetName = targetProject?.name || 'Proyecto';

    try {
      const result = await pluginDataService.adoptExportIntoProject(
        assignModalItem,
        targetProjectId,
        {
          ...syncOptions,
          targetProjectName: targetName
        }
      );

      setAdoptionResult({
        ...result,
        projectName: targetName,
        projectId: targetProjectId
      });

      // Actualizar lista local de exportaciones
      const updatedItem = {
        ...assignModalItem,
        project_id: targetProjectId,
        project_info: {
          ...(assignModalItem.project_info || {}),
          review_project_id: targetProjectId,
          review_project_name: targetName
        }
      };
      setExportsList(prev => prev.map(exp => exp.id === assignModalItem.id ? updatedItem : exp));
      if (selectedItem?.id === assignModalItem.id) setSelectedItem(updatedItem);
    } catch (err) {
      console.error('Error durante la adopción:', err);
      alert('Error al adoptar los datos: ' + err.message);
    } finally {
      setIsAdopting(false);
    }
  };

  const filteredItems = exportsList.filter(item => {
    const query = searchTerm.toLowerCase();
    const assigned = getAssignedProject(item);
    return (
      (item.user_email && item.user_email.toLowerCase().includes(query)) ||
      (item.project_name && item.project_name.toLowerCase().includes(query)) ||
      (item.project_number && item.project_number.toLowerCase().includes(query)) ||
      (item.project_address && item.project_address.toLowerCase().includes(query)) ||
      (assigned && assigned.name.toLowerCase().includes(query))
    );
  });

  const assignedCount = exportsList.filter(item => getAssignedProject(item)).length;

  return (
    <div className="min-h-full bg-[#fcf9f4] text-[#1c1c19] p-5 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Card */}
        <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-2.5 bg-[#0f4369] text-white rounded-xl shadow-sm shrink-0">
              <Database size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl md:text-2xl font-bold tracking-tight text-[#1c1c19]">
                  Recepciones Revit
                </h1>
                <span className="text-[11px] font-semibold bg-[#0f4369]/8 text-[#0f4369] px-2.5 py-0.5 rounded-md">
                  Monitor Plugin
                </span>
              </div>
              <p className="text-xs text-[#72777f] mt-1">
                Registro de proyectos y metadata recibida desde el plugin de Revit. Asigna cada recepción a un proyecto para adoptar su información.
              </p>
            </div>
          </div>

          <button
            onClick={() => { fetchExports(); fetchProjects(); }}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#f6f3ee] hover:bg-[#ece8e1] text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 shrink-0"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin text-[#0f4369]' : 'text-[#0f4369]'} />
            {loading ? 'Cargando...' : 'Actualizar tabla'}
          </button>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl flex items-start gap-3 text-xs shadow-sm">
            <AlertCircle size={18} className="shrink-0 text-red-600 mt-0.5" />
            <div>
              <span className="font-semibold">Aviso de base de datos:</span> {errorMsg}
            </div>
          </div>
        )}

        {/* Filter and Stats Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-6 relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#72777f]" />
            <input
              type="text"
              placeholder="Buscar por correo, proyecto Revit, proyecto Review o dirección..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#1c1c19]/12 rounded-xl text-xs text-[#1c1c19] placeholder:text-[#72777f] shadow-sm focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
            />
          </div>
          <div className="md:col-span-2 px-4 py-2.5 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm flex items-center justify-between text-xs">
            <span className="text-[#72777f] font-medium">Recepciones</span>
            <span className="font-bold text-[#0f4369] text-sm">{exportsList.length}</span>
          </div>
          <div className="md:col-span-2 px-4 py-2.5 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm flex items-center justify-between text-xs">
            <span className="text-[#72777f] font-medium">Vinculadas</span>
            <span className="font-bold text-emerald-700 text-sm">{assignedCount}</span>
          </div>
          <div className="md:col-span-2 px-4 py-2.5 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm flex items-center justify-between text-xs">
            <span className="text-[#72777f] font-medium">Proyectos</span>
            <span className="font-bold text-[#1c1c19] text-sm">{projectsList.length}</span>
          </div>
        </div>

        {/* Table Card */}
        <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-14 text-center text-xs text-[#72777f]">
              <RefreshCw size={22} className="animate-spin mx-auto mb-3 text-[#0f4369]" />
              <p className="font-medium text-[#1c1c19]">Consultando registros en Supabase...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-14 text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-[#f6f3ee] flex items-center justify-center mx-auto mb-3 text-[#72777f]">
                <Box size={24} />
              </div>
              <p className="text-sm font-semibold text-[#1c1c19]">No hay registros enviados desde el plugin aún</p>
              <p className="text-xs text-[#72777f] max-w-md mx-auto">
                Abre Revit, presiona el botón &quot;Conectar con Supabase&quot;, ingresa tu correo y haz clic en Conectar y Guardar.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#f6f3ee] text-[#72777f] text-[11px] font-semibold uppercase tracking-wide border-b border-[#1c1c19]/12">
                    <th className="px-4 py-3">Proyecto Revit</th>
                    <th className="px-4 py-3">Proyecto Review</th>
                    <th className="px-4 py-3">Usuario</th>
                    <th className="px-4 py-3">Dirección</th>
                    <th className="px-4 py-3">Niveles</th>
                    <th className="px-4 py-3">Contenido</th>
                    <th className="px-4 py-3">Exportación</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1c1c19]/8">
                  {filteredItems.map((item) => {
                    const levelCount = Array.isArray(item.levels) ? item.levels.length : 0;
                    const materialsCount = Array.isArray(item.materials) ? item.materials.length : 0;
                    const roomsCount = Array.isArray(item.rooms) ? item.rooms.length : (item.project_info?.rooms?.length || 0);
                    const assignedProject = getAssignedProject(item);
                    const isSelected = selectedItem?.id === item.id;

                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedItem(item)}
                        className={`hover:bg-[#fcf9f4] cursor-pointer transition-colors ${isSelected ? 'bg-[#0f4369]/[0.05]' : ''}`}
                      >
                        {/* Proyecto Revit */}
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#1c1c19] text-xs">{item.project_name || 'Sin nombre'}</div>
                          <div className="text-[11px] text-[#72777f] font-mono mt-0.5">#{item.project_number || 'N/A'}</div>
                        </td>

                        {/* Proyecto Asignado en Review */}
                        <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                          {assignedProject ? (
                            <div className="flex flex-col gap-1.5 items-start">
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0f4369] text-white rounded-md text-[11px] font-semibold max-w-[200px]">
                                <FolderGit2 size={12} className="shrink-0 text-sky-200" />
                                <span className="truncate">{assignedProject.name}</span>
                              </div>
                              <div className="flex items-center gap-2 text-[11px]">
                                <button
                                  onClick={() => navigate(`/project/${assignedProject.id}?tab=datos`)}
                                  className="text-[#0f4369] hover:underline inline-flex items-center gap-0.5 font-semibold"
                                  title="Abrir en Review"
                                >
                                  Abrir <ExternalLink size={10} />
                                </button>
                                <span className="text-[#1c1c19]/20">·</span>
                                <button
                                  onClick={(e) => handleOpenAssignModal(item, e)}
                                  className="text-[#0f4369]/80 hover:text-[#0f4369] hover:underline font-medium"
                                  title="Re-sincronizar datos de Revit en el proyecto"
                                >
                                  Re-adoptar
                                </button>
                                <span className="text-[#1c1c19]/20">·</span>
                                <button
                                  onClick={(e) => handleUnassign(item, e)}
                                  className="text-red-600 hover:underline font-medium"
                                  title="Desvincular"
                                >
                                  Quitar
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col gap-1.5 items-start">
                              <span className="inline-flex items-center px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200/80 rounded-md text-[11px] font-semibold">
                                Sin asignar
                              </span>
                              <button
                                onClick={(e) => handleOpenAssignModal(item, e)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1c1c19] hover:bg-[#0f4369] text-white rounded-md text-[11px] font-semibold transition-colors"
                              >
                                <Link2 size={11} /> Asignar
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Usuario (Correo) */}
                        <td className="px-4 py-3.5 text-[#0f4369]">
                          <div className="flex items-center gap-1.5">
                            <Mail size={13} className="shrink-0 text-[#72777f]" />
                            <span className="truncate max-w-[160px]" title={item.user_email}>{item.user_email || 'Sin correo'}</span>
                          </div>
                        </td>

                        {/* Dirección Revit */}
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5 text-[#1c1c19]">
                            <MapPin size={13} className="shrink-0 text-rose-500" />
                            <span className="truncate max-w-[160px]" title={item.project_address}>
                              {item.project_address || 'No especificada'}
                            </span>
                          </div>
                        </td>

                        {/* Niveles */}
                        <td className="px-4 py-3.5">
                          <span className="bg-[#f6f3ee] border border-[#1c1c19]/12 text-[#1c1c19] px-2 py-0.5 rounded-md text-[11px] font-semibold">
                            {levelCount} niveles
                          </span>
                        </td>

                        {/* Materiales y Habitaciones */}
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col gap-1">
                            <span className="bg-sky-50 text-[#0f4369] border border-sky-200/70 px-2 py-0.5 rounded-md text-[11px] font-semibold inline-block w-fit">
                              {materialsCount} materiales
                            </span>
                            {roomsCount > 0 && (
                              <span className="bg-emerald-50 text-emerald-800 border border-emerald-200/70 px-2 py-0.5 rounded-md text-[11px] font-semibold inline-block w-fit">
                                {roomsCount} habitaciones
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Fecha */}
                        <td className="px-4 py-3.5 text-[#72777f] text-[11px] whitespace-nowrap">
                          {new Date(item.created_at || item.exported_at).toLocaleString()}
                        </td>

                        {/* Acciones */}
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5" onClick={e => e.stopPropagation()}>
                            <button
                              onClick={(e) => handleOpenAssignModal(item, e)}
                              className="p-1.5 bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white border border-[#1c1c19]/12 transition-colors rounded-lg"
                              title="Asignar y adoptar datos en proyecto"
                            >
                              <Link2 size={14} />
                            </button>
                            <button
                              onClick={() => setSelectedItem(item)}
                              className="p-1.5 bg-[#0f4369] text-white hover:bg-[#0c3554] transition-colors rounded-lg"
                              title="Ver detalle"
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              onClick={(e) => handleDelete(item.id, e)}
                              className="p-1.5 bg-white text-[#72777f] hover:text-red-600 hover:bg-red-50 border border-[#1c1c19]/12 hover:border-red-200 transition-colors rounded-lg"
                              title="Eliminar"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* MODAL DE ASIGNACIÓN Y ADOPCIÓN DE DATOS */}
      {assignModalItem && (
        <div className="fixed inset-0 z-50 bg-[#1c1c19]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-xl w-full max-w-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="bg-[#0f4369] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white/10">
                  <FolderGit2 size={18} className="text-sky-200" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">Asignar recepción a proyecto</h3>
                  <p className="text-[11px] text-white/80">
                    Revit: <strong className="text-white">{assignModalItem.project_name || 'Sin nombre'}</strong> (#{assignModalItem.project_number || 'N/A'})
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setAssignModalItem(null); setAdoptionResult(null); }}
                className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/15 transition-colors"
                title="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 text-xs bg-[#fcf9f4]">
              {adoptionResult ? (
                /* REPORTE DE RESULTADO EXITOSO */
                <div className="space-y-4">
                  <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl space-y-1.5">
                    <div className="flex items-center gap-2 font-semibold text-sm text-emerald-800">
                      <CheckCircle2 size={18} className="text-emerald-600" />
                      Información adoptada exitosamente
                    </div>
                    <p className="text-xs text-emerald-900/90">
                      El proyecto <strong className="font-semibold">{adoptionResult.projectName}</strong> ha incorporado la información exportada desde Revit.
                    </p>
                  </div>

                  {/* Detalle de lo adoptado */}
                  <div className="p-4 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm space-y-3">
                    <h4 className="font-semibold text-[#0f4369] border-b border-[#1c1c19]/10 pb-2">Resumen de sincronización</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="flex items-center gap-2">
                        <CheckCircle size={14} className={adoptionResult.generalInfoUpdated ? 'text-emerald-600' : 'text-[#72777f]/50'} />
                        <span>Info general PEB: <strong>{adoptionResult.generalInfoUpdated ? 'Actualizada' : 'Sin cambios'}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle size={14} className={adoptionResult.levelsAdded > 0 || adoptionResult.levelsUpdated > 0 ? 'text-emerald-600' : 'text-[#72777f]/50'} />
                        <span>Niveles: <strong>+{adoptionResult.levelsAdded} nuevos / {adoptionResult.levelsUpdated} act.</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle size={14} className={adoptionResult.roomsAdded > 0 ? 'text-emerald-600' : 'text-[#72777f]/50'} />
                        <span>Habitaciones/áreas: <strong>+{adoptionResult.roomsAdded} registradas</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle size={14} className={adoptionResult.materialsAdded > 0 ? 'text-emerald-600' : 'text-[#72777f]/50'} />
                        <span>Materiales: <strong>+{adoptionResult.materialsAdded} agregados</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      onClick={() => { setAssignModalItem(null); setAdoptionResult(null); }}
                      className="px-4 py-2 border border-[#1c1c19]/15 bg-white hover:bg-[#f6f3ee] rounded-lg font-semibold text-xs transition-colors"
                    >
                      Cerrar ventana
                    </button>
                    <button
                      onClick={() => navigate(`/project/${adoptionResult.projectId}?tab=datos`)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0f4369] hover:bg-[#0c3554] text-white font-semibold rounded-lg shadow-sm transition-colors"
                    >
                      Ir al proyecto <ExternalLink size={14} />
                    </button>
                  </div>
                </div>
              ) : (
                /* FORMULARIO DE SELECCIÓN Y ADOPCIÓN */
                <div className="space-y-5">
                  {/* Selector de Proyecto */}
                  <div className="space-y-1.5">
                    <label className="font-semibold text-[#1c1c19] block text-xs">
                      1. Selecciona el proyecto destino
                    </label>
                    <select
                      value={targetProjectId}
                      onChange={(e) => setTargetProjectId(e.target.value)}
                      className="w-full p-2.5 bg-white border border-[#1c1c19]/12 rounded-lg font-medium text-xs text-[#1c1c19] shadow-sm focus:ring-2 focus:ring-[#0f4369]/15 focus:border-[#0f4369] focus:outline-none"
                    >
                      <option value="">-- Seleccionar proyecto --</option>
                      {projectsList.map((proj) => (
                        <option key={proj.id} value={proj.id}>
                          {proj.name} {proj.description ? `(${proj.description.slice(0, 40)}...)` : ''}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-[#72777f]">
                      Esta recepción quedará vinculada permanentemente a este proyecto en Supabase.
                    </p>
                  </div>

                  {/* Resumen de Datos que Revit enviará al Proyecto */}
                  <div className="p-4 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm space-y-2.5">
                    <h4 className="font-semibold text-[#0f4369] flex items-center gap-1.5">
                      <Sparkles size={14} className="text-amber-500" />
                      Datos disponibles en esta recepción
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#1c1c19]">
                      <div className="text-[#72777f]">Proyecto Revit: <strong className="text-[#1c1c19]">{assignModalItem.project_name || 'N/A'}</strong></div>
                      <div className="text-[#72777f]">Código: <strong className="text-[#1c1c19] font-mono">{assignModalItem.project_number || 'N/A'}</strong></div>
                      <div className="text-[#72777f]">Niveles: <strong className="text-[#1c1c19]">{assignModalItem.levels?.length || 0} niveles</strong></div>
                      <div className="text-[#72777f]">Materiales: <strong className="text-[#1c1c19]">{assignModalItem.materials?.length || 0} materiales</strong></div>
                      <div className="sm:col-span-2 text-[#72777f]">Dirección: <strong className="text-[#1c1c19]">{assignModalItem.project_address || 'No indicada'}</strong></div>
                      {assignModalItem.project_info?.rooms?.length > 0 && (
                        <div className="sm:col-span-2 text-[#72777f]">Habitaciones: <strong className="text-[#1c1c19]">{assignModalItem.project_info.rooms.length} recintos con área m²</strong></div>
                      )}
                    </div>
                  </div>

                  {/* Checkboxes de Adopción */}
                  <div className="space-y-2">
                    <label className="font-semibold text-[#1c1c19] block text-xs">
                      2. Elige qué componentes adoptar
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label className="flex items-start gap-2.5 p-3 bg-white border border-[#1c1c19]/12 rounded-xl cursor-pointer hover:border-[#0f4369]/40 hover:bg-[#f6f3ee]/50 transition-colors">
                        <input
                          type="checkbox"
                          checked={syncOptions.syncGeneralInfo}
                          onChange={(e) => setSyncOptions(prev => ({ ...prev, syncGeneralInfo: e.target.checked }))}
                          className="w-4 h-4 mt-0.5 rounded accent-[#0f4369]"
                        />
                        <div>
                          <div className="font-semibold text-[#1c1c19]">Info general PEB</div>
                          <div className="text-[11px] text-[#72777f]">Cliente, código, ubicación, áreas estimadas</div>
                        </div>
                      </label>

                      <label className="flex items-start gap-2.5 p-3 bg-white border border-[#1c1c19]/12 rounded-xl cursor-pointer hover:border-[#0f4369]/40 hover:bg-[#f6f3ee]/50 transition-colors">
                        <input
                          type="checkbox"
                          checked={syncOptions.syncLevels}
                          onChange={(e) => setSyncOptions(prev => ({ ...prev, syncLevels: e.target.checked }))}
                          className="w-4 h-4 mt-0.5 rounded accent-[#0f4369]"
                        />
                        <div>
                          <div className="font-semibold text-[#1c1c19]">Niveles ({assignModalItem.levels?.length || 0})</div>
                          <div className="text-[11px] text-[#72777f]">Pisos y elevaciones a project_levels</div>
                        </div>
                      </label>

                      <label className="flex items-start gap-2.5 p-3 bg-white border border-[#1c1c19]/12 rounded-xl cursor-pointer hover:border-[#0f4369]/40 hover:bg-[#f6f3ee]/50 transition-colors">
                        <input
                          type="checkbox"
                          checked={syncOptions.syncRooms}
                          onChange={(e) => setSyncOptions(prev => ({ ...prev, syncRooms: e.target.checked }))}
                          className="w-4 h-4 mt-0.5 rounded accent-[#0f4369]"
                        />
                        <div>
                          <div className="font-semibold text-[#1c1c19]">Habitaciones y áreas</div>
                          <div className="text-[11px] text-[#72777f]">Recintos y m² por nivel</div>
                        </div>
                      </label>

                      <label className="flex items-start gap-2.5 p-3 bg-white border border-[#1c1c19]/12 rounded-xl cursor-pointer hover:border-[#0f4369]/40 hover:bg-[#f6f3ee]/50 transition-colors">
                        <input
                          type="checkbox"
                          checked={syncOptions.syncMaterials}
                          onChange={(e) => setSyncOptions(prev => ({ ...prev, syncMaterials: e.target.checked }))}
                          className="w-4 h-4 mt-0.5 rounded accent-[#0f4369]"
                        />
                        <div>
                          <div className="font-semibold text-[#1c1c19]">Materiales ({assignModalItem.materials?.length || 0})</div>
                          <div className="text-[11px] text-[#72777f]">Catálogo al módulo Materiales</div>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Botones de acción */}
                  <div className="flex items-center justify-between pt-3 border-t border-[#1c1c19]/10">
                    <button
                      onClick={() => setAssignModalItem(null)}
                      disabled={isAdopting}
                      className="px-4 py-2 border border-[#1c1c19]/15 bg-white hover:bg-[#f6f3ee] rounded-lg font-semibold text-xs transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleConfirmAdoption}
                      disabled={!targetProjectId || isAdopting}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0f4369] hover:bg-[#0c3554] text-white font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
                    >
                      {isAdopting ? (
                        <>
                          <RefreshCw size={14} className="animate-spin" />
                          Adoptando datos...
                        </>
                      ) : (
                        <>
                          <Link2 size={14} />
                          Confirmar y adoptar
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-[#1c1c19]/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="bg-[#0f4369] text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white/10">
                  <Database size={18} />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">Detalle de recepción Revit</h3>
                  <p className="text-[11px] text-white/75 font-mono">ID: {selectedItem.id}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/15 transition-colors"
                title="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            {/* Assignment Bar in Detail Modal */}
            <div className="px-6 py-3 bg-[#f6f3ee] border-b border-[#1c1c19]/12 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-medium text-[#72777f]">Proyecto Review asignado:</span>
                {getAssignedProject(selectedItem) ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#0f4369] text-white rounded-md text-[11px] font-semibold">
                    <FolderGit2 size={12} className="text-sky-200" />
                    {getAssignedProject(selectedItem).name}
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-md text-[11px] font-semibold">
                    Sin asignar
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {getAssignedProject(selectedItem) && (
                  <button
                    onClick={() => navigate(`/project/${getAssignedProject(selectedItem).id}?tab=datos`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#1c1c19] text-xs font-semibold border border-[#1c1c19]/15 rounded-lg hover:bg-[#ece8e1] transition-colors"
                  >
                    Abrir proyecto <ExternalLink size={12} />
                  </button>
                )}
                <button
                  onClick={(e) => handleOpenAssignModal(selectedItem, e)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0f4369] text-white text-xs font-semibold rounded-lg hover:bg-[#0c3554] shadow-sm transition-colors"
                >
                  <Link2 size={12} />
                  {getAssignedProject(selectedItem) ? 'Re-sincronizar / cambiar' : 'Asignar a proyecto'}
                </button>
              </div>
            </div>

            {/* Underline Tabs */}
            <div className="flex px-4 border-b border-[#1c1c19]/12 bg-white text-xs overflow-x-auto gap-1 shrink-0">
              {[
                { id: 'summary', label: 'Info general', icon: FileText },
                { id: 'levels', label: `Niveles (${selectedItem.levels ? selectedItem.levels.length : 0})`, icon: Layers },
                { id: 'rooms', label: `Habitaciones (${selectedItem.rooms?.length || selectedItem.project_info?.rooms?.length || 0})`, icon: Building },
                { id: 'categories', label: 'Categorías', icon: Box },
                { id: 'elements', label: `Elementos (${selectedItem.elements_by_id ? Object.keys(selectedItem.elements_by_id).length : 0})`, icon: Database },
                { id: 'materials', label: `Materiales (${selectedItem.materials ? selectedItem.materials.length : 0})`, icon: PaintBucket },
                { id: 'json', label: 'JSON crudo', icon: Code },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-3 font-semibold flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap ${
                      active
                        ? 'border-[#0f4369] text-[#0f4369]'
                        : 'border-transparent text-[#72777f] hover:text-[#1c1c19]'
                    }`}
                  >
                    <Icon size={14} /> {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto flex-1 space-y-4 text-xs bg-[#fcf9f4]">
              {activeTab === 'summary' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm space-y-2.5">
                    <h4 className="font-semibold text-[#0f4369] border-b border-[#1c1c19]/10 pb-2">Datos del usuario y proyecto</h4>
                    <p><span className="text-[#72777f]">Correo enviado:</span> <strong className="text-[#1c1c19]">{selectedItem.user_email}</strong></p>
                    <p><span className="text-[#72777f]">Nombre proyecto Revit:</span> <strong>{selectedItem.project_name || 'N/A'}</strong></p>
                    <p><span className="text-[#72777f]">Número proyecto:</span> <strong className="font-mono">{selectedItem.project_number || 'N/A'}</strong></p>
                    <p><span className="text-[#72777f]">Dirección registrada:</span> <strong>{selectedItem.project_address || 'N/A'}</strong></p>
                    <p><span className="text-[#72777f]">Fecha de exportación:</span> <strong>{new Date(selectedItem.created_at).toLocaleString()}</strong></p>
                  </div>

                  <div className="p-5 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm space-y-2.5">
                    <h4 className="font-semibold text-[#0f4369] border-b border-[#1c1c19]/10 pb-2 flex items-center gap-1.5">
                      <MapPin size={14} className="text-rose-500" /> Geolocalización (SiteLocation)
                    </h4>
                    {selectedItem.site_location ? (
                      <>
                        <p><span className="text-[#72777f]">Latitud:</span> <strong className="font-mono">{selectedItem.site_location.latitude?.toFixed(6) ?? 'N/A'}°</strong></p>
                        <p><span className="text-[#72777f]">Longitud:</span> <strong className="font-mono">{selectedItem.site_location.longitude?.toFixed(6) ?? 'N/A'}°</strong></p>
                        <p><span className="text-[#72777f]">Elevación:</span> <strong className="font-mono">{selectedItem.site_location.elevation_m?.toFixed(2) ?? 'N/A'} m</strong></p>
                        <p><span className="text-[#72777f]">Lugar:</span> <strong>{selectedItem.site_location.place_name || 'N/A'}</strong></p>
                      </>
                    ) : (
                      <p className="text-[#72777f]">No se incluyó geolocalización.</p>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'levels' && (
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm p-5">
                  <h4 className="font-semibold text-[#0f4369] mb-3">Niveles del proyecto Revit</h4>
                  {Array.isArray(selectedItem.levels) && selectedItem.levels.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-[#f6f3ee] text-[#72777f] text-[11px] font-semibold uppercase border-b border-[#1c1c19]/12">
                            <th className="p-2.5">ID Nivel</th>
                            <th className="p-2.5">Nombre del nivel</th>
                            <th className="p-2.5">Elevación (m)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1c1c19]/8">
                          {selectedItem.levels.map((lvl, idx) => (
                            <tr key={idx} className="hover:bg-[#fcf9f4]">
                              <td className="p-2.5 text-[#72777f] font-mono">{lvl.id}</td>
                              <td className="p-2.5 font-semibold text-[#1c1c19]">{lvl.name}</td>
                              <td className="p-2.5 text-[#0f4369] font-semibold font-mono">
                                {typeof lvl.elevation_m === 'number' ? `${lvl.elevation_m.toFixed(2)} m` : 'N/A'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-[#72777f]">Sin información de niveles.</p>
                  )}
                </div>
              )}

              {activeTab === 'rooms' && (
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm p-5 space-y-3">
                  <h4 className="font-semibold text-[#0f4369]">Habitaciones y recintos extraídos de Revit</h4>
                  {(() => {
                    const rooms = Array.isArray(selectedItem.rooms) && selectedItem.rooms.length > 0
                      ? selectedItem.rooms
                      : (Array.isArray(selectedItem.project_info?.rooms) ? selectedItem.project_info.rooms : []);

                    if (!rooms || rooms.length === 0) {
                      return <p className="text-[#72777f]">No se registraron habitaciones (rooms) en esta exportación.</p>;
                    }

                    return (
                      <div className="max-h-[380px] overflow-y-auto rounded-lg border border-[#1c1c19]/10">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#f6f3ee] text-[#72777f] text-[11px] font-semibold uppercase sticky top-0 border-b border-[#1c1c19]/12">
                            <tr>
                              <th className="p-2.5">#</th>
                              <th className="p-2.5">Nombre habitación</th>
                              <th className="p-2.5">Nivel</th>
                              <th className="p-2.5">Área (m²)</th>
                              <th className="p-2.5">Volumen (m³)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#1c1c19]/8">
                            {rooms.map((rm, idx) => (
                              <tr key={idx} className="hover:bg-[#fcf9f4]">
                                <td className="p-2.5 font-semibold text-[#0f4369] font-mono">{rm.number || idx + 1}</td>
                                <td className="p-2.5 font-semibold text-[#1c1c19]">{rm.name}</td>
                                <td className="p-2.5 text-[#72777f]">{rm.level || 'N/A'}</td>
                                <td className="p-2.5 text-[#0f4369] font-semibold font-mono">{Number(rm.area_m2 || 0).toFixed(2)} m²</td>
                                <td className="p-2.5 text-[#72777f] font-mono">{rm.volume_m3 ? `${Number(rm.volume_m3).toFixed(2)} m³` : '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}
                </div>
              )}

              {activeTab === 'categories' && (
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm p-5">
                  <h4 className="font-semibold text-[#0f4369] mb-3">Conteo de elementos por categoría</h4>
                  {selectedItem.category_summary && Object.keys(selectedItem.category_summary).length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {Object.entries(selectedItem.category_summary).map(([cat, count]) => (
                        <div key={cat} className="px-3.5 py-2.5 bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg flex justify-between items-center">
                          <span className="font-semibold text-[#1c1c19] truncate pr-2">{cat}</span>
                          <span className="bg-[#0f4369] text-white px-2 py-0.5 rounded-md text-[11px] font-semibold shrink-0">{count}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[#72777f]">Sin resumen por categoría.</p>
                  )}
                </div>
              )}

              {activeTab === 'elements' && (
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm p-5 space-y-3">
                  <h4 className="font-semibold text-[#0f4369]">Detalle de elementos indexados por ElementId</h4>
                  {selectedItem.elements_by_id && Object.keys(selectedItem.elements_by_id).length > 0 ? (
                    <div className="max-h-[380px] overflow-y-auto rounded-lg border border-[#1c1c19]/10">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#f6f3ee] text-[#72777f] text-[11px] font-semibold uppercase sticky top-0 border-b border-[#1c1c19]/12">
                          <tr>
                            <th className="p-2.5">ElementId</th>
                            <th className="p-2.5">Categoría</th>
                            <th className="p-2.5">Familia / Tipo</th>
                            <th className="p-2.5">Nivel</th>
                            <th className="p-2.5">Dimensiones</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1c1c19]/8">
                          {Object.entries(selectedItem.elements_by_id).slice(0, 100).map(([idKey, elem]) => (
                            <tr key={idKey} className="hover:bg-[#fcf9f4]">
                              <td className="p-2.5 font-semibold text-[#0f4369] font-mono">{elem.element_id}</td>
                              <td className="p-2.5"><span className="bg-[#f6f3ee] border border-[#1c1c19]/10 px-2 py-0.5 rounded-md text-[11px] font-medium">{elem.category}</span></td>
                              <td className="p-2.5 text-[#1c1c19]">{elem.family_name} : {elem.type_name}</td>
                              <td className="p-2.5 text-[#72777f]">{elem.level || 'N/A'}</td>
                              <td className="p-2.5 text-[11px] text-[#72777f] font-mono">
                                {elem.volume_m3 ? `Vol: ${elem.volume_m3.toFixed(2)}m³ ` : ''}
                                {elem.area_m2 ? `Área: ${elem.area_m2.toFixed(2)}m²` : ''}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-[#72777f]">No se incluyó detalle de elementos por ID.</p>
                  )}
                </div>
              )}

              {activeTab === 'materials' && (
                <MaterialSyncEditor
                  selectedItem={selectedItem}
                  onSaveSuccess={(updatedMaterials) => {
                    setSelectedItem({ ...selectedItem, materials: updatedMaterials });
                    setExportsList(prev => prev.map(p => p.id === selectedItem.id ? { ...p, materials: updatedMaterials } : p));
                  }}
                />
              )}

              {activeTab === 'json' && (
                <div className="bg-[#1c1c19] text-emerald-300 p-5 rounded-xl border border-[#1c1c19]/12 overflow-x-auto shadow-sm">
                  <pre className="text-xs font-mono whitespace-pre-wrap leading-relaxed">
                    {JSON.stringify(selectedItem, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
