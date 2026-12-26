import React from 'react';
import { Trash2 } from 'lucide-react';

const ParallelActionCard = ({ action, staffers, onChange, onDelete, onDragStart, onDragEnd, onDragOver, onDrop, index }) => {
    return (
        <div
            draggable
            onDragStart={(e) => { e.stopPropagation(); onDragStart(e, index); }}
            onDragEnd={(e) => { e.stopPropagation(); if (onDragEnd) onDragEnd(e); }}
            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); if (onDragOver) onDragOver(e, index); }}
            onDrop={(e) => { e.preventDefault(); e.stopPropagation(); onDrop(e, index); }}
            className={`w-full bg-white border border-[#1c1c19]/12 rounded-xl px-3 py-2 shadow-sm relative group flex items-center justify-between cursor-grab active:cursor-grabbing hover:bg-[#fcf9f4] hover:shadow-md transition-all overflow-hidden ${action.completed ? 'opacity-55 grayscale' : ''}`}
        >
            <div
                className="absolute top-0 left-0 w-1 h-full transition-colors"
                style={{ backgroundColor: action.completed ? '#9ca3af' : '#d1a457' }}
            ></div>

            <div className="flex flex-1 items-center gap-3 pl-2">
                <input
                    type="text"
                    value={action.description || ''}
                    onMouseDown={(e) => e.stopPropagation()}
                    onChange={(e) => onChange('description', e.target.value)}
                    placeholder="Acción paralela..."
                    className="flex-1 text-xs font-medium text-[#1c1c19] bg-transparent border-none p-0 focus:ring-0 placeholder:text-[#72777f]/60"
                />

                <div className="flex items-center gap-2.5 shrink-0">
                    <select
                        value={action.executor_id || ''}
                        onMouseDown={(e) => e.stopPropagation()}
                        onChange={(e) => onChange('executor_id', e.target.value)}
                        className="text-[11px] font-medium text-[#0f4369] bg-[#0f4369]/8 border border-[#0f4369]/15 rounded-md px-2 py-0.5 focus:ring-0 w-28 truncate"
                    >
                        <option value="">Sin resp.</option>
                        {staffers.map((s, idx) => (
                            <option key={s.id || idx} value={s.id}>{s.name}</option>
                        ))}
                    </select>

                    <div className="flex items-center gap-1.5">
                        <input
                            type="checkbox"
                            checked={!!action.completed}
                            onMouseDown={(e) => e.stopPropagation()}
                            onChange={(e) => onChange('completed', e.target.checked)}
                            className="h-3.5 w-3.5 rounded accent-[#0f4369]"
                        />
                        <button
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={onDelete}
                            className="text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded"
                        >
                            <Trash2 size={13} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ParallelActionCard;
