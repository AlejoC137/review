import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, User, Search, Plus, Mail, Phone, Calendar, CheckCircle, Clock, Briefcase, ChevronDown, ChevronUp, Loader2, Edit2, Save, X, Trash2, GripVertical, Check, RotateCcw } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { openInspector } from '../../store/uiSlice';
import RolesModal from './RolesModal';
import SpecialtiesModal from './SpecialtiesModal';
import BepTeamModule from './BepTeamModule';
import TeamTableModule from './TeamTableModule';
import SpecialtiesProjectTab from './SpecialtiesProjectTab';
import { useAuth } from '../../context/AuthContext';
import { projectService } from '../../services/projectService';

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

export default function TeamModule({ project }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSubTab = searchParams.get('subtab') || 'directorio';

  const handleSubTabChange = (subtab) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('subtab', subtab);
      return next;
    });
  };

  const orderStorageKey = `review_team_order_${project?.id || 'GLOBAL'}`;

  const [selectedMember, setSelectedMember] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isRolesModalOpen, setIsRolesModalOpen] = useState(false);
  const [isSpecialtiesModalOpen, setIsSpecialtiesModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', role_description: '', especialidad: '', compania: '', email: '', phone: '' });
  const [isAddingStaff, setIsAddingStaff] = useState(false);
  const [newStaffForm, setNewStaffForm] = useState({
    name: '',
    role_description: '',
    especialidad: '',
    compania: '',
    email: '',
    phone: '',
    color: '#0f4369'
  });

  // Local DnD state (persisted in localStorage, zero Supabase schema changes)
  const [customOrder, setCustomOrder] = useState(() => readStorageJSON(orderStorageKey, []));
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    setCustomOrder(readStorageJSON(orderStorageKey, []));
  }, [orderStorageKey]);

  const dispatch = useDispatch();
  const { isAdmin, isBimManager } = useAuth();

  const canEdit = isAdmin || isBimManager;

  const handleInspect = (item, type) => {
    dispatch(openInspector({ item, type }));
  };

  const [memberTasks, setMemberTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  useEffect(() => {
    const fetchStaff = async () => {
      try {
        setLoading(true);
        const data = await projectService.getStaff(project?.id);
        setMembers(data || []);
      } catch (error) {
        console.error("Error fetching staff:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStaff();
  }, [project?.id]);

  useEffect(() => {
    if (selectedMember) {
      const fetchMemberTasks = async () => {
        try {
          setLoadingTasks(true);
          const data = await projectService.getTasks(project?.id, selectedMember.id);
          setMemberTasks(data || []);
        } catch (error) {
          console.error("Error fetching member tasks:", error);
        } finally {
          setLoadingTasks(false);
        }
      };
      fetchMemberTasks();
    }
  }, [selectedMember, project?.id]);

  const orderedMembers = [...members].sort((a, b) => {
    if (customOrder.length === 0) return 0;
    const idxA = customOrder.indexOf(a.id);
    const idxB = customOrder.indexOf(b.id);
    if (idxA === -1 && idxB === -1) return 0;
    if (idxA === -1) return 1;
    if (idxB === -1) return -1;
    return idxA - idxB;
  });

  const filteredMembers = orderedMembers.filter(m =>
    (m.name || m.nombre || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (m.role_description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (m.especialidad || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // HTML5 Drag & Drop handlers
  const handleDragStart = (e, id) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(id));
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverId(null);
  };

  const handleDrop = (e, targetId) => {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData('text/plain');
    setDragOverId(null);
    setDraggedId(null);
    if (!sourceId || String(sourceId) === String(targetId)) return;

    const currentIds = orderedMembers.map(m => m.id);
    const fromIdx = currentIds.findIndex(id => String(id) === String(sourceId));
    const toIdx = currentIds.findIndex(id => String(id) === String(targetId));
    if (fromIdx === -1 || toIdx === -1) return;

    const nextOrder = [...currentIds];
    const [moved] = nextOrder.splice(fromIdx, 1);
    nextOrder.splice(toIdx, 0, moved);

    setCustomOrder(nextOrder);
    writeStorageJSON(orderStorageKey, nextOrder);
    showToast('Orden del equipo guardado localmente');
  };

  const handleResetOrder = () => {
    setCustomOrder([]);
    try {
      localStorage.removeItem(orderStorageKey);
    } catch {
      // ignore
    }
    showToast('Orden del equipo restablecido');
  };

  const handleAddMember = () => {
    setNewStaffForm({
      name: '',
      role_description: '',
      especialidad: '',
      compania: '',
      email: '',
      phone: '',
      color: '#0f4369'
    });
    setIsAddingStaff(true);
    setSelectedMember(null);
    setIsEditingProfile(false);
  };

  const handleCreateStaff = async (e) => {
    if (e) e.preventDefault();
    if (!newStaffForm.name.trim()) {
      alert("El nombre es obligatorio");
      return;
    }
    try {
      setLoading(true);
      const payload = {
        ...newStaffForm,
        ...(project?.id ? { project_id: project.id } : {})
      };
      const newStaff = await projectService.createStaff(payload);
      setMembers(prev => [...prev, newStaff].sort((a, b) => {
        const nameA = (a.name || a.nombre || '').toLowerCase();
        const nameB = (b.name || b.nombre || '').toLowerCase();
        return nameA.localeCompare(nameB);
      }));
      setSelectedMember(newStaff);
      setIsAddingStaff(false);
      showToast('Integrante registrado correctamente');
    } catch (error) {
      console.error("Error creating staff:", error);
      alert("Error al crear el integrante: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const startEditing = () => {
    setEditForm({
      name: selectedMember.name || selectedMember.nombre || '',
      role_description: selectedMember.role_description || '',
      especialidad: selectedMember.especialidad || '',
      compania: selectedMember.compania || '',
      email: selectedMember.email || '',
      phone: selectedMember.phone || ''
    });
    setIsEditingProfile(true);
  };

  const handleSaveProfile = async () => {
    try {
      const updated = await projectService.updateStaff(selectedMember.id, editForm);
      setSelectedMember(updated);
      setMembers(members.map(m => m.id === updated.id ? updated : m));
      setIsEditingProfile(false);
      showToast('Perfil actualizado');
    } catch (err) {
      console.error("Error updating profile:", err);
      alert("Error al actualizar perfil");
    }
  };

  const handleDeleteStaff = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar a este integrante del equipo? Se removerá de todas las asignaciones.")) return;
    try {
      setLoading(true);
      await projectService.deleteStaff(id);
      const updatedMembers = members.filter(m => m.id !== id);
      setMembers(updatedMembers);
      setSelectedMember(updatedMembers[0] || null);
      showToast('Integrante eliminado');
    } catch (err) {
      console.error("Error deleting staff member:", err);
      alert("Error al eliminar el integrante: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const completedTasks = Array.isArray(memberTasks) ? memberTasks.filter(t => t?.finished).length : 0;
  const activeTasksCount = Array.isArray(memberTasks) ? (memberTasks.length - completedTasks) : 0;

  if (loading) return (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-[#fcf9f4] rounded-xl border border-[#1c1c19]/12">
      <Loader2 size={32} className="animate-spin text-[#0f4369]" />
      <span className="text-xs font-medium text-[#72777f]">Cargando equipo del proyecto...</span>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm overflow-hidden relative">
      {/* Inline Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[200] bg-[#1c1c19] text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2 border border-white/10">
          <Check size={14} className="text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header with Tabs */}
      <div className="flex-none px-5 py-4 border-b border-[#1c1c19]/12 bg-white flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0f4369] text-white flex items-center justify-center shadow-sm">
            <Users size={19} />
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#72777f] uppercase tracking-wide leading-none mb-1">
              Gestión de equipo {project?.name ? `• ${project.name}` : ''}
            </p>
            <h2 className="text-lg font-semibold text-[#1c1c19] leading-none">
              Equipo del Proyecto
            </h2>
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="flex flex-wrap items-center gap-1 bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg p-1">
          <button
            onClick={() => handleSubTabChange('directorio')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${activeSubTab === 'directorio' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
          >
            Directorio de Staff
          </button>
          <button
            onClick={() => handleSubTabChange('roles')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${activeSubTab === 'roles' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
          >
            Roles PEB
          </button>
          <button
            onClick={() => handleSubTabChange('tabla')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${activeSubTab === 'tabla' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
          >
            Tabla de Datos
          </button>
          <button
            onClick={() => handleSubTabChange('especialidades')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${activeSubTab === 'especialidades' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
          >
            Especialidades
          </button>
          <button
            onClick={() => setSearchParams({ tab: 'datos', subtab: 'cronograma' })}
            className="px-3 py-1.5 rounded-md text-xs font-medium transition-all bg-[#0f4369] text-white hover:bg-[#0a314e] ml-1 shadow-sm"
          >
            Cronograma Entregas
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden">
        {activeSubTab === 'roles' ? (
          <BepTeamModule project={project} />
        ) : activeSubTab === 'tabla' ? (
          <TeamTableModule project={project} />
        ) : activeSubTab === 'especialidades' ? (
          <SpecialtiesProjectTab project={project} />
        ) : (
          <div className="flex h-full overflow-hidden">
            {/* Sidebar - Team List */}
            <div className="w-80 border-r border-[#1c1c19]/12 flex flex-col bg-[#f6f3ee]">
              <div className="p-4 border-b border-[#1c1c19]/12 bg-white space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#1c1c19]">Integrantes ({members.length})</h3>
                    {customOrder.length > 0 && (
                      <button
                        onClick={handleResetOrder}
                        className="p-1 rounded text-[#72777f] hover:text-[#0f4369] hover:bg-[#f6f3ee] transition-colors"
                        title="Restablecer orden guardado"
                      >
                        <RotateCcw size={12} />
                      </button>
                    )}
                  </div>
                  {canEdit && (
                    <button
                      onClick={handleAddMember}
                      className="p-1.5 rounded-lg bg-[#0f4369] hover:bg-[#0a314e] text-white shadow-sm transition-colors"
                      title="Agregar integrante"
                    >
                      <Plus size={16} />
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
                  <input
                    type="text"
                    placeholder="Buscar integrante..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg text-xs text-[#1c1c19] focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 custom-scrollbar">
                {members.length === 0 ? (
                  <div className="p-8 text-center text-[#72777f] text-xs">
                    No hay integrantes registrados
                  </div>
                ) : filteredMembers.map(member => {
                  const isSelected = !isAddingStaff && selectedMember?.id === member.id;
                  const isDragged = String(draggedId) === String(member.id);
                  const isDragOver = String(dragOverId) === String(member.id) && String(draggedId) !== String(member.id);

                  return (
                    <div
                      key={member.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, member.id)}
                      onDragEnd={handleDragEnd}
                      onDragOver={(e) => { e.preventDefault(); setDragOverId(member.id); }}
                      onDragLeave={() => setDragOverId(null)}
                      onDrop={(e) => handleDrop(e, member.id)}
                      onClick={() => {
                        setSelectedMember(member);
                        setIsEditingProfile(false);
                        setIsAddingStaff(false);
                      }}
                      className={`group w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${isDragged ? 'opacity-40' : ''} ${isDragOver ? 'border-t-2 border-t-[#0f4369]' : ''} ${isSelected ? 'bg-white border-[#0f4369]/30 shadow-sm' : 'bg-transparent border-transparent hover:bg-white hover:border-[#1c1c19]/10'}`}
                    >
                      <div className="text-[#72777f]/40 group-hover:text-[#0f4369] cursor-grab active:cursor-grabbing shrink-0" title="Arrastrar para reordenar">
                        <GripVertical size={14} />
                      </div>
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center bg-[#f6f3ee] shrink-0 border"
                        style={{ borderColor: member.color || '#0f4369' }}
                      >
                        <User size={16} style={{ color: member.color || '#0f4369' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-xs text-[#1c1c19] truncate">{member.name || member.nombre}</div>
                        <div className="text-[11px] text-[#72777f] truncate">{member.role_description || 'Sin rol definido'}</div>
                        {member.especialidad && (
                          <div className="text-[11px] font-medium text-[#0f4369] truncate mt-0.5">{member.especialidad}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Main Panel */}
            <div className="flex-1 flex flex-col bg-[#fcf9f4] overflow-hidden relative">
              {isAddingStaff ? (
                <div className="relative h-full flex flex-col z-10 overflow-y-auto p-6 lg:p-8 custom-scrollbar">
                  <div className="w-full max-w-2xl mx-auto bg-white border border-[#1c1c19]/12 rounded-xl shadow-md p-6 space-y-6">
                    <div className="flex justify-between items-center border-b border-[#1c1c19]/12 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#0f4369] text-white flex items-center justify-center shadow-sm">
                          <User size={18} />
                        </div>
                        <div>
                          <p className="text-[11px] font-medium text-[#72777f] uppercase tracking-wide">
                            Registro de nuevo integrante
                          </p>
                          <h2 className="text-lg font-semibold text-[#1c1c19] leading-tight">
                            Agregar Staff
                          </h2>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAddingStaff(false)}
                        className="p-2 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors"
                      >
                        <X size={18} />
                      </button>
                    </div>

                    <form onSubmit={handleCreateStaff} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <label className="text-xs font-medium text-[#72777f] mb-1 block">Nombre Completo *</label>
                          <input
                            type="text"
                            required
                            value={newStaffForm.name}
                            onChange={e => {
                              const val = e.target.value;
                              const defaultEmail = `${val.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, '.')}@ark-tvs.com`;
                              setNewStaffForm({ ...newStaffForm, name: val, email: newStaffForm.email === '' || newStaffForm.email.endsWith('@ark-tvs.com') ? defaultEmail : newStaffForm.email });
                            }}
                            placeholder="Ej: Alejandro Gómez"
                            className="w-full px-3 py-2.5 border border-[#1c1c19]/15 rounded-lg text-sm text-[#1c1c19] focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-medium text-[#72777f] mb-1 block">Cargo / Rol</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={newStaffForm.role_description}
                              onChange={e => setNewStaffForm({ ...newStaffForm, role_description: e.target.value })}
                              placeholder="Ej: Coordinador Técnico"
                              className="flex-1 px-3 py-2.5 border border-[#1c1c19]/15 rounded-lg text-sm text-[#1c1c19] focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                            />
                            <button
                              type="button"
                              onClick={() => setIsRolesModalOpen(true)}
                              className="px-3 bg-[#f6f3ee] text-[#0f4369] border border-[#1c1c19]/12 rounded-lg hover:bg-[#ebe7df] transition-colors flex items-center justify-center"
                              title="Seleccionar del Catálogo de Roles"
                            >
                              <Briefcase size={16} />
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-medium text-[#72777f] mb-1 block">Especialidad / Área</label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={newStaffForm.especialidad}
                              onChange={e => setNewStaffForm({ ...newStaffForm, especialidad: e.target.value })}
                              placeholder="Ej: Estructuras"
                              className="flex-1 px-3 py-2.5 border border-[#1c1c19]/15 rounded-lg text-sm text-[#1c1c19] focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                            />
                            <button
                              type="button"
                              onClick={() => setIsSpecialtiesModalOpen(true)}
                              className="px-3 bg-[#f6f3ee] text-[#0f4369] border border-[#1c1c19]/12 rounded-lg hover:bg-[#ebe7df] transition-colors flex items-center justify-center"
                              title="Seleccionar del Catálogo de Especialidades"
                            >
                              <Users size={16} />
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="text-xs font-medium text-[#72777f] mb-1 block">Compañía</label>
                          <input
                            type="text"
                            value={newStaffForm.compania}
                            onChange={e => setNewStaffForm({ ...newStaffForm, compania: e.target.value })}
                            placeholder="Ej: Bioclimática"
                            className="w-full px-3 py-2.5 border border-[#1c1c19]/15 rounded-lg text-sm text-[#1c1c19] focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-medium text-[#72777f] mb-1 block">Email</label>
                          <input
                            type="email"
                            value={newStaffForm.email}
                            onChange={e => setNewStaffForm({ ...newStaffForm, email: e.target.value })}
                            placeholder="correo@ejemplo.com"
                            className="w-full px-3 py-2.5 border border-[#1c1c19]/15 rounded-lg text-sm text-[#1c1c19] focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                          />
                        </div>

                        <div>
                          <label className="text-xs font-medium text-[#72777f] mb-1 block">Teléfono</label>
                          <input
                            type="text"
                            value={newStaffForm.phone}
                            onChange={e => setNewStaffForm({ ...newStaffForm, phone: e.target.value })}
                            placeholder="+57 300 000 0000"
                            className="w-full px-3 py-2.5 border border-[#1c1c19]/15 rounded-lg text-sm text-[#1c1c19] focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="text-xs font-medium text-[#72777f] mb-1 block">Color Asignado</label>
                          <div className="flex items-center gap-3">
                            <input
                              type="color"
                              value={newStaffForm.color}
                              onChange={e => setNewStaffForm({ ...newStaffForm, color: e.target.value })}
                              className="w-12 h-9 bg-white border border-[#1c1c19]/15 rounded-lg p-0.5 cursor-pointer"
                            />
                            <span className="text-xs font-mono text-[#72777f] uppercase">{newStaffForm.color}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-4 border-t border-[#1c1c19]/10">
                        <button
                          type="button"
                          onClick={() => setIsAddingStaff(false)}
                          className="px-4 py-2 rounded-lg border border-[#1c1c19]/15 bg-white text-xs font-medium text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-5 py-2 rounded-lg bg-[#0f4369] hover:bg-[#0a314e] text-white text-xs font-medium transition-colors flex items-center gap-2 shadow-sm"
                        >
                          <Save size={14} /> Registrar Miembro
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              ) : selectedMember ? (
                <div className="relative h-full flex flex-col z-10 overflow-y-auto custom-scrollbar">
                  {/* Profile Header */}
                  <div className="p-6 lg:p-8 border-b border-[#1c1c19]/12 bg-white">
                    <div className="flex flex-col sm:flex-row items-start gap-6">
                      <div className="flex flex-col gap-2.5 shrink-0">
                        <div
                          onClick={() => handleInspect(selectedMember, 'staff')}
                          className="w-20 h-20 rounded-xl border-2 flex items-center justify-center bg-[#f6f3ee] cursor-pointer hover:shadow-md transition-all shadow-sm"
                          style={{ borderColor: selectedMember.color || '#0f4369' }}
                        >
                          <User size={36} style={{ color: selectedMember.color || '#0f4369' }} />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-medium text-[#72777f]">Color</label>
                          <input
                            type="color"
                            value={selectedMember.color || '#0f4369'}
                            disabled={!canEdit}
                            onChange={async (e) => {
                              if (!canEdit) return;
                              const newColor = e.target.value;
                              try {
                                const updated = await projectService.updateStaff(selectedMember.id, { color: newColor });
                                setSelectedMember(updated);
                                setMembers(members.map(m => m.id === updated.id ? updated : m));
                              } catch (err) {
                                console.error("Error updating staff color:", err);
                              }
                            }}
                            className={`w-full h-7 bg-white border border-[#1c1c19]/15 rounded-lg p-0.5 ${canEdit ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}
                          />
                        </div>
                      </div>
                      <div className="flex-1 w-full">
                        {isEditingProfile ? (
                          <div className="w-full space-y-4">
                            <div className="flex justify-between items-center pb-2 border-b border-[#1c1c19]/10">
                              <h2 className="text-base font-semibold text-[#1c1c19]">Editar Perfil</h2>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => setIsEditingProfile(false)}
                                  className="px-3 py-1.5 rounded-lg border border-[#1c1c19]/15 text-xs font-medium hover:bg-[#f6f3ee] transition-colors flex items-center gap-1"
                                >
                                  <X size={14} /> Cancelar
                                </button>
                                <button
                                  onClick={handleSaveProfile}
                                  className="px-4 py-1.5 rounded-lg bg-[#0f4369] hover:bg-[#0a314e] text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                                >
                                  <Save size={14} /> Guardar
                                </button>
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="text-xs font-medium text-[#72777f] mb-1 block">Nombre</label>
                                <input type="text" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-sm focus:outline-none focus:border-[#0f4369]" />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-[#72777f] mb-1 block">Cargo / Rol</label>
                                <div className="flex gap-2">
                                  <input type="text" value={editForm.role_description} onChange={e => setEditForm({ ...editForm, role_description: e.target.value })} className="flex-1 w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-sm focus:outline-none focus:border-[#0f4369]" />
                                  <button type="button" onClick={() => setIsRolesModalOpen(true)} className="px-3 bg-[#f6f3ee] text-[#0f4369] border border-[#1c1c19]/12 rounded-lg hover:bg-[#ebe7df] transition-colors flex items-center justify-center" title="Seleccionar del Catálogo de Roles">
                                    <Briefcase size={15} />
                                  </button>
                                </div>
                              </div>
                              <div>
                                <label className="text-xs font-medium text-[#72777f] mb-1 block">Especialidad / Área</label>
                                <div className="flex gap-2">
                                  <input type="text" value={editForm.especialidad} onChange={e => setEditForm({ ...editForm, especialidad: e.target.value })} className="flex-1 w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-sm focus:outline-none focus:border-[#0f4369]" />
                                  <button type="button" onClick={() => setIsSpecialtiesModalOpen(true)} className="px-3 bg-[#f6f3ee] text-[#0f4369] border border-[#1c1c19]/12 rounded-lg hover:bg-[#ebe7df] transition-colors flex items-center justify-center" title="Seleccionar del Catálogo de Especialidades">
                                    <Users size={15} />
                                  </button>
                                </div>
                              </div>
                              <div>
                                <label className="text-xs font-medium text-[#72777f] mb-1 block">Compañía</label>
                                <input type="text" value={editForm.compania} onChange={e => setEditForm({ ...editForm, compania: e.target.value })} className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-sm focus:outline-none focus:border-[#0f4369]" />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-[#72777f] mb-1 block">Email</label>
                                <input type="email" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-sm focus:outline-none focus:border-[#0f4369]" />
                              </div>
                              <div>
                                <label className="text-xs font-medium text-[#72777f] mb-1 block">Teléfono</label>
                                <input type="text" value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-sm focus:outline-none focus:border-[#0f4369]" />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="w-full">
                            <div className="flex justify-between items-start gap-4">
                              <div>
                                <h2 className="text-2xl font-semibold text-[#1c1c19] leading-tight">
                                  {selectedMember.name || selectedMember.nombre}
                                </h2>
                                <div className="flex flex-wrap gap-2 mt-2">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#f6f3ee] text-[#1c1c19] text-xs font-medium border border-[#1c1c19]/10">
                                    <Briefcase size={12} className="text-[#72777f]" /> {selectedMember.role_description || 'Sin rol'}
                                  </span>
                                  {selectedMember.especialidad && (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0f4369]/10 text-[#0f4369] text-xs font-medium">
                                      <Users size={12} /> {selectedMember.especialidad}
                                    </span>
                                  )}
                                  {selectedMember.compania && (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white text-[#72777f] text-xs font-medium border border-[#1c1c19]/12">
                                      {selectedMember.compania}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {canEdit && (
                                <div className="flex gap-2">
                                  <button
                                    onClick={startEditing}
                                    className="p-2 rounded-lg border border-[#1c1c19]/12 text-[#72777f] hover:text-[#0f4369] hover:bg-[#f6f3ee] transition-colors bg-white"
                                    title="Editar información"
                                  >
                                    <Edit2 size={15} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteStaff(selectedMember.id)}
                                    className="p-2 rounded-lg border border-red-200 text-red-600 bg-white hover:bg-red-50 transition-colors"
                                    title="Eliminar integrante"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-5 mt-4 text-xs text-[#72777f]">
                              {selectedMember.email && (
                                <div className="flex items-center gap-1.5">
                                  <Mail size={14} className="text-[#0f4369]" /> {selectedMember.email}
                                </div>
                              )}
                              {selectedMember.phone && (
                                <div className="flex items-center gap-1.5">
                                  <Phone size={14} className="text-[#0f4369]" /> {selectedMember.phone}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Content Statistics */}
                  <div className="p-6 lg:p-8 space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="p-5 bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm">
                        <span className="text-xs font-medium text-[#72777f] block mb-1">Tareas Activas</span>
                        <div className="text-3xl font-semibold text-[#0f4369] tabular-nums">{activeTasksCount || 0}</div>
                      </div>
                      <div className="p-5 bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm">
                        <span className="text-xs font-medium text-[#72777f] block mb-1">Completadas</span>
                        <div className="text-3xl font-semibold text-emerald-700 tabular-nums">{completedTasks || 0}</div>
                      </div>
                      <div className="p-5 bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm">
                        <span className="text-xs font-medium text-[#72777f] block mb-1">Total Asignadas</span>
                        <div className="text-3xl font-semibold text-[#1c1c19] tabular-nums">{memberTasks?.length || 0}</div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-[#1c1c19] border-b border-[#1c1c19]/10 pb-2">
                        Bitácora de Actividad
                      </h3>
                      <div className="space-y-2.5">
                        {loadingTasks ? (
                          <div className="flex items-center justify-center p-8 bg-white rounded-xl border border-[#1c1c19]/12">
                            <Loader2 size={22} className="animate-spin text-[#0f4369]" />
                          </div>
                        ) : memberTasks.length === 0 ? (
                          <div className="p-8 text-center text-[#72777f] text-xs bg-white rounded-xl border border-dashed border-[#1c1c19]/20">
                            No hay tareas registradas para este integrante
                          </div>
                        ) : memberTasks.map((task) => (
                          <div
                            key={task.id}
                            onClick={() => handleInspect(task, 'TASK')}
                            className="flex items-center justify-between p-4 bg-white rounded-xl border border-[#1c1c19]/12 hover:border-[#0f4369]/35 hover:shadow-md transition-all cursor-pointer shadow-sm"
                          >
                            <div className="flex items-center gap-3.5">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${task.finished ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-[#f6f3ee] border-[#1c1c19]/10 text-[#0f4369]'}`}>
                                {task.finished ? <CheckCircle size={15} /> : <Clock size={15} />}
                              </div>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  {task.subProjects?.name && (
                                    <span className="text-[11px] font-medium bg-[#0f4369]/10 text-[#0f4369] px-2 py-0.5 rounded-md">
                                      {task.subProjects.name}
                                    </span>
                                  )}
                                  <h4 className="font-medium text-sm text-[#1c1c19]">{task.name || task.description}</h4>
                                </div>
                                <p className="text-xs text-[#72777f] mt-0.5">
                                  {task.fecha_inicio ? new Date(task.fecha_inicio).toLocaleDateString() : 'Sin fecha'}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                  <div className="w-16 h-16 rounded-2xl bg-[#f6f3ee] border border-[#1c1c19]/10 flex items-center justify-center mb-4">
                    <Users size={28} className="text-[#0f4369]/50" />
                  </div>
                  <h2 className="text-base font-semibold text-[#1c1c19]">Directorio de Equipo</h2>
                  <p className="text-xs text-[#72777f] max-w-xs mt-1.5">
                    Selecciona un integrante en el panel lateral para ver su perfil, carga de trabajo y bitácora. Arrastra las tarjetas para reordenarlas.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <RolesModal
        isOpen={isRolesModalOpen}
        onClose={() => setIsRolesModalOpen(false)}
        projectId={project?.id}
        onSelectRole={(role) => {
          if (isAddingStaff) {
            setNewStaffForm(prev => ({ ...prev, role_description: role.name }));
          } else {
            setEditForm(prev => ({ ...prev, role_description: role.name }));
          }
          setIsRolesModalOpen(false);
        }}
      />
      <SpecialtiesModal
        isOpen={isSpecialtiesModalOpen}
        onClose={() => setIsSpecialtiesModalOpen(false)}
        projectId={project?.id}
        onSelectSpecialty={(specialty) => {
          if (isAddingStaff) {
            setNewStaffForm(prev => ({ ...prev, especialidad: specialty.name }));
          } else {
            setEditForm(prev => ({ ...prev, especialidad: specialty.name }));
          }
          setIsSpecialtiesModalOpen(false);
        }}
      />
    </div>
  );
}
