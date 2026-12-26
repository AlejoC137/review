import React, { useState, useEffect, useRef } from 'react';
import { Search, Plus, User, Phone, Mail, MapPin, Building, Trash2, Edit2, ExternalLink, X, Save, Briefcase, Users, GripVertical, Check, RotateCcw, Filter } from 'lucide-react';
import { projectService } from '../../services/projectService';
import RolesModal from './RolesModal';
import SpecialtiesModal from './SpecialtiesModal';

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

export default function DirectoryModule({ project }) {
   const orderStorageKey = `review_directory_order_${project?.id || 'GLOBAL'}`;
   const discOverrideStorageKey = `review_directory_discipline_${project?.id || 'GLOBAL'}`;

   const [contacts, setContacts] = useState([]);
   const [search, setSearch] = useState('');
   const [selectedDiscipline, setSelectedDiscipline] = useState('all');
   const [loading, setLoading] = useState(true);

   // Local DnD state (persisted in localStorage, zero Supabase schema changes)
   const [customOrder, setCustomOrder] = useState(() => readStorageJSON(orderStorageKey, []));
   const [disciplineOverrides, setDisciplineOverrides] = useState(() => readStorageJSON(discOverrideStorageKey, {}));
   const [draggedId, setDraggedId] = useState(null);
   const [dragOverCardId, setDragOverCardId] = useState(null);
   const [dragOverDisc, setDragOverDisc] = useState(null);
   const [toast, setToast] = useState(null);
   const toastTimerRef = useRef(null);

   const showToast = (msg) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast(msg);
      toastTimerRef.current = setTimeout(() => setToast(null), 2600);
   };

   useEffect(() => {
      setCustomOrder(readStorageJSON(orderStorageKey, []));
      setDisciplineOverrides(readStorageJSON(discOverrideStorageKey, {}));
   }, [orderStorageKey, discOverrideStorageKey]);

   // Modal state
   const [isModalOpen, setIsModalOpen] = useState(false);
   const [modalMode, setModalMode] = useState('create'); // 'create', 'edit'
   const [selectedContactId, setSelectedContactId] = useState(null);
   const [isRolesModalOpen, setIsRolesModalOpen] = useState(false);
   const [isSpecialtiesModalOpen, setIsSpecialtiesModalOpen] = useState(false);

   const [formData, setFormData] = useState({
      name: '',
      role: '',
      discipline: '',
      enterprise: '',
      phone: '',
      email: ''
   });

   useEffect(() => {
      fetchContacts();
   }, [project?.id]);

   const fetchContacts = async () => {
      try {
         setLoading(true);
         const data = await projectService.getDirectoryContacts(project?.id);
         setContacts(data || []);
      } catch (err) {
         console.error("Error fetching contacts:", err);
      } finally {
         setLoading(false);
      }
   };

   const getEffectiveDiscipline = (c) => {
      return Object.prototype.hasOwnProperty.call(disciplineOverrides, c.id)
         ? disciplineOverrides[c.id]
         : (c.discipline || '');
   };

   const disciplines = Array.from(
      new Set(contacts.map(getEffectiveDiscipline).filter(Boolean))
   ).sort((a, b) => a.localeCompare(b));

   const orderedContacts = [...contacts].sort((a, b) => {
      if (customOrder.length === 0) return 0;
      const idxA = customOrder.indexOf(a.id);
      const idxB = customOrder.indexOf(b.id);
      if (idxA === -1 && idxB === -1) return 0;
      if (idxA === -1) return 1;
      if (idxB === -1) return -1;
      return idxA - idxB;
   });

   const filtered = orderedContacts
      .filter(c =>
         (c.name || '').toLowerCase().includes(search.toLowerCase()) ||
         (c.enterprise && c.enterprise.toLowerCase().includes(search.toLowerCase())) ||
         (c.role && c.role.toLowerCase().includes(search.toLowerCase()))
      )
      .filter(c => selectedDiscipline === 'all' || getEffectiveDiscipline(c) === selectedDiscipline);

   // HTML5 Drag & Drop handlers
   const handleDragStart = (e, id) => {
      setDraggedId(id);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(id));
   };

   const handleDragEnd = () => {
      setDraggedId(null);
      setDragOverCardId(null);
      setDragOverDisc(null);
   };

   const handleCardDrop = (e, targetId) => {
      e.preventDefault();
      const sourceId = draggedId || e.dataTransfer.getData('text/plain');
      setDragOverCardId(null);
      setDraggedId(null);
      if (!sourceId || String(sourceId) === String(targetId)) return;

      const currentIds = orderedContacts.map(c => c.id);
      const fromIdx = currentIds.findIndex(id => String(id) === String(sourceId));
      const toIdx = currentIds.findIndex(id => String(id) === String(targetId));
      if (fromIdx === -1 || toIdx === -1) return;

      const nextOrder = [...currentIds];
      const [moved] = nextOrder.splice(fromIdx, 1);
      nextOrder.splice(toIdx, 0, moved);

      setCustomOrder(nextOrder);
      writeStorageJSON(orderStorageKey, nextOrder);
      showToast('Orden del directorio guardado localmente');
   };

   const handleDisciplineDrop = (e, disc) => {
      e.preventDefault();
      const sourceId = draggedId || e.dataTransfer.getData('text/plain');
      setDragOverDisc(null);
      setDraggedId(null);
      if (!sourceId || disc === 'all') return;

      const nextOverrides = { ...disciplineOverrides, [sourceId]: disc };
      setDisciplineOverrides(nextOverrides);
      writeStorageJSON(discOverrideStorageKey, nextOverrides);
      showToast(`Agrupado en "${disc}" (vista local)`);
   };

   const handleResetLocalLayout = () => {
      setCustomOrder([]);
      setDisciplineOverrides({});
      try {
         localStorage.removeItem(orderStorageKey);
         localStorage.removeItem(discOverrideStorageKey);
      } catch {
         // ignore
      }
      showToast('Orden y agrupaciones locales restablecidos');
   };

   const hasLocalCustomizations = customOrder.length > 0 || Object.keys(disciplineOverrides).length > 0;

   const openCreateModal = () => {
      setModalMode('create');
      setFormData({
         name: '',
         role: '',
         discipline: '',
         enterprise: '',
         phone: '',
         email: ''
      });
      setSelectedContactId(null);
      setIsModalOpen(true);
   };

   const openEditModal = (contact) => {
      setModalMode('edit');
      setFormData({
         name: contact.name || '',
         role: contact.role || '',
         discipline: contact.discipline || '',
         enterprise: contact.enterprise || '',
         phone: contact.phone || '',
         email: contact.email || ''
      });
      setSelectedContactId(contact.id);
      setIsModalOpen(true);
   };

   const handleDelete = async (id) => {
      if (window.confirm('¿Estás seguro de que quieres eliminar este contacto?')) {
         try {
            await projectService.deleteDirectoryContact(id);
            showToast('Contacto eliminado');
            fetchContacts();
         } catch (err) {
            console.error("Error deleting contact:", err);
            alert("Error al eliminar el contacto.");
         }
      }
   };

   const handleSave = async () => {
      try {
         if (modalMode === 'create') {
            await projectService.createDirectoryContact({
               ...formData,
               project_id: project?.id || null
            });
            showToast('Contacto creado');
         } else {
            await projectService.updateDirectoryContact(selectedContactId, formData);
            showToast('Contacto actualizado');
         }
         setIsModalOpen(false);
         fetchContacts();
      } catch (err) {
         console.error("Error saving contact:", err);
         alert("Error al guardar el contacto.");
      }
   };

   return (
      <div className="h-full flex flex-col bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm overflow-hidden relative">
         {/* Inline Toast */}
         {toast && (
            <div className="fixed bottom-6 right-6 z-[200] bg-[#1c1c19] text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2 border border-white/10">
               <Check size={14} className="text-emerald-400" />
               <span>{toast}</span>
            </div>
         )}

         {/* Header */}
         <div className="px-6 py-5 border-b border-[#1c1c19]/12 bg-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 flex-none">
            <div className="flex items-center gap-3">
               <div className="w-10 h-10 rounded-xl bg-[#0f4369] text-white flex items-center justify-center shadow-sm">
                  <Building size={19} />
               </div>
               <div>
                  <h2 className="text-lg font-semibold text-[#1c1c19] leading-tight">Directorio Externo</h2>
                  <p className="text-xs text-[#72777f]">
                     {filtered.length} de {contacts.length} contactos • Arrastra tarjetas para reordenar
                  </p>
               </div>
            </div>
            <div className="flex flex-wrap gap-3 w-full sm:w-auto">
               <div className="relative flex-1 sm:flex-initial">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
                  <input
                     type="text"
                     placeholder="Buscar contacto, empresa o rol..."
                     value={search}
                     onChange={(e) => setSearch(e.target.value)}
                     className="pl-9 pr-4 py-2 border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] text-xs text-[#1c1c19] outline-none w-full sm:w-64 focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                  />
               </div>
               <button
                  onClick={openCreateModal}
                  className="px-4 py-2 rounded-lg bg-[#0f4369] hover:bg-[#0a314e] text-white font-medium text-xs shadow-sm transition-colors flex items-center gap-1.5 shrink-0"
               >
                  <Plus size={15} /> Crear Contacto
               </button>
            </div>
         </div>

         {/* Discipline Filter Pills (also DnD Drop Targets) */}
         {(disciplines.length > 0 || hasLocalCustomizations) && (
            <div className="px-6 py-2.5 bg-[#f6f3ee] border-b border-[#1c1c19]/10 flex items-center gap-2 overflow-x-auto custom-scrollbar flex-none">
               <span className="text-[11px] font-medium text-[#72777f] flex items-center gap-1 mr-1 shrink-0">
                  <Filter size={12} /> Disciplinas:
               </span>
               <button
                  onClick={() => setSelectedDiscipline('all')}
                  className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all shrink-0 ${selectedDiscipline === 'all' ? 'bg-[#0f4369] text-white shadow-sm' : 'bg-white text-[#1c1c19] border border-[#1c1c19]/12 hover:border-[#0f4369]/40'}`}
               >
                  Todas ({contacts.length})
               </button>
               {disciplines.map(d => {
                  const isDropTarget = dragOverDisc === d;
                  return (
                     <button
                        key={d}
                        onClick={() => setSelectedDiscipline(d)}
                        onDragOver={(e) => { e.preventDefault(); setDragOverDisc(d); }}
                        onDragLeave={() => setDragOverDisc(null)}
                        onDrop={(e) => handleDisciplineDrop(e, d)}
                        className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all shrink-0 ${isDropTarget ? 'bg-[#0f4369]/15 text-[#0f4369] ring-2 ring-[#0f4369] scale-105' : selectedDiscipline === d ? 'bg-[#0f4369] text-white shadow-sm' : 'bg-white text-[#1c1c19] border border-[#1c1c19]/12 hover:border-[#0f4369]/40'}`}
                        title="Haz clic para filtrar o suelta un contacto aquí para agruparlo localmente"
                     >
                        {d}
                     </button>
                  );
               })}
               {hasLocalCustomizations && (
                  <button
                     onClick={handleResetLocalLayout}
                     className="ml-auto px-2.5 py-1 rounded-full text-[11px] font-medium text-[#72777f] hover:text-[#1c1c19] bg-white border border-[#1c1c19]/12 hover:bg-[#fcf9f4] flex items-center gap-1 shrink-0 transition-colors"
                     title="Restablecer orden y agrupaciones locales"
                  >
                     <RotateCcw size={11} /> Restablecer vista
                  </button>
               )}
            </div>
         )}

         {/* Cards Grid */}
         <div className="flex-1 p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 overflow-y-auto custom-scrollbar bg-[#fcf9f4] content-start">
            {loading ? (
               <div className="col-span-full text-center p-12 text-[#72777f] text-xs font-medium animate-pulse">Cargando directorio...</div>
            ) : filtered.length === 0 ? (
               <div className="col-span-full text-center p-12 text-[#72777f] text-xs rounded-xl border border-dashed border-[#1c1c19]/20 bg-white">
                  No se encontraron contactos en el directorio.
               </div>
            ) : (
               filtered.map(contact => {
                  const isDragged = String(draggedId) === String(contact.id);
                  const isDragOver = String(dragOverCardId) === String(contact.id) && String(draggedId) !== String(contact.id);
                  const effectiveDisc = getEffectiveDiscipline(contact);
                  const hasDiscOverride = Object.prototype.hasOwnProperty.call(disciplineOverrides, contact.id);

                  return (
                     <div
                        key={contact.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, contact.id)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => { e.preventDefault(); setDragOverCardId(contact.id); }}
                        onDragLeave={() => setDragOverCardId(null)}
                        onDrop={(e) => handleCardDrop(e, contact.id)}
                        className={`group p-5 bg-white rounded-xl border transition-all relative overflow-hidden flex flex-col shadow-sm hover:shadow-md ${isDragged ? 'opacity-40' : ''} ${isDragOver ? 'ring-2 ring-[#0f4369] border-[#0f4369]' : 'border-[#1c1c19]/12 hover:border-[#0f4369]/30'}`}
                     >
                        <div className="flex justify-between items-start mb-4">
                           <div className="flex items-center gap-2.5">
                              <div className="text-[#72777f]/40 group-hover:text-[#0f4369] cursor-grab active:cursor-grabbing" title="Arrastrar para reordenar o soltar en una disciplina">
                                 <GripVertical size={15} />
                              </div>
                              <div className="w-11 h-11 rounded-xl border border-[#1c1c19]/10 bg-[#f6f3ee] flex items-center justify-center text-[#0f4369]">
                                 <User size={22} />
                              </div>
                           </div>
                           <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                 onClick={() => openEditModal(contact)}
                                 className="p-1.5 rounded-lg border border-[#1c1c19]/12 bg-white text-[#72777f] hover:text-[#0f4369] hover:bg-[#f6f3ee] transition-colors"
                                 title="Editar contacto"
                              >
                                 <Edit2 size={13} />
                              </button>
                              <button
                                 onClick={() => handleDelete(contact.id)}
                                 className="p-1.5 rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 transition-colors"
                                 title="Eliminar contacto"
                              >
                                 <Trash2 size={13} />
                              </button>
                           </div>
                        </div>

                        <h3 className="text-base font-semibold text-[#1c1c19] mb-2 line-clamp-1" title={contact.name}>
                           {contact.name}
                        </h3>
                        <div className="flex gap-1.5 mb-4 flex-wrap">
                           <span className="text-[11px] font-medium bg-[#0f4369]/10 text-[#0f4369] px-2.5 py-0.5 rounded-full">
                              {contact.role || 'Rol no definido'}
                           </span>
                           {effectiveDisc && (
                              <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${hasDiscOverride ? 'bg-[#0f4369] text-white' : 'bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/10'}`}>
                                 {effectiveDisc}
                              </span>
                           )}
                        </div>

                        <div className="space-y-2 flex-1">
                           <div className="flex items-center gap-2.5 text-xs text-[#1c1c19]/85">
                              <Building size={14} className="text-[#72777f] shrink-0" />
                              <span className="truncate" title={contact.enterprise}>{contact.enterprise || 'N/A'}</span>
                           </div>
                           <div className="flex items-center gap-2.5 text-xs text-[#1c1c19]/85">
                              <Phone size={14} className="text-[#72777f] shrink-0" />
                              <span className="truncate">{contact.phone || 'N/A'}</span>
                           </div>
                           <div className="flex items-center gap-2.5 text-xs text-[#1c1c19]/85">
                              <Mail size={14} className="text-[#72777f] shrink-0" />
                              <span className="truncate" title={contact.email}>{contact.email || 'N/A'}</span>
                           </div>
                        </div>

                        <button className="w-full mt-5 py-2 rounded-lg border border-[#1c1c19]/12 bg-[#fcf9f4] text-[#0f4369] font-medium text-xs hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-colors flex items-center justify-center gap-1.5 group/btn">
                           Abrir Perfil Vínculo <ExternalLink size={12} className="group-hover/btn:translate-x-0.5 transition-transform" />
                        </button>
                     </div>
                  );
               })
            )}
         </div>

         {/* Modal de Creación/Edición */}
         {isModalOpen && (
            <div className="fixed inset-0 bg-[#1c1c19]/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
               <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                  {/* Modal Header */}
                  <div className="flex-none px-6 py-4 border-b border-[#1c1c19]/12 flex justify-between items-center bg-[#f6f3ee]">
                     <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#0f4369] text-white flex items-center justify-center">
                           <User size={18} />
                        </div>
                        <div>
                           <h3 className="text-base font-semibold text-[#1c1c19] leading-tight">
                              {modalMode === 'edit' ? 'Editar Contacto' : 'Nuevo Contacto'}
                           </h3>
                           <p className="text-xs text-[#72777f]">
                              Directorio Externo
                           </p>
                        </div>
                     </div>
                     <button
                        onClick={() => setIsModalOpen(false)}
                        className="p-2 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-[#1c1c19]/5 transition-colors"
                     >
                        <X size={18} />
                     </button>
                  </div>

                  {/* Modal Body */}
                  <div className="p-6 space-y-4">
                     <div className="space-y-1">
                        <label className="text-xs font-medium text-[#72777f]">Nombre Completo</label>
                        <input
                           type="text"
                           value={formData.name}
                           onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                           className="w-full px-3 py-2.5 border border-[#1c1c19]/15 rounded-lg text-sm text-[#1c1c19] outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                           placeholder="Ej: Juan Pérez"
                        />
                     </div>

                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                           <label className="text-xs font-medium text-[#72777f]">Rol / Cargo</label>
                           <div className="flex gap-2">
                              <input
                                 type="text"
                                 value={formData.role}
                                 onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                 className="flex-1 w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                                 placeholder="Ej: Ingeniero Civil"
                              />
                              <button
                                 type="button"
                                 onClick={() => setIsRolesModalOpen(true)}
                                 className="px-3 bg-[#f6f3ee] text-[#0f4369] border border-[#1c1c19]/12 rounded-lg hover:bg-[#ebe7df] transition-colors flex items-center justify-center"
                                 title="Seleccionar del Catálogo de Roles"
                              >
                                 <Briefcase size={15} />
                              </button>
                           </div>
                        </div>
                        <div className="space-y-1">
                           <label className="text-xs font-medium text-[#72777f]">Disciplina</label>
                           <div className="flex gap-2">
                              <input
                                 type="text"
                                 value={formData.discipline}
                                 onChange={(e) => setFormData({ ...formData, discipline: e.target.value })}
                                 className="flex-1 w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                                 placeholder="Ej: Estructuras"
                              />
                              <button
                                 type="button"
                                 onClick={() => setIsSpecialtiesModalOpen(true)}
                                 className="px-3 bg-[#f6f3ee] text-[#0f4369] border border-[#1c1c19]/12 rounded-lg hover:bg-[#ebe7df] transition-colors flex items-center justify-center"
                                 title="Seleccionar del Catálogo de Especialidades"
                              >
                                 <Users size={15} />
                              </button>
                           </div>
                        </div>
                     </div>

                     <div className="space-y-1">
                        <label className="text-xs font-medium text-[#72777f]">Empresa</label>
                        <input
                           type="text"
                           value={formData.enterprise}
                           onChange={(e) => setFormData({ ...formData, enterprise: e.target.value })}
                           className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                           placeholder="Ej: ARQ TVS"
                        />
                     </div>

                     <div className="space-y-1">
                        <label className="text-xs font-medium text-[#72777f]">Teléfono</label>
                        <input
                           type="text"
                           value={formData.phone}
                           onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                           className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                           placeholder="Ej: +57 300 000 0000"
                        />
                     </div>

                     <div className="space-y-1">
                        <label className="text-xs font-medium text-[#72777f]">Correo Electrónico</label>
                        <input
                           type="email"
                           value={formData.email}
                           onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                           className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                           placeholder="ejemplo@empresa.com"
                        />
                     </div>
                  </div>

                  {/* Modal Footer */}
                  <div className="flex-none px-6 py-4 border-t border-[#1c1c19]/12 bg-[#f6f3ee] flex justify-end gap-3">
                     <button
                        onClick={() => setIsModalOpen(false)}
                        className="px-4 py-2 rounded-lg border border-[#1c1c19]/15 bg-white text-xs font-medium text-[#1c1c19] hover:bg-[#fcf9f4] transition-colors"
                     >
                        Cancelar
                     </button>
                     <button
                        onClick={handleSave}
                        disabled={!formData.name}
                        className="flex items-center gap-2 px-5 py-2 rounded-lg bg-[#0f4369] hover:bg-[#0a314e] text-white text-xs font-medium transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                        <Save size={14} /> Guardar
                     </button>
                  </div>
               </div>
            </div>
         )}

         <RolesModal
            isOpen={isRolesModalOpen}
            onClose={() => setIsRolesModalOpen(false)}
            onSelectRole={(role) => {
               setFormData(prev => ({ ...prev, role: role.name }));
               setIsRolesModalOpen(false);
            }}
         />
         <SpecialtiesModal
            isOpen={isSpecialtiesModalOpen}
            onClose={() => setIsSpecialtiesModalOpen(false)}
            projectId={project?.id}
            onSelectSpecialty={(spec) => {
               setFormData(prev => ({ ...prev, discipline: spec.name }));
               setIsSpecialtiesModalOpen(false);
            }}
         />
      </div>
   );
}
