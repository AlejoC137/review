import React, { useState, useEffect } from 'react';
import { Box, Search, Save, Loader2, Plus, Trash2 } from 'lucide-react';
import { componentsService } from '../services/componentsService';
import { supabase } from '../services/supabaseClient';

const ComponentsView = () => {
    const [components, setComponents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedComponent, setSelectedComponent] = useState(null);
    const [isAddMode, setIsAddMode] = useState(false);

    const [formData, setFormData] = useState({
        categoria_revit: 'Arquitectura',
        subcomponente: '',
        es_principal: false,
        descripcion: ''
    });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadComponents();
    }, []);

    useEffect(() => {
        if (selectedComponent) {
            setFormData({
                categoria_revit: selectedComponent.categoria_revit || 'Arquitectura',
                subcomponente: selectedComponent.subcomponente || selectedComponent.element_name || selectedComponent.nombre || '',
                es_principal: selectedComponent.es_principal || false,
                descripcion: selectedComponent.descripcion || selectedComponent.description || ''
            });
            setIsAddMode(false);
        }
    }, [selectedComponent]);

    const loadComponents = async () => {
        setLoading(true);
        try {
            const data = await componentsService.getComponents();
            setComponents(data || []);
        } catch (error) {
            console.error('Error loading components:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!formData.subcomponente.trim()) return;
        setSaving(true);

        try {
            const payload = {
                categoria_revit: formData.categoria_revit,
                subcomponente: formData.subcomponente,
                es_principal: formData.es_principal,
                descripcion: formData.descripcion
            };

            if (isAddMode) {
                await componentsService.createComponent(payload);
            } else if (selectedComponent) {
                await componentsService.updateComponent(selectedComponent.id, payload);
            }
            await loadComponents();
            setIsAddMode(false);
        } catch (error) {
            console.error('Error saving component:', error);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id, e) => {
        e.stopPropagation();
        if (!window.confirm("¿Eliminar este componente del catálogo?")) return;
        try {
            await componentsService.deleteComponent(id);
            if (selectedComponent?.id === id) setSelectedComponent(null);
            await loadComponents();
        } catch (error) {
            console.error('Error deleting component:', error);
        }
    };

    const filteredComponents = components.filter(c =>
        (c.subcomponente || c.element_name || c.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.categoria_revit || c.discipline || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    const grouped = filteredComponents.reduce((acc, c) => {
        const disc = c.categoria_revit || c.discipline || 'Sin categoría Revit';
        if (!acc[disc]) acc[disc] = [];
        acc[disc].push(c);
        return acc;
    }, {});

    return (
        <div className="h-full flex bg-[#fcf9f4] text-[#1c1c19] overflow-hidden">
            {/* Sidebar */}
            <aside className="w-72 lg:w-80 border-r border-[#1c1c19]/12 flex flex-col bg-[#f6f3ee]/60 shrink-0">
                <div className="p-4 border-b border-[#1c1c19]/12 bg-white space-y-3">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xs font-semibold text-[#1c1c19] flex items-center gap-2">
                            <Box size={15} className="text-[#0f4369]" /> Catálogo de componentes
                        </h2>
                        <button
                            onClick={() => {
                                setSelectedComponent(null);
                                setFormData({ categoria_revit: 'Arquitectura', subcomponente: '', es_principal: false, descripcion: '' });
                                setIsAddMode(true);
                            }}
                            className="p-1.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0c3554] shadow-sm transition-all"
                            title="Nuevo componente"
                        >
                            <Plus size={14} />
                        </button>
                    </div>
                    <div className="relative">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
                        <input
                            type="text"
                            placeholder="Buscar componente..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#1c1c19]/12 bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {loading ? (
                        <div className="py-10 flex justify-center">
                            <Loader2 className="animate-spin text-[#0f4369]" size={20} />
                        </div>
                    ) : Object.entries(grouped).sort().map(([categoria, comps]) => (
                        <div key={categoria} className="mb-2">
                            <h5 className="text-[11px] font-semibold text-[#72777f] bg-[#f6f3ee] py-1.5 px-4 border-y border-[#1c1c19]/8">
                                {categoria}
                            </h5>
                            <div className="p-2 space-y-1">
                                {comps
                                    .sort((a, b) => (a.subcomponente || a.element_name || a.nombre || '').localeCompare(b.subcomponente || b.element_name || b.nombre || ''))
                                    .map((comp) => {
                                        const isSelected = selectedComponent?.id === comp.id;
                                        return (
                                            <div
                                                key={comp.id}
                                                onClick={() => setSelectedComponent(comp)}
                                                className={`px-3 py-2.5 rounded-lg border cursor-pointer transition-all flex items-center justify-between gap-2 group
                                                    ${isSelected
                                                        ? 'bg-white border-[#0f4369] shadow-sm'
                                                        : 'bg-white/75 border-transparent hover:bg-white hover:border-[#1c1c19]/12'}`}
                                            >
                                                <div className="min-w-0 flex-1 flex items-center gap-2">
                                                    {comp.es_principal && <span className="w-2 h-2 bg-[#0f4369] rounded-full shrink-0" />}
                                                    <span className="text-xs font-medium text-[#1c1c19] truncate">
                                                        {comp.subcomponente || comp.element_name || comp.nombre}
                                                    </span>
                                                </div>
                                                <button
                                                    onClick={(e) => handleDelete(comp.id, e)}
                                                    className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[#72777f] hover:text-[#dc2626] hover:bg-[#fee2e2] transition-all"
                                                    title="Eliminar"
                                                >
                                                    <Trash2 size={13} />
                                                </button>
                                            </div>
                                        );
                                    })}
                            </div>
                        </div>
                    ))}
                </div>
            </aside>

            {/* Main Editor */}
            <main className="flex-1 flex flex-col bg-[#fcf9f4]">
                {selectedComponent || isAddMode ? (
                    <div className="h-full flex flex-col">
                        <div className="px-6 py-4 border-b border-[#1c1c19]/12 bg-white flex justify-between items-center gap-4">
                            <h3 className="text-base font-semibold text-[#1c1c19] truncate">
                                {isAddMode ? 'Nuevo componente' : (selectedComponent.subcomponente || selectedComponent.element_name || selectedComponent.nombre)}
                            </h3>
                            <button
                                onClick={handleSave}
                                disabled={saving}
                                className="px-4 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] shadow-sm transition-all inline-flex items-center gap-2 disabled:opacity-60"
                            >
                                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                Guardar catálogo
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 lg:p-8 custom-scrollbar">
                            <div className="max-w-3xl bg-white rounded-xl border border-[#1c1c19]/12 p-6 shadow-sm">
                                <h4 className="text-sm font-semibold text-[#1c1c19] border-b border-[#1c1c19]/10 pb-3 mb-5">
                                    Especificaciones técnicas
                                </h4>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="col-span-2 lg:col-span-1">
                                        <label className="block text-[11px] font-medium text-[#72777f] mb-1.5">Categoría Revit</label>
                                        <input
                                            type="text"
                                            value={formData.categoria_revit}
                                            onChange={(e) => setFormData({ ...formData, categoria_revit: e.target.value })}
                                            className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                                            placeholder="Ej: Puertas, Muros, Mobiliario"
                                        />
                                    </div>

                                    <div className="col-span-2 lg:col-span-1">
                                        <label className="block text-[11px] font-medium text-[#72777f] mb-1.5">Subcomponente</label>
                                        <input
                                            type="text"
                                            value={formData.subcomponente}
                                            onChange={(e) => setFormData({ ...formData, subcomponente: e.target.value })}
                                            className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                                            placeholder="Ej: Puerta simple de madera"
                                        />
                                    </div>

                                    <div className="col-span-2">
                                        <label className="flex items-center gap-2.5 cursor-pointer rounded-lg border border-[#1c1c19]/12 bg-[#fcf9f4] p-3 hover:bg-[#f6f3ee] transition-colors">
                                            <input
                                                type="checkbox"
                                                checked={formData.es_principal}
                                                onChange={(e) => setFormData({ ...formData, es_principal: e.target.checked })}
                                                className="w-4 h-4 accent-[#0f4369] rounded"
                                            />
                                            <span className="text-xs text-[#1c1c19]">
                                                Es componente principal (relevante para presupuesto o modelo estructural)
                                            </span>
                                        </label>
                                    </div>

                                    <div className="col-span-2">
                                        <label className="block text-[11px] font-medium text-[#72777f] mb-1.5">Descripción</label>
                                        <textarea
                                            value={formData.descripcion}
                                            onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                                            rows={4}
                                            className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-[#fcf9f4] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 resize-none"
                                            placeholder="Descripción detallada del componente..."
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-white border border-[#1c1c19]/12 shadow-sm flex items-center justify-center mb-4">
                            <Box size={28} className="text-[#0f4369]/70" />
                        </div>
                        <h2 className="text-lg font-semibold text-[#1c1c19]">Catálogo de componentes</h2>
                        <p className="text-sm text-[#72777f] mt-1 max-w-sm">
                            Selecciona un componente en la lista o crea uno nuevo para editar sus especificaciones.
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
};

export default ComponentsView;
