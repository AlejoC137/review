import React, { useState } from 'react';
import { Box, Search, X, Edit3, Trash2, Plus } from 'lucide-react';

export default function ComponentPickerModal({
    isOpen,
    onClose,
    allComponents,
    onSelect,
    isBimManager = false,
    onUpdateComponent,
    onDeleteComponent,
    onCreateComponent
}) {
    const [compSearch, setCompSearch] = useState('');
    const [editingComp, setEditingComp] = useState(null);
    const [editCompData, setEditCompData] = useState({ subcomponente: '', categoria_revit: '' });
    const [isAddingNewComponent, setIsAddingNewComponent] = useState(false);
    const [newCompName, setNewCompName] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('TODAS');
    const [customCategories, setCustomCategories] = useState([]);
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

    if (!isOpen) return null;

    const handleSelect = (c) => {
        if (onSelect) onSelect(c);
        setCompSearch('');
        onClose();
    };

    const derivedCategories = (allComponents || []).map(c => c.categoria_revit || 'SIN CATEGORÍA REVIT');
    const uniqueCategories = ['TODAS', ...new Set([...derivedCategories, ...customCategories])].sort();

    const filteredComponents = (allComponents || []).filter(c => {
        const matchesSearch = (c.subcomponente || '').toLowerCase().includes(compSearch.toLowerCase()) ||
            (c.categoria_revit || '').toLowerCase().includes(compSearch.toLowerCase());
        const matchesCategory = selectedCategory === 'TODAS' || (c.categoria_revit || 'SIN CATEGORÍA REVIT') === selectedCategory;
        return matchesSearch && matchesCategory;
    }).sort((a, b) => (a.subcomponente || '').localeCompare(b.subcomponente || ''));

    return (
        <div className="fixed inset-0 z-[200] bg-[#1c1c19]/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#1c1c19]/12 w-full max-w-3xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
                {/* Header */}
                <div className="px-5 py-4 border-b border-[#1c1c19]/12 bg-[#f6f3ee] flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
                            <Box size={18} />
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-[#1c1c19]">Catálogo maestro de componentes</h3>
                            <p className="text-xs text-[#72777f]">Selecciona un componente o gestiona categorías</p>
                        </div>
                    </div>
                    <button
                        onClick={() => { onClose(); setCompSearch(''); setIsAddingNewComponent(false); }}
                        className="p-1.5 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white transition-all"
                        title="Cerrar"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Search */}
                <div className="px-5 py-3 bg-white border-b border-[#1c1c19]/10 shrink-0">
                    <div className="relative">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
                        <input
                            autoFocus
                            type="text"
                            placeholder="Buscar componente por nombre o categoría..."
                            value={compSearch}
                            onChange={(e) => setCompSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-[#1c1c19]/12 bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all"
                        />
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 min-h-0 overflow-hidden flex flex-col bg-[#fcf9f4]">
                    {editingComp && onUpdateComponent ? (
                        <div className="p-5 m-4 bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm space-y-4 overflow-y-auto">
                            <h4 className="text-sm font-semibold text-[#1c1c19] border-b border-[#1c1c19]/10 pb-2.5">
                                Editar componente del catálogo
                            </h4>
                            <div className="space-y-3.5">
                                <div>
                                    <label className="block text-[11px] font-medium text-[#72777f] mb-1">Subcomponente</label>
                                    <input
                                        type="text"
                                        value={editCompData.subcomponente}
                                        onChange={(e) => setEditCompData({ ...editCompData, subcomponente: e.target.value })}
                                        className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-medium text-[#72777f] mb-1">Categoría Revit</label>
                                    <input
                                        type="text"
                                        value={editCompData.categoria_revit}
                                        onChange={(e) => setEditCompData({ ...editCompData, categoria_revit: e.target.value })}
                                        className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                                    />
                                </div>
                                <div className="flex gap-2 pt-2">
                                    <button
                                        onClick={() => { onUpdateComponent(editingComp.id, editCompData); setEditingComp(null); }}
                                        className="flex-1 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] transition-all"
                                    >
                                        Guardar cambios
                                    </button>
                                    <button
                                        onClick={() => setEditingComp(null)}
                                        className="px-4 py-2 rounded-lg border border-[#1c1c19]/12 bg-[#f6f3ee] text-xs font-medium text-[#1c1c19] hover:bg-[#eae5dc] transition-all"
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-1 min-h-0 w-full">
                            {/* Categories Sidebar */}
                            <div className="w-1/3 min-w-[170px] border-r border-[#1c1c19]/12 flex flex-col bg-white">
                                <div className="px-3.5 py-2.5 bg-[#f6f3ee] border-b border-[#1c1c19]/10 text-[11px] font-semibold text-[#72777f]">
                                    Categorías
                                </div>
                                <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar divide-y divide-[#1c1c19]/6">
                                    {uniqueCategories.map(cat => (
                                        <button
                                            key={cat}
                                            onClick={() => setSelectedCategory(cat)}
                                            className={`w-full text-left px-3.5 py-2.5 text-[11px] font-medium transition-all truncate
                                                ${selectedCategory === cat
                                                    ? 'bg-[#0f4369] text-white'
                                                    : 'text-[#72777f] hover:bg-[#fcf9f4] hover:text-[#1c1c19]'}`}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                                {isBimManager && (
                                    <div className="p-2.5 border-t border-[#1c1c19]/10 bg-[#f6f3ee]">
                                        {isAddingCategory ? (
                                            <div className="flex flex-col gap-2">
                                                <input
                                                    autoFocus
                                                    type="text"
                                                    value={newCategoryName}
                                                    onChange={(e) => setNewCategoryName(e.target.value)}
                                                    placeholder="Nueva categoría..."
                                                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter' && newCategoryName.trim()) {
                                                            const catName = newCategoryName.trim().toUpperCase();
                                                            setCustomCategories(prev => [...prev, catName]);
                                                            setSelectedCategory(catName);
                                                            setNewCategoryName('');
                                                            setIsAddingCategory(false);
                                                        }
                                                    }}
                                                />
                                                <div className="flex gap-1.5">
                                                    <button
                                                        onClick={() => {
                                                            if (newCategoryName.trim()) {
                                                                const catName = newCategoryName.trim().toUpperCase();
                                                                setCustomCategories(prev => [...prev, catName]);
                                                                setSelectedCategory(catName);
                                                            }
                                                            setNewCategoryName('');
                                                            setIsAddingCategory(false);
                                                        }}
                                                        className="flex-1 py-1.5 rounded-lg bg-[#0f4369] text-white text-[11px] font-medium hover:bg-[#0c3554] transition-all"
                                                    >
                                                        Agregar
                                                    </button>
                                                    <button
                                                        onClick={() => setIsAddingCategory(false)}
                                                        className="px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/12 bg-white text-[11px] text-[#72777f] hover:text-[#1c1c19] transition-all"
                                                    >
                                                        <X size={13} />
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => setIsAddingCategory(true)}
                                                className="w-full py-2 rounded-lg border border-dashed border-[#1c1c19]/25 text-[#1c1c19] text-[11px] font-medium hover:bg-white transition-all flex items-center justify-center gap-1"
                                            >
                                                <Plus size={13} /> Nueva categoría
                                            </button>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Components List */}
                            <div className="w-2/3 flex flex-col bg-[#fcf9f4]">
                                <div className="px-3.5 py-2.5 bg-[#f6f3ee]/80 border-b border-[#1c1c19]/10 text-[11px] font-semibold text-[#72777f]">
                                    Mostrando: <span className="text-[#1c1c19]">{selectedCategory}</span> ({filteredComponents.length})
                                </div>
                                <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3 space-y-2">
                                    {filteredComponents.length === 0 ? (
                                        <div className="p-6 text-center text-xs text-[#72777f]">
                                            No se encontraron componentes en esta categoría.
                                        </div>
                                    ) : filteredComponents.map(c => (
                                        <div key={c.id} className="flex gap-1.5 group">
                                            <button
                                                onClick={() => handleSelect(c)}
                                                className={`flex-1 px-3 py-2.5 rounded-xl border transition-all flex items-center justify-between text-left
                                                    ${c.es_principal
                                                        ? 'border-[#0f4369]/35 bg-[#0f4369]/8 text-[#0f4369] hover:bg-[#0f4369] hover:text-white'
                                                        : 'border-[#1c1c19]/12 bg-white text-[#1c1c19] hover:border-[#0f4369]/40 hover:shadow-sm'}`}
                                            >
                                                <span className="text-xs font-semibold truncate">{c.subcomponente}</span>
                                                <span className="text-[11px] opacity-65 truncate max-w-[140px] ml-2">{c.descripcion}</span>
                                            </button>
                                            {isBimManager && onUpdateComponent && onDeleteComponent && (
                                                <>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setEditingComp(c);
                                                            setEditCompData({ subcomponente: c.subcomponente, categoria_revit: c.categoria_revit });
                                                        }}
                                                        className="px-2.5 rounded-xl border border-[#1c1c19]/12 text-[#72777f] hover:text-[#0f4369] hover:border-[#0f4369]/30 transition-all bg-white"
                                                        title="Editar"
                                                    >
                                                        <Edit3 size={13} />
                                                    </button>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onDeleteComponent(c.id);
                                                        }}
                                                        className="px-2.5 rounded-xl border border-[#1c1c19]/12 text-[#72777f] hover:text-[#dc2626] hover:bg-[#fee2e2]/60 hover:border-[#dc2626]/30 transition-all bg-white"
                                                        title="Eliminar"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    ))}

                                    {isBimManager && onCreateComponent && (
                                        <div className="mt-3 p-3.5 rounded-xl border border-dashed border-[#1c1c19]/20 bg-white">
                                            {isAddingNewComponent ? (
                                                <div className="space-y-2.5">
                                                    <div>
                                                        <label className="block text-[11px] font-medium text-[#72777f] mb-1">Subcomponente</label>
                                                        <input
                                                            autoFocus
                                                            type="text"
                                                            value={newCompName}
                                                            onChange={(e) => setNewCompName(e.target.value)}
                                                            placeholder={`Nuevo en ${selectedCategory === 'TODAS' ? 'catálogo' : selectedCategory}...`}
                                                            className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[11px] font-medium text-[#72777f] mb-1">Descripción</label>
                                                        <input
                                                            type="text"
                                                            value={editCompData.descripcion || ''}
                                                            onChange={(e) => setEditCompData({ ...editCompData, descripcion: e.target.value })}
                                                            placeholder="Descripción del componente..."
                                                            className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                                                        />
                                                    </div>
                                                    <label className="flex items-center gap-2 text-xs text-[#1c1c19] cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={editCompData.es_principal || false}
                                                            onChange={(e) => setEditCompData({ ...editCompData, es_principal: e.target.checked })}
                                                            className="w-3.5 h-3.5 accent-[#0f4369] rounded"
                                                        />
                                                        Es componente principal
                                                    </label>
                                                    <div className="flex gap-2 pt-1">
                                                        <button
                                                            onClick={() => {
                                                                onCreateComponent(newCompName, selectedCategory === 'TODAS' ? '' : selectedCategory, editCompData.descripcion, editCompData.es_principal);
                                                                setNewCompName('');
                                                                setEditCompData({ subcomponente: '', categoria_revit: '', descripcion: '', es_principal: false });
                                                                setIsAddingNewComponent(false);
                                                            }}
                                                            className="flex-1 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] transition-all"
                                                        >
                                                            Agregar
                                                        </button>
                                                        <button
                                                            onClick={() => setIsAddingNewComponent(false)}
                                                            className="px-4 py-2 rounded-lg border border-[#1c1c19]/12 bg-[#f6f3ee] text-xs font-medium text-[#1c1c19] hover:bg-[#eae5dc] transition-all"
                                                        >
                                                            Cancelar
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => {
                                                        setIsAddingNewComponent(true);
                                                        setEditCompData({ subcomponente: '', categoria_revit: '', descripcion: '', es_principal: false });
                                                    }}
                                                    className="w-full py-2 rounded-lg text-[#0f4369] text-xs font-medium hover:bg-[#0f4369]/6 transition-all flex items-center justify-center gap-1.5"
                                                >
                                                    <Plus size={14} /> Añadir nuevo componente
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
