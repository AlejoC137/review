import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Building2, Search, Plus, Trash2, X, Loader2, Layers, Save, Package, Lock } from 'lucide-react';
import { spacesService } from '../services/spacesService';
import { componentsService } from '../services/componentsService';
import { getMaterials, createMaterial } from '../services/materialsService';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseClient';
import { levelsService } from '../services/levelsService';
import SpaceForm from '../components/spaces/SpaceForm';
import ElementForm from '../components/spaces/ElementForm';
import ComponentPickerModal from '../components/common/ComponentPickerModal';

const SpacesView = ({ subProjectId = null, projectId: propProjectId = null }) => {
    const { projectId: urlProjectId } = useParams();
    const [searchParams] = useSearchParams();
    const queryProjectId = searchParams.get('projectId');
    const projectId = propProjectId || urlProjectId || queryProjectId || '';

    const { isBimManager } = useAuth();
    const [spaces, setSpaces] = useState([]);
    const [selectedSpace, setSelectedSpace] = useState(null);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState('all');
    const [filterCategory, setFilterCategory] = useState('all');
    const [isAddMode, setIsAddMode] = useState(false);

    // Catalog Data
    const [allComponents, setAllComponents] = useState([]);
    const [allMaterials, setAllMaterials] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [levels, setLevels] = useState([]);
    const [showTemplatePicker, setShowTemplatePicker] = useState(false);
    const [showMaterialPicker, setShowMaterialPicker] = useState(false);
    const [showComponentPicker, setShowComponentPicker] = useState(false);
    const [activeCompIdx, setActiveCompIdx] = useState(null);
    const [matSearch, setMatSearch] = useState('');
    const [isAddingNewMaterial, setIsAddingNewMaterial] = useState(false);
    const [newMatName, setNewMatName] = useState('');

    const [spaceFormData, setSpaceFormData] = useState({
        nombre: '',
        apellido: '',
        tipo: 'Espacio',
        categoria_uso: 'General',
        piso: '',
        level_id: '',
        area: 0,
        area_category: 'Construida',
        componentes: [],
        subProject_id: subProjectId,
        phase: 'Nueva Construcción',
        parent_espacio_id: ''
    });
    const [savingSpace, setSavingSpace] = useState(false);

    useEffect(() => {
        loadInitialData();
    }, [subProjectId, projectId]);

    const loadInitialData = async () => {
        setLoading(true);
        try {
            const [spacesData, compsData, matsData, templatesData] = await Promise.all([
                spacesService.getAllSpacesAndElements(subProjectId),
                componentsService.getComponents(),
                getMaterials(),
                spacesService.getTemplates()
            ]);
            setSpaces(spacesData || []);
            setAllComponents(compsData || []);
            setAllMaterials(matsData || []);
            setTemplates(templatesData || []);

            if (projectId) {
                const levelsData = await levelsService.getLevels(projectId);
                setLevels(levelsData || []);
            }
        } catch (error) {
            console.error('Error loading initial data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (selectedSpace) {
            let parsedComps = [];
            try {
                parsedComps = typeof selectedSpace.componentes === 'string'
                    ? JSON.parse(selectedSpace.componentes)
                    : (selectedSpace.componentes || []);
            } catch {
                parsedComps = [];
            }

            setSpaceFormData({
                nombre: selectedSpace.nombre || '',
                apellido: selectedSpace.apellido || '',
                tipo: selectedSpace.tipo || 'Espacio',
                categoria_uso: selectedSpace.categoria_uso || 'General',
                piso: selectedSpace.piso || '',
                level_id: selectedSpace.level_id || '',
                area: selectedSpace.area || 0,
                area_category: selectedSpace.area_category || 'Construida',
                componentes: Array.isArray(parsedComps) ? parsedComps : [],
                subProject_id: selectedSpace.subProject_id || subProjectId,
                phase: selectedSpace.phase || 'Nueva Construcción',
                parent_espacio_id: selectedSpace.parent_espacio_id || ''
            });
            setIsAddMode(false);
        }
    }, [selectedSpace]);

    const handleCloneTemplate = (template) => {
        let parsedComps = [];
        try {
            parsedComps = typeof template.componentes === 'string'
                ? JSON.parse(template.componentes)
                : (template.componentes || []);
        } catch {
            parsedComps = [];
        }

        setSpaceFormData({
            nombre: template.nombre,
            apellido: template.apellido || '',
            tipo: template.tipo || 'Espacio',
            categoria_uso: template.categoria_uso || 'General',
            piso: template.piso || '',
            level_id: template.level_id || '',
            area: template.area || 0,
            area_category: template.area_category || 'Construida',
            componentes: Array.isArray(parsedComps) ? parsedComps : [],
            subProject_id: subProjectId,
            phase: template.phase || 'Nueva Construcción',
            parent_espacio_id: filterType === 'Elemento' && selectedSpace?.tipo === 'Espacio' ? selectedSpace.id : (template.parent_espacio_id || '')
        });
        setShowTemplatePicker(false);
        setIsAddMode(true);
    };

    const handleDeleteTemplate = async (templateId, e) => {
        e.stopPropagation();
        if (!isBimManager) {
            alert("Acción reservada para BIM Manager");
            return;
        }
        if (!window.confirm("¿Eliminar esta plantilla global? Esto no afectará a los espacios ya clonados.")) return;
        try {
            await spacesService.deleteSpace(templateId);
            const templatesData = await spacesService.getTemplates();
            setTemplates(templatesData || []);
        } catch (error) {
            console.error('Error deleting template:', error);
        }
    };

    const handleDeleteSpace = async (spaceId, e) => {
        e.stopPropagation();
        const spaceToDelete = spaces.find(s => s.id === spaceId);
        if (!spaceToDelete) return;

        if (spaceToDelete.subProject_id === null && !isBimManager) {
            alert("Solo el BIM Manager puede eliminar plantillas globales.");
            return;
        }

        if (!window.confirm("¿Eliminar este registro?")) return;
        try {
            await spacesService.deleteSpace(spaceId);
            if (selectedSpace?.id === spaceId) setSelectedSpace(null);
            const updatedSpaces = await spacesService.getAllSpacesAndElements(subProjectId);
            setSpaces(updatedSpaces);
        } catch (error) {
            console.error('Error deleting space:', error);
        }
    };

    const handleCreateCatalogComponent = async (name, category = 'NUEVO_SUBCOMPONENTE', descripcion = '', es_principal = false) => {
        if (!name.trim()) return;
        try {
            const newComp = await componentsService.createComponent({
                subcomponente: name.trim(),
                categoria_revit: category || 'NUEVO_SUBCOMPONENTE',
                descripcion: descripcion,
                es_principal: es_principal
            });
            if (newComp) {
                setAllComponents(prev => [...prev, newComp]);
            }
        } catch (error) {
            console.error('Error creating component:', error);
            alert('Error al crear el subcomponente');
        }
    };

    const handleCreateMaterial = async () => {
        if (!newMatName.trim()) return;
        try {
            const newMat = await createMaterial({
                Nombre: newMatName.trim(),
                globalMaterial: true,
                categoria: 'SIN CATEGORÍA'
            });
            if (newMat) {
                setAllMaterials(prev => [...prev, newMat]);
                setNewMatName('');
                setIsAddingNewMaterial(false);
            }
        } catch (error) {
            console.error('Error creating material:', error);
            alert('Error al crear el material');
        }
    };

    const handleDeleteCatalogComponent = async (compId, e) => {
        if (e?.stopPropagation) e.stopPropagation();
        if (!isBimManager) return;
        if (!window.confirm("¿Eliminar este componente del catálogo global?")) return;
        try {
            await componentsService.deleteComponent(compId);
            const compsData = await componentsService.getComponents();
            setAllComponents(compsData || []);
        } catch (error) {
            console.error('Error deleting catalog component:', error);
        }
    };

    const handleUpdateCatalogComponent = async (compId, data) => {
        if (!compId || !isBimManager) return;
        try {
            await componentsService.updateComponent(compId, data);
            const compsData = await componentsService.getComponents();
            setAllComponents(compsData || []);
        } catch (error) {
            console.error('Error updating catalog component:', error);
        }
    };

    const handleSaveSpace = async (asTemplate = false) => {
        if (!spaceFormData.nombre.trim()) return;

        if (asTemplate && !isBimManager) {
            alert("No tienes permisos para crear o modificar plantillas globales.");
            return;
        }

        setSavingSpace(true);
        try {
            const payload = {
                ...spaceFormData,
                componentes: JSON.stringify(spaceFormData.componentes),
                subProject_id: asTemplate ? null : (subProjectId === "" ? null : subProjectId),
                level_id: spaceFormData.level_id === "" ? null : spaceFormData.level_id,
                parent_espacio_id: spaceFormData.parent_espacio_id === "" ? null : spaceFormData.parent_espacio_id
            };

            if (isAddMode) {
                const newSpace = await spacesService.createSpace({
                    id: crypto.randomUUID(),
                    ...payload
                });

                if (asTemplate) {
                    const templatesData = await spacesService.getTemplates();
                    setTemplates(templatesData || []);
                    alert("Plantilla global creada exitosamente");
                } else {
                    const updatedSpaces = await spacesService.getAllSpacesAndElements(subProjectId);
                    setSpaces(updatedSpaces);
                    setSelectedSpace(newSpace);
                }
                setIsAddMode(false);
            } else if (selectedSpace) {
                await spacesService.updateSpace(selectedSpace.id, payload);
                if (selectedSpace.subProject_id === null) {
                    const templatesData = await spacesService.getTemplates();
                    setTemplates(templatesData || []);
                } else {
                    const updatedSpaces = await spacesService.getAllSpacesAndElements(subProjectId);
                    setSpaces(updatedSpaces);
                }
            }
        } catch (error) {
            console.error('Error saving space:', error);
            alert("Error al guardar");
        } finally {
            setSavingSpace(false);
        }
    };

    const handleAddComponent = () => {
        setSpaceFormData(prev => ({
            ...prev,
            componentes: [...prev.componentes, { component_id: '', material_id: '', notas: '' }]
        }));
    };

    const handleUpdateAssignedComponent = (index, field, value) => {
        const updated = [...spaceFormData.componentes];
        updated[index] = { ...updated[index], [field]: value };
        setSpaceFormData(prev => ({ ...prev, componentes: updated }));
    };

    const handleRemoveComponent = (index) => {
        setSpaceFormData(prev => ({
            ...prev,
            componentes: prev.componentes.filter((_, i) => i !== index)
        }));
    };

    const filteredSpaces = spaces.filter(s => {
        const matchesSearch = (s.nombre || '').toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = filterType === 'all' || s.tipo === filterType;
        const matchesCategory = filterCategory === 'all' || s.categoria_uso === filterCategory;
        return matchesSearch && matchesType && matchesCategory;
    });

    const filteredTemplates = filterType === 'all'
        ? templates
        : templates.filter(t => t.tipo === filterType);

    return (
        <div className="h-full flex bg-[#fcf9f4] text-[#1c1c19] overflow-hidden border-t border-[#1c1c19]/12 relative">
            {/* Template Picker Modal */}
            {showTemplatePicker && (
                <div className="fixed inset-0 z-[100] bg-[#1c1c19]/50 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl border border-[#1c1c19]/12 w-full max-w-2xl shadow-2xl flex flex-col max-h-[82vh] overflow-hidden">
                        <div className="px-5 py-4 border-b border-[#1c1c19]/12 bg-[#f6f3ee] flex justify-between items-center">
                            <div>
                                <h3 className="text-sm font-semibold text-[#1c1c19]">Plantillas globales</h3>
                                <p className="text-xs text-[#72777f]">Selecciona una plantilla para clonar o crea un registro nuevo</p>
                            </div>
                            <button
                                onClick={() => setShowTemplatePicker(false)}
                                className="p-1.5 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white transition-all"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar bg-[#fcf9f4]">
                            {filteredTemplates.length === 0 ? (
                                <p className="text-xs text-[#72777f] text-center py-10">
                                    No hay plantillas disponibles {filterType !== 'all' ? `para ${filterType}` : ''}.
                                </p>
                            ) : filteredTemplates.map(t => (
                                <div key={t.id} className="flex gap-2">
                                    <button
                                        onClick={() => handleCloneTemplate(t)}
                                        className="flex-1 px-4 py-2.5 rounded-xl border border-[#1c1c19]/12 bg-white hover:border-[#0f4369]/40 hover:shadow-sm transition-all flex items-center justify-between gap-3 group text-left"
                                    >
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span className="text-xs font-semibold text-[#1c1c19] truncate">{t.nombre}</span>
                                            {t.apellido && <span className="text-xs text-[#0f4369] truncate">{t.apellido}</span>}
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#f6f3ee] text-[#72777f]">
                                                {t.tipo}
                                            </span>
                                            <Plus size={14} className="text-[#0f4369] opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </div>
                                    </button>
                                    {isBimManager && (
                                        <button
                                            onClick={(e) => handleDeleteTemplate(t.id, e)}
                                            className="px-3 rounded-xl border border-[#1c1c19]/12 text-[#72777f] hover:text-[#dc2626] hover:bg-[#fee2e2]/60 hover:border-[#dc2626]/30 transition-all bg-white"
                                            title="Eliminar plantilla global"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="px-5 py-3.5 border-t border-[#1c1c19]/12 bg-white flex flex-wrap gap-2 justify-end">
                            {isBimManager && (
                                <button
                                    onClick={() => {
                                        setIsAddMode(true);
                                        setSelectedSpace(null);
                                        setSpaceFormData({
                                            nombre: '', apellido: '', tipo: filterType === 'Elemento' ? 'Elemento' : 'Espacio',
                                            categoria_uso: 'General', piso: '', level_id: '', area: 0, area_category: 'Construida',
                                            componentes: [], subProject_id: null, phase: 'Nueva Construcción', parent_espacio_id: ''
                                        });
                                        setShowTemplatePicker(false);
                                    }}
                                    className="px-4 py-2 rounded-lg border border-[#1c1c19]/12 text-xs font-medium bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#eae5dc] transition-all"
                                >
                                    Nueva plantilla global
                                </button>
                            )}
                            <button
                                onClick={() => {
                                    setIsAddMode(true);
                                    setSelectedSpace(null);
                                    setSpaceFormData({
                                        nombre: '', apellido: '', tipo: filterType === 'Elemento' ? 'Elemento' : 'Espacio',
                                        categoria_uso: 'General', piso: '', level_id: '', area: 0, area_category: 'Construida',
                                        componentes: [], subProject_id: subProjectId, phase: 'Nueva Construcción', parent_espacio_id: ''
                                    });
                                    setShowTemplatePicker(false);
                                }}
                                className="px-4 py-2 rounded-lg text-xs font-medium bg-[#0f4369] text-white hover:bg-[#0c3554] shadow-sm transition-all"
                            >
                                Crear solo para esta unidad
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Material Picker Modal */}
            {showMaterialPicker && (
                <div className="fixed inset-0 z-[110] bg-[#1c1c19]/50 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl border border-[#1c1c19]/12 w-full max-w-3xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
                        <div className="px-5 py-4 border-b border-[#1c1c19]/12 bg-[#f6f3ee] flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
                                    <Package size={18} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-[#1c1c19]">Selector de acabados y materiales</h3>
                                    <p className="text-xs text-[#72777f]">Busca por nombre, categoría o proveedor</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowMaterialPicker(false)}
                                className="p-1.5 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white transition-all"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="px-5 py-3 bg-white border-b border-[#1c1c19]/10">
                            <div className="relative">
                                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
                                <input
                                    autoFocus
                                    type="text"
                                    placeholder="Buscar material por nombre, categoría o proveedor..."
                                    value={matSearch}
                                    onChange={(e) => setMatSearch(e.target.value)}
                                    className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-[#1c1c19]/12 bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                                />
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar bg-[#fcf9f4]">
                            {allMaterials
                                .filter(m =>
                                    (m.Nombre || '').toLowerCase().includes(matSearch.toLowerCase()) ||
                                    (m.categoria || '').toLowerCase().includes(matSearch.toLowerCase()) ||
                                    (m.proveedor || '').toLowerCase().includes(matSearch.toLowerCase())
                                )
                                .map(m => (
                                    <button
                                        key={m.id}
                                        onClick={() => {
                                            handleUpdateAssignedComponent(activeCompIdx, 'material_id', m.id);
                                            setShowMaterialPicker(false);
                                            setMatSearch('');
                                        }}
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#1c1c19]/12 bg-white hover:border-[#0f4369]/40 hover:shadow-sm transition-all flex items-center gap-3 text-left"
                                    >
                                        <span className="text-xs font-semibold text-[#1c1c19] truncate">{m.Nombre}</span>
                                        <span className="text-[11px] font-medium text-[#0f4369] bg-[#0f4369]/8 px-2 py-0.5 rounded-full whitespace-nowrap">
                                            {m.categoria}
                                        </span>
                                        <span className="text-[11px] text-[#72777f] truncate max-w-[130px] hidden sm:inline">
                                            {m.proveedor || 'S.P'}
                                        </span>
                                        <span className="text-xs font-semibold text-[#1c1c19] ml-auto tabular-nums">
                                            {m.precio_COP ? `$${Number(m.precio_COP).toLocaleString()}` : '—'}
                                        </span>
                                    </button>
                                ))
                            }
                        </div>

                        {isBimManager && (
                            <div className="px-5 py-3.5 border-t border-[#1c1c19]/12 bg-white">
                                {isAddingNewMaterial ? (
                                    <div className="flex gap-2">
                                        <input
                                            autoFocus
                                            type="text"
                                            value={newMatName}
                                            onChange={(e) => setNewMatName(e.target.value)}
                                            placeholder="Nombre del nuevo material..."
                                            className="flex-1 px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                                            onKeyDown={(e) => e.key === 'Enter' && handleCreateMaterial()}
                                        />
                                        <button
                                            onClick={handleCreateMaterial}
                                            className="px-4 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] transition-all"
                                        >
                                            Agregar
                                        </button>
                                        <button
                                            onClick={() => setIsAddingNewMaterial(false)}
                                            className="px-3 py-2 rounded-lg border border-[#1c1c19]/12 text-xs text-[#72777f] hover:text-[#1c1c19] transition-all"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => setIsAddingNewMaterial(true)}
                                        className="w-full py-2 rounded-lg border border-dashed border-[#1c1c19]/25 text-xs font-medium text-[#0f4369] hover:bg-[#0f4369]/5 transition-all flex items-center justify-center gap-1.5"
                                    >
                                        <Plus size={14} /> Registrar nuevo acabado o material
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Component Picker Modal */}
            <ComponentPickerModal
                isOpen={showComponentPicker}
                onClose={() => {
                    setShowComponentPicker(false);
                    setActiveCompIdx(null);
                }}
                allComponents={allComponents}
                onSelect={(comp) => {
                    handleUpdateAssignedComponent(activeCompIdx, 'component_id', comp.id);
                }}
                isBimManager={isBimManager}
                onUpdateComponent={handleUpdateCatalogComponent}
                onDeleteComponent={(id) => handleDeleteCatalogComponent(id, { stopPropagation: () => {} })}
                onCreateComponent={handleCreateCatalogComponent}
            />

            {/* Sidebar */}
            <aside className="w-72 lg:w-80 border-r border-[#1c1c19]/12 flex flex-col bg-[#f6f3ee]/60 shrink-0">
                <div className="p-4 border-b border-[#1c1c19]/12 bg-white space-y-3">
                    <div className="flex justify-between items-center gap-2">
                        <h2 className="text-xs font-semibold text-[#1c1c19] flex items-center gap-2 truncate">
                            <Layers size={15} className="text-[#0f4369] shrink-0" />
                            <span className="truncate">{subProjectId ? 'Espacios de unidad' : 'Plantillas globales'}</span>
                        </h2>
                        {(subProjectId || isBimManager) && (
                            <button
                                onClick={() => {
                                    if (subProjectId) {
                                        setShowTemplatePicker(true);
                                    } else {
                                        setIsAddMode(true);
                                        setSelectedSpace(null);
                                        setSpaceFormData({
                                            nombre: '', apellido: '', tipo: filterType === 'Elemento' ? 'Elemento' : 'Espacio',
                                            categoria_uso: 'General', piso: '', level_id: '', area: 0, area_category: 'Construida',
                                            componentes: [], subProject_id: null, phase: 'Nueva Construcción', parent_espacio_id: ''
                                        });
                                    }
                                }}
                                className="p-1.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0c3554] shadow-sm transition-all"
                                title="Agregar"
                            >
                                <Plus size={14} />
                            </button>
                        )}
                    </div>

                    <div className="relative">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
                        <input
                            type="text"
                            placeholder="Buscar registro..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#1c1c19]/12 bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                        />
                    </div>

                    <div className="space-y-2">
                        <select
                            value={filterCategory}
                            onChange={(e) => setFilterCategory(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#1c1c19]/12 bg-[#fcf9f4] focus:bg-white focus:outline-none"
                        >
                            <option value="all">Todas las categorías</option>
                            <option value="Residencial">Residencial</option>
                            <option value="Comercial/Oficinas">Comercial / Oficinas</option>
                            <option value="Industrial/Fábricas">Industrial / Fábricas</option>
                            <option value="Científico/Laboratorios">Científico / Laboratorios</option>
                            <option value="Educacional">Educacional</option>
                            <option value="Salud/Hospitalario">Salud / Hospitalario</option>
                            <option value="Exteriores/Urbanismo">Exteriores / Urbanismo</option>
                            <option value="General">General / Otros</option>
                        </select>

                        <div className="flex gap-1 p-1 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/10">
                            {['all', 'Espacio', 'Elemento'].map((t) => (
                                <button
                                    key={t}
                                    onClick={() => {
                                        setFilterType(t);
                                        setSelectedSpace(null);
                                        setIsAddMode(false);
                                    }}
                                    className={`flex-1 py-1 rounded-md text-[11px] font-medium transition-all
                                        ${filterType === t
                                            ? 'bg-white text-[#0f4369] shadow-sm'
                                            : 'text-[#72777f] hover:text-[#1c1c19]'}`}
                                >
                                    {t === 'all' ? 'Todos' : t}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-2.5 space-y-1.5">
                    {loading ? (
                        <div className="py-10 flex justify-center"><Loader2 className="animate-spin text-[#0f4369]" size={20} /></div>
                    ) : filteredSpaces.length === 0 ? (
                        <div className="p-6 text-center text-xs text-[#72777f] rounded-xl border border-dashed border-[#1c1c19]/15 bg-white/60 leading-relaxed">
                            {subProjectId
                                ? 'No hay espacios asignados a esta unidad. Pulsa "+" para agregar desde plantillas.'
                                : 'No hay plantillas globales configuradas.'}
                        </div>
                    ) : filteredSpaces.map((space) => {
                        const isSelected = selectedSpace?.id === space.id;
                        const levelObj = space.level_id ? levels.find(l => l.id === space.level_id) : null;
                        return (
                            <div
                                key={space.id}
                                onClick={() => setSelectedSpace(space)}
                                className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 group
                                    ${isSelected
                                        ? 'bg-white border-[#0f4369] shadow-sm ring-1 ring-[#0f4369]/15'
                                        : 'bg-white/85 border-[#1c1c19]/12 hover:bg-white hover:border-[#0f4369]/35'}`}
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold text-[#1c1c19] truncate">
                                        {space.nombre} {space.apellido}
                                    </div>
                                    <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 mt-1 text-[11px] text-[#72777f]">
                                        <span>{space.tipo}</span>
                                        <span>·</span>
                                        <span className="truncate">{space.categoria_uso}</span>
                                        {levelObj && (
                                            <span className="text-[#0f4369] font-medium">· {levelObj.nombre}</span>
                                        )}
                                        {space.area > 0 && (
                                            <span className={space.area_category === 'Construida' ? 'text-[#15803d] font-medium' : 'text-[#c2410c] font-medium'}>
                                                · {space.area} m²
                                            </span>
                                        )}
                                        {!space.level_id && space.piso && <span>· Piso {space.piso}</span>}
                                    </div>
                                </div>
                                {(subProjectId || isBimManager) && (
                                    <button
                                        onClick={(e) => handleDeleteSpace(space.id, e)}
                                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-[#72777f] hover:text-[#dc2626] hover:bg-[#fee2e2]/70 transition-all shrink-0"
                                        title="Eliminar"
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col bg-[#fcf9f4] overflow-hidden">
                {selectedSpace || isAddMode ? (
                    <div className="h-full flex flex-col overflow-hidden">
                        <div className="px-6 py-4 border-b border-[#1c1c19]/12 bg-white flex flex-wrap justify-between items-center gap-3 shrink-0">
                            <div className="min-w-0">
                                <span className="text-[11px] font-medium text-[#0f4369]">
                                    {spaceFormData.subProject_id === null ? 'Plantilla maestra global' : 'Instancia de unidad'}
                                    {(!isBimManager && spaceFormData.subProject_id === null) && ' · Solo lectura'}
                                </span>
                                <h3 className="text-base font-semibold text-[#1c1c19] truncate">
                                    {isAddMode ? 'Nuevo registro arquitectónico' : `${selectedSpace.nombre} ${selectedSpace.apellido || ''}`}
                                </h3>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                {isAddMode && (
                                    <button
                                        onClick={() => { setIsAddMode(false); setSelectedSpace(null); }}
                                        className="px-3.5 py-2 rounded-lg border border-[#1c1c19]/12 bg-[#f6f3ee] text-xs font-medium text-[#1c1c19] hover:bg-[#eae5dc] transition-all"
                                    >
                                        Cancelar
                                    </button>
                                )}
                                {(spaceFormData.subProject_id !== null || isBimManager) ? (
                                    <button
                                        onClick={() => handleSaveSpace(spaceFormData.subProject_id === null)}
                                        disabled={savingSpace}
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] shadow-sm transition-all disabled:opacity-60"
                                    >
                                        {savingSpace ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                        {spaceFormData.subProject_id === null ? 'Guardar plantilla' : 'Guardar cambios'}
                                    </button>
                                ) : (
                                    <div className="px-3.5 py-2 rounded-lg border border-[#1c1c19]/12 text-[#72777f] text-xs font-medium flex items-center gap-2 bg-[#f6f3ee]">
                                        <Lock size={13} /> Solo lectura
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
                            <div className="max-w-5xl space-y-6">
                                {spaceFormData.tipo === 'Espacio' ? (
                                    <SpaceForm
                                        spaceFormData={spaceFormData}
                                        setSpaceFormData={setSpaceFormData}
                                        isBimManager={isBimManager}
                                        levels={levels}
                                        spaces={spaces}
                                        selectedSpace={selectedSpace}
                                        setFilterType={setFilterType}
                                        setIsAddMode={setIsAddMode}
                                        setSelectedSpace={setSelectedSpace}
                                        setShowTemplatePicker={setShowTemplatePicker}
                                        onReloadRequired={loadInitialData}
                                    />
                                ) : (
                                    <ElementForm
                                        spaceFormData={spaceFormData}
                                        setSpaceFormData={setSpaceFormData}
                                        isBimManager={isBimManager}
                                        spaces={spaces}
                                        selectedSpace={selectedSpace}
                                        allComponents={allComponents}
                                        allMaterials={allMaterials}
                                        handleAddComponent={handleAddComponent}
                                        handleRemoveComponent={handleRemoveComponent}
                                        handleUpdateAssignedComponent={handleUpdateAssignedComponent}
                                        setActiveCompIdx={setActiveCompIdx}
                                        setShowComponentPicker={setShowComponentPicker}
                                        setShowMaterialPicker={setShowMaterialPicker}
                                    />
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-white border border-[#1c1c19]/12 shadow-sm flex items-center justify-center mb-4">
                            <Building2 size={28} className="text-[#0f4369]/70" />
                        </div>
                        <h2 className="text-lg font-semibold text-[#1c1c19]">Selecciona un registro</h2>
                        <p className="text-sm text-[#72777f] mt-1.5 max-w-sm leading-relaxed">
                            Elige un espacio o elemento del panel izquierdo para configurar sus propiedades, niveles y acabados.
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
};

export default SpacesView;
