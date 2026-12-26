import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Home,
  Plus,
  Search,
  ChevronRight,
  Trash2,
  Loader2,
  Calendar,
  X,
  FileText,
  Save,
  ListChecks,
  Layers,
  Building2,
  GripVertical,
  RotateCcw,
  CheckCircle2,
  ExternalLink,
  AlertTriangle
} from 'lucide-react';
import { format } from 'date-fns';
import { projectService } from '../../services/projectService';
import { levelsService } from '../../services/levelsService';
import { useDispatch } from 'react-redux';
import { openInspector } from '../../store/uiSlice';
import SearchableSpaceSelector from '../common/SearchableSpaceSelector';
import HouseGanttModal from './HouseGanttModal';
import HouseReportModal from './HouseReportModal';
import SpacesView from '../../pages/SpacesView';
import ComponentsView from '../../pages/ComponentsView';

const getHousesOrderKey = (projectId) => `review_houses_order_${projectId || 'GLOBAL'}`;

const readSavedOrder = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const Modal = ({ isOpen, onClose, title, subtitle, children, footer }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#1c1c19]/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl border border-[#1c1c19]/12 w-full max-w-md shadow-2xl overflow-hidden">
        <div className="flex justify-between items-center px-5 py-4 border-b border-[#1c1c19]/10 bg-[#f6f3ee]">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#1c1c19] truncate">{title}</h3>
            {subtitle && <p className="text-xs text-[#72777f] mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white transition-colors"
            title="Cerrar"
          >
            <X size={16} />
          </button>
        </div>
        <div className="p-5">
          {children}
        </div>
        {footer && (
          <div className="px-5 py-3.5 border-t border-[#1c1c19]/10 bg-[#f6f3ee] flex justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default function HousesModule({ project }) {
  const orderStorageKey = getHousesOrderKey(project?.id);

  const [selectedHouse, setSelectedHouse] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [houses, setHouses] = useState([]);
  const [houseTasks, setHouseTasks] = useState([]);
  const [stages, setStages] = useState([]);
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState('proyecto');
  const [staffers, setStaffers] = useState([]);
  const [modals, setModals] = useState({
    addSpace: false,
    addTask: false,
    addLevel: false,
    confirmDelete: null,
    gantt: false,
    report: false
  });

  // Drag & Drop ordering state (localStorage only, zero DB changes)
  const [customOrder, setCustomOrder] = useState(() => readSavedOrder(orderStorageKey));
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const [newLevelForm, setNewLevelForm] = useState({
    indice: '',
    nombre: '',
    elevacion: '',
    descripcion: ''
  });
  const [creatingLevel, setCreatingLevel] = useState(false);

  const [detailForm, setDetailForm] = useState({
    name: '',
    responsable: '',
    etapa: '',
    level_id: '',
    materialesConstantes: [],
    presentacionesEspacio: [],
    hasChanges: false,
    saving: false
  });

  const [formData, setFormData] = useState({
    spaceName: '',
    taskTitle: '',
    submitting: false,
    error: null
  });

  const dispatch = useDispatch();

  useEffect(() => {
    setCustomOrder(readSavedOrder(getHousesOrderKey(project?.id)));
  }, [project?.id]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  };

  const handleInspect = (item, type) => {
    dispatch(openInspector({ item, type }));
  };

  const loadData = async () => {
    if (!project?.id) return;
    try {
      setLoading(true);
      const [spacesData, stagesData, staffData, levelsData] = await Promise.all([
        projectService.getSpaces(project.id),
        projectService.getStages().catch(() => []),
        projectService.getStaff().catch(() => []),
        levelsService.getLevels(project.id).catch(() => [])
      ]);
      setHouses(spacesData || []);
      setStages(stagesData || []);
      setStaffers(staffData || []);
      setLevels(levelsData || []);
    } catch (error) {
      console.error("Error fetching project data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const handleUpdate = () => {
      loadData();
      if (selectedHouse?.id) {
        fetchSelectedHouseTasks(selectedHouse.id);
      }
    };
    window.addEventListener('taskUpdated', handleUpdate);
    return () => window.removeEventListener('taskUpdated', handleUpdate);
  }, [project?.id, selectedHouse?.id]);

  const fetchSelectedHouseTasks = async (houseId) => {
    if (!houseId) {
      setHouseTasks([]);
      return;
    }
    try {
      setTasksLoading(true);
      const tasks = await projectService.getTasksBySpace(houseId);
      setHouseTasks(tasks || []);
    } catch (error) {
      console.error("Error fetching house tasks:", error);
    } finally {
      setTasksLoading(false);
    }
  };

  useEffect(() => {
    fetchSelectedHouseTasks(selectedHouse?.id);

    if (selectedHouse) {
      let parsedDatos = {};
      try {
        parsedDatos = typeof selectedHouse.Datos === 'string' ? JSON.parse(selectedHouse.Datos) : (selectedHouse.Datos || {});
      } catch {
        parsedDatos = {};
      }

      setDetailForm({
        name: selectedHouse.name || '',
        responsable: selectedHouse.responsable || '',
        etapa: parsedDatos.etapa || 'Planificación',
        level_id: parsedDatos.level_id || '',
        materialesConstantes: parsedDatos.materialesConstantes || [],
        presentacionesEspacio: parsedDatos.presentacionesEspacio || [],
        hasChanges: false,
        saving: false
      });
    }
  }, [selectedHouse?.id]);

  const orderedHouses = useMemo(() => {
    if (customOrder.length === 0) return houses;
    const orderMap = new Map(customOrder.map((id, idx) => [id, idx]));
    return [...houses].sort((a, b) => {
      const idxA = orderMap.has(a.id) ? orderMap.get(a.id) : Number.MAX_SAFE_INTEGER;
      const idxB = orderMap.has(b.id) ? orderMap.get(b.id) : Number.MAX_SAFE_INTEGER;
      return idxA - idxB;
    });
  }, [houses, customOrder]);

  const isSearching = searchQuery.trim().length > 0;
  const filteredHouses = orderedHouses.filter(h =>
    (h.name || '').toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  // Drag & Drop handlers
  const handleDragStart = (e, id) => {
    if (isSearching) return;
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e, id) => {
    if (isSearching || !draggedId || draggedId === id) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverId !== id) setDragOverId(id);
  };

  const handleDrop = (e, targetId) => {
    e.preventDefault();
    if (isSearching) return;
    const sourceId = draggedId || e.dataTransfer.getData('text/plain');
    if (!sourceId || sourceId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }

    const ids = orderedHouses.map(h => h.id);
    const fromIdx = ids.indexOf(sourceId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }

    const next = [...ids];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);

    setCustomOrder(next);
    try {
      localStorage.setItem(orderStorageKey, JSON.stringify(next));
    } catch (err) {
      console.warn('No se pudo guardar el orden de sub-proyectos:', err);
    }
    setDraggedId(null);
    setDragOverId(null);
    showToast('Orden de unidades actualizado');
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleResetOrder = () => {
    setCustomOrder([]);
    try {
      localStorage.removeItem(orderStorageKey);
    } catch (err) {
      console.warn('No se pudo restablecer el orden:', err);
    }
    showToast('Orden restablecido');
  };

  const handleDetailChange = (field, value) => {
    setDetailForm(prev => ({ ...prev, [field]: value, hasChanges: true }));
  };

  const handleAddMaterial = () => {
    setDetailForm(prev => ({
      ...prev,
      materialesConstantes: [...prev.materialesConstantes, { categoria: '', nombre: '', observaciones: '' }],
      hasChanges: true
    }));
  };

  const handleUpdateMaterial = (index, field, value) => {
    const updated = [...detailForm.materialesConstantes];
    updated[index] = { ...updated[index], [field]: value };
    setDetailForm(prev => ({ ...prev, materialesConstantes: updated, hasChanges: true }));
  };

  const handleRemoveMaterial = (index) => {
    setDetailForm(prev => ({
      ...prev,
      materialesConstantes: prev.materialesConstantes.filter((_, i) => i !== index),
      hasChanges: true
    }));
  };

  const handleAddLink = () => {
    setDetailForm(prev => ({
      ...prev,
      presentacionesEspacio: [...prev.presentacionesEspacio, { espacio: '', link: '', fechaActualizacion: '' }],
      hasChanges: true
    }));
  };

  const handleUpdateLink = (index, field, value) => {
    const updated = [...detailForm.presentacionesEspacio];
    updated[index] = { ...updated[index], [field]: value };
    setDetailForm(prev => ({ ...prev, presentacionesEspacio: updated, hasChanges: true }));
  };

  const handleRemoveLink = (index) => {
    setDetailForm(prev => ({
      ...prev,
      presentacionesEspacio: prev.presentacionesEspacio.filter((_, i) => i !== index),
      hasChanges: true
    }));
  };

  const handleSaveDetails = async () => {
    if (!selectedHouse?.id) return;
    try {
      setDetailForm(prev => ({ ...prev, saving: true }));
      const newDatos = {
        etapa: detailForm.etapa,
        level_id: detailForm.level_id,
        materialesConstantes: detailForm.materialesConstantes,
        presentacionesEspacio: detailForm.presentacionesEspacio
      };

      const updates = {
        name: detailForm.name,
        responsable: detailForm.responsable || null,
        Datos: JSON.stringify(newDatos)
      };

      await projectService.updateSpace(selectedHouse.id, updates);
      const updatedHouse = { ...selectedHouse, ...updates, stage: detailForm.etapa };
      setHouses(houses.map(h => h.id === selectedHouse.id ? updatedHouse : h));
      setSelectedHouse(updatedHouse);
      setDetailForm(prev => ({ ...prev, saving: false, hasChanges: false }));
      showToast('Cambios guardados');
    } catch (error) {
      console.error("Error saving details:", error);
      alert("Error al guardar cambios");
      setDetailForm(prev => ({ ...prev, saving: false }));
    }
  };

  const handleAddSpace = async () => {
    if (!formData.spaceName.trim()) return;
    try {
      setFormData({ ...formData, submitting: true, error: null });
      const newSpace = await projectService.createSpace({
        name: formData.spaceName,
        description: `${project.name} - Unidad ${formData.spaceName}`,
        espacios: [],
        Tasks: []
      });
      setHouses([...houses, newSpace]);
      setSelectedHouse(newSpace);
      setModals({ ...modals, addSpace: false });
      setFormData({ ...formData, spaceName: '', submitting: false });
      showToast('Unidad creada correctamente');
    } catch (error) {
      console.error("Error creating sub-project:", error);
      setFormData({ ...formData, error: "No se pudo crear la unidad", submitting: false });
    }
  };

  const handleAddTask = async () => {
    if (!selectedHouse || !formData.taskTitle.trim()) return;
    try {
      setFormData({ ...formData, submitting: true, error: null });
      const newTask = await projectService.createTask({
        subproject_id: selectedHouse.id,
        description: formData.taskTitle,
        finished: false,
        priority: 'Media',
        progress: 0
      });
      setHouseTasks([newTask, ...houseTasks]);
      const updatedHouses = houses.map(h =>
        h.id === selectedHouse.id ? { ...h, tasks: (h.tasks || 0) + 1 } : h
      );
      setHouses(updatedHouses);
      setSelectedHouse({ ...selectedHouse, tasks: (selectedHouse.tasks || 0) + 1 });
      setModals({ ...modals, addTask: false });
      setFormData({ ...formData, taskTitle: '', submitting: false });
      showToast('Actividad agregada');
    } catch (error) {
      console.error("Error creating task:", error);
      setFormData({ ...formData, error: "No se pudo crear la tarea", submitting: false });
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm("¿Eliminar esta tarea?")) return;
    try {
      await projectService.deleteTask(taskId);
      setHouseTasks(houseTasks.filter(t => t.id !== taskId));
      const updatedHouses = houses.map(h =>
        h.id === selectedHouse.id ? { ...h, tasks: Math.max(0, (h.tasks || 0) - 1) } : h
      );
      setHouses(updatedHouses);
      setSelectedHouse({ ...selectedHouse, tasks: Math.max(0, (selectedHouse.tasks || 0) - 1) });
      showToast('Tarea eliminada');
    } catch (error) {
      console.error("Error deleting task:", error);
      alert("Error al eliminar la tarea");
    }
  };

  const executeDelete = async () => {
    if (!modals.confirmDelete) return;
    try {
      setFormData({ ...formData, submitting: true });
      await projectService.deleteSpace(modals.confirmDelete);
      setHouses(houses.filter(h => h.id !== modals.confirmDelete));
      if (selectedHouse?.id === modals.confirmDelete) setSelectedHouse(null);
      setModals({ ...modals, confirmDelete: null });
      showToast('Unidad eliminada');
    } catch (error) {
      console.error("Error deleting space:", error);
      setFormData({ ...formData, error: "Error al eliminar" });
      alert("No se pudo eliminar la unidad. Verifique si tiene tareas asociadas.");
    } finally {
      setFormData({ ...formData, submitting: false });
    }
  };

  const handleCreateLevel = async () => {
    if (!newLevelForm.nombre.trim() || !project?.id) {
      alert("El nombre del nivel es obligatorio.");
      return;
    }
    setCreatingLevel(true);
    try {
      const payload = {
        project_id: project.id,
        nombre: newLevelForm.nombre.trim(),
        indice: newLevelForm.indice ? parseInt(newLevelForm.indice, 10) : levels.length + 1,
        elevacion: newLevelForm.elevacion || null,
        descripcion: newLevelForm.descripcion || null,
        parent_id: null
      };
      const newLevel = await levelsService.createLevel(payload);
      const updatedLevels = [...levels, newLevel].sort((a, b) => (a.indice || 0) - (b.indice || 0));
      setLevels(updatedLevels);
      handleDetailChange('level_id', newLevel.id);
      setNewLevelForm({ indice: '', nombre: '', elevacion: '', descripcion: '' });
      setModals(m => ({ ...m, addLevel: false }));
      showToast('Nivel creado y asignado');
    } catch (err) {
      console.error('Error creating level:', err);
      alert('No se pudo crear el nivel.');
    } finally {
      setCreatingLevel(false);
    }
  };

  const getStageBadgeClass = (etapa) => {
    switch (etapa) {
      case 'Entrega':
        return 'bg-[#16a34a]/10 text-[#15803d] border-[#16a34a]/20';
      case 'Acabados':
        return 'bg-[#0f4369]/10 text-[#0f4369] border-[#0f4369]/20';
      case 'Obra Negra':
        return 'bg-[#ea580c]/10 text-[#c2410c] border-[#ea580c]/20';
      default:
        return 'bg-[#f6f3ee] text-[#72777f] border-[#1c1c19]/12';
    }
  };

  if (loading) return (
    <div className="flex-1 flex flex-col items-center justify-center gap-2 bg-[#fcf9f4] text-[#72777f]">
      <Loader2 size={24} className="animate-spin text-[#0f4369]" />
      <span className="text-xs font-medium">Cargando sub-proyectos...</span>
    </div>
  );

  return (
    <div className="flex h-full bg-[#fcf9f4] text-[#1c1c19] overflow-hidden border-t border-[#1c1c19]/12 relative">
      {/* Inline Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[180] flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0f4369] text-white text-xs font-medium shadow-lg">
          <CheckCircle2 size={15} />
          <span>{toast}</span>
        </div>
      )}

      {/* Sidebar */}
      <aside className="w-64 lg:w-72 border-r border-[#1c1c19]/12 flex flex-col bg-[#f6f3ee]/70 shrink-0">
        <div className="p-3.5 border-b border-[#1c1c19]/12 bg-white space-y-2.5">
          <div className="flex justify-between items-center gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Home size={15} className="text-[#0f4369] shrink-0" />
              <h3 className="text-xs font-semibold text-[#1c1c19] truncate">Sub-proyectos</h3>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#f6f3ee] text-[#72777f] border border-[#1c1c19]/10">
                {houses.length}
              </span>
            </div>
            <button
              onClick={() => setModals({ ...modals, addSpace: true })}
              className="p-1.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0c3554] transition-all shadow-sm"
              title="Nueva unidad"
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
            <input
              type="text"
              placeholder="Buscar unidad..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg text-xs text-[#1c1c19] placeholder:text-[#72777f] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#72777f]">
            <span>{isSearching ? `${filteredHouses.length} resultado${filteredHouses.length === 1 ? '' : 's'}` : 'Arrastra para reordenar'}</span>
            {customOrder.length > 0 && (
              <button
                onClick={handleResetOrder}
                className="inline-flex items-center gap-1 font-medium text-[#0f4369] hover:underline"
              >
                <RotateCcw size={11} />
                Restablecer
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-2.5 space-y-1.5">
          {filteredHouses.length === 0 ? (
            <div className="p-5 text-center rounded-xl border border-dashed border-[#1c1c19]/15 bg-white/60">
              <Building2 size={20} className="mx-auto text-[#72777f]/50 mb-1.5" />
              <p className="text-xs font-medium text-[#72777f]">Sin unidades</p>
            </div>
          ) : (
            filteredHouses.map(house => {
              const isSelected = selectedHouse?.id === house.id;
              const isDragging = draggedId === house.id;
              const isDropTarget = dragOverId === house.id && draggedId !== house.id;
              let etapa = '';
              try {
                const parsed = typeof house.Datos === 'string' ? JSON.parse(house.Datos) : (house.Datos || {});
                etapa = parsed.etapa || '';
              } catch {
                etapa = '';
              }

              return (
                <div
                  key={house.id}
                  draggable={!isSearching}
                  onDragStart={(e) => handleDragStart(e, house.id)}
                  onDragOver={(e) => handleDragOver(e, house.id)}
                  onDragLeave={() => { if (dragOverId === house.id) setDragOverId(null); }}
                  onDrop={(e) => handleDrop(e, house.id)}
                  onDragEnd={handleDragEnd}
                  onClick={() => setSelectedHouse(house)}
                  className={`group rounded-xl p-2.5 border transition-all cursor-pointer flex items-center gap-2
                    ${isSelected
                      ? 'bg-white border-[#0f4369] shadow-sm ring-1 ring-[#0f4369]/15'
                      : 'bg-white/85 border-[#1c1c19]/12 hover:bg-white hover:border-[#0f4369]/35'}
                    ${isDragging ? 'opacity-40 scale-[0.98]' : ''}
                    ${isDropTarget ? 'border-t-2 border-t-[#0f4369] bg-[#0f4369]/5' : ''}`}
                >
                  <span
                    className={`text-[#72777f]/45 group-hover:text-[#0f4369] shrink-0 transition-colors ${isSearching ? 'opacity-20' : 'cursor-grab active:cursor-grabbing'}`}
                    title={isSearching ? 'Limpia la búsqueda para reordenar' : 'Arrastrar para reordenar'}
                  >
                    <GripVertical size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#1c1c19] truncate">{house.name}</div>
                    {etapa && (
                      <div className="text-[11px] text-[#72777f] truncate mt-0.5">{etapa}</div>
                    )}
                  </div>
                  <ChevronRight size={14} className={`shrink-0 transition-colors ${isSelected ? 'text-[#0f4369]' : 'text-[#72777f]/40'}`} />
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Detail Panel */}
      <div className="flex-1 flex flex-col bg-[#fcf9f4] overflow-hidden relative">
        {selectedHouse ? (
          <div className="relative h-full flex flex-col z-10">
            {/* Clean White Header */}
            <div className="px-5 py-3.5 border-b border-[#1c1c19]/12 bg-white flex flex-wrap justify-between items-center gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
                  <Building2 size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-[#1c1c19] truncate">{selectedHouse.name}</h2>
                    {detailForm.etapa && (
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${getStageBadgeClass(detailForm.etapa)}`}>
                        {detailForm.etapa}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#72777f] truncate">
                    {houseTasks.length} {houseTasks.length === 1 ? 'actividad' : 'actividades'} registradas
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setModals(prev => ({ ...prev, gantt: true }))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f6f3ee] hover:bg-[#eae5dc] border border-[#1c1c19]/12 text-xs font-medium text-[#1c1c19] transition-all"
                >
                  <Calendar size={14} className="text-[#0f4369]" />
                  <span>Cronograma</span>
                </button>
                <button
                  onClick={() => setModals(prev => ({ ...prev, report: true }))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f6f3ee] hover:bg-[#eae5dc] border border-[#1c1c19]/12 text-xs font-medium text-[#1c1c19] transition-all"
                >
                  <FileText size={14} className="text-[#0f4369]" />
                  <span>Informe</span>
                </button>
                <button
                  onClick={handleSaveDetails}
                  disabled={detailForm.saving || !detailForm.hasChanges}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all shadow-sm
                    ${detailForm.hasChanges
                      ? 'bg-[#0f4369] text-white hover:bg-[#0c3554]'
                      : 'bg-[#f6f3ee] text-[#72777f] border border-[#1c1c19]/10 opacity-60 cursor-not-allowed shadow-none'}`}
                >
                  {detailForm.saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                  <span>Guardar cambios</span>
                </button>
                <button
                  onClick={() => setModals({ ...modals, confirmDelete: selectedHouse.id })}
                  className="p-1.5 rounded-lg border border-[#1c1c19]/12 text-[#72777f] hover:text-[#dc2626] hover:bg-[#fee2e2]/70 hover:border-[#dc2626]/30 transition-all"
                  title="Eliminar unidad"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            {/* Underline Sub-tabs */}
            <div className="px-5 bg-white border-b border-[#1c1c19]/12 flex gap-1 shrink-0">
              {[
                { id: 'proyecto', label: 'General', icon: <Layers size={14} /> },
                { id: 'tareas', label: 'Actividades', icon: <ListChecks size={14} /> },
                { id: 'espacios', label: 'Espacios', icon: <Building2 size={14} /> }
              ].map(tab => {
                const isActive = activeSubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveSubTab(tab.id)}
                    className={`relative px-3.5 py-2.5 flex items-center gap-1.5 text-xs font-medium transition-colors
                      ${isActive ? 'text-[#0f4369]' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {isActive && <span className="absolute bottom-0 left-1 right-1 h-0.5 rounded-full bg-[#0f4369]" />}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {activeSubTab === 'espacios' ? (
                <SpacesView subProjectId={selectedHouse?.id} projectId={project?.id} />
              ) : activeSubTab === 'proyecto' ? (
                <div className="max-w-6xl mx-auto p-5 lg:p-6 grid grid-cols-12 gap-5">
                  {/* Left Column */}
                  <div className="col-span-12 lg:col-span-4 space-y-5">
                    <section className="bg-white rounded-xl border border-[#1c1c19]/12 p-5 shadow-sm">
                      <h4 className="text-xs font-semibold text-[#1c1c19] mb-4 pb-2.5 border-b border-[#1c1c19]/10">
                        Configuración de unidad
                      </h4>
                      <div className="space-y-3.5">
                        <div>
                          <label className="block text-[11px] font-medium text-[#72777f] mb-1">Nombre</label>
                          <input
                            type="text"
                            value={detailForm.name}
                            onChange={(e) => handleDetailChange('name', e.target.value)}
                            className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#72777f] mb-1">Responsable</label>
                          <select
                            value={detailForm.responsable}
                            onChange={(e) => handleDetailChange('responsable', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all"
                          >
                            <option value="">No asignado</option>
                            {staffers.map(s => (
                              <option key={s.id} value={s.id}>{s.name || s.nombre}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#72777f] mb-1">Etapa actual</label>
                          <select
                            value={detailForm.etapa}
                            onChange={(e) => handleDetailChange('etapa', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all"
                          >
                            <option value="Planificación">Planificación</option>
                            <option value="Obra Negra">Obra Negra</option>
                            <option value="Acabados">Acabados</option>
                            <option value="Entrega">Entrega</option>
                          </select>
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-[11px] font-medium text-[#72777f]">Nivel asociado</label>
                            <button
                              type="button"
                              onClick={() => setModals(m => ({ ...m, addLevel: true }))}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0f4369] hover:underline"
                              title="Crear nuevo nivel"
                            >
                              <Plus size={12} /> Nuevo nivel
                            </button>
                          </div>
                          <select
                            value={detailForm.level_id}
                            onChange={(e) => handleDetailChange('level_id', e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all"
                          >
                            <option value="">Seleccionar nivel</option>
                            {levels.map(l => (
                              <option key={l.id} value={l.id}>{l.nombre}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </section>

                    <section className="bg-white rounded-xl border border-[#1c1c19]/12 p-5 shadow-sm">
                      <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-[#1c1c19]/10">
                        <h4 className="text-xs font-semibold text-[#1c1c19]">Presentaciones</h4>
                        <button
                          onClick={handleAddLink}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-[#0f4369] bg-[#0f4369]/8 hover:bg-[#0f4369]/15 transition-colors"
                        >
                          <Plus size={12} /> Añadir
                        </button>
                      </div>
                      <div className="space-y-2">
                        {detailForm.presentacionesEspacio.length === 0 ? (
                          <p className="text-[11px] text-[#72777f] text-center py-3">Sin enlaces de presentación.</p>
                        ) : detailForm.presentacionesEspacio.map((pres, idx) => (
                          <div key={idx} className="flex items-center gap-2 group p-2 rounded-lg bg-[#fcf9f4] border border-[#1c1c19]/10">
                            <div className="w-[45%]">
                              <SearchableSpaceSelector
                                value={pres.espacio}
                                onChange={(val) => handleUpdateLink(idx, 'espacio', val)}
                                spaces={selectedHouse.espacios || []}
                                className="h-[30px] text-xs"
                              />
                            </div>
                            <input
                              type="url"
                              value={pres.link}
                              onChange={(e) => handleUpdateLink(idx, 'link', e.target.value)}
                              placeholder="https://..."
                              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg border border-[#1c1c19]/12 bg-white focus:outline-none focus:border-[#0f4369]/40"
                            />
                            {pres.link && (
                              <a
                                href={pres.link}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1 text-[#72777f] hover:text-[#0f4369] transition-colors"
                                title="Abrir enlace"
                              >
                                <ExternalLink size={13} />
                              </a>
                            )}
                            <button
                              onClick={() => handleRemoveLink(idx)}
                              className="p-1 rounded-md text-[#72777f] hover:text-[#dc2626] hover:bg-[#fee2e2]/70 transition-colors"
                              title="Eliminar enlace"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>

                  {/* Right Column - Materials */}
                  <div className="col-span-12 lg:col-span-8">
                    <section className="bg-white rounded-xl border border-[#1c1c19]/12 p-5 shadow-sm">
                      <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-[#1c1c19]/10">
                        <div>
                          <h4 className="text-xs font-semibold text-[#1c1c19]">Materiales constantes</h4>
                          <p className="text-[11px] text-[#72777f] mt-0.5">Especificaciones recurrentes para esta unidad</p>
                        </div>
                        <button
                          onClick={handleAddMaterial}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] shadow-sm transition-all"
                        >
                          <Plus size={13} /> Agregar ítem
                        </button>
                      </div>

                      {detailForm.materialesConstantes.length === 0 ? (
                        <div className="p-8 rounded-xl border border-dashed border-[#1c1c19]/15 bg-[#fcf9f4] text-center">
                          <p className="text-xs font-medium text-[#72777f]">No hay materiales registrados aún.</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="grid grid-cols-12 gap-2.5 px-2 text-[11px] font-medium text-[#72777f]">
                            <div className="col-span-3">Categoría</div>
                            <div className="col-span-5">Especificación técnica</div>
                            <div className="col-span-3">Observaciones</div>
                            <div className="col-span-1" />
                          </div>
                          {detailForm.materialesConstantes.map((mat, idx) => (
                            <div key={idx} className="grid grid-cols-12 gap-2.5 items-center group">
                              <div className="col-span-3">
                                <input
                                  type="text"
                                  value={mat.categoria}
                                  onChange={(e) => handleUpdateMaterial(idx, 'categoria', e.target.value.toUpperCase())}
                                  placeholder="Ej: PISOS"
                                  className="w-full px-2.5 py-2 text-xs font-medium rounded-lg border border-[#1c1c19]/12 bg-[#fcf9f4] focus:bg-white focus:outline-none focus:border-[#0f4369]/40 transition-all"
                                />
                              </div>
                              <div className="col-span-5">
                                <input
                                  type="text"
                                  value={mat.nombre}
                                  onChange={(e) => handleUpdateMaterial(idx, 'nombre', e.target.value.toUpperCase())}
                                  placeholder="Descripción del material..."
                                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#1c1c19]/12 bg-white focus:outline-none focus:border-[#0f4369]/40 transition-all"
                                />
                              </div>
                              <div className="col-span-3">
                                <input
                                  type="text"
                                  value={mat.observaciones}
                                  onChange={(e) => handleUpdateMaterial(idx, 'observaciones', e.target.value.toUpperCase())}
                                  placeholder="Notas..."
                                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#1c1c19]/12 bg-white text-[#72777f] focus:text-[#1c1c19] focus:outline-none focus:border-[#0f4369]/40 transition-all"
                                />
                              </div>
                              <div className="col-span-1 flex justify-end">
                                <button
                                  onClick={() => handleRemoveMaterial(idx)}
                                  className="p-1.5 rounded-lg text-[#72777f] hover:text-[#dc2626] hover:bg-[#fee2e2]/70 transition-colors"
                                  title="Eliminar ítem"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>
                </div>
              ) : (
                <div className="max-w-6xl mx-auto p-5 lg:p-6 space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-sm font-semibold text-[#1c1c19]">Actividades y tareas</h4>
                      <p className="text-xs text-[#72777f] mt-0.5">Haz clic en una fila para abrir el inspector de detalles</p>
                    </div>
                    <button
                      onClick={() => setModals({ ...modals, addTask: true })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] shadow-sm transition-all"
                    >
                      <Plus size={14} /> Nueva tarea
                    </button>
                  </div>

                  {tasksLoading ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-2 text-[#72777f] bg-white rounded-xl border border-[#1c1c19]/12">
                      <Loader2 size={22} className="animate-spin text-[#0f4369]" />
                      <span className="text-xs">Cargando actividades...</span>
                    </div>
                  ) : houseTasks.length === 0 ? (
                    <div className="p-10 rounded-xl border border-dashed border-[#1c1c19]/15 bg-white text-center">
                      <ListChecks size={24} className="mx-auto text-[#72777f]/50 mb-2" />
                      <p className="text-xs font-medium text-[#72777f]">No hay actividades registradas para esta unidad.</p>
                    </div>
                  ) : (
                    <div className="bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm overflow-hidden">
                      <div className="grid grid-cols-12 gap-4 px-4 py-2.5 bg-[#f6f3ee] border-b border-[#1c1c19]/10 text-[11px] font-semibold text-[#72777f]">
                        <div className="col-span-3">Actividad</div>
                        <div className="col-span-4">Descripción técnica</div>
                        <div className="col-span-2">Duración</div>
                        <div className="col-span-3 text-right">Cronograma</div>
                      </div>

                      <div className="divide-y divide-[#1c1c19]/8">
                        {houseTasks.map((task, i) => {
                          const start = task.fecha_inicio ? new Date(task.fecha_inicio) : null;
                          const end = task.fecha_fin_estimada ? new Date(task.fecha_fin_estimada) : start;
                          const durationDays = (start && end) ? Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1 : 0;

                          return (
                            <div
                              key={task.id || i}
                              onClick={() => handleInspect(task, 'TASK')}
                              className="grid grid-cols-12 gap-4 items-center px-4 py-3 hover:bg-[#fcf9f4] transition-all cursor-pointer group"
                            >
                              <div className="col-span-3 flex items-center gap-2.5 min-w-0">
                                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${task.finished ? 'bg-[#16a34a]' : 'bg-[#0f4369]'}`} />
                                <div className="min-w-0">
                                  <p className="font-medium text-xs text-[#1c1c19] truncate">
                                    {task.name || 'Sin nombre'}
                                  </p>
                                  <p className="text-[11px] text-[#72777f] truncate">
                                    Ref: {task.id?.slice(0, 8)}
                                  </p>
                                </div>
                              </div>

                              <div className="col-span-4">
                                <p className="text-xs text-[#72777f] line-clamp-2 leading-relaxed">
                                  {task.description || 'Sin descripción'}
                                </p>
                              </div>

                              <div className="col-span-2">
                                <div className="flex flex-col">
                                  <span className="text-xs font-semibold text-[#0f4369]">
                                    {durationDays} {durationDays === 1 ? 'día' : 'días'}
                                  </span>
                                  <span className="text-[11px] text-[#72777f]">Estimado</span>
                                </div>
                              </div>

                              <div className="col-span-3">
                                <div className="flex flex-col items-end">
                                  <div className="flex items-center gap-1.5 mb-1.5">
                                    <span className="text-[11px] font-medium bg-[#f6f3ee] text-[#1c1c19] px-2 py-0.5 rounded-md border border-[#1c1c19]/10">
                                      {start ? format(start, 'dd.MM.yy') : '--'}
                                    </span>
                                    <ChevronRight size={12} className="text-[#72777f]/50" />
                                    <span className="text-[11px] font-medium bg-[#1c1c19] text-white px-2 py-0.5 rounded-md">
                                      {end ? format(end, 'dd.MM.yy') : '--'}
                                    </span>
                                  </div>
                                  <div className="w-full h-1.5 bg-[#f6f3ee] rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full ${task.finished ? 'bg-[#16a34a]' : 'bg-[#0f4369]'}`}
                                      style={{ width: `${Math.min(100, (durationDays / 30) * 100)}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 rounded-2xl bg-white border border-[#1c1c19]/12 shadow-sm flex items-center justify-center mb-4">
              <Home size={28} className="text-[#0f4369]/70" />
            </div>
            <h2 className="text-lg font-semibold text-[#1c1c19]">Selecciona un sub-proyecto</h2>
            <p className="text-sm text-[#72777f] mt-1.5 max-w-sm leading-relaxed">
              Elige una unidad del panel izquierdo para gestionar su configuración, materiales, actividades y espacios.
            </p>
            <button
              onClick={() => setModals({ ...modals, addSpace: true })}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] shadow-sm transition-all"
            >
              <Plus size={15} />
              Nueva unidad
            </button>
          </div>
        )}
      </div>

      {/* Add Unit Modal */}
      <Modal
        isOpen={modals.addSpace}
        onClose={() => setModals({ ...modals, addSpace: false })}
        title="Nueva unidad"
        subtitle="Crea un sub-proyecto dentro del proyecto actual"
        footer={(
          <>
            <button
              onClick={() => setModals({ ...modals, addSpace: false })}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#1c1c19] bg-white hover:bg-[#eae5dc] border border-[#1c1c19]/12 transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={handleAddSpace}
              disabled={formData.submitting || !formData.spaceName}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#0f4369] text-white hover:bg-[#0c3554] disabled:opacity-50 transition-all"
            >
              {formData.submitting ? 'Creando...' : 'Crear unidad'}
            </button>
          </>
        )}
      >
        <div>
          <label className="block text-xs font-medium text-[#72777f] mb-1.5">Nombre / identificador</label>
          <input
            type="text"
            placeholder="Ej: CASA-01"
            value={formData.spaceName}
            onChange={(e) => setFormData({ ...formData, spaceName: e.target.value.toUpperCase() })}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 text-sm font-medium bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all"
            autoFocus
          />
          {formData.error && <p className="text-xs text-[#dc2626] mt-2">{formData.error}</p>}
        </div>
      </Modal>

      {/* Add Task Modal */}
      <Modal
        isOpen={modals.addTask}
        onClose={() => setModals({ ...modals, addTask: false })}
        title="Nueva actividad"
        subtitle={selectedHouse ? `Unidad: ${selectedHouse.name}` : undefined}
        footer={(
          <>
            <button
              onClick={() => setModals({ ...modals, addTask: false })}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#1c1c19] bg-white hover:bg-[#eae5dc] border border-[#1c1c19]/12 transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={handleAddTask}
              disabled={formData.submitting || !formData.taskTitle}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#0f4369] text-white hover:bg-[#0c3554] disabled:opacity-50 transition-all"
            >
              {formData.submitting ? 'Guardando...' : 'Guardar actividad'}
            </button>
          </>
        )}
      >
        <div>
          <label className="block text-xs font-medium text-[#72777f] mb-1.5">Descripción técnica</label>
          <textarea
            rows={3}
            placeholder="Especifica la actividad..."
            value={formData.taskTitle}
            onChange={(e) => setFormData({ ...formData, taskTitle: e.target.value.toUpperCase() })}
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all resize-none"
            autoFocus
          />
          {formData.error && <p className="text-xs text-[#dc2626] mt-2">{formData.error}</p>}
        </div>
      </Modal>

      {/* Confirm Delete Modal */}
      <Modal
        isOpen={!!modals.confirmDelete}
        onClose={() => setModals({ ...modals, confirmDelete: null })}
        title="Confirmar eliminación"
        footer={(
          <>
            <button
              onClick={() => setModals({ ...modals, confirmDelete: null })}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#1c1c19] bg-white hover:bg-[#eae5dc] border border-[#1c1c19]/12 transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={executeDelete}
              disabled={formData.submitting}
              className="px-4 py-2 rounded-lg text-xs font-medium bg-[#dc2626] text-white hover:bg-[#b91c1c] disabled:opacity-50 transition-all"
            >
              {formData.submitting ? 'Eliminando...' : 'Eliminar unidad'}
            </button>
          </>
        )}
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#fee2e2] text-[#dc2626] flex items-center justify-center shrink-0">
            <AlertTriangle size={18} />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#1c1c19]">¿Estás seguro de eliminar esta unidad?</p>
            <p className="text-xs text-[#72777f] leading-relaxed">
              Esta acción es permanente y eliminará todos los datos asociados a este sub-proyecto de la base de datos.
            </p>
          </div>
        </div>
      </Modal>

      <HouseGanttModal isOpen={modals.gantt} onClose={() => setModals(m => ({ ...m, gantt: false }))} project={selectedHouse} tasks={houseTasks} />
      <HouseReportModal isOpen={modals.report} onClose={() => setModals(m => ({ ...m, report: false }))} project={selectedHouse} tasks={houseTasks} />

      {/* Add Level Modal */}
      <Modal
        isOpen={modals.addLevel}
        onClose={() => setModals(m => ({ ...m, addLevel: false }))}
        title="Nuevo nivel"
        subtitle="Se asignará automáticamente a esta unidad"
        footer={(
          <>
            <button
              onClick={() => setModals(m => ({ ...m, addLevel: false }))}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#1c1c19] bg-white hover:bg-[#eae5dc] border border-[#1c1c19]/12 transition-all"
            >
              Cancelar
            </button>
            <button
              onClick={handleCreateLevel}
              disabled={creatingLevel}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#0f4369] text-white hover:bg-[#0c3554] disabled:opacity-50 transition-all"
            >
              {creatingLevel ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              <span>{creatingLevel ? 'Guardando...' : 'Guardar nivel'}</span>
            </button>
          </>
        )}
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#72777f] mb-1">Índice (número)</label>
              <input
                type="number"
                value={newLevelForm.indice}
                onChange={e => setNewLevelForm({ ...newLevelForm, indice: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all"
                placeholder="Ej: 1, 2..."
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#72777f] mb-1">Elevación (cota)</label>
              <input
                type="text"
                value={newLevelForm.elevacion}
                onChange={e => setNewLevelForm({ ...newLevelForm, elevacion: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all"
                placeholder="Ej: +3.00m"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#72777f] mb-1">Nombre del nivel</label>
            <input
              type="text"
              value={newLevelForm.nombre}
              onChange={e => setNewLevelForm({ ...newLevelForm, nombre: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all"
              placeholder="Ej: Planta Baja, Nivel 1..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#72777f] mb-1">Descripción / notas</label>
            <textarea
              value={newLevelForm.descripcion}
              onChange={e => setNewLevelForm({ ...newLevelForm, descripcion: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all resize-none"
              placeholder="Información adicional sobre el uso o características del nivel..."
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
