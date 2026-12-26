import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
    Loader2,
    ArrowLeft,
    Layers,
    Box,
    ChevronDown,
    ChevronRight,
    Hash,
    Paperclip,
    BarChart2,
    Building2,
    FileText,
    Search,
    GripVertical,
    RotateCcw,
    CheckCircle2
} from 'lucide-react';
import { projectService } from '../services/projectService';
import { spacesService } from '../services/spacesService';
import { levelsService } from '../services/levelsService';

const getOrderKey = (scope, projectId) => `review_areas_order_${scope}_${projectId || 'GENERAL'}`;

const readSavedOrder = (key) => {
    try {
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const applyCustomOrder = (items, getId, savedOrder) => {
    if (!savedOrder || savedOrder.length === 0) return items;
    const orderMap = new Map(savedOrder.map((id, idx) => [id, idx]));
    return [...items].sort((a, b) => {
        const idxA = orderMap.has(getId(a)) ? orderMap.get(getId(a)) : Number.MAX_SAFE_INTEGER;
        const idxB = orderMap.has(getId(b)) ? orderMap.get(getId(b)) : Number.MAX_SAFE_INTEGER;
        return idxA - idxB;
    });
};

const AreasManagerView = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const projectId = searchParams.get('projectId') || '';

    const [subProjects, setSubProjects] = useState([]);
    const [spacesElements, setSpacesElements] = useState([]);
    const [levels, setLevels] = useState([]);
    const [loading, setLoading] = useState(false);
    const [activeTab, setActiveTab] = useState('subproject');

    const [searchTerm, setSearchTerm] = useState('');
    const [phaseFilter, setPhaseFilter] = useState('ALL');

    const [expandedSubProjects, setExpandedSubProjects] = useState({});
    const [expandedSpaces, setExpandedSpaces] = useState({});

    // LocalStorage-persisted drag & drop display orders per tab scope
    const [orders, setOrders] = useState({
        subproject: [],
        level: [],
        usage: []
    });
    const [draggedId, setDraggedId] = useState(null);
    const [dragOverId, setDragOverId] = useState(null);
    const [toast, setToast] = useState(null);
    const toastTimerRef = useRef(null);

    useEffect(() => {
        setOrders({
            subproject: readSavedOrder(getOrderKey('subproject', projectId)),
            level: readSavedOrder(getOrderKey('level', projectId)),
            usage: readSavedOrder(getOrderKey('usage', projectId))
        });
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

    const loadData = async () => {
        if (!projectId) return;
        setLoading(true);
        try {
            const [spRes, seRes, lvRes] = await Promise.all([
                projectService.getSpaces(projectId),
                spacesService.getProjectSpaces(projectId),
                levelsService.getLevels(projectId)
            ]);

            setSubProjects(spRes || []);
            setSpacesElements(seRes || []);
            setLevels(lvRes || []);

            const spExp = {};
            (spRes || []).forEach(sp => { spExp[sp.id] = true; });
            setExpandedSubProjects(spExp);
        } catch (error) {
            console.error('Error loading data:', error);
        } finally {
            setLoading(false);
        }
    };

    const toggleSubProject = (id) => setExpandedSubProjects(prev => ({ ...prev, [id]: !prev[id] }));
    const toggleSpace = (id) => setExpandedSpaces(prev => ({ ...prev, [id]: !prev[id] }));

    // Helpers
    const getLevelName = (level_id, piso) => {
        if (level_id) {
            const level = levels.find(l => l.id === level_id);
            if (level) return level.nombre;
        }
        if (piso) return `Piso ${piso}`;
        return 'Sin asignar';
    };

    const countComponents = (componentsJson) => {
        if (!componentsJson) return 0;
        try {
            const parsed = typeof componentsJson === 'string' ? JSON.parse(componentsJson) : componentsJson;
            return Array.isArray(parsed) ? parsed.length : 0;
        } catch {
            return 0;
        }
    };

    // Advanced Aggregation Structure considering Demolition
    const createEmptyAgg = () => ({
        construida: { nueva: 0, existente: 0 },
        descubierta: { nueva: 0, existente: 0 },
        demolicion: 0,
        total_proyecto: 0,     // Lo que queda construido/libre al final
        total_intervencion: 0  // Todo lo que el constructor toca (Nueva + Existente/Refacción + Demolición)
    });

    const addAreaToAgg = (agg, space) => {
        const area = parseFloat(space.area) || 0;
        const isConstruida = space.area_category === 'Construida';
        const phase = space.phase || 'Nueva Construcción';

        if (phase === 'Demolición') {
            agg.demolicion += area;
            agg.total_intervencion += area;
        } else {
            if (isConstruida) {
                if (phase === 'Existente') agg.construida.existente += area;
                else agg.construida.nueva += area;
            } else {
                if (phase === 'Existente') agg.descubierta.existente += area;
                else agg.descubierta.nueva += area;
            }
            agg.total_proyecto += area;
            agg.total_intervencion += area;
        }
    };

    // Filter only spaces for aggregations (Elements don't sum area)
    const spacesOnly = useMemo(() => spacesElements.filter(se => se.tipo === 'Espacio'), [spacesElements]);

    const filteredSpacesOnly = useMemo(() => {
        if (phaseFilter === 'ALL') return spacesOnly;
        return spacesOnly.filter(s => (s.phase || 'Nueva Construcción') === phaseFilter);
    }, [spacesOnly, phaseFilter]);

    // Global KPI summary (based on active phase filter)
    const kpis = useMemo(() => {
        const agg = createEmptyAgg();
        filteredSpacesOnly.forEach(s => addAreaToAgg(agg, s));
        return {
            construida: agg.construida.nueva + agg.construida.existente,
            libre: agg.descubierta.nueva + agg.descubierta.existente,
            demolicion: agg.demolicion,
            proyecto: agg.total_proyecto,
            intervencion: agg.total_intervencion
        };
    }, [filteredSpacesOnly]);

    // Drag & Drop handlers
    const currentOrderScope = activeTab === 'details' ? 'subproject' : activeTab;
    const canReorder = searchTerm.trim().length === 0;

    const handleDragStart = (e, id) => {
        if (!canReorder) return;
        setDraggedId(id);
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', id);
    };

    const handleDragOver = (e, id) => {
        if (!canReorder || !draggedId || draggedId === id) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (dragOverId !== id) setDragOverId(id);
    };

    const handleDrop = (e, targetId, orderedIds) => {
        e.preventDefault();
        if (!canReorder) return;
        const sourceId = draggedId || e.dataTransfer.getData('text/plain');
        if (!sourceId || sourceId === targetId) {
            setDraggedId(null);
            setDragOverId(null);
            return;
        }

        const fromIdx = orderedIds.indexOf(sourceId);
        const toIdx = orderedIds.indexOf(targetId);
        if (fromIdx === -1 || toIdx === -1) {
            setDraggedId(null);
            setDragOverId(null);
            return;
        }

        const next = [...orderedIds];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);

        setOrders(prev => ({ ...prev, [currentOrderScope]: next }));
        try {
            localStorage.setItem(getOrderKey(currentOrderScope, projectId), JSON.stringify(next));
        } catch (err) {
            console.warn('No se pudo guardar el orden de áreas:', err);
        }
        setDraggedId(null);
        setDragOverId(null);
        showToast('Secuencia actualizada');
    };

    const handleDragEnd = () => {
        setDraggedId(null);
        setDragOverId(null);
    };

    const handleResetOrder = () => {
        setOrders(prev => ({ ...prev, [currentOrderScope]: [] }));
        try {
            localStorage.removeItem(getOrderKey(currentOrderScope, projectId));
        } catch (err) {
            console.warn('No se pudo restablecer el orden:', err);
        }
        showToast('Orden restablecido');
    };

    const renderTotalsRow = (totals, label = 'Total general del proyecto') => (
        <tr className="bg-[#f6f3ee] border-t border-[#1c1c19]/15 font-semibold text-xs">
            <td className="px-4 py-3.5 text-right text-[#1c1c19] border-r border-[#1c1c19]/10">{label}</td>
            <td className="px-3 py-3.5 text-center text-[#15803d] border-r border-[#1c1c19]/8 tabular-nums">{totals.construida.nueva.toFixed(2)}</td>
            <td className="px-3 py-3.5 text-center text-[#15803d]/80 border-r border-[#1c1c19]/10 tabular-nums">{totals.construida.existente.toFixed(2)}</td>
            <td className="px-3 py-3.5 text-center text-[#c2410c] border-r border-[#1c1c19]/8 tabular-nums">{totals.descubierta.nueva.toFixed(2)}</td>
            <td className="px-3 py-3.5 text-center text-[#c2410c]/80 border-r border-[#1c1c19]/10 tabular-nums">{totals.descubierta.existente.toFixed(2)}</td>
            <td className="px-3 py-3.5 text-center text-[#dc2626] bg-[#fee2e2]/40 border-r border-[#1c1c19]/10 tabular-nums">{totals.demolicion.toFixed(2)}</td>
            <td className="px-3 py-3.5 text-center text-white bg-[#0f4369] border-r border-[#1c1c19]/10 tabular-nums">{totals.total_proyecto.toFixed(2)}</td>
            <td className="px-3 py-3.5 text-center text-white bg-[#1c1c19] text-sm tabular-nums">{totals.total_intervencion.toFixed(2)}</td>
        </tr>
    );

    const TableHeader = ({ title }) => (
        <thead className="bg-[#f6f3ee] text-[#1c1c19] text-[11px] sticky top-0 z-10 border-b border-[#1c1c19]/12">
            <tr>
                <th rowSpan={2} className="px-4 py-3 border-r border-[#1c1c19]/10 w-[24%] text-left font-semibold align-bottom">
                    {title}
                </th>
                <th colSpan={2} className="px-2 py-2 border-r border-b border-[#1c1c19]/10 text-center bg-[#16a34a]/8 text-[#15803d] font-semibold">
                    Construida final (m²)
                </th>
                <th colSpan={2} className="px-2 py-2 border-r border-b border-[#1c1c19]/10 text-center bg-[#ea580c]/8 text-[#c2410c] font-semibold">
                    Libre final (m²)
                </th>
                <th rowSpan={2} className="px-3 py-3 border-r border-[#1c1c19]/10 text-center align-bottom bg-[#fee2e2]/50 text-[#b91c1c] font-semibold w-[10%]">
                    A demoler
                </th>
                <th rowSpan={2} className="px-3 py-3 border-r border-[#1c1c19]/10 text-center align-bottom bg-[#0f4369] text-white font-semibold w-[11%] leading-tight">
                    Área proyecto
                    <span className="block text-[10px] font-normal text-white/75 mt-0.5">Sin demolición</span>
                </th>
                <th rowSpan={2} className="px-3 py-3 text-center align-bottom bg-[#1c1c19] text-white font-semibold w-[12%] leading-tight">
                    Total obra
                    <span className="block text-[10px] font-normal text-white/70 mt-0.5">Intervención</span>
                </th>
            </tr>
            <tr>
                <th className="px-2 py-1.5 border-r border-[#1c1c19]/8 text-center bg-[#16a34a]/5 w-[8.5%] font-medium text-[#72777f]">Nueva</th>
                <th className="px-2 py-1.5 border-r border-[#1c1c19]/10 text-center bg-[#16a34a]/5 w-[8.5%] font-medium text-[#72777f]">Existente</th>
                <th className="px-2 py-1.5 border-r border-[#1c1c19]/8 text-center bg-[#ea580c]/5 w-[8.5%] font-medium text-[#72777f]">Nueva</th>
                <th className="px-2 py-1.5 border-r border-[#1c1c19]/10 text-center bg-[#ea580c]/5 w-[8.5%] font-medium text-[#72777f]">Existente</th>
            </tr>
        </thead>
    );

    const renderSummaryTable = ({ title, rows, emptyText }) => {
        const grandTotal = createEmptyAgg();
        rows.forEach(r => {
            grandTotal.construida.nueva += r.agg.construida.nueva;
            grandTotal.construida.existente += r.agg.construida.existente;
            grandTotal.descubierta.nueva += r.agg.descubierta.nueva;
            grandTotal.descubierta.existente += r.agg.descubierta.existente;
            grandTotal.demolicion += r.agg.demolicion;
            grandTotal.total_proyecto += r.agg.total_proyecto;
            grandTotal.total_intervencion += r.agg.total_intervencion;
        });

        const orderedIds = rows.map(r => r.id);

        return (
            <div className="bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-auto custom-scrollbar">
                    <table className="w-full min-w-[1050px] text-left border-collapse text-xs">
                        <TableHeader title={title} />
                        <tbody className="divide-y divide-[#1c1c19]/8">
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="p-10 text-center text-sm text-[#72777f]">
                                        {emptyText}
                                    </td>
                                </tr>
                            ) : rows.map(row => {
                                const isDragging = draggedId === row.id;
                                const isDropTarget = dragOverId === row.id && draggedId !== row.id;
                                return (
                                    <tr
                                        key={row.id}
                                        draggable={canReorder}
                                        onDragStart={(e) => handleDragStart(e, row.id)}
                                        onDragOver={(e) => handleDragOver(e, row.id)}
                                        onDragLeave={() => { if (dragOverId === row.id) setDragOverId(null); }}
                                        onDrop={(e) => handleDrop(e, row.id, orderedIds)}
                                        onDragEnd={handleDragEnd}
                                        className={`group transition-colors hover:bg-[#fcf9f4]
                                            ${isDragging ? 'opacity-40 bg-[#f6f3ee]' : ''}
                                            ${isDropTarget ? 'border-t-2 border-t-[#0f4369] bg-[#0f4369]/5' : ''}`}
                                    >
                                        <td className="px-4 py-3 border-r border-[#1c1c19]/10 font-medium text-[#1c1c19]">
                                            <div className="flex items-center gap-2.5">
                                                <span
                                                    className={`text-[#72777f]/45 group-hover:text-[#0f4369] transition-colors shrink-0 ${canReorder ? 'cursor-grab active:cursor-grabbing' : 'opacity-20'}`}
                                                    title={canReorder ? 'Arrastrar para reordenar' : 'Limpia la búsqueda para reordenar'}
                                                >
                                                    <GripVertical size={15} />
                                                </span>
                                                <span className="truncate">{row.label}</span>
                                            </div>
                                        </td>
                                        <td className="px-3 py-3 border-r border-[#1c1c19]/8 text-center text-[#15803d] bg-[#16a34a]/[0.03] tabular-nums">{row.agg.construida.nueva.toFixed(2)}</td>
                                        <td className="px-3 py-3 border-r border-[#1c1c19]/10 text-center text-[#72777f] bg-[#16a34a]/[0.03] tabular-nums">{row.agg.construida.existente.toFixed(2)}</td>
                                        <td className="px-3 py-3 border-r border-[#1c1c19]/8 text-center text-[#c2410c] bg-[#ea580c]/[0.03] tabular-nums">{row.agg.descubierta.nueva.toFixed(2)}</td>
                                        <td className="px-3 py-3 border-r border-[#1c1c19]/10 text-center text-[#72777f] bg-[#ea580c]/[0.03] tabular-nums">{row.agg.descubierta.existente.toFixed(2)}</td>
                                        <td className="px-3 py-3 border-r border-[#1c1c19]/10 text-center text-[#dc2626] bg-[#fee2e2]/20 font-medium tabular-nums">{row.agg.demolicion.toFixed(2)}</td>
                                        <td className="px-3 py-3 border-r border-[#1c1c19]/10 text-center font-semibold text-[#0f4369] bg-[#0f4369]/[0.05] tabular-nums">{row.agg.total_proyecto.toFixed(2)}</td>
                                        <td className="px-3 py-3 text-center font-semibold text-[#1c1c19] bg-[#f6f3ee]/60 tabular-nums">{row.agg.total_intervencion.toFixed(2)}</td>
                                    </tr>
                                );
                            })}
                            {renderTotalsRow(grandTotal)}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    };

    // ==========================================
    // TAB 1: POR SUBPROYECTO
    // ==========================================
    const renderSubProjectTab = () => {
        const aggregations = {};
        subProjects.forEach(sp => { aggregations[sp.id] = createEmptyAgg(); });
        filteredSpacesOnly.forEach(s => {
            if (s.subProject_id && aggregations[s.subProject_id]) {
                addAreaToAgg(aggregations[s.subProject_id], s);
            }
        });

        const term = searchTerm.trim().toLowerCase();
        const ordered = applyCustomOrder(subProjects, sp => sp.id, orders.subproject)
            .filter(sp => !term || (sp.name || '').toLowerCase().includes(term))
            .map(sp => ({ id: sp.id, label: sp.name, agg: aggregations[sp.id] }));

        return renderSummaryTable({
            title: 'Subproyecto / Unidad',
            rows: ordered,
            emptyText: term ? 'No hay subproyectos que coincidan con la búsqueda.' : 'No hay subproyectos registrados.'
        });
    };

    // ==========================================
    // TAB 2: POR NIVEL (PISO)
    // ==========================================
    const renderLevelTab = () => {
        const aggByLevel = {};
        filteredSpacesOnly.forEach(s => {
            const levelName = getLevelName(s.level_id, s.piso);
            if (!aggByLevel[levelName]) aggByLevel[levelName] = createEmptyAgg();
            addAreaToAgg(aggByLevel[levelName], s);
        });

        const defaultSorted = Object.keys(aggByLevel).sort((a, b) => {
            if (a === 'Sin asignar') return 1;
            if (b === 'Sin asignar') return -1;
            return a.localeCompare(b);
        });

        const term = searchTerm.trim().toLowerCase();
        const ordered = applyCustomOrder(defaultSorted, k => k, orders.level)
            .filter(level => !term || level.toLowerCase().includes(term))
            .map(level => ({ id: level, label: level, agg: aggByLevel[level] }));

        return renderSummaryTable({
            title: 'Nivel / Piso',
            rows: ordered,
            emptyText: term ? 'No hay niveles que coincidan con la búsqueda.' : 'No hay espacios asignados a niveles.'
        });
    };

    // ==========================================
    // TAB 3: POR CATEGORÍA DE USO
    // ==========================================
    const renderUsageTab = () => {
        const aggByUsage = {};
        filteredSpacesOnly.forEach(s => {
            const usage = s.categoria_uso || 'Sin asignar';
            if (!aggByUsage[usage]) aggByUsage[usage] = createEmptyAgg();
            addAreaToAgg(aggByUsage[usage], s);
        });

        const defaultSorted = Object.keys(aggByUsage).sort();
        const term = searchTerm.trim().toLowerCase();
        const ordered = applyCustomOrder(defaultSorted, k => k, orders.usage)
            .filter(usage => !term || usage.toLowerCase().includes(term))
            .map(usage => ({ id: usage, label: usage, agg: aggByUsage[usage] }));

        return renderSummaryTable({
            title: 'Programa arquitectónico',
            rows: ordered,
            emptyText: term ? 'No hay categorías que coincidan con la búsqueda.' : 'No hay categorías de uso registradas.'
        });
    };

    // ==========================================
    // TAB 4: DESGLOSE TÉCNICO
    // ==========================================
    const renderDetailsTab = () => {
        const term = searchTerm.trim().toLowerCase();
        const orderedSubProjects = applyCustomOrder(subProjects, sp => sp.id, orders.subproject);
        const orderedIds = orderedSubProjects.map(sp => sp.id);

        return (
            <div className="bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm flex-1 flex flex-col overflow-hidden">
                <div className="flex-1 overflow-auto custom-scrollbar">
                    <table className="w-full min-w-[1050px] text-left border-collapse text-xs">
                        <thead className="bg-[#f6f3ee] text-[#1c1c19] sticky top-0 z-10 text-[11px] font-semibold border-b border-[#1c1c19]/12">
                            <tr>
                                <th className="px-4 py-3 border-r border-[#1c1c19]/10 w-[30%]">Estructura (Subproyecto / Espacio / Elemento)</th>
                                <th className="px-3 py-3 border-r border-[#1c1c19]/10 w-[15%]">Categoría de uso</th>
                                <th className="px-3 py-3 border-r border-[#1c1c19]/10 w-[14%] text-center">Nivel / Piso</th>
                                <th className="px-3 py-3 border-r border-[#1c1c19]/10 w-[12%] text-center">Fase (Revit)</th>
                                <th className="px-3 py-3 border-r border-[#1c1c19]/10 w-[9%] text-center">Comp.</th>
                                <th className="px-3 py-3 border-r border-[#1c1c19]/10 w-[10%] text-center">Tipo de área</th>
                                <th className="px-3 py-3 w-[10%] text-center">Área (m²)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1c1c19]/8">
                            {orderedSubProjects.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="p-10 text-center text-sm text-[#72777f]">
                                        No hay subproyectos registrados.
                                    </td>
                                </tr>
                            ) : orderedSubProjects.map(sp => {
                                const isSpExpanded = expandedSubProjects[sp.id];
                                const spaces = spacesElements
                                    .filter(se => se.subProject_id === sp.id && se.tipo === 'Espacio')
                                    .filter(se => phaseFilter === 'ALL' || (se.phase || 'Nueva Construcción') === phaseFilter)
                                    .filter(se => !term || `${se.nombre || ''} ${se.apellido || ''} ${se.categoria_uso || ''} ${getLevelName(se.level_id, se.piso)} ${sp.name || ''}`.toLowerCase().includes(term));

                                let spTotal = 0;
                                spaces.forEach(s => { spTotal += (parseFloat(s.area) || 0); });

                                if (term && spaces.length === 0 && !(sp.name || '').toLowerCase().includes(term)) {
                                    return null;
                                }

                                const isDragging = draggedId === sp.id;
                                const isDropTarget = dragOverId === sp.id && draggedId !== sp.id;

                                return (
                                    <React.Fragment key={sp.id}>
                                        <tr
                                            draggable={canReorder}
                                            onDragStart={(e) => handleDragStart(e, sp.id)}
                                            onDragOver={(e) => handleDragOver(e, sp.id)}
                                            onDragLeave={() => { if (dragOverId === sp.id) setDragOverId(null); }}
                                            onDrop={(e) => handleDrop(e, sp.id, orderedIds)}
                                            onDragEnd={handleDragEnd}
                                            className={`group bg-[#f6f3ee] cursor-pointer hover:bg-[#eee9e0] transition-colors
                                                ${isDragging ? 'opacity-40' : ''}
                                                ${isDropTarget ? 'border-t-2 border-t-[#0f4369]' : ''}`}
                                            onClick={() => toggleSubProject(sp.id)}
                                        >
                                            <td className="px-4 py-3 border-r border-[#1c1c19]/10 font-semibold text-[#1c1c19]">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`text-[#72777f]/50 group-hover:text-[#0f4369] shrink-0 ${canReorder ? 'cursor-grab active:cursor-grabbing' : 'opacity-20'}`}
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <GripVertical size={14} />
                                                    </span>
                                                    {isSpExpanded ? <ChevronDown size={15} className="text-[#72777f]" /> : <ChevronRight size={15} className="text-[#72777f]" />}
                                                    <Layers size={14} className="text-[#0f4369]" />
                                                    <span>{sp.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-3 py-3 border-r border-[#1c1c19]/10 text-[#72777f] text-center">—</td>
                                            <td className="px-3 py-3 border-r border-[#1c1c19]/10 text-[#72777f] text-center">—</td>
                                            <td className="px-3 py-3 border-r border-[#1c1c19]/10 text-[#72777f] text-center">—</td>
                                            <td className="px-3 py-3 border-r border-[#1c1c19]/10 text-[#72777f] text-center">—</td>
                                            <td className="px-3 py-3 border-r border-[#1c1c19]/10 text-[#72777f] text-center">—</td>
                                            <td className="px-3 py-3 text-center font-semibold text-[#0f4369] tabular-nums">{spTotal.toFixed(2)}</td>
                                        </tr>

                                        {isSpExpanded && spaces.map(space => {
                                            const elements = spacesElements.filter(se => se.parent_espacio_id === space.id && se.tipo === 'Elemento');
                                            const isSpaceExpanded = expandedSpaces[space.id];
                                            const compsCount = countComponents(space.componentes);
                                            const isConst = space.area_category === 'Construida';
                                            const isDemolicion = space.phase === 'Demolición';

                                            return (
                                                <React.Fragment key={space.id}>
                                                    <tr
                                                        className={`bg-white hover:bg-[#fcf9f4] transition-colors ${elements.length > 0 ? 'cursor-pointer' : ''}`}
                                                        onClick={() => elements.length > 0 && toggleSpace(space.id)}
                                                    >
                                                        <td className="px-4 py-2.5 border-r border-[#1c1c19]/10 pl-11 font-medium text-[#1c1c19]">
                                                            <div className="flex items-center gap-2">
                                                                {elements.length > 0 ? (
                                                                    isSpaceExpanded ? <ChevronDown size={13} className="text-[#72777f]" /> : <ChevronRight size={13} className="text-[#72777f]" />
                                                                ) : <span className="w-[13px] shrink-0" />}
                                                                <Box size={14} className={isDemolicion ? 'text-[#72777f]' : 'text-[#0f4369]'} />
                                                                <span className={isDemolicion ? 'line-through text-[#72777f]' : ''}>
                                                                    {space.nombre} {space.apellido}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className={`px-3 py-2.5 border-r border-[#1c1c19]/10 ${isDemolicion ? 'text-[#72777f]' : 'text-[#1c1c19]'}`}>
                                                            {space.categoria_uso || '—'}
                                                        </td>
                                                        <td className={`px-3 py-2.5 border-r border-[#1c1c19]/10 text-center font-medium ${isDemolicion ? 'text-[#72777f]' : 'text-[#0f4369]'}`}>
                                                            {getLevelName(space.level_id, space.piso)}
                                                        </td>
                                                        <td className={`px-3 py-2.5 border-r border-[#1c1c19]/10 text-center text-[11px] font-medium ${isDemolicion ? 'text-[#dc2626]' : 'text-[#72777f]'}`}>
                                                            {space.phase || 'Nueva Construcción'}
                                                        </td>
                                                        <td className="px-3 py-2.5 border-r border-[#1c1c19]/10 text-center">
                                                            {compsCount > 0 ? (
                                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f6f3ee] text-[#1c1c19] text-[11px] font-medium border border-[#1c1c19]/10">
                                                                    <Paperclip size={11} /> {compsCount}
                                                                </span>
                                                            ) : <span className="text-[#72777f]/50">—</span>}
                                                        </td>
                                                        <td className="px-3 py-2.5 border-r border-[#1c1c19]/10 text-center">
                                                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium
                                                                ${isDemolicion ? 'text-[#b91c1c] bg-[#fee2e2]'
                                                                    : isConst ? 'text-[#15803d] bg-[#16a34a]/10'
                                                                        : 'text-[#c2410c] bg-[#ea580c]/10'}`}>
                                                                {space.area_category}
                                                            </span>
                                                        </td>
                                                        <td className={`px-3 py-2.5 text-center font-semibold tabular-nums
                                                            ${isDemolicion ? 'text-[#dc2626] bg-[#fee2e2]/30'
                                                                : isConst ? 'text-[#15803d] bg-[#16a34a]/[0.04]'
                                                                    : 'text-[#c2410c] bg-[#ea580c]/[0.04]'}`}>
                                                            {parseFloat(space.area || 0).toFixed(2)}
                                                        </td>
                                                    </tr>

                                                    {isSpaceExpanded && elements.map(element => {
                                                        const elCompsCount = countComponents(element.componentes);
                                                        const isElDemolicion = element.phase === 'Demolición';
                                                        return (
                                                            <tr key={element.id} className="bg-[#fcf9f4]/60 hover:bg-[#f6f3ee]/60 transition-colors">
                                                                <td className="px-4 py-2 border-r border-[#1c1c19]/10 pl-20 text-[#72777f]">
                                                                    <div className="flex items-center gap-2">
                                                                        <Hash size={12} className="text-[#72777f]/60" />
                                                                        <span className={`text-[11px] ${isElDemolicion ? 'line-through' : ''}`}>
                                                                            {element.nombre} {element.apellido}
                                                                        </span>
                                                                    </div>
                                                                </td>
                                                                <td className="px-3 py-2 border-r border-[#1c1c19]/10 text-[11px] text-[#72777f]">{element.categoria_uso || '—'}</td>
                                                                <td className="px-3 py-2 border-r border-[#1c1c19]/10 text-center text-[11px] text-[#72777f]">
                                                                    {getLevelName(element.level_id, element.piso)}
                                                                </td>
                                                                <td className={`px-3 py-2 border-r border-[#1c1c19]/10 text-center text-[11px] ${isElDemolicion ? 'text-[#dc2626] font-medium' : 'text-[#72777f]'}`}>
                                                                    {element.phase || 'Nueva Construcción'}
                                                                </td>
                                                                <td className="px-3 py-2 border-r border-[#1c1c19]/10 text-center">
                                                                    {elCompsCount > 0 ? (
                                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white text-[#72777f] text-[11px] border border-[#1c1c19]/10">
                                                                            <Paperclip size={10} /> {elCompsCount}
                                                                        </span>
                                                                    ) : <span className="text-[#72777f]/40">—</span>}
                                                                </td>
                                                                <td className="px-3 py-2 border-r border-[#1c1c19]/10 text-center text-[#72777f]/50">—</td>
                                                                <td className="px-3 py-2 text-center text-[#72777f]/50">—</td>
                                                            </tr>
                                                        );
                                                    })}
                                                </React.Fragment>
                                            );
                                        })}

                                        {isSpExpanded && spaces.length === 0 && (
                                            <tr className="bg-white">
                                                <td colSpan={7} className="px-6 py-4 text-center text-xs text-[#72777f]">
                                                    Sin espacios configurados para esta unidad.
                                                </td>
                                            </tr>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    };

    const tabs = [
        { id: 'subproject', label: 'Por subproyecto', icon: <Building2 size={15} /> },
        { id: 'level', label: 'Por nivel / piso', icon: <Layers size={15} /> },
        { id: 'usage', label: 'Por programa', icon: <BarChart2 size={15} /> },
        { id: 'details', label: 'Desglose técnico', icon: <FileText size={15} /> }
    ];

    const phaseOptions = [
        { value: 'ALL', label: 'Todas las fases' },
        { value: 'Nueva Construcción', label: 'Nueva' },
        { value: 'Existente', label: 'Existente' },
        { value: 'Demolición', label: 'Demolición' }
    ];

    const hasCustomOrder = (orders[currentOrderScope] || []).length > 0;

    return (
        <div className="h-screen flex flex-col bg-[#fcf9f4] text-[#1c1c19]">
            {/* Clean White Page Header */}
            <header className="px-6 py-4 bg-white border-b border-[#1c1c19]/12 flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        onClick={() => navigate(`/project/${projectId}?tab=proyecto`)}
                        className="p-2 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-[#f6f3ee] border border-transparent hover:border-[#1c1c19]/12 transition-all"
                        title="Volver al proyecto"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <div className="w-10 h-10 rounded-xl bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
                        <BarChart2 size={20} />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                            <h1 className="text-lg font-semibold tracking-tight text-[#1c1c19] truncate">
                                Cuadro de Áreas Arquitectónico
                            </h1>
                            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#f6f3ee] text-[#72777f] border border-[#1c1c19]/12">
                                {filteredSpacesOnly.length} espacios
                            </span>
                        </div>
                        <p className="text-xs text-[#72777f] truncate">
                            Superficies, fases constructivas y desglose por unidad {projectId ? `· ${projectId}` : ''}
                        </p>
                    </div>
                </div>

                {toast && (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0f4369] text-white text-xs font-medium shadow-md shrink-0">
                        <CheckCircle2 size={14} />
                        <span>{toast}</span>
                    </div>
                )}
            </header>

            {/* Horizontal Underline Tabs */}
            <nav className="px-6 bg-white border-b border-[#1c1c19]/12 flex items-center gap-1 overflow-x-auto shrink-0">
                {tabs.map(tab => {
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => { setActiveTab(tab.id); setDraggedId(null); setDragOverId(null); }}
                            className={`relative px-4 py-3 text-xs font-medium flex items-center gap-2 whitespace-nowrap transition-colors
                                ${isActive ? 'text-[#0f4369]' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
                        >
                            {tab.icon}
                            <span>{tab.label}</span>
                            {isActive && (
                                <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#0f4369]" />
                            )}
                        </button>
                    );
                })}
            </nav>

            <div className="flex-1 flex flex-col overflow-hidden p-5 lg:p-6 gap-4">
                {/* Summary KPI Strip */}
                {!loading && (
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 shrink-0">
                        <div className="bg-white rounded-xl border border-[#1c1c19]/12 px-4 py-3 shadow-sm">
                            <span className="text-[11px] font-medium text-[#72777f]">Construida final</span>
                            <div className="text-lg font-semibold text-[#15803d] tabular-nums mt-0.5">
                                {kpis.construida.toFixed(2)} <span className="text-xs font-normal text-[#72777f]">m²</span>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl border border-[#1c1c19]/12 px-4 py-3 shadow-sm">
                            <span className="text-[11px] font-medium text-[#72777f]">Libre final</span>
                            <div className="text-lg font-semibold text-[#c2410c] tabular-nums mt-0.5">
                                {kpis.libre.toFixed(2)} <span className="text-xs font-normal text-[#72777f]">m²</span>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl border border-[#1c1c19]/12 px-4 py-3 shadow-sm">
                            <span className="text-[11px] font-medium text-[#72777f]">A demoler</span>
                            <div className="text-lg font-semibold text-[#dc2626] tabular-nums mt-0.5">
                                {kpis.demolicion.toFixed(2)} <span className="text-xs font-normal text-[#72777f]">m²</span>
                            </div>
                        </div>
                        <div className="bg-[#0f4369] rounded-xl px-4 py-3 shadow-sm text-white">
                            <span className="text-[11px] font-medium text-white/75">Área proyecto</span>
                            <div className="text-lg font-semibold tabular-nums mt-0.5">
                                {kpis.proyecto.toFixed(2)} <span className="text-xs font-normal text-white/75">m²</span>
                            </div>
                        </div>
                        <div className="bg-[#1c1c19] rounded-xl px-4 py-3 shadow-sm text-white col-span-2 lg:col-span-1">
                            <span className="text-[11px] font-medium text-white/70">Total intervención</span>
                            <div className="text-lg font-semibold tabular-nums mt-0.5">
                                {kpis.intervencion.toFixed(2)} <span className="text-xs font-normal text-white/70">m²</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Search & Phase Filter Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
                        <div className="relative w-full sm:w-72">
                            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
                            <input
                                type="text"
                                placeholder="Filtrar filas..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#1c1c19]/12 bg-white text-[#1c1c19] placeholder:text-[#72777f] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all shadow-sm"
                            />
                        </div>

                        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/10">
                            {phaseOptions.map(opt => (
                                <button
                                    key={opt.value}
                                    onClick={() => setPhaseFilter(opt.value)}
                                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all
                                        ${phaseFilter === opt.value
                                            ? 'bg-white text-[#0f4369] shadow-sm'
                                            : 'text-[#72777f] hover:text-[#1c1c19]'}`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-[#72777f]">
                        <span>{canReorder ? 'Arrastra las filas para reordenar' : 'Limpia la búsqueda para reordenar'}</span>
                        {hasCustomOrder && (
                            <button
                                onClick={handleResetOrder}
                                className="inline-flex items-center gap-1 font-medium text-[#0f4369] hover:underline"
                            >
                                <RotateCcw size={12} />
                                Restablecer orden
                            </button>
                        )}
                    </div>
                </div>

                {/* Main Table Area */}
                {loading ? (
                    <div className="flex-1 flex flex-col items-center justify-center gap-2 text-[#72777f] bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm">
                        <Loader2 size={28} className="animate-spin text-[#0f4369]" />
                        <span className="text-xs font-medium">Cargando cuadro de áreas...</span>
                    </div>
                ) : (
                    <>
                        {activeTab === 'subproject' && renderSubProjectTab()}
                        {activeTab === 'level' && renderLevelTab()}
                        {activeTab === 'usage' && renderUsageTab()}
                        {activeTab === 'details' && renderDetailsTab()}
                    </>
                )}
            </div>
        </div>
    );
};

export default AreasManagerView;
