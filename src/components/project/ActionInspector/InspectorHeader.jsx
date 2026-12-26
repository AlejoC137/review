import React from 'react';
import { X, Save, Phone, Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import BitacoraManager from './BitacoraManager';
import LinksManager from './LinksManager';

export default function InspectorHeader({
    type,
    editItem,
    staffers,
    projects,
    onFieldChange,
    onSave,
    onDelete,
    onClose,
    isMinimized,
    setIsMinimized,
    saving
}) {
    const currentProject = projects?.find(p => p.id === editItem?.project_id);

    return (
        <div className="h-14 bg-white border-b border-[#1c1c19]/12 flex items-center justify-between px-4 select-none gap-3">
            {/* LEFT: Context */}
            <div className="flex items-center gap-2.5 min-w-0">
                <span className="bg-[#0f4369]/10 text-[#0f4369] border border-[#0f4369]/20 px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0">
                    {editItem?.id && editItem.id !== 'new' ? 'Detalle tarea' : 'Nueva tarea'}
                </span>
                <input
                    type="text"
                    value={editItem?.name || ''}
                    onChange={(e) => onFieldChange('name', e.target.value)}
                    placeholder="Escribir título de tarea..."
                    className="w-[260px] bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg px-3 py-1.5 text-sm font-semibold text-[#1c1c19] outline-none focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/20 placeholder:text-[#72777f]/60 transition-colors"
                />

                {currentProject && (
                    <div className="hidden xl:block px-2.5 py-1 bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg text-[11px] font-medium text-[#72777f] truncate max-w-[180px]">
                        {currentProject.name}
                    </div>
                )}
            </div>

            {/* CENTER: Manager Buttons */}
            <div className="flex items-center gap-2">
                <BitacoraManager
                    notesStr={editItem?.notes}
                    onChange={(val) => onFieldChange('notes', val)}
                    staffers={staffers}
                />
                <LinksManager
                    linksStr={editItem?.links_de_interes}
                    onChange={(val) => onFieldChange('links_de_interes', val)}
                />
                <button className="h-8 px-3 rounded-lg border border-[#1c1c19]/15 bg-white text-[#1c1c19] flex items-center gap-1.5 hover:bg-[#f6f3ee] transition-colors text-xs font-medium">
                    <Phone size={13} />
                    <span>Llamada</span>
                </button>
            </div>

            {/* RIGHT: Actions */}
            <div className="flex items-center gap-2">
                {saving && (
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 animate-pulse">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Sincronizando
                    </div>
                )}

                <button
                    onClick={() => setIsMinimized(!isMinimized)}
                    className="p-1.5 hover:bg-[#f6f3ee] rounded-lg text-[#72777f] hover:text-[#1c1c19] transition-colors"
                >
                    {isMinimized ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>

                {editItem?.id && (
                    <button
                        onClick={onDelete}
                        className="p-1.5 hover:bg-red-50 text-red-500 hover:text-red-700 rounded-lg transition-colors"
                        title="Eliminar tarea"
                    >
                        <Trash2 size={16} />
                    </button>
                )}

                <button
                    onClick={onSave}
                    disabled={saving}
                    className="h-8 px-4 bg-[#0f4369] text-white rounded-lg shadow-sm hover:bg-[#0b3350] transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium"
                >
                    <Save size={13} className={saving ? 'animate-spin' : ''} />
                    <span>{saving ? 'Guardando...' : 'Guardar'}</span>
                </button>

                <button
                    onClick={onClose}
                    className="p-1.5 hover:bg-[#f6f3ee] rounded-lg text-[#72777f] hover:text-[#1c1c19] transition-colors"
                >
                    <X size={20} />
                </button>
            </div>
        </div>
    );
}
