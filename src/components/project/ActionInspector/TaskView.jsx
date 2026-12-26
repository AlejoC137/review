import React, { Fragment } from 'react';
import {
    Plus, GripVertical, Check, Calendar
} from 'lucide-react';
import SearchableSpaceSelector from '../../common/SearchableSpaceSelector';
import SearchableStaffSelector from '../../common/SearchableStaffSelector';
import EvidenceUploader from '../../common/EvidenceUploader';
import ConcatenatedActionCard from './ConcatenatedActionCard';
import ParallelActionCard from './ParallelActionCard';

export default function TaskView({
    editItem,
    onTaskChange,
    staffers,
    subProjects,
    espacios,
    concatenatedActions,
    setConcatenatedActions,
    parallelActions,
    setParallelActions,
    onSubActionChange,
    onDeleteSubAction,
    // DnD & Resizing props
    timelineContainerRef,
    isDraggingUI,
    handleResizeStart,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop
}) {
    const calculateDays = () => {
        if (!editItem.fecha_inicio || !editItem.fecha_fin_estimada) return 0;
        const start = new Date(editItem.fecha_inicio);
        const end = new Date(editItem.fecha_fin_estimada);
        const diffTime = Math.abs(end - start);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        return diffDays > 0 ? diffDays : 0;
    };

    const totalDays = calculateDays();

    return (
        <div className="grid grid-cols-12 h-full bg-[#fcf9f4] overflow-hidden">
            {/* LEFT: Task Form (3 cols) with Technical Sidebar */}
            <div className="col-span-3 border-r border-[#1c1c19]/12 bg-white flex h-full overflow-hidden">
                {/* SIDEBAR */}
                <div className="w-[44px] min-w-[44px] border-r border-[#1c1c19]/10 bg-[#f6f3ee] flex flex-col items-center py-4 gap-5 shrink-0 z-10">
                    {/* Completion Toggle */}
                    <div className="flex flex-col items-center gap-2">
                        <button
                            onClick={() => onTaskChange('finished', !editItem.finished)}
                            className={`w-6 h-6 rounded-md border flex items-center justify-center transition-colors shadow-sm ${
                                editItem.finished
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'bg-white border-[#1c1c19]/20 text-transparent hover:border-[#0f4369]'
                            }`}
                            title={editItem.finished ? 'Marcar como pendiente' : 'Marcar como terminada'}
                        >
                            {editItem.finished && <Check size={14} strokeWidth={3} />}
                        </button>
                        <span style={{ writingMode: 'vertical-lr' }} className="rotate-180 text-[11px] font-medium text-[#72777f] mt-1">
                            Terminado
                        </span>
                    </div>

                    <div className="flex-1" />

                    <span style={{ writingMode: 'vertical-lr' }} className="rotate-180 text-[11px] font-medium text-[#1c1c19]/50 uppercase tracking-wider pb-4">
                        Datos de tarea
                    </span>
                </div>

                {/* FORM CONTENT */}
                <div className="flex-1 p-4 overflow-y-auto space-y-4 custom-scrollbar bg-white">
                    <div className="space-y-3.5">
                        {/* Row 1: Catalog Selectors */}
                        <div className="grid grid-cols-12 gap-2.5 items-end">
                            <div className="col-span-6">
                                <label className="block text-[11px] font-medium text-[#72777f] mb-1">Sub-Proyecto</label>
                                <div className="h-8">
                                    <SearchableSpaceSelector
                                        value={editItem.subproject_id}
                                        onChange={(val) => {
                                            onTaskChange('subproject_id', val);
                                            onTaskChange('espacio_uuid', '');
                                        }}
                                        spaces={subProjects}
                                        placeholder="Sub-proyecto..."
                                    />
                                </div>
                            </div>

                            <div className="col-span-6">
                                <label className="block text-[11px] font-medium text-[#72777f] mb-1">Espacio</label>
                                <div className="h-8">
                                    <SearchableSpaceSelector
                                        value={editItem.espacio_uuid}
                                        onChange={(val) => onTaskChange('espacio_uuid', val)}
                                        spaces={espacios.filter(e => !editItem.subproject_id || e.subProject_id === editItem.subproject_id)}
                                        placeholder="Espacio..."
                                    />
                                </div>
                            </div>

                            <div className="col-span-8">
                                <label className="block text-[11px] font-medium text-[#72777f] mb-1">Responsable</label>
                                <div className="h-8">
                                    <SearchableStaffSelector
                                        staffers={staffers}
                                        value={editItem.staff_id}
                                        onChange={(val) => onTaskChange('staff_id', val)}
                                        placeholder="Responsable..."
                                        showIcon={true}
                                    />
                                </div>
                            </div>

                            <div className="col-span-4">
                                <label className="block text-[11px] font-medium text-[#72777f] mb-1">Prioridad</label>
                                <select
                                    value={editItem.priority || 'NORMAL'}
                                    onChange={(e) => onTaskChange('priority', e.target.value)}
                                    style={{ height: '32px' }}
                                    className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg px-2 text-xs font-medium text-[#1c1c19] outline-none focus:bg-white focus:border-[#0f4369]"
                                >
                                    <option value="BAJA">BAJA</option>
                                    <option value="NORMAL">NORMAL</option>
                                    <option value="ALTA">ALTA</option>
                                </select>
                            </div>
                        </div>

                        {/* Row 2: Description */}
                        <div className="space-y-1">
                            <label className="block text-[11px] font-medium text-[#72777f]">Descripción</label>
                            <textarea
                                value={editItem.description || ''}
                                onChange={(e) => onTaskChange('description', e.target.value)}
                                className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg p-2.5 text-sm font-medium text-[#1c1c19] outline-none focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 min-h-[64px] transition-all"
                                placeholder="Descripción de la tarea técnica..."
                            />
                        </div>

                        {/* Row 3: Evidence */}
                        <div className="pt-1">
                            <EvidenceUploader
                                currentUrl={editItem.evidence_url}
                                onUpload={(url) => onTaskChange('evidence_url', url)}
                                pathPrefix="task"
                                label="Evidencia"
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* RIGHT: Task Actions (9 cols) */}
            <div className="col-span-9 flex flex-col overflow-hidden relative">
                {/* Timeline Header */}
                <div className="flex flex-col sticky top-0 bg-white z-10 border-b border-[#1c1c19]/12 shadow-sm overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2.5 gap-4">
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] font-medium text-[#72777f]">Inicio:</span>
                            <div className="relative">
                                <Calendar size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#0f4369]" />
                                <input
                                    type="date"
                                    value={editItem.fecha_inicio || ''}
                                    onChange={(e) => onTaskChange('fecha_inicio', e.target.value)}
                                    className="bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg pl-7 pr-2 py-1 text-xs font-medium text-[#0f4369] outline-none focus:bg-white focus:border-[#0f4369]"
                                />
                            </div>
                        </div>

                        <div className="px-3.5 py-1 bg-[#0f4369]/10 text-[#0f4369] rounded-full text-xs font-semibold tabular-nums">
                            {totalDays} días totales
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="text-[11px] font-medium text-[#72777f]">Fin:</span>
                            <div className="relative">
                                <Calendar size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#0f4369]" />
                                <input
                                    type="date"
                                    value={editItem.fecha_fin_estimada || ''}
                                    onChange={(e) => onTaskChange('fecha_fin_estimada', e.target.value)}
                                    className="bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg pl-7 pr-2 py-1 text-xs font-medium text-[#0f4369] outline-none focus:bg-white focus:border-[#0f4369]"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Timeline Grid (Visual Guide) */}
                    <div className="h-5 flex relative border-t border-[#1c1c19]/8 bg-[#f6f3ee]">
                        <div className="w-8 shrink-0 border-r border-[#1c1c19]/10" />
                        <div className="flex-1 flex overflow-hidden">
                            {totalDays > 0 && Array.from({ length: Math.min(totalDays, 31) }).map((_, i) => (
                                <div key={i} className="h-full border-r border-[#1c1c19]/6 flex items-center justify-center" style={{ width: `${100 / Math.min(totalDays, 31)}%` }}>
                                    <span className="text-[11px] font-medium text-[#72777f] tabular-nums">{i + 1}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Sub-Actions Content */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                    {/* CRONOGRAMA */}
                    <div className="flex gap-2">
                        <div className="w-8 flex flex-col items-center py-2.5 bg-[#0f4369] text-white rounded-xl gap-3 shrink-0 shadow-sm">
                            <button
                                onClick={() => {
                                    setConcatenatedActions(prev => {
                                        const count = prev.length + 1;
                                        const share = Number((100 / count).toFixed(4));
                                        const newAction = {
                                            description: '',
                                            executor_id: '',
                                            completed: false,
                                            es_paralela: false,
                                            porcentaje_duracion: share,
                                            color_ui: '#0f4369',
                                            _isNew: true
                                        };
                                        if (prev.length === 0) return [newAction];
                                        const factor = (100 - share) / 100;
                                        return [...prev.map(a => ({ ...a, porcentaje_duracion: Number(((a.porcentaje_duracion || 100 / prev.length) * factor).toFixed(4)) })), newAction];
                                    });
                                }}
                                className="w-5 h-5 rounded-md flex items-center justify-center bg-white text-[#0f4369] hover:bg-white/90 transition-colors"
                                title="Agregar acción concatenada"
                            >
                                <Plus size={13} strokeWidth={2.5} />
                            </button>
                            <h4 className="text-[11px] font-medium tracking-wide [writing-mode:vertical-rl] rotate-180 opacity-90">Cronograma</h4>
                        </div>

                        <div className="flex-1 flex overflow-hidden">
                            <div
                                ref={timelineContainerRef}
                                className="flex-1 flex w-full min-h-[108px] bg-white rounded-xl shadow-sm border border-[#1c1c19]/12 overflow-hidden relative select-none"
                            >
                                {concatenatedActions.length === 0 ? (
                                    <div className="flex-1 flex items-center justify-center text-xs text-[#72777f]">
                                        No hay acciones concatenadas
                                    </div>
                                ) : (
                                    concatenatedActions.map((action, idx) => (
                                        <Fragment key={action.id || `c-${idx}`}>
                                            <ConcatenatedActionCard
                                                action={action}
                                                widthPercentage={action.porcentaje_duracion || (100 / concatenatedActions.length)}
                                                totalTaskDays={totalDays}
                                                color={action.color_ui || '#0f4369'}
                                                staffers={staffers}
                                                isDragging={isDraggingUI !== null}
                                                index={idx}
                                                onDragStart={(e, i) => handleDragStart(e, i, 'concatenated')}
                                                onDragEnd={handleDragEnd}
                                                onDragOver={handleDragOver}
                                                onDrop={(e, i) => handleDrop(e, i, 'concatenated')}
                                                onChange={(field, value) => onSubActionChange(idx, field, value, 'concatenated')}
                                                onDelete={() => onDeleteSubAction(idx, 'concatenated')}
                                            />
                                            {idx < concatenatedActions.length - 1 && (
                                                <div
                                                    className="w-4 hover:w-6 -ml-2 -mr-2 z-10 cursor-col-resize flex items-center justify-center group/resizer"
                                                    onMouseDown={(e) => handleResizeStart(idx, e)}
                                                >
                                                    <div className="h-1/2 w-0.5 bg-[#1c1c19]/20 group-hover/resizer:bg-[#0f4369] rounded-full transition-all flex items-center justify-center">
                                                        <GripVertical size={10} className="text-transparent group-hover/resizer:text-[#0f4369]" />
                                                    </div>
                                                </div>
                                            )}
                                        </Fragment>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    {/* PARALELAS */}
                    <div className="flex gap-2">
                        <div className="w-8 flex flex-col items-center py-2.5 bg-[#d1a457] text-[#1c1c19] rounded-xl gap-3 shrink-0 shadow-sm">
                            <button
                                onClick={() => {
                                    const newAction = {
                                        description: '',
                                        executor_id: '',
                                        completed: false,
                                        es_paralela: true,
                                        _isNew: true
                                    };
                                    setParallelActions([...parallelActions, newAction]);
                                }}
                                className="w-5 h-5 rounded-md flex items-center justify-center bg-white text-[#1c1c19] hover:bg-white/90 transition-colors"
                                title="Agregar acción paralela"
                            >
                                <Plus size={13} strokeWidth={2.5} />
                            </button>
                            <h4 className="text-[11px] font-medium tracking-wide [writing-mode:vertical-rl] rotate-180 opacity-90">Paralelas</h4>
                        </div>
                        <div className="flex-1 flex flex-col gap-2">
                            {parallelActions.length === 0 ? (
                                <div className="h-full flex items-center justify-center rounded-xl border border-dashed border-[#1c1c19]/20 bg-white text-xs text-[#72777f] py-8">
                                    Sin acciones paralelas
                                </div>
                            ) : (
                                parallelActions.map((action, idx) => (
                                    <ParallelActionCard
                                        key={idx}
                                        action={action}
                                        staffers={staffers}
                                        index={idx}
                                        onDragStart={(e) => handleDragStart(e, idx, 'parallel')}
                                        onDragEnd={handleDragEnd}
                                        onDragOver={(e) => handleDragOver(e, idx)}
                                        onDrop={(e) => handleDrop(e, idx, 'parallel')}
                                        onChange={(field, value) => onSubActionChange(idx, field, value, 'parallel')}
                                        onDelete={() => onDeleteSubAction(idx, 'parallel')}
                                    />
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
