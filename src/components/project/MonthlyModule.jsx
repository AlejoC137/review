import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { openInspector } from '../../store/uiSlice';
import { parseISO, startOfDay, format, isSameDay, startOfMonth, endOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon, Loader2, Sparkles, Save, X, Check, Copy } from 'lucide-react';
import { projectService } from '../../services/projectService';
import { useAuth } from '../../context/AuthContext';
import { PROMPTS } from '../../config/aiPrompts';

const readStorageJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeStorageJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
};

// --- SUB-COMPONENT: AI IMPORT MODAL ---
const AiTaskImportModal = ({ isOpen, onClose, onImport, staffMembers, subProjects }) => {
  const [userInput, setUserInput] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  if (!isOpen) return null;

  const handleCopyPrompt = () => {
    if (!userInput) {
      alert("Por favor, ingresa primero qué tareas necesitas generar.");
      return;
    }

    const staffContext = staffMembers.map(s => `- ID: ${s.id} | Nombre: ${s.name || s.nombre}`).join('\n');
    const spacesContext = subProjects.map(sp => `- ID: ${sp.id} | Nombre: ${sp.name || sp.nombre}`).join('\n');

    const masterPrompt = PROMPTS.monthlyTasks({ staff: staffContext, spaces: spacesContext });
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
      if (parsed.length > 0 && !parsed[0].name) {
        throw new Error("El JSON no tiene el formato correcto (falta 'name').");
      }

      setPreviewData(parsed);
    } catch (err) {
      setError("Error al parsear JSON. Asegúrate de copiar solo el formato JSON válido. Detalles: " + err.message);
    }
  };

  const handleCreate = async () => {
    setIsImporting(true);
    try {
      await onImport(previewData);
      onClose();
    } catch (err) {
      setError("Error al importar: " + err.message);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-[#1c1c19]/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-2xl w-full max-w-3xl my-8 flex flex-col max-h-[90vh] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#1c1c19]/12 bg-[#0f4369] text-white flex justify-between items-center flex-none">
          <div className="flex items-center gap-3">
            <Sparkles size={20} className="text-amber-300" />
            <div>
              <h3 className="text-base font-semibold leading-tight">Importador de Tareas IA</h3>
              <p className="text-xs text-white/75">Genera e importa cronogramas en formato JSON</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-6 bg-[#fcf9f4]">
          <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="bg-[#0f4369]/10 text-[#0f4369] font-semibold text-xs px-2.5 py-0.5 rounded-md">Paso 1</span>
              <h4 className="text-sm font-semibold text-[#1c1c19]">Configurar y Copiar Prompt</h4>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#72777f]">¿Qué tareas necesitas generar?</label>
              <textarea
                value={userInput}
                onChange={e => setUserInput(e.target.value)}
                placeholder="Ej: Necesito tareas de excavación y cimentación para la Torre A para la próxima semana..."
                className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg p-3 text-sm text-[#1c1c19] focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 focus:outline-none min-h-[84px] transition-all"
              />
            </div>

            <button
              onClick={handleCopyPrompt}
              className={`w-full py-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors ${copied ? 'bg-emerald-600 text-white' : 'bg-[#1c1c19] text-white hover:bg-[#0f4369]'}`}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Prompt copiado al portapapeles' : 'Copiar prompt maestro para IA'}
            </button>
          </div>

          <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="bg-[#0f4369]/10 text-[#0f4369] font-semibold text-xs px-2.5 py-0.5 rounded-md">Paso 2</span>
              <h4 className="text-sm font-semibold text-[#1c1c19]">Pegar y Validar Resultado</h4>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#72777f]">Pega el JSON generado por la IA aquí:</label>
              <textarea
                value={jsonInput}
                onChange={e => { setJsonInput(e.target.value); setPreviewData(null); setError(null); }}
                placeholder="[ { ... } ]"
                className="w-full bg-[#1c1c19] text-emerald-300 font-mono rounded-lg border border-[#1c1c19]/20 p-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f4369]/30 min-h-[150px] custom-scrollbar"
              />
            </div>

            {error && <div className="p-3 bg-red-50 text-red-700 text-xs font-medium rounded-lg border border-red-200">{error}</div>}

            {!previewData ? (
              <button
                onClick={handleValidate}
                disabled={!jsonInput.trim()}
                className="w-full py-2.5 bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-medium flex items-center justify-center gap-2 hover:bg-[#ebe7df] disabled:opacity-50 transition-colors"
              >
                <Check size={15} /> Validar JSON
              </button>
            ) : (
              <div className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-xl p-4 space-y-3">
                <span className="text-xs font-semibold text-[#0f4369] bg-[#0f4369]/10 px-2.5 py-1 rounded-md inline-block">
                  Vista previa ({previewData.length} tareas encontradas)
                </span>

                <div className="border border-[#1c1c19]/12 rounded-lg p-3 bg-white">
                  <ul className="text-xs text-[#1c1c19]/85 list-disc pl-4 space-y-1">
                    {previewData.slice(0, 5).map((item, i) => (
                      <li key={i}>
                        <span className="font-medium">{item.name}</span>
                        {item.fecha_inicio ? <span className="text-[#72777f]"> — {item.fecha_inicio}</span> : null}
                      </li>
                    ))}
                    {previewData.length > 5 && <li className="text-[#72777f]">... y {previewData.length - 5} más</li>}
                  </ul>
                </div>

                <button
                  onClick={handleCreate}
                  disabled={isImporting}
                  className="w-full py-2.5 bg-[#0f4369] hover:bg-[#0a314e] text-white rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shadow-sm"
                >
                  {isImporting ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  {isImporting ? 'Importando...' : 'Confirmar e importar tareas'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function MonthlyModule({ project, onTabChange }) {
  const dispatch = useDispatch();
  const { isAdmin, isBimManager } = useAuth();
  const canEdit = isAdmin || isBimManager;
  const [, setSearchParams] = useSearchParams();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedSubProjectId, setSelectedSubProjectId] = useState('all');
  const [subProjects, setSubProjects] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);
  const [hoveredTaskId, setHoveredTaskId] = useState(null);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  // Subtle local DnD state (zero DB schema changes)
  const taskOrderKey = `review_monthly_task_order_${project?.id || 'GLOBAL'}`;
  const [taskOrder, setTaskOrder] = useState(() => readStorageJSON(taskOrderKey, []));
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [dragOverDay, setDragOverDay] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  };

  useEffect(() => {
    setTaskOrder(readStorageJSON(taskOrderKey, []));
  }, [taskOrderKey]);

  const month = currentDate.getMonth();
  const year = currentDate.getFullYear();

  useEffect(() => {
    loadData();
    const handleUpdate = () => loadData();
    window.addEventListener('taskUpdated', handleUpdate);
    return () => window.removeEventListener('taskUpdated', handleUpdate);
  }, [currentDate, project?.id]);

  const STAFF_COLORS = [
    '#e05a5a',
    '#e08e3d',
    '#d9b52e',
    '#4ea867',
    '#3c7ee0',
    '#8b67d9',
    '#d95d9c',
    '#34a8c4',
  ];

  const getStaffColor = (task) => {
    if (task.staff?.color) return task.staff.color;
    if (!task.staff_id) return '#0f4369';
    const cleanId = String(task.staff_id).replace(/[^0-9a-f]/gi, '');
    const hash = cleanId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return STAFF_COLORS[hash % STAFF_COLORS.length];
  };

  const loadData = async () => {
    if (!project?.id) return;
    setLoading(true);
    try {
      const [tasksData, spData, staffData] = await Promise.all([
        projectService.getTasks(project.id),
        projectService.getSpaces(),
        projectService.getStaff()
      ]);
      setTasks(tasksData || []);
      setSubProjects(spData || []);
      setStaffMembers(staffData || []);
    } catch (error) {
      console.error("Error loading monthly tasks:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAiImport = async (parsedData) => {
    try {
      const createPromises = parsedData.map(item => {
        const payload = {
          name: item.name || '',
          description: item.description || '',
          fecha_inicio: item.fecha_inicio || null,
          fecha_fin_estimada: item.fecha_fin_estimada || null,
          priority: item.priority || 'NORMAL',
          project_id: project.id,
          subproject_id: item.subproject_id || null,
          staff_id: item.staff_id || null,
          finished: false
        };
        return projectService.createTask(payload);
      });
      await Promise.all(createPromises);
      await loadData();
      showToast('Tareas importadas correctamente');
    } catch (err) {
      throw new Error('Error al guardar tareas en la base de datos: ' + err.message);
    }
  };

  const handleTaskClick = (task) => {
    dispatch(openInspector({ item: task, type: 'TASK' }));
  };

  const handleDayClick = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    dispatch(openInspector({
      item: {
        id: 'new',
        name: `NUEVA_TAREA_${day}${month + 1}`,
        description: '',
        fecha_inicio: dateStr,
        fecha_fin_estimada: dateStr,
        finished: false,
        priority: 'NORMAL',
        project_id: project.id,
        subproject_id: selectedSubProjectId !== 'all' ? selectedSubProjectId : ''
      },
      type: 'TASK'
    }));
  };

  const handleTaskDragStart = (e, task) => {
    setDraggedTaskId(task.id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(task.id));
  };

  const handleTaskDragEnd = () => {
    setDraggedTaskId(null);
    setDragOverDay(null);
  };

  const handleDayDrop = (e, day) => {
    e.preventDefault();
    const sourceId = draggedTaskId || e.dataTransfer.getData('text/plain');
    setDragOverDay(null);
    setDraggedTaskId(null);
    if (!sourceId || !day) return;

    const currentIds = tasks.map(t => String(t.id));
    const nextOrder = [String(sourceId), ...taskOrder.filter(id => String(id) !== String(sourceId) && currentIds.includes(String(id)))];
    setTaskOrder(nextOrder);
    writeStorageJSON(taskOrderKey, nextOrder);
    showToast(`Vista destacada en día ${String(day).padStart(2, '0')} (local)`);
  };

  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));

  // Calendar logic
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarDays = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let i = 1; i <= daysInMonth; i++) calendarDays.push(i);
  const totalSlots = 42 - calendarDays.length;
  for (let i = 0; i < totalSlots; i++) calendarDays.push(null);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);

  const visibleTasks = useMemo(() => {
    const filtered = tasks.filter(t => {
      if (!t.fecha_inicio) return false;
      const start = parseISO(t.fecha_inicio);
      const end = t.fecha_fin_estimada ? parseISO(t.fecha_fin_estimada) : start;
      const overlapsMonth = (start <= monthEnd && end >= monthStart);
      const matchesProject = selectedSubProjectId === 'all' || t.subproject_id === selectedSubProjectId;
      return overlapsMonth && matchesProject;
    });
    if (taskOrder.length === 0) return filtered;
    return [...filtered].sort((a, b) => {
      const idxA = taskOrder.indexOf(String(a.id));
      const idxB = taskOrder.indexOf(String(b.id));
      if (idxA === -1 && idxB === -1) return 0;
      if (idxA === -1) return 1;
      if (idxB === -1) return -1;
      return idxA - idxB;
    });
  }, [tasks, monthStart, monthEnd, selectedSubProjectId, taskOrder]);

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm overflow-hidden relative">
      {toast && (
        <div className="fixed bottom-6 right-6 z-[200] bg-[#1c1c19] text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2 border border-white/10">
          <Check size={14} className="text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header Controls */}
      <div className="px-5 py-4 border-b border-[#1c1c19]/12 flex flex-wrap justify-between items-center gap-4 bg-white z-20">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0f4369] text-white flex items-center justify-center shadow-sm">
              <CalendarIcon size={19} />
            </div>
            <div className="flex flex-col">
              <span className="text-[11px] font-medium text-[#72777f] uppercase tracking-wide leading-none mb-1">
                {project?.name || 'Proyecto'}
              </span>
              <h2 className="text-lg font-semibold text-[#1c1c19] capitalize leading-none">
                {format(currentDate, 'MMMM yyyy', { locale: es })}
              </h2>
            </div>
          </div>

          <div className="h-7 border-l border-[#1c1c19]/10 hidden sm:block" />

          <select
            value={selectedSubProjectId}
            onChange={(e) => setSelectedSubProjectId(e.target.value)}
            className="bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg px-3 py-1.5 text-xs font-medium text-[#1c1c19] outline-none focus:bg-white focus:border-[#0f4369] transition-all"
          >
            <option value="all">Todos los espacios</option>
            {subProjects.map(sp => (
              <option key={sp.id} value={sp.id}>{sp.name}</option>
            ))}
          </select>

          <div className="flex items-center gap-0.5 bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg p-0.5">
            <button onClick={prevMonth} className="p-1.5 rounded-md text-[#1c1c19] hover:bg-white hover:shadow-sm transition-all">
              <ChevronLeft size={15} />
            </button>
            <button onClick={() => setCurrentDate(new Date())} className="px-2.5 py-1 rounded-md text-xs font-medium text-[#1c1c19] hover:bg-white hover:shadow-sm transition-all">
              Hoy
            </button>
            <button onClick={nextMonth} className="p-1.5 rounded-md text-[#1c1c19] hover:bg-white hover:shadow-sm transition-all">
              <ChevronRight size={15} />
            </button>
          </div>

          <div className="flex bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg p-0.5">
            <button className="px-3 py-1 rounded-md bg-white text-[#0f4369] text-xs font-medium shadow-sm">
              Mes
            </button>
            <button
              onClick={() => onTabChange('semanal')}
              className="px-3 py-1 rounded-md text-[#72777f] hover:text-[#1c1c19] text-xs font-medium transition-colors"
            >
              Semana
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {loading && <Loader2 className="animate-spin text-[#0f4369]" size={16} />}

          {canEdit && (
            <button
              onClick={() => setIsAiModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#f6f3ee] hover:bg-[#ebe7df] text-[#0f4369] border border-[#0f4369]/20 text-xs font-medium transition-colors"
              title="Importador de Tareas IA"
            >
              <Sparkles size={13} className="text-amber-500" /> Importar IA
            </button>
          )}

          <button
            onClick={() => setSearchParams({ tab: 'datos', subtab: 'cronograma' })}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/15 text-xs font-medium transition-colors"
          >
            Cronograma Entregas
          </button>
          <button className="px-4 py-2 rounded-lg bg-[#0f4369] hover:bg-[#0a314e] text-white text-xs font-medium shadow-sm transition-colors">
            Reporte Mensual
          </button>
        </div>
      </div>

      {/* Grid Content */}
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="grid grid-cols-7 border-b border-[#1c1c19]/12 bg-[#f6f3ee]">
          {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(d => (
            <div key={d} className="py-2.5 px-2 text-[11px] font-semibold uppercase tracking-wide text-center border-r border-[#1c1c19]/8 last:border-r-0 text-[#72777f]">
              {d}
            </div>
          ))}
        </div>

        <div className="flex-1 grid grid-cols-7 auto-rows-fr bg-[#fcf9f4] overflow-y-auto custom-scrollbar">
          {calendarDays.map((day, i) => {
            const isTodayDay = day === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
            const isDropTarget = day && dragOverDay === day;

            return (
              <div
                key={i}
                onClick={() => day && handleDayClick(day)}
                onDragOver={(e) => { if (day) { e.preventDefault(); setDragOverDay(day); } }}
                onDragLeave={() => setDragOverDay(null)}
                onDrop={(e) => day && handleDayDrop(e, day)}
                className={`border-r border-b border-[#1c1c19]/8 transition-colors relative group min-h-[104px] ${day ? 'bg-white cursor-pointer hover:bg-[#fcf9f4]' : 'bg-[#f6f3ee]/60'} ${isTodayDay ? 'bg-[#0f4369]/[0.03] ring-1 ring-inset ring-[#0f4369]/25' : ''} ${isDropTarget ? 'bg-[#0f4369]/10 ring-2 ring-inset ring-[#0f4369]' : ''}`}
              >
                {day && (
                  <div className="h-full flex flex-col p-2">
                    <div className="flex justify-between items-center mb-1.5 px-1">
                      <span className={`text-xs font-semibold tabular-nums ${isTodayDay ? 'bg-[#0f4369] text-white px-2 py-0.5 rounded-full' : 'text-[#72777f]'}`}>
                        {day < 10 ? `0${day}` : day}
                      </span>
                      {isTodayDay && <span className="text-[11px] font-medium text-[#0f4369]">Hoy</span>}
                    </div>

                    <div className="absolute top-[36px] left-0 right-0 flex flex-col py-0.5">
                      {visibleTasks.map((t) => {
                        const start = startOfDay(parseISO(t.fecha_inicio));
                        const end = t.fecha_fin_estimada ? startOfDay(parseISO(t.fecha_fin_estimada)) : start;
                        const current = startOfDay(new Date(year, month, day));

                        const isVisible = current >= start && current <= end;
                        const isStart = isSameDay(current, start);
                        const isEnd = isSameDay(current, end);
                        const color = getStaffColor(t);

                        return (
                          <div
                            key={t.id}
                            draggable={isVisible && isStart}
                            onDragStart={(e) => isVisible && isStart && handleTaskDragStart(e, t)}
                            onDragEnd={handleTaskDragEnd}
                            className="h-6 w-full relative group/task"
                            onMouseEnter={() => isVisible && setHoveredTaskId(t.id)}
                            onMouseLeave={() => setHoveredTaskId(null)}
                            onClick={(e) => { if (isVisible) { e.stopPropagation(); handleTaskClick(t); } }}
                          >
                            {isVisible && (
                              <div className={`absolute inset-0 flex items-center transition-opacity ${t.finished ? 'opacity-40' : 'opacity-100'}`}>
                                <div
                                  className={`absolute rounded-full transition-all duration-150 ${hoveredTaskId === t.id ? 'h-[5px] opacity-100' : 'h-[3px] opacity-55'}`}
                                  style={{
                                    left: isStart ? '12px' : '0',
                                    right: isEnd ? '12px' : '0',
                                    backgroundColor: color,
                                    top: '50%',
                                    transform: 'translateY(-50%)'
                                  }}
                                />
                                {isStart && (
                                  <div
                                    className="absolute left-[8px] w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm z-10"
                                    style={{ backgroundColor: color, top: '50%', transform: 'translateY(-50%)' }}
                                  />
                                )}
                                {isEnd && (
                                  <div
                                    className="absolute right-[8px] w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm z-10"
                                    style={{ backgroundColor: color, top: '50%', transform: 'translateY(-50%)' }}
                                  />
                                )}
                                {isStart && (
                                  <div
                                    className="absolute left-6 truncate text-[11px] font-medium text-[#1c1c19] bg-white/95 px-1.5 py-0.5 rounded-md border border-[#1c1c19]/10 shadow-sm z-10 pointer-events-none whitespace-nowrap max-w-[180px]"
                                    style={{ top: '50%', transform: 'translateY(-50%)' }}
                                  >
                                    {t.name || t.description}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <button
                      onClick={(e) => { e.stopPropagation(); handleDayClick(day); }}
                      className="absolute bottom-1.5 right-1.5 opacity-0 group-hover:opacity-100 p-1 rounded-md bg-[#0f4369] text-white shadow-sm transition-opacity"
                      title="Agregar tarea"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <AiTaskImportModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onImport={handleAiImport}
        staffMembers={staffMembers}
        subProjects={subProjects}
      />
    </div>
  );
}
