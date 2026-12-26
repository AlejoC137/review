import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabaseClient';
import { projectService } from '../../services/projectService';
import { Save, Edit2, Loader2, Plus, Trash2, X, Sparkles, Check, Copy, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PROMPTS } from '../../config/aiPrompts';

// --- SUB-COMPONENT: AI IMPORT MODAL ---
const AiDeliveryImportModal = ({ isOpen, onClose, onImport }) => {
  const [userInput, setUserInput] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  if (!isOpen) return null;

  const handleCopyPrompt = () => {
    if (!userInput) {
      alert("Por favor, ingresa primero qué entregables necesitas.");
      return;
    }
    const masterPrompt = PROMPTS.deliverySchedule;
    const fullPrompt = `${masterPrompt}\n\nInstrucción del usuario:\n${userInput}`;

    navigator.clipboard.writeText(fullPrompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleValidate = () => {
    setError(null);
    setPreviewData(null);
    try {
      let cleanJson = jsonInput.trim();
      if (cleanJson.startsWith('```json')) cleanJson = cleanJson.replace(/```json/g, '').trim();
      if (cleanJson.endsWith('```')) cleanJson = cleanJson.replace(/```/g, '').trim();

      const parsed = JSON.parse(cleanJson);

      if (!Array.isArray(parsed)) {
        throw new Error("El JSON debe ser un arreglo de objetos (Array).");
      }
      if (parsed.length > 0 && !parsed[0].entregable_bim) {
        throw new Error("El JSON no tiene el formato correcto (falta 'entregable_bim').");
      }

      setPreviewData(parsed);
    } catch (err) {
      setError("Error al parsear JSON. Asegúrate de copiar solo el formato JSON válido. Detalles: " + err.message);
    }
  };

  const handleCreate = async () => {
    setIsImporting(true);
    try {
      onImport(previewData);
      onClose();
    } catch (err) {
      setError("Error al importar en base de datos: " + err.message);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-[#1c1c19]/40 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-xl w-full max-w-3xl my-8 flex flex-col max-h-[90vh] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#1c1c19]/10 bg-[#0f4369] text-white flex justify-between items-center flex-none">
          <div className="flex items-center gap-2.5">
            <Sparkles size={20} className="text-amber-300" />
            <div>
              <h3 className="text-base font-semibold tracking-tight">Importador de Cronograma con IA</h3>
              <p className="text-xs text-white/75">Genera e importa entregables BIM desde JSON estructurado.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-6 bg-[#fcf9f4]">
          {/* PASO 1 */}
          <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#1c1c19]/10 pb-2.5">
              <span className="bg-[#0f4369] text-white font-semibold text-[11px] px-2.5 py-0.5 rounded-full">Paso 1</span>
              <h4 className="text-sm font-semibold text-[#1c1c19]">Configurar y copiar prompt</h4>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#72777f]">¿Qué entregables necesitas generar?</label>
              <textarea
                value={userInput}
                onChange={e => setUserInput(e.target.value)}
                placeholder="Ej: Necesito los modelos arquitectónicos y estructurales para la fase de Anteproyecto (AP)..."
                className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg p-3 text-sm text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369] min-h-[84px]"
              />
            </div>

            <button
              onClick={handleCopyPrompt}
              className={`w-full py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#1c1c19] text-white hover:bg-[#0f4369]'
              }`}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Prompt copiado al portapapeles' : 'Copiar prompt maestro para IA'}
            </button>
          </div>

          {/* PASO 2 */}
          <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#1c1c19]/10 pb-2.5">
              <span className="bg-[#0f4369] text-white font-semibold text-[11px] px-2.5 py-0.5 rounded-full">Paso 2</span>
              <h4 className="text-sm font-semibold text-[#1c1c19]">Pegar y validar resultado</h4>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#72777f]">Pega el JSON generado por la IA:</label>
              <textarea
                value={jsonInput}
                onChange={e => { setJsonInput(e.target.value); setPreviewData(null); setError(null); }}
                placeholder="[ { ... } ]"
                className="w-full bg-[#1c1c19] text-emerald-300 font-mono rounded-lg border border-[#1c1c19]/20 p-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f4369]/30 min-h-[150px] custom-scrollbar"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-700 text-xs font-medium rounded-lg border border-red-200">
                {error}
              </div>
            )}

            {!previewData ? (
              <button
                onClick={handleValidate}
                disabled={!jsonInput.trim()}
                className="w-full py-2.5 bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#e5e2dd] transition-colors disabled:opacity-50"
              >
                <Check size={15} /> Validar JSON
              </button>
            ) : (
              <div className="bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0f4369]">Vista previa</span>
                  <span className="text-[11px] font-medium bg-white px-2.5 py-0.5 rounded-full border border-[#1c1c19]/10 text-[#1c1c19]">
                    {previewData.length} entregables encontrados
                  </span>
                </div>

                <div className="border border-[#1c1c19]/10 rounded-lg p-3 bg-white">
                  <ul className="text-xs text-[#1c1c19]/85 list-disc pl-4 space-y-1">
                    {previewData.slice(0, 5).map((item, i) => (
                      <li key={i}>
                        <span className="font-medium">{item.entregable_bim}</span>{' '}
                        <span className="text-[#72777f]">({item.fase}) — {item.responsable}</span>
                      </li>
                    ))}
                    {previewData.length > 5 && (
                      <li className="text-[#72777f] italic">... y {previewData.length - 5} más</li>
                    )}
                  </ul>
                </div>

                <button
                  onClick={handleCreate}
                  disabled={isImporting}
                  className="w-full py-2.5 bg-[#0f4369] text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#0b3350] transition-colors shadow-sm disabled:opacity-50"
                >
                  {isImporting ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  {isImporting ? 'Importando...' : 'Confirmar e importar entregas'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ProjectDeliveryScheduleTab({ project }) {
  const { isAdmin, isBimManager } = useAuth();
  const canEdit = isAdmin || isBimManager;

  const [schedule, setSchedule] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deletedIds, setDeletedIds] = useState([]);
  const [saveMessage, setSaveMessage] = useState(null);

  // AI Importer state
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  // Data for dropdowns
  const [teamMembers, setTeamMembers] = useState([]);
  const [subProjects, setSubProjects] = useState([]);
  const [bimDeliverables, setBimDeliverables] = useState([]);

  useEffect(() => {
    fetchData();
  }, [project?.id]);

  const fetchData = async () => {
    if (!project?.id) return;
    setLoading(true);
    try {
      const { data: scheduleData, error: scheduleError } = await supabase
        .from('project_delivery_schedule')
        .select('*')
        .eq('project_id', project.id)
        .order('created_at', { ascending: true });

      if (scheduleError && scheduleError.code !== '42703') {
        console.warn("Schedule fetch error:", scheduleError);
      }
      setSchedule(scheduleData || []);

      try {
        const teamData = await projectService.getBepTeam(project.id);
        if (teamData) setTeamMembers(teamData);
      } catch (err) {
        console.warn("Could not fetch team members:", err);
      }

      try {
        const spacesData = await projectService.getSpaces();
        if (spacesData) setSubProjects(spacesData);
      } catch (err) {
        console.warn("Could not fetch subprojects:", err);
      }

      try {
        const { data: nodesData, error: nodesError } = await supabase
          .from('esquema_nodes')
          .select('id, name, type')
          .eq('type', '.RVT')
          .order('name', { ascending: true });

        if (nodesError) {
          console.warn("Could not fetch esquema nodes:", nodesError);
        } else if (nodesData) {
          setBimDeliverables(nodesData);
        }
      } catch (err) {
        console.warn("Error fetching nodes:", err);
      }
    } catch (err) {
      console.warn("Error in fetchData:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!project?.id) return;
    setLoading(true);

    try {
      if (deletedIds.length > 0) {
        await supabase
          .from('project_delivery_schedule')
          .delete()
          .in('id', deletedIds);
      }

      const upserts = schedule.map(item => {
        let formato = item.formato;
        if (item.entregable_bim) {
          const matchedNode = bimDeliverables.find(n => n.name === item.entregable_bim);
          if (matchedNode && matchedNode.type) {
            formato = matchedNode.type;
          }
        }

        return {
          ...item,
          project_id: project.id,
          formato: formato,
          updated_at: new Date().toISOString()
        };
      });

      const cleanUpserts = upserts.map(item => {
        const payload = { ...item };
        if (payload.id && payload.id.toString().startsWith('temp-')) {
          delete payload.id;
        }
        if (!payload.fecha || payload.fecha.trim() === '') {
          payload.fecha = null;
        }
        if (!payload.subproject_id || payload.subproject_id.trim() === '') {
          payload.subproject_id = null;
        }
        return payload;
      });

      if (cleanUpserts.length > 0) {
        const { error } = await supabase
          .from('project_delivery_schedule')
          .upsert(cleanUpserts);

        if (error) {
          if (error.message.includes('subproject_id')) {
            alert("Error: Falta la columna 'subproject_id'. Por favor ejecuta el comando SQL proporcionado en el chat.");
          }
          throw error;
        }
      }

      setSaveMessage({ type: 'success', text: 'Cronograma guardado exitosamente.' });
      setTimeout(() => setSaveMessage(null), 4000);
      setIsEditing(false);
      setDeletedIds([]);
      fetchData();
    } catch (err) {
      console.error("Error saving schedule:", err);
      setSaveMessage({ type: 'error', text: 'Error al guardar en Supabase: ' + err.message });
      setTimeout(() => setSaveMessage(null), 5000);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (index, field, value) => {
    const newSchedule = [...schedule];
    newSchedule[index] = { ...newSchedule[index], [field]: value };
    setSchedule(newSchedule);
  };

  const handleAddRow = () => {
    setSchedule([...schedule, {
      id: `temp-${Date.now()}`,
      subproject_id: '',
      entregable_bim: '',
      responsable: '',
      fase: 'EB',
      fecha: '',
      observaciones: '',
      formato: ''
    }]);
  };

  const handleDeleteRow = (index) => {
    const item = schedule[index];
    if (item.id && !item.id.toString().startsWith('temp-')) {
      setDeletedIds([...deletedIds, item.id]);
    }
    const newSchedule = [...schedule];
    newSchedule.splice(index, 1);
    setSchedule(newSchedule);
  };

  const handleSyncNodes = () => {
    if (!bimDeliverables || bimDeliverables.length === 0) {
      alert("No se encontraron nodos .RVT en el proyecto.");
      return;
    }

    if (!window.confirm("¿Estás seguro de autogenerar entregables para todos los nodos .RVT encontrados? Esto añadirá 3 filas (EB, AP, PR) por cada nodo a la tabla actual (sin guardar aún).")) return;

    const newItems = [];
    bimDeliverables.forEach(node => {
      ['EB', 'AP', 'PR'].forEach(fase => {
        newItems.push({
          id: `temp-${Date.now()}-${Math.random()}`,
          subproject_id: '',
          entregable_bim: node.name,
          responsable: '',
          fase: fase,
          fecha: null,
          observaciones: '',
          formato: node.type || '.RVT'
        });
      });
    });

    setSchedule(prev => [...prev, ...newItems]);
    setIsEditing(true);
  };

  const handleClearAll = async () => {
    if (!window.confirm("⚠️ PELIGRO: ¿Estás COMPLETAMENTE SEGURO de que quieres borrar TODOS los entregables del cronograma de este proyecto? Esta acción eliminará los datos de la base de datos inmediatamente y no se puede deshacer.")) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('project_delivery_schedule')
        .delete()
        .eq('project_id', project.id);

      if (error) throw error;

      setSchedule([]);
      setDeletedIds([]);
      setIsEditing(false);
      setSaveMessage({ type: 'success', text: 'Todos los entregables han sido borrados.' });
      setTimeout(() => setSaveMessage(null), 4000);
    } catch (err) {
      console.error("Error clearing schedule:", err);
      setSaveMessage({ type: 'error', text: 'Error al borrar el cronograma en Supabase.' });
      setTimeout(() => setSaveMessage(null), 5000);
    } finally {
      setLoading(false);
    }
  };

  const handleAiImport = (parsedData) => {
    try {
      const newItems = parsedData.map(item => ({
        id: `temp-${Date.now()}-${Math.random()}`,
        subproject_id: item.subproject_id || '',
        entregable_bim: item.entregable_bim || '',
        responsable: item.responsable || '',
        fase: item.fase || 'EB',
        fecha: item.fecha || '',
        observaciones: item.observaciones || '',
        formato: item.formato || ''
      }));

      setSchedule(prev => [...prev, ...newItems]);
      setIsEditing(true);
      setSaveMessage({ type: 'success', text: `${newItems.length} entregables importados. Revisa y presiona Guardar.` });
      setTimeout(() => setSaveMessage(null), 5000);
    } catch (err) {
      setSaveMessage({ type: 'error', text: 'Error al procesar JSON: ' + err.message });
      setTimeout(() => setSaveMessage(null), 5000);
    }
  };

  const phaseBadgeClass = (fase) => {
    if (fase === 'PR') return 'bg-[#0f4369] text-white';
    if (fase === 'AP') return 'bg-[#493f36] text-white';
    return 'bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/15';
  };

  const cellInputClass =
    'w-full px-2.5 py-1.5 bg-white border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369] transition-colors';

  if (loading && schedule.length === 0) {
    return (
      <div className="flex items-center justify-center p-12 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm">
        <Loader2 className="animate-spin text-[#0f4369]" size={24} />
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#1c1c19]/10 pb-4 gap-4">
        <div>
          <h3 className="text-lg font-semibold text-[#1c1c19]">Cronograma de Entregas</h3>
          <p className="text-xs text-[#72777f] mt-0.5">
            Gestión de entregables BIM, fases y responsables.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isBimManager && (
            <>
              <button
                onClick={handleClearAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-red-700 border border-red-200 rounded-lg text-xs font-medium hover:bg-red-50 transition-colors"
                title="Borrar todos los entregables"
              >
                <Trash2 size={13} /> Vaciar
              </button>
              <button
                onClick={handleSyncNodes}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-medium hover:bg-[#f6f3ee] transition-colors"
                title="Sincronizar con nodos .RVT"
              >
                <RefreshCw size={13} /> Sincronizar .RVT
              </button>
              <button
                onClick={() => setIsAiModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#f6f3ee] text-[#0f4369] border border-[#0f4369]/20 rounded-lg text-xs font-medium hover:bg-[#0f4369]/10 transition-colors"
                title="Importador IA para BIM Managers"
              >
                <Sparkles size={13} /> Importar con IA
              </button>
            </>
          )}

          {canEdit && (
            !isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-medium hover:bg-[#f6f3ee] transition-colors"
              >
                <Edit2 size={13} /> Editar
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => { setIsEditing(false); setDeletedIds([]); }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-medium hover:bg-[#f6f3ee] transition-colors"
                >
                  <X size={13} /> Cancelar
                </button>
                <button
                  onClick={handleSave}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0f4369] text-white rounded-lg text-xs font-medium hover:bg-[#0b3350] shadow-sm transition-colors disabled:opacity-50"
                >
                  {loading ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />} Guardar
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {/* Save message banner */}
      {saveMessage && (
        <div
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-xs font-medium ${
            saveMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-800 border-red-200'
          }`}
        >
          {saveMessage.type === 'success' ? <Check size={14} /> : <X size={14} />}
          {saveMessage.text}
        </div>
      )}

      <div className="overflow-x-auto border border-[#1c1c19]/12 rounded-xl shadow-sm">
        <table className="w-full text-left border-collapse min-w-[900px]">
          <thead>
            <tr className="bg-[#f6f3ee] border-b border-[#1c1c19]/10">
              <th className="px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] w-36">Subproyecto</th>
              <th className="px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] w-1/5">Entregable BIM</th>
              <th className="px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f]">Responsable</th>
              <th className="px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] w-20 text-center">Fase</th>
              <th className="px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] w-32">Fecha</th>
              <th className="px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f]">Observaciones</th>
              <th className="px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] w-20">Formato</th>
              {isEditing && (
                <th className="px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] w-14 text-center">Del</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1c1c19]/8">
            {schedule.length === 0 ? (
              <tr>
                <td colSpan={isEditing ? 8 : 7} className="p-10 text-center text-sm text-[#72777f]">
                  No hay entregas registradas. {isEditing && "Haz clic en 'Añadir entrega' para comenzar."}
                </td>
              </tr>
            ) : (
              schedule.map((item, idx) => (
                <tr key={item.id} className="bg-white hover:bg-[#fcf9f4] transition-colors">
                  {/* SUBPROYECTO */}
                  <td className="p-2.5">
                    {isEditing ? (
                      <select
                        value={item.subproject_id || ''}
                        onChange={(e) => handleChange(idx, 'subproject_id', e.target.value)}
                        className={cellInputClass}
                      >
                        <option value="">— Ninguno —</option>
                        {subProjects.map(sp => (
                          <option key={sp.id} value={sp.id}>{sp.name || sp.nombre}</option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-xs font-medium text-[#1c1c19]">
                        {subProjects.find(sp => sp.id === item.subproject_id)?.name ||
                         subProjects.find(sp => sp.id === item.subproject_id)?.nombre ||
                         '—'}
                      </span>
                    )}
                  </td>

                  {/* ENTREGABLE BIM */}
                  <td className="p-2.5">
                    {isEditing ? (
                      <div className="flex flex-col gap-1.5">
                        <select
                          value={item.entregable_bim || ''}
                          onChange={(e) => handleChange(idx, 'entregable_bim', e.target.value)}
                          className={cellInputClass}
                        >
                          <option value="">— Seleccionar nodo —</option>
                          {bimDeliverables.map(n => (
                            <option key={n.id} value={n.name}>{n.name}</option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={item.entregable_bim || ''}
                          onChange={(e) => handleChange(idx, 'entregable_bim', e.target.value)}
                          placeholder="O escribir manualmente..."
                          className="w-full px-2.5 py-1 bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-md text-[11px] text-[#1c1c19] focus:outline-none focus:border-[#0f4369]"
                        />
                      </div>
                    ) : (
                      <span className="text-xs font-semibold text-[#1c1c19]">{item.entregable_bim || '—'}</span>
                    )}
                  </td>

                  {/* RESPONSABLE */}
                  <td className="p-2.5">
                    {isEditing ? (
                      <select
                        value={item.responsable || ''}
                        onChange={(e) => handleChange(idx, 'responsable', e.target.value)}
                        className={cellInputClass}
                      >
                        <option value="">— Seleccionar responsable —</option>
                        {teamMembers.map(member => (
                          <option key={member.id} value={member.role_name || member.name}>
                            {member.role_name || member.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-xs text-[#1c1c19]/85">{item.responsable || '—'}</span>
                    )}
                  </td>

                  {/* FASE */}
                  <td className="p-2.5 text-center">
                    {isEditing ? (
                      <select
                        value={item.fase || 'EB'}
                        onChange={(e) => handleChange(idx, 'fase', e.target.value)}
                        className={cellInputClass}
                      >
                        <option value="EB">EB</option>
                        <option value="AP">AP</option>
                        <option value="PR">PR</option>
                      </select>
                    ) : (
                      <span className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded-md ${phaseBadgeClass(item.fase)}`}>
                        {item.fase}
                      </span>
                    )}
                  </td>

                  {/* FECHA */}
                  <td className="p-2.5">
                    {isEditing ? (
                      <input
                        type="date"
                        value={item.fecha || ''}
                        onChange={(e) => handleChange(idx, 'fecha', e.target.value)}
                        className={`${cellInputClass} font-mono`}
                      />
                    ) : (
                      <span className="text-xs font-mono text-[#1c1c19]/85">
                        {item.fecha ? new Date(item.fecha).toLocaleDateString() : '—'}
                      </span>
                    )}
                  </td>

                  {/* OBSERVACIONES */}
                  <td className="p-2.5">
                    {isEditing ? (
                      <input
                        type="text"
                        value={item.observaciones || ''}
                        onChange={(e) => handleChange(idx, 'observaciones', e.target.value)}
                        className={cellInputClass}
                      />
                    ) : (
                      <span className="text-xs text-[#72777f]">{item.observaciones || '—'}</span>
                    )}
                  </td>

                  {/* FORMATO */}
                  <td className="p-2.5">
                    {isEditing ? (
                      <input
                        type="text"
                        value={item.formato || ''}
                        onChange={(e) => handleChange(idx, 'formato', e.target.value)}
                        placeholder=".RVT"
                        className={`${cellInputClass} font-mono`}
                      />
                    ) : (
                      <span className="text-xs font-mono font-semibold text-[#0f4369]">{item.formato || '—'}</span>
                    )}
                  </td>

                  {isEditing && (
                    <td className="p-2.5 text-center">
                      <button
                        onClick={() => handleDeleteRow(idx)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Eliminar fila"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isEditing && (
        <button
          onClick={handleAddRow}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-medium hover:bg-[#f6f3ee] shadow-sm transition-colors"
        >
          <Plus size={14} /> Añadir entrega
        </button>
      )}

      {/* Definición de Fases */}
      <div className="border-t border-[#1c1c19]/10 pt-5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[#72777f] mb-3">Definición de fases (nomenclatura)</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {[
            { code: 'EB', title: 'Esquema Básico', desc: 'Fase inicial de diseño, modelos conceptuales y volumetría general.', badge: 'bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/15' },
            { code: 'AP', title: 'Anteproyecto', desc: 'Definición espacial, coordinación básica e integración preliminar de especialidades.', badge: 'bg-[#493f36] text-white' },
            { code: 'PR', title: 'Proyecto', desc: 'Documentación detallada y especificaciones para construcción (Proyecto Ejecutivo).', badge: 'bg-[#0f4369] text-white' },
          ].map(phase => (
            <div key={phase.code} className="p-3.5 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-xl flex items-start gap-3">
              <div className={`px-2 py-1 text-[11px] font-semibold rounded-md shrink-0 ${phase.badge}`}>{phase.code}</div>
              <div>
                <div className="text-xs font-semibold text-[#1c1c19]">{phase.title}</div>
                <p className="text-[11px] text-[#72777f] mt-0.5 leading-relaxed">{phase.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <AiDeliveryImportModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onImport={handleAiImport}
      />
    </div>
  );
}
