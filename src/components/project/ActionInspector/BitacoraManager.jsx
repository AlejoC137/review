import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Book, X, Lock, Unlock, Trash2, Plus } from 'lucide-react';
import SearchableStaffSelector from '../../common/SearchableStaffSelector';

const BitacoraManager = ({ notesStr, onChange, staffers = [] }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [newEntry, setNewEntry] = useState('');
    const [selectedAuthorId, setSelectedAuthorId] = useState('');
    const [entries, setEntries] = useState([]);
    const [isAdminMode, setIsAdminMode] = useState(false);
    const [showAdminInput, setShowAdminInput] = useState(false);
    const [adminCodeInput, setAdminCodeInput] = useState('');

    useEffect(() => {
        try {
            const parsed = JSON.parse(notesStr || '[]');
            setEntries(Array.isArray(parsed) ? parsed : []);
        } catch (e) {
            setEntries([]);
        }
    }, [notesStr]);

    const handleAdd = () => {
        if (!newEntry.trim() || !selectedAuthorId) return;
        const author = staffers.find(s => s.id === selectedAuthorId)?.name || 'Sistema';
        const entry = {
            id: Date.now(),
            date: new Date().toLocaleString(),
            user: author,
            text: newEntry,
        };
        const updated = [entry, ...entries];
        onChange(JSON.stringify(updated));
        setNewEntry('');
    };

    const handleDeleteEntry = (id) => {
        if (!isAdminMode) return;
        const updated = entries.filter(e => e.id !== id);
        onChange(JSON.stringify(updated));
    };

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`h-8 px-3 rounded-lg border flex items-center gap-1.5 transition-colors text-xs font-medium ${
                    isOpen
                        ? 'bg-[#0f4369] text-white border-[#0f4369]'
                        : 'bg-white text-[#1c1c19] border-[#1c1c19]/15 hover:bg-[#f6f3ee]'
                }`}
            >
                <Book size={13} />
                <span>Bitácora</span>
            </button>

            {isOpen && createPortal(
                <div className="fixed inset-0 z-[300] flex items-center justify-center bg-[#1c1c19]/45 backdrop-blur-sm p-4" onClick={() => setIsOpen(false)}>
                    <div
                        className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex justify-between items-center px-6 py-4 border-b border-[#1c1c19]/10 bg-[#f6f3ee]">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
                                    <Book size={18} />
                                </div>
                                <h4 className="text-base font-semibold text-[#1c1c19]">
                                    Historial operativo de bitácora
                                </h4>
                            </div>

                            <div className="flex items-center gap-2.5">
                                <button
                                    onClick={() => isAdminMode ? setIsAdminMode(false) : setShowAdminInput(true)}
                                    className={`text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                                        isAdminMode
                                            ? 'bg-red-600 text-white border-red-600'
                                            : 'bg-white text-[#72777f] border-[#1c1c19]/15 hover:bg-[#fcf9f4] hover:text-[#1c1c19]'
                                    }`}
                                >
                                    {isAdminMode ? <Unlock size={13} /> : <Lock size={13} />}
                                    <span>{isAdminMode ? 'Admin activo' : 'Admin'}</span>
                                </button>

                                <button onClick={() => setIsOpen(false)} className="p-1.5 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white transition-colors">
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        {showAdminInput && (
                            <div className="px-6 py-3 bg-[#1c1c19] text-white flex gap-3 items-center">
                                <span className="text-xs font-medium">Código de acceso:</span>
                                <input
                                    type="password"
                                    value={adminCodeInput}
                                    onChange={(e) => setAdminCodeInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && adminCodeInput === '2024') {
                                            setIsAdminMode(true);
                                            setShowAdminInput(false);
                                            setAdminCodeInput('');
                                        }
                                    }}
                                    className="bg-white/10 border border-white/25 rounded-lg px-3 py-1 text-sm font-mono outline-none focus:border-white"
                                    placeholder="****"
                                />
                                <button onClick={() => setShowAdminInput(false)} className="text-xs underline text-white/80 hover:text-white">Cerrar</button>
                            </div>
                        )}

                        {/* Body */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-[#fcf9f4]">
                            {entries.length === 0 && (
                                <div className="text-center py-14 text-[#72777f]">
                                    <Book size={40} className="mx-auto mb-3 opacity-30" />
                                    <p className="text-sm font-medium">Sin registros técnicos</p>
                                </div>
                            )}

                            {entries.map((e, idx) => (
                                <div key={idx} className="bg-white border border-[#1c1c19]/12 rounded-xl p-4 shadow-sm relative group">
                                    <div className="flex justify-between items-start mb-2 pb-2 border-b border-[#1c1c19]/8">
                                        <div className="flex flex-col">
                                            <span className="text-[11px] font-mono text-[#72777f]">{e.date}</span>
                                            <span className="text-xs font-semibold text-[#0f4369]">{e.user}</span>
                                        </div>
                                        {isAdminMode && (
                                            <button
                                                onClick={() => handleDeleteEntry(e.id)}
                                                className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        )}
                                    </div>
                                    <p className="text-sm text-[#1c1c19] leading-relaxed">{e.text}</p>
                                </div>
                            ))}
                        </div>

                        {/* Footer */}
                        <div className="p-5 bg-white border-t border-[#1c1c19]/10">
                            <div className="space-y-3">
                                <SearchableStaffSelector
                                    staffers={staffers}
                                    value={selectedAuthorId}
                                    onChange={setSelectedAuthorId}
                                    placeholder="Responsable del reporte"
                                    label="Validación de usuario"
                                />
                                <div className="flex gap-3">
                                    <textarea
                                        value={newEntry}
                                        onChange={(e) => setNewEntry(e.target.value)}
                                        placeholder="Escriba el avance técnico o incidencia..."
                                        className="flex-1 text-sm border border-[#1c1c19]/15 rounded-xl p-3 bg-[#fcf9f4] focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/20 outline-none min-h-[88px] resize-none transition-colors"
                                    />
                                    <button
                                        onClick={handleAdd}
                                        disabled={!newEntry.trim() || !selectedAuthorId}
                                        className="bg-[#0f4369] text-white w-20 rounded-xl flex flex-col items-center justify-center gap-1 hover:bg-[#0b3350] transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                                    >
                                        <Plus size={20} />
                                        <span className="text-[11px] font-medium">Añadir</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default BitacoraManager;
