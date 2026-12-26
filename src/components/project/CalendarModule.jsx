import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Plus, Loader2, GripVertical, Check, RotateCcw } from 'lucide-react';
import { projectService } from '../../services/projectService';
import { useDispatch } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { openInspector } from '../../store/uiSlice';
import { format, addDays, startOfWeek, isSameDay, isToday, parseISO, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';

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

export default function CalendarModule({ project, onTabChange }) {
  const dispatch = useDispatch();
  const [, setSearchParams] = useSearchParams();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [subProjects, setSubProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hoveredTaskId, setHoveredTaskId] = useState(null);

  // Subtle local DnD state (zero DB schema changes)
  const spOrderKey = `review_calendar_sp_order_${project?.id || 'GLOBAL'}`;
  const [spOrder, setSpOrder] = useState(() => readStorageJSON(spOrderKey, []));
  const [draggedSpId, setDraggedSpId] = useState(null);
  const [dragOverSpId, setDragOverSpId] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  };

  useEffect(() => {
    setSpOrder(readStorageJSON(spOrderKey, []));
  }, [spOrderKey]);

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));
  const weekEnd = addDays(weekStart, 6);

  const visibleTasks = useMemo(() => {
    return tasks.filter(t => {
      if (!t.fecha_inicio) return false;
      const start = parseISO(t.fecha_inicio);
      const end = t.fecha_fin_estimada ? parseISO(t.fecha_fin_estimada) : start;
      return (start <= weekEnd && end >= weekStart);
    });
  }, [tasks, weekStart, weekEnd]);

  const orderedSubProjects = useMemo(() => {
    if (spOrder.length === 0) return subProjects;
    return [...subProjects].sort((a, b) => {
      const idxA = spOrder.indexOf(String(a.id));
      const idxB = spOrder.indexOf(String(b.id));
      if (idxA === -1 && idxB === -1) return 0;
      if (idxA === -1) return 1;
      if (idxB === -1) return -1;
      return idxA - idxB;
    });
  }, [subProjects, spOrder]);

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
      const [tasksData, spData] = await Promise.all([
        projectService.getTasks(project.id),
        projectService.getSpaces()
      ]);
      setTasks(tasksData || []);
      setSubProjects(spData || []);
    } catch (error) {
      console.error("Error loading weekly calendar data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleTaskClick = (task) => {
    dispatch(openInspector({ item: task, type: 'TASK' }));
  };

  const handleDayClick = (day, subProjectId) => {
    const dateStr = format(day, 'yyyy-MM-dd');
    dispatch(openInspector({
      item: {
        id: 'new',
        description: `NUEVA_TAREA_${format(day, 'ddMM')}`,
        name: `NUEVA_TAREA_${format(day, 'ddMM')}`,
        fecha_inicio: dateStr,
        fecha_fin_estimada: dateStr,
        finished: false,
        priority: 'NORMAL',
        project_id: project.id,
        subproject_id: subProjectId || ''
      },
      type: 'TASK'
    }));
  };

  const handleSpDragStart = (e, id) => {
    setDraggedSpId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(id));
  };

  const handleSpDragEnd = () => {
    setDraggedSpId(null);
    setDragOverSpId(null);
  };

  const handleSpDrop = (e, targetId) => {
    e.preventDefault();
    const sourceId = draggedSpId || e.dataTransfer.getData('text/plain');
    setDragOverSpId(null);
    setDraggedSpId(null);
    if (!sourceId || String(sourceId) === String(targetId)) return;

    const currentIds = orderedSubProjects.map(sp => String(sp.id));
    const fromIdx = currentIds.indexOf(String(sourceId));
    const toIdx = currentIds.indexOf(String(targetId));
    if (fromIdx === -1 || toIdx === -1) return;

    const nextOrder = [...currentIds];
    const [moved] = nextOrder.splice(fromIdx, 1);
    nextOrder.splice(toIdx, 0, moved);

    setSpOrder(nextOrder);
    writeStorageJSON(spOrderKey, nextOrder);
    showToast('Orden de sub-proyectos guardado localmente');
  };

  const handleResetSpOrder = () => {
    setSpOrder([]);
    try {
      localStorage.removeItem(spOrderKey);
    } catch {
      // ignore
    }
    showToast('Orden de sub-proyectos restablecido');
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm overflow-hidden relative">
      {toast && (
        <div className="fixed bottom-6 right-6 z-[200] bg-[#1c1c19] text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2 border border-white/10">
          <Check size={14} className="text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header controls */}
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
                {format(weekStart, 'MMMM yyyy', { locale: es })}
              </h2>
            </div>
          </div>

          <div className="h-7 border-l border-[#1c1c19]/10 hidden sm:block" />

          <div className="flex items-center gap-0.5 bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg p-0.5">
            <button onClick={() => setCurrentDate(addDays(currentDate, -7))} className="p-1.5 rounded-md text-[#1c1c19] hover:bg-white hover:shadow-sm transition-all">
              <ChevronLeft size={15} />
            </button>
            <button onClick={() => setCurrentDate(new Date())} className="px-2.5 py-1 rounded-md text-xs font-medium text-[#1c1c19] hover:bg-white hover:shadow-sm transition-all">
              Hoy
            </button>
            <button onClick={() => setCurrentDate(addDays(currentDate, 7))} className="p-1.5 rounded-md text-[#1c1c19] hover:bg-white hover:shadow-sm transition-all">
              <ChevronRight size={15} />
            </button>
          </div>

          <div className="flex bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg p-0.5">
            <button
              onClick={() => onTabChange('mes')}
              className="px-3 py-1 rounded-md text-[#72777f] hover:text-[#1c1c19] text-xs font-medium transition-colors"
            >
              Mes
            </button>
            <button className="px-3 py-1 rounded-md bg-white text-[#0f4369] text-xs font-medium shadow-sm">
              Semana
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {loading && <Loader2 className="animate-spin text-[#0f4369]" size={16} />}
          {spOrder.length > 0 && (
            <button
              onClick={handleResetSpOrder}
              className="px-3 py-2 rounded-lg bg-[#f6f3ee] hover:bg-[#ebe7df] text-[#72777f] hover:text-[#1c1c19] border border-[#1c1c19]/12 text-xs font-medium flex items-center gap-1 transition-colors"
              title="Restablecer orden de sub-proyectos"
            >
              <RotateCcw size={12} /> Orden
            </button>
          )}
          <button
            onClick={() => setSearchParams({ tab: 'datos', subtab: 'cronograma' })}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/15 text-xs font-medium transition-colors"
          >
            Cronograma Entregas
          </button>
          <button
            onClick={() => handleDayClick(new Date())}
            className="px-4 py-2 rounded-lg bg-[#0f4369] hover:bg-[#0a314e] text-white text-xs font-medium shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Plus size={14} /> Nueva Tarea
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="flex-1 overflow-auto bg-[#fcf9f4] relative custom-scrollbar">
        <div className="min-w-[980px] h-full flex flex-col">
          {/* Days Header */}
          <div className="flex border-b border-[#1c1c19]/12 bg-[#f6f3ee] sticky top-0 z-20">
            <div className="w-56 shrink-0 border-r border-[#1c1c19]/12 px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-[#72777f]">
              Sub-Proyectos / Unidades
            </div>
            <div className="flex-1 grid grid-cols-7 divide-x divide-[#1c1c19]/8">
              {weekDays.map(day => {
                const today = isToday(day);
                return (
                  <div key={day.toString()} className={`py-2.5 px-2 text-center transition-colors ${today ? 'bg-[#0f4369]/8' : ''}`}>
                    <div className={`text-xs font-semibold capitalize ${today ? 'text-[#0f4369]' : 'text-[#1c1c19]/75'}`}>
                      {format(day, 'eee d', { locale: es })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Rows by SubProject */}
          <div className="flex-1 divide-y divide-[#1c1c19]/8 bg-white">
            {orderedSubProjects.map(sp => {
              const isDragged = String(draggedSpId) === String(sp.id);
              const isDragOver = String(dragOverSpId) === String(sp.id) && String(draggedSpId) !== String(sp.id);

              return (
                <div
                  key={sp.id}
                  draggable
                  onDragStart={(e) => handleSpDragStart(e, sp.id)}
                  onDragEnd={handleSpDragEnd}
                  onDragOver={(e) => { e.preventDefault(); setDragOverSpId(sp.id); }}
                  onDragLeave={() => setDragOverSpId(null)}
                  onDrop={(e) => handleSpDrop(e, sp.id)}
                  className={`flex min-h-[88px] group hover:bg-[#fcf9f4] transition-colors ${isDragged ? 'opacity-40' : ''} ${isDragOver ? 'shadow-[inset_0_2px_0_0_#0f4369]' : ''}`}
                >
                  <div className="w-56 shrink-0 border-r border-[#1c1c19]/10 px-3 py-3 bg-[#f6f3ee]/40 flex items-center gap-2">
                    <div className="text-[#72777f]/40 group-hover:text-[#0f4369] cursor-grab active:cursor-grabbing shrink-0" title="Arrastrar para reordenar fila">
                      <GripVertical size={14} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#1c1c19] truncate">{sp.name}</div>
                      <div className="text-[11px] text-[#72777f] truncate mt-0.5">{sp.responsable || 'Sin asignar'}</div>
                    </div>
                  </div>
                  <div className="flex-1 grid grid-cols-7 divide-x divide-[#1c1c19]/6 relative">
                    {weekDays.map((day, idx) => {
                      const today = isToday(day);
                      return (
                        <div
                          key={idx}
                          className={`py-1 px-0 relative flex flex-col min-h-[96px] cursor-pointer ${today ? 'bg-[#0f4369]/[0.03]' : ''}`}
                          onClick={() => handleDayClick(day, sp.id)}
                        >
                          <div className="absolute top-0 left-0 right-0 flex flex-col py-1.5">
                            {visibleTasks.filter(t => t.subproject_id === sp.id).map((task) => {
                              const start = startOfDay(parseISO(task.fecha_inicio));
                              const end = task.fecha_fin_estimada ? startOfDay(parseISO(task.fecha_fin_estimada)) : start;
                              const current = startOfDay(day);

                              const isVisible = current >= start && current <= end;
                              const isStart = isSameDay(current, start);
                              const isEnd = isSameDay(current, end);
                              const color = getStaffColor(task);

                              return (
                                <div
                                  key={task.id}
                                  className="h-6 w-full relative group/task"
                                  onMouseEnter={() => isVisible && setHoveredTaskId(task.id)}
                                  onMouseLeave={() => setHoveredTaskId(null)}
                                  onClick={(e) => { if (isVisible) { e.stopPropagation(); handleTaskClick(task); } }}
                                >
                                  {isVisible && (
                                    <div className={`absolute inset-0 flex items-center transition-opacity ${task.finished ? 'opacity-40' : 'opacity-100'}`}>
                                      <div
                                        className={`absolute rounded-full transition-all duration-150 ${hoveredTaskId === task.id ? 'h-[5px] opacity-100' : 'h-[3px] opacity-55'}`}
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
                                          className="absolute left-6 truncate text-[11px] font-medium text-[#1c1c19] bg-white/95 px-1.5 py-0.5 rounded-md border border-[#1c1c19]/10 shadow-sm z-10 pointer-events-none whitespace-nowrap max-w-[150px]"
                                          style={{ top: '50%', transform: 'translateY(-50%)' }}
                                        >
                                          {task.name || task.description}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDayClick(day, sp.id); }}
                            className="absolute bottom-1.5 right-1.5 opacity-0 group-hover:opacity-100 p-1 rounded-md bg-[#0f4369] text-white shadow-sm transition-opacity"
                            title="Agregar tarea"
                          >
                            <Plus size={11} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
