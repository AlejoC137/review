import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
    Layers,
    Search,
    Plus,
    Trash2,
    X,
    Loader2,
    Save,
    ArrowLeft,
    Sparkles,
    Eye,
    EyeOff,
    CheckCircle2,
    AlertCircle,
    Download,
    GripVertical,
    RotateCcw,
    MapPin,
    Building2
} from 'lucide-react';
import { levelsService } from '../services/levelsService';
import { projectService } from '../services/projectService';
import { spacesService } from '../services/spacesService';
import { useAuth } from '../context/AuthContext';
import { parseLevelsWithAI } from '../services/aiImporterService';

const getLevelsOrderKey = (projectId) => `review_levels_order_${projectId || 'GENERAL'}`;

const readSavedOrder = (key) => {
    try {
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const LevelsView = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const projectId = searchParams.get('projectId') || '';
    const orderStorageKey = getLevelsOrderKey(projectId);

    const { isBimManager } = useAuth();
    const [levels, setLevels] = useState([]);
    const [subProjects, setSubProjects] = useState([]);
    const [spaces, setSpaces] = useState([]);
    const [selectedLevel, setSelectedLevel] = useState(null);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [subUnitFilter, setSubUnitFilter] = useState('');
    const [isAddMode, setIsAddMode] = useState(false);

    // Drag & Drop state (localStorage persisted, zero DB changes)
    const [customOrder, setCustomOrder] = useState(() => readSavedOrder(orderStorageKey));
    const [draggedId, setDraggedId] = useState(null);
    const [dragOverId, setDragOverId] = useState(null);
    const [toast, setToast] = useState(null);
    const toastTimerRef = useRef(null);

    // AI Importer state
    const [showAIImporter, setShowAIImporter] = useState(false);
    const [aiText, setAiText] = useState('');
    const [aiApiKey, setAiApiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
    const [showApiKey, setShowApiKey] = useState(false);
    const [aiParsing, setAiParsing] = useState(false);
    const [aiPreview, setAiPreview] = useState(null); // null | Array
    const [aiError, setAiError] = useState('');
    const [aiImporting, setAiImporting] = useState(false);
    const [aiImportDone, setAiImportDone] = useState(false);

    const defaultFormData = {
        nombre: '',
        elevacion: '',
        descripcion: '',
        indice: '',
        sub_unidad_id: '',
        project_id: projectId
    };

    const [levelFormData, setLevelFormData] = useState(defaultFormData);
    const [savingLevel, setSavingLevel] = useState(false);

    useEffect(() => {
        setCustomOrder(readSavedOrder(getLevelsOrderKey(projectId)));
    }, [projectId]);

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

    useEffect(() => {
        loadData();
    }, [projectId]);

    // AI Importer handlers
    const handleOpenAIImporter = () => {
        setShowAIImporter(true);
        setAiText('');
        setAiPreview(null);
        setAiError('');
        setAiImportDone(false);
    };

    const handleCloseAIImporter = () => {
        setShowAIImporter(false);
        setAiPreview(null);
        setAiError('');
        setAiImportDone(false);
    };

    const handleAIParse = async () => {
        if (!aiText.trim()) { setAiError('Escribe una descripción de los niveles.'); return; }
        if (!aiApiKey.trim()) { setAiError('Ingresa tu API key de Gemini.'); return; }
        setAiError('');
        setAiParsing(true);
        setAiPreview(null);
        try {
            localStorage.setItem('gemini_api_key', aiApiKey.trim());
            const result = await parseLevelsWithAI(aiText, aiApiKey.trim());
            if (result.length === 0) {
                setAiError('La IA no encontró niveles en el texto. Intenta ser más específico.');
            } else {
                setAiPreview(result);
            }
        } catch (err) {
            setAiError(err.message || 'Error al conectar con la IA.');
        } finally {
            setAiParsing(false);
        }
    };

    const handleAIImport = async () => {
        if (!aiPreview || aiPreview.length === 0) return;
        setAiImporting(true);
        setAiError('');
        try {
            for (const level of aiPreview) {
                await levelsService.createLevel({
                    id: crypto.randomUUID(),
                    nombre: level.nombre,
                    elevacion: level.elevacion,
                    indice: level.indice,
                    descripcion: level.descripcion,
                    sub_unidad_id: null,
                    project_id: projectId
                });
            }
            await loadData();
            setAiImportDone(true);
        } catch (err) {
            setAiError('Error al importar niveles: ' + (err.message || ''));
        } finally {
            setAiImporting(false);
        }
    };

    const loadData = async () => {
        setLoading(true);
        try {
            const [data, subProjectsData, spacesData] = await Promise.all([
                levelsService.getLevels(projectId),
                projectService.getSpaces(projectId).catch(() => []),
                spacesService.getProjectSpaces(projectId).catch(() => [])
            ]);
            setLevels(data || []);
            setSubProjects(subProjectsData || []);
            setSpaces(spacesData || []);
        } catch (error) {
            console.error('Error loading levels:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (selectedLevel) {
            setLevelFormData({
                ...defaultFormData,
                ...selectedLevel,
                project_id: projectId
            });
            setIsAddMode(false);
        }
    }, [selectedLevel, projectId]);

    const handleDeleteLevel = async (levelId, e) => {
        e.stopPropagation();
        if (!window.confirm("¿Eliminar este nivel? Esta acción no se puede deshacer.")) return;

        try {
            await levelsService.deleteLevel(levelId);
            if (selectedLevel?.id === levelId) setSelectedLevel(null);
            await loadData();
            showToast('Nivel eliminado');
        } catch (error) {
            console.error('Error deleting level:', error);
            alert("Error al eliminar el nivel");
        }
    };

    const handleSaveLevel = async () => {
        if (!levelFormData.nombre.trim()) {
            alert("El nombre del nivel es obligatorio.");
            return;
        }

        setSavingLevel(true);
        try {
            const payload = {
                ...levelFormData,
                project_id: projectId,
                indice: levelFormData.indice !== '' && levelFormData.indice !== null
                    ? parseInt(levelFormData.indice, 10)
                    : null
            };
            if (payload.sub_unidad_id === '') payload.sub_unidad_id = null;

            if (isAddMode) {
                const newLevel = await levelsService.createLevel({
                    id: crypto.randomUUID(),
                    ...payload
                });
                await loadData();
                setSelectedLevel(newLevel);
                setIsAddMode(false);
                showToast('Nivel creado correctamente');
            } else if (selectedLevel) {
                await levelsService.updateLevel(selectedLevel.id, payload);
                await loadData();
                showToast('Cambios guardados');
            }
        } catch (error) {
            console.error('Error saving level:', error);
            alert("Error al guardar");
        } finally {
            setSavingLevel(false);
        }
    };

    const isFiltered = searchTerm.trim().length > 0 || subUnitFilter !== '';

    // Root levels sorted by custom local order (if set) or default indice
    const rootLevelsSorted = useMemo(() => {
        const base = levels
            .filter(l => !l.parent_id)
            .sort((a, b) => (a.indice || 0) - (b.indice || 0));

        if (customOrder.length === 0) return base;

        const orderMap = new Map(customOrder.map((id, idx) => [id, idx]));
        return [...base].sort((a, b) => {
            const idxA = orderMap.has(a.id) ? orderMap.get(a.id) : Number.MAX_SAFE_INTEGER;
            const idxB = orderMap.has(b.id) ? orderMap.get(b.id) : Number.MAX_SAFE_INTEGER;
            if (idxA !== idxB) return idxA - idxB;
            return (a.indice || 0) - (b.indice || 0);
        });
    }, [levels, customOrder]);

    const filteredLevels = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        return rootLevelsSorted.filter(l => {
            const matchesSearch = !term ||
                (l.nombre || '').toLowerCase().includes(term) ||
                (l.descripcion || '').toLowerCase().includes(term) ||
                String(l.elevacion || '').toLowerCase().includes(term);
            const matchesSubUnit = !subUnitFilter ||
                (subUnitFilter === '__global__' ? !l.sub_unidad_id : l.sub_unidad_id === subUnitFilter);
            return matchesSearch && matchesSubUnit;
        });
    }, [rootLevelsSorted, searchTerm, subUnitFilter]);

    // Drag & Drop handlers
    const handleDragStart = (e, id) => {
        if (isFiltered) return;
        setDraggedId(id);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', id);
    };

    const handleDragOver = (e, id) => {
        if (isFiltered || !draggedId || draggedId === id) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (dragOverId !== id) setDragOverId(id);
    };

    const handleDrop = (e, targetId) => {
        e.preventDefault();
        if (isFiltered) return;
        const sourceId = draggedId || e.dataTransfer.getData('text/plain');
        if (!sourceId || sourceId === targetId) {
            setDraggedId(null);
            setDragOverId(null);
            return;
        }

        const ids = rootLevelsSorted.map(l => l.id);
        const fromIdx = ids.indexOf(sourceId);
        const toIdx = ids.indexOf(targetId);
        if (fromIdx === -1 || toIdx === -1) {
            setDraggedId(null);
            setDragOverId(null);
            return;
        }

        const updated = [...ids];
        const [moved] = updated.splice(fromIdx, 1);
        updated.splice(toIdx, 0, moved);

        setCustomOrder(updated);
        try {
            localStorage.setItem(orderStorageKey, JSON.stringify(updated));
        } catch (err) {
            console.warn('No se pudo guardar el orden de niveles:', err);
        }
        setDraggedId(null);
        setDragOverId(null);
        showToast('Orden de niveles actualizado');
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
        showToast('Orden restablecido por índice');
    };

    const getSubProjectName = (id) => {
        if (!id) return null;
        return subProjects.find(sp => sp.id === id)?.name || null;
    };

    const selectedSpaces = selectedLevel
        ? spaces.filter(s => s.level_id === selectedLevel.id)
        : [];
    const selectedTotalArea = selectedSpaces.reduce((acc, s) => acc + (parseFloat(s.area) || 0), 0);

    return (
        <>
            <div className="h-screen flex flex-col bg-[#fcf9f4] text-[#1c1c19]">
                {/* Clean White Page Header */}
                <header className="px-6 py-4 bg-white border-b border-[#1c1c19]/12 flex items-center justify-between gap-4 shrink-0 shadow-sm">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            onClick={() => navigate(`/pre-bep?projectId=${projectId}`)}
                            className="p-2 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-[#f6f3ee] border border-transparent hover:border-[#1c1c19]/12 transition-all"
                            title="Volver al Pre-BEP"
                        >
                            <ArrowLeft size={18} />
                        </button>
                        <div className="w-10 h-10 rounded-xl bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
                            <Layers size={20} />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2.5">
                                <h1 className="text-lg font-semibold tracking-tight text-[#1c1c19] truncate">
                                    Niveles y Elevaciones
                                </h1>
                                <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#f6f3ee] text-[#72777f] border border-[#1c1c19]/12">
                                    {levels.filter(l => !l.parent_id).length} niveles
                                </span>
                            </div>
                            <p className="text-xs text-[#72777f] truncate">
                                Estructura vertical del proyecto {projectId ? `· ${projectId}` : ''}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                        {toast && (
                            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0f4369] text-white text-xs font-medium shadow-md">
                                <CheckCircle2 size={14} />
                                <span>{toast}</span>
                            </div>
                        )}
                        <button
                            onClick={handleOpenAIImporter}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-[#6d28d9] bg-[#f5f3ff] hover:bg-[#ede9fe] border border-[#6d28d9]/20 transition-all"
                        >
                            <Sparkles size={15} />
                            <span className="hidden sm:inline">Importar con IA</span>
                        </button>
                        <button
                            onClick={() => {
                                setLevelFormData(defaultFormData);
                                setIsAddMode(true);
                                setSelectedLevel(null);
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[#0f4369] text-white hover:bg-[#0c3554] shadow-sm transition-all"
                        >
                            <Plus size={15} />
                            <span>Nuevo nivel</span>
                        </button>
                    </div>
                </header>

                {/* Mobile Toast */}
                {toast && (
                    <div className="md:hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-[150] flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0f4369] text-white text-xs font-medium shadow-lg">
                        <CheckCircle2 size={14} />
                        <span>{toast}</span>
                    </div>
                )}

                <div className="flex-1 flex overflow-hidden">
                    {/* Sidebar */}
                    <aside className="w-80 lg:w-[340px] border-r border-[#1c1c19]/12 flex flex-col bg-[#f6f3ee]/60 shrink-0">
                        <div className="p-4 border-b border-[#1c1c19]/12 bg-white space-y-3">
                            <div className="relative">
                                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
                                <input
                                    type="text"
                                    placeholder="Buscar por nombre, cota o nota..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#1c1c19]/12 bg-[#fcf9f4] text-[#1c1c19] placeholder:text-[#72777f] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all"
                                />
                            </div>

                            {subProjects.length > 0 && (
                                <select
                                    value={subUnitFilter}
                                    onChange={(e) => setSubUnitFilter(e.target.value)}
                                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#1c1c19]/12 bg-[#fcf9f4] text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all"
                                >
                                    <option value="">Todas las sub-unidades</option>
                                    <option value="__global__">Solo niveles globales</option>
                                    {subProjects.map(sp => (
                                        <option key={sp.id} value={sp.id}>{sp.name}</option>
                                    ))}
                                </select>
                            )}

                            <div className="flex items-center justify-between text-[11px] text-[#72777f]">
                                <span>
                                    {isFiltered
                                        ? `${filteredLevels.length} resultado${filteredLevels.length === 1 ? '' : 's'}`
                                        : 'Arrastra para reordenar'}
                                </span>
                                {customOrder.length > 0 && (
                                    <button
                                        onClick={handleResetOrder}
                                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0f4369] hover:underline"
                                        title="Volver al orden por índice"
                                    >
                                        <RotateCcw size={12} />
                                        Restablecer
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">
                            {loading ? (
                                <div className="py-12 flex flex-col items-center justify-center gap-2 text-[#72777f]">
                                    <Loader2 className="animate-spin text-[#0f4369]" size={22} />
                                    <span className="text-xs">Cargando niveles...</span>
                                </div>
                            ) : filteredLevels.length === 0 ? (
                                <div className="p-6 text-center rounded-xl border border-dashed border-[#1c1c19]/15 bg-white/70">
                                    <Layers size={24} className="mx-auto text-[#72777f]/50 mb-2" />
                                    <p className="text-xs font-medium text-[#1c1c19]">Sin niveles para mostrar</p>
                                    <p className="text-[11px] text-[#72777f] mt-1">
                                        {isFiltered ? 'Prueba con otro filtro de búsqueda.' : 'Crea tu primer nivel o importa con IA.'}
                                    </p>
                                </div>
                            ) : (
                                filteredLevels.map((node) => {
                                    const isSelected = selectedLevel?.id === node.id;
                                    const isDragging = draggedId === node.id;
                                    const isDropTarget = dragOverId === node.id && draggedId !== node.id;
                                    const spaceCount = spaces.filter(s => s.level_id === node.id).length;
                                    const subUnitName = getSubProjectName(node.sub_unidad_id);

                                    return (
                                        <div
                                            key={node.id}
                                            draggable={!isFiltered}
                                            onDragStart={(e) => handleDragStart(e, node.id)}
                                            onDragOver={(e) => handleDragOver(e, node.id)}
                                            onDragLeave={() => { if (dragOverId === node.id) setDragOverId(null); }}
                                            onDrop={(e) => handleDrop(e, node.id)}
                                            onDragEnd={handleDragEnd}
                                            onClick={() => setSelectedLevel(node)}
                                            className={`group relative rounded-xl p-3 border transition-all cursor-pointer flex items-center gap-2.5
                                                ${isSelected
                                                    ? 'bg-white border-[#0f4369] shadow-md ring-1 ring-[#0f4369]/15'
                                                    : 'bg-white/90 border-[#1c1c19]/12 hover:bg-white hover:border-[#0f4369]/40 hover:shadow-sm'}
                                                ${isDragging ? 'opacity-40 scale-[0.98]' : ''}
                                                ${isDropTarget ? 'border-t-2 border-t-[#0f4369] bg-[#0f4369]/5' : ''}`}
                                        >
                                            <div
                                                className={`shrink-0 text-[#72777f]/50 group-hover:text-[#0f4369] transition-colors ${isFiltered ? 'opacity-25 cursor-default' : 'cursor-grab active:cursor-grabbing'}`}
                                                title={isFiltered ? 'Limpia los filtros para reordenar' : 'Arrastrar para reordenar'}
                                            >
                                                <GripVertical size={15} />
                                            </div>

                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    {node.indice !== null && node.indice !== undefined && (
                                                        <span className={`shrink-0 px-1.5 py-0.5 rounded-md text-[11px] font-semibold leading-none ${isSelected ? 'bg-[#0f4369] text-white' : 'bg-[#f6f3ee] text-[#1c1c19]'}`}>
                                                            {node.indice}
                                                        </span>
                                                    )}
                                                    <span className="text-xs font-semibold text-[#1c1c19] truncate">
                                                        {node.nombre}
                                                    </span>
                                                </div>

                                                <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5 mt-1 text-[11px] text-[#72777f]">
                                                    <span className="font-medium text-[#0f4369]">
                                                        Cota: {node.elevacion || 'N/A'}
                                                    </span>
                                                    {spaceCount > 0 && (
                                                        <span>· {spaceCount} esp.</span>
                                                    )}
                                                    {subUnitName && (
                                                        <span className="truncate max-w-[120px]">· {subUnitName}</span>
                                                    )}
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={(e) => handleDeleteLevel(node.id, e)}
                                                className="shrink-0 p-1.5 rounded-lg text-[#72777f] hover:text-[#dc2626] hover:bg-[#fee2e2]/70 opacity-0 group-hover:opacity-100 transition-all"
                                                title="Eliminar nivel"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </aside>

                    {/* Main Content */}
                    <main className="flex-1 flex flex-col bg-[#fcf9f4] overflow-hidden">
                        {selectedLevel || isAddMode ? (
                            <div className="h-full flex flex-col overflow-hidden">
                                {/* Editor Sub-header */}
                                <div className="px-6 py-4 bg-white border-b border-[#1c1c19]/12 flex items-center justify-between gap-4 shrink-0">
                                    <div className="min-w-0">
                                        <span className="text-[11px] font-medium text-[#0f4369] uppercase tracking-wider">
                                            {isAddMode ? 'Nuevo registro' : 'Editar nivel'}
                                        </span>
                                        <h2 className="text-base font-semibold text-[#1c1c19] truncate">
                                            {isAddMode ? 'Crear nuevo nivel' : selectedLevel.nombre}
                                        </h2>
                                    </div>
                                    <div className="flex items-center gap-2.5 shrink-0">
                                        {isAddMode && (
                                            <button
                                                onClick={() => { setIsAddMode(false); setSelectedLevel(null); }}
                                                className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#1c1c19] bg-[#f6f3ee] hover:bg-[#eae5dc] border border-[#1c1c19]/12 transition-all"
                                            >
                                                Cancelar
                                            </button>
                                        )}
                                        <button
                                            onClick={handleSaveLevel}
                                            disabled={savingLevel}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[#0f4369] text-white hover:bg-[#0c3554] shadow-sm transition-all disabled:opacity-60"
                                        >
                                            {savingLevel ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                            <span>{savingLevel ? 'Guardando...' : 'Guardar nivel'}</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Editor Form */}
                                <div className="flex-1 overflow-y-auto p-6 lg:p-8 custom-scrollbar">
                                    <div className="max-w-4xl space-y-6">
                                        {/* Level Properties Card */}
                                        <section className="bg-white rounded-xl border border-[#1c1c19]/12 p-6 shadow-sm">
                                            <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-[#1c1c19]/10">
                                                <Layers size={16} className="text-[#0f4369]" />
                                                <h3 className="text-sm font-semibold text-[#1c1c19]">
                                                    Propiedades del nivel
                                                </h3>
                                            </div>

                                            <div className="grid grid-cols-12 gap-5">
                                                <div className="col-span-12 sm:col-span-3">
                                                    <label className="block text-xs font-medium text-[#72777f] mb-1.5">
                                                        Índice
                                                    </label>
                                                    <input
                                                        type="number"
                                                        value={levelFormData.indice}
                                                        onChange={(e) => setLevelFormData({ ...levelFormData, indice: e.target.value })}
                                                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 text-sm font-medium text-[#1c1c19] bg-[#fcf9f4]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/50 transition-all"
                                                        placeholder="Ej: 1"
                                                    />
                                                </div>

                                                <div className="col-span-12 sm:col-span-9">
                                                    <label className="block text-xs font-medium text-[#72777f] mb-1.5">
                                                        Nombre del nivel <span className="text-[#dc2626]">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={levelFormData.nombre}
                                                        onChange={(e) => setLevelFormData({ ...levelFormData, nombre: e.target.value })}
                                                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 text-sm font-medium text-[#1c1c19] bg-[#fcf9f4]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/50 transition-all"
                                                        placeholder="Ej: Planta Baja, Nivel 1, Azotea..."
                                                    />
                                                </div>

                                                <div className="col-span-12 sm:col-span-6">
                                                    <label className="block text-xs font-medium text-[#72777f] mb-1.5">
                                                        Elevación (cota)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={levelFormData.elevacion}
                                                        onChange={(e) => setLevelFormData({ ...levelFormData, elevacion: e.target.value })}
                                                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 text-sm text-[#1c1c19] bg-[#fcf9f4]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/50 transition-all"
                                                        placeholder="Ej: +3.00m, -1.50m..."
                                                    />
                                                </div>

                                                <div className="col-span-12 sm:col-span-6">
                                                    <label className="block text-xs font-medium text-[#72777f] mb-1.5">
                                                        Vincular a sub-unidad
                                                    </label>
                                                    <select
                                                        value={levelFormData.sub_unidad_id}
                                                        onChange={(e) => setLevelFormData({ ...levelFormData, sub_unidad_id: e.target.value })}
                                                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 text-sm text-[#1c1c19] bg-[#fcf9f4]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/50 transition-all"
                                                    >
                                                        <option value="">Ninguna (nivel global)</option>
                                                        {subProjects.map(sp => (
                                                            <option key={sp.id} value={sp.id}>{sp.name}</option>
                                                        ))}
                                                    </select>
                                                </div>

                                                <div className="col-span-12">
                                                    <label className="block text-xs font-medium text-[#72777f] mb-1.5">
                                                        Descripción / notas
                                                    </label>
                                                    <textarea
                                                        value={levelFormData.descripcion}
                                                        onChange={(e) => setLevelFormData({ ...levelFormData, descripcion: e.target.value })}
                                                        rows={3}
                                                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 text-sm text-[#1c1c19] bg-[#fcf9f4]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/50 transition-all resize-none"
                                                        placeholder="Información adicional sobre el uso o características del nivel..."
                                                    />
                                                </div>
                                            </div>
                                        </section>

                                        {/* Associated Spaces Card */}
                                        {!isAddMode && (
                                            <section className="bg-white rounded-xl border border-[#1c1c19]/12 p-6 shadow-sm">
                                                <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#1c1c19]/10">
                                                    <div className="flex items-center gap-2.5">
                                                        <MapPin size={16} className="text-[#0f4369]" />
                                                        <h3 className="text-sm font-semibold text-[#1c1c19]">
                                                            Espacios asociados
                                                        </h3>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {selectedSpaces.length > 0 && (
                                                            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#16a34a]/10 text-[#15803d]">
                                                                {selectedTotalArea.toFixed(2)} m²
                                                            </span>
                                                        )}
                                                        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-[#f6f3ee] text-[#72777f] border border-[#1c1c19]/10">
                                                            {selectedSpaces.length} {selectedSpaces.length === 1 ? 'espacio' : 'espacios'}
                                                        </span>
                                                    </div>
                                                </div>

                                                {selectedSpaces.length === 0 ? (
                                                    <div className="p-6 rounded-xl bg-[#fcf9f4] border border-dashed border-[#1c1c19]/15 text-center">
                                                        <Building2 size={22} className="mx-auto text-[#72777f]/50 mb-2" />
                                                        <p className="text-xs font-medium text-[#72777f]">
                                                            No hay espacios asignados a este nivel.
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                        {selectedSpaces.map(space => (
                                                            <div
                                                                key={space.id}
                                                                className="p-3.5 rounded-xl bg-[#fcf9f4]/70 border border-[#1c1c19]/12 hover:bg-white hover:border-[#0f4369]/30 transition-all flex justify-between items-center gap-3"
                                                            >
                                                                <div className="min-w-0">
                                                                    <div className="text-xs font-semibold text-[#1c1c19] truncate">
                                                                        {space.nombre} {space.apellido}
                                                                    </div>
                                                                    <div className="text-[11px] text-[#72777f] truncate mt-0.5">
                                                                        {space.tipo}{space.categoria_uso ? ` · ${space.categoria_uso}` : ''}
                                                                    </div>
                                                                </div>
                                                                <div className="text-right shrink-0">
                                                                    <div className="text-xs font-semibold text-[#0f4369]">
                                                                        {(parseFloat(space.area) || 0).toFixed(2)} m²
                                                                    </div>
                                                                    <div className="text-[11px] text-[#72777f]">
                                                                        {space.area_category || 'General'}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </section>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                                <div className="w-16 h-16 rounded-2xl bg-white border border-[#1c1c19]/12 shadow-sm flex items-center justify-center mb-4">
                                    <Layers size={28} className="text-[#0f4369]/70" />
                                </div>
                                <h2 className="text-lg font-semibold text-[#1c1c19]">
                                    Gestiona los niveles del proyecto
                                </h2>
                                <p className="text-sm text-[#72777f] mt-1.5 max-w-md leading-relaxed">
                                    Selecciona un nivel en el panel izquierdo para editar sus elevaciones, vincular sub-unidades o consultar sus espacios asociados.
                                </p>
                                <div className="flex items-center gap-3 mt-6">
                                    <button
                                        onClick={() => {
                                            setLevelFormData(defaultFormData);
                                            setIsAddMode(true);
                                            setSelectedLevel(null);
                                        }}
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[#0f4369] text-white hover:bg-[#0c3554] shadow-sm transition-all"
                                    >
                                        <Plus size={15} />
                                        Crear nivel
                                    </button>
                                    <button
                                        onClick={handleOpenAIImporter}
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium text-[#6d28d9] bg-white hover:bg-[#f5f3ff] border border-[#6d28d9]/25 transition-all"
                                    >
                                        <Sparkles size={15} />
                                        Importar con IA
                                    </button>
                                </div>
                            </div>
                        )}
                    </main>
                </div>
            </div>

            {/* ======================== AI IMPORTER MODAL ======================== */}
            {showAIImporter && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-[#1c1c19]/50 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl border border-[#1c1c19]/12 shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] overflow-hidden">
                        {/* Modal Header */}
                        <div className="px-6 py-4 bg-[#f6f3ee] border-b border-[#1c1c19]/12 flex items-center justify-between shrink-0">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-[#6d28d9]/10 text-[#6d28d9] flex items-center justify-center">
                                    <Sparkles size={18} />
                                </div>
                                <div>
                                    <h2 className="text-sm font-semibold text-[#1c1c19]">Importador de niveles con IA</h2>
                                    <p className="text-xs text-[#72777f]">Gemini 2.0 Flash · Generación automática desde texto libre</p>
                                </div>
                            </div>
                            <button
                                onClick={handleCloseAIImporter}
                                className="p-1.5 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white transition-all"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-5">
                            {aiImportDone ? (
                                <div className="flex flex-col items-center justify-center py-10 text-center gap-3">
                                    <div className="w-14 h-14 rounded-2xl bg-[#16a34a]/10 flex items-center justify-center">
                                        <CheckCircle2 size={28} className="text-[#16a34a]" />
                                    </div>
                                    <h3 className="text-base font-semibold text-[#1c1c19]">Importación completada</h3>
                                    <p className="text-sm text-[#72777f]">
                                        Se crearon {aiPreview?.length} niveles correctamente en el proyecto.
                                    </p>
                                    <button
                                        onClick={handleCloseAIImporter}
                                        className="mt-2 px-6 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] transition-all"
                                    >
                                        Cerrar
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <div>
                                        <label className="block text-xs font-medium text-[#1c1c19] mb-1.5">
                                            Gemini API Key <span className="text-[#72777f] font-normal">(guardada localmente)</span>
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showApiKey ? 'text' : 'password'}
                                                value={aiApiKey}
                                                onChange={e => setAiApiKey(e.target.value)}
                                                placeholder="AIza..."
                                                className="w-full px-3.5 py-2.5 pr-11 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/20 focus:border-[#6d28d9]/50 transition-all"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowApiKey(v => !v)}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#72777f] hover:text-[#1c1c19] transition-colors"
                                            >
                                                {showApiKey ? <EyeOff size={15} /> : <Eye size={15} />}
                                            </button>
                                        </div>
                                        <p className="mt-1.5 text-[11px] text-[#72777f]">
                                            Obtén tu clave gratuita en <span className="text-[#6d28d9] font-medium">aistudio.google.com</span>
                                        </p>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-[#1c1c19] mb-1.5">
                                            Descripción de niveles
                                        </label>
                                        <textarea
                                            value={aiText}
                                            onChange={e => setAiText(e.target.value)}
                                            rows={5}
                                            placeholder={'Describe los niveles en texto libre. Ejemplos:\n• Sótano en -3.50m, Planta Baja en 0m, Piso 1 en +3.50m, Piso 2 en +7m, Azotea en +10.50m\n• Tengo 5 pisos: subterráneo, planta baja y 3 niveles habitacionales de 3m cada uno\n• Nivel 1: cota 0, Nivel 2: cota 3.2, Nivel 3: cota 6.4'}
                                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/20 focus:border-[#6d28d9]/50 transition-all resize-none leading-relaxed"
                                        />
                                    </div>

                                    {aiError && (
                                        <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[#fee2e2]/70 border border-[#dc2626]/25">
                                            <AlertCircle size={15} className="text-[#dc2626] shrink-0 mt-0.5" />
                                            <p className="text-xs text-[#991b1b] leading-relaxed">{aiError}</p>
                                        </div>
                                    )}

                                    {!aiPreview && (
                                        <button
                                            onClick={handleAIParse}
                                            disabled={aiParsing}
                                            className="w-full py-2.5 rounded-lg bg-[#6d28d9] hover:bg-[#5b21b6] text-white text-xs font-medium flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-50"
                                        >
                                            {aiParsing ? (
                                                <><Loader2 size={15} className="animate-spin" /> Analizando con IA...</>
                                            ) : (
                                                <><Sparkles size={15} /> Generar vista previa</>
                                            )}
                                        </button>
                                    )}

                                    {aiPreview && aiPreview.length > 0 && (
                                        <div className="rounded-xl border border-[#6d28d9]/25 overflow-hidden">
                                            <div className="px-4 py-2.5 bg-[#f5f3ff] border-b border-[#6d28d9]/15 flex items-center justify-between">
                                                <div className="flex items-center gap-2 text-xs font-semibold text-[#6d28d9]">
                                                    <CheckCircle2 size={14} />
                                                    <span>Vista previa · {aiPreview.length} niveles detectados</span>
                                                </div>
                                                <button
                                                    onClick={() => { setAiPreview(null); setAiError(''); }}
                                                    className="text-xs font-medium text-[#72777f] hover:text-[#1c1c19] transition-colors"
                                                >
                                                    Volver a generar
                                                </button>
                                            </div>
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-xs">
                                                    <thead>
                                                        <tr className="bg-[#f6f3ee] border-b border-[#1c1c19]/10 text-[#72777f]">
                                                            <th className="px-3 py-2 text-left font-medium w-14">Índice</th>
                                                            <th className="px-3 py-2 text-left font-medium">Nombre</th>
                                                            <th className="px-3 py-2 text-left font-medium w-28">Elevación</th>
                                                            <th className="px-3 py-2 text-left font-medium">Descripción</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-[#1c1c19]/8">
                                                        {aiPreview.map((level, idx) => (
                                                            <tr key={idx} className="hover:bg-[#fcf9f4] transition-colors">
                                                                <td className="px-3 py-2.5">
                                                                    <span className="inline-flex px-2 py-0.5 rounded-md bg-[#f6f3ee] text-[#1c1c19] font-semibold text-[11px]">
                                                                        {level.indice}
                                                                    </span>
                                                                </td>
                                                                <td className="px-3 py-2.5 font-medium text-[#1c1c19]">{level.nombre}</td>
                                                                <td className="px-3 py-2.5 text-[#0f4369] font-medium">{level.elevacion || '—'}</td>
                                                                <td className="px-3 py-2.5 text-[#72777f]">{level.descripcion || '—'}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        {!aiImportDone && aiPreview && aiPreview.length > 0 && (
                            <div className="px-6 py-3.5 border-t border-[#1c1c19]/12 bg-[#f6f3ee] flex justify-between items-center shrink-0">
                                <span className="text-xs text-[#72777f]">
                                    {aiPreview.length} niveles listos para importar
                                </span>
                                <button
                                    onClick={handleAIImport}
                                    disabled={aiImporting}
                                    className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#6d28d9] hover:bg-[#5b21b6] text-white text-xs font-medium shadow-sm transition-all disabled:opacity-50"
                                >
                                    {aiImporting ? (
                                        <><Loader2 size={14} className="animate-spin" /> Importando...</>
                                    ) : (
                                        <><Download size={14} /> Importar {aiPreview.length} niveles</>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
};

export default LevelsView;
