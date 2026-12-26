import React, { useState } from 'react';
import { Layers, Plus, Edit3, Save, X, AlertTriangle } from 'lucide-react';
import { spacesService } from '../../services/spacesService';

export default function SpaceForm({
    spaceFormData,
    setSpaceFormData,
    isBimManager,
    levels,
    spaces,
    selectedSpace,
    setFilterType,
    setIsAddMode,
    setSelectedSpace,
    setShowTemplatePicker,
    onReloadRequired
}) {
    const [showAssignRow, setShowAssignRow] = useState(false);
    const [elementToAssign, setElementToAssign] = useState('');
    const [isAssigning, setIsAssigning] = useState(false);

    const isReadOnly = !isBimManager && spaceFormData.subProject_id === null;

    const handleAssignExistingElement = async () => {
        if (!elementToAssign) return;
        setIsAssigning(true);
        try {
            await spacesService.updateSpace(elementToAssign, { parent_espacio_id: selectedSpace.id });
            if (onReloadRequired) {
                await onReloadRequired();
            }
            setElementToAssign('');
            setShowAssignRow(false);
        } catch (error) {
            console.error('Error assigning element:', error);
            alert('Error al asignar el elemento');
        }
        setIsAssigning(false);
    };

    const childElements = selectedSpace?.id
        ? spaces.filter(s => s.tipo === 'Elemento' && s.parent_espacio_id === selectedSpace.id)
        : [];

    const inputClass =
        'w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs font-medium text-[#1c1c19] bg-[#fcf9f4]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all disabled:opacity-55 disabled:cursor-not-allowed';

    return (
        <div className="space-y-6">
            <section className="bg-white rounded-xl border border-[#1c1c19]/12 p-6 shadow-sm">
                <div className="border-b border-[#1c1c19]/10 pb-3.5 mb-5 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
                        <Layers size={16} />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-[#1c1c19]">Definición de espacio</h3>
                        <p className="text-[11px] text-[#72777f]">Parámetros generales, nivel, superficie y fase</p>
                    </div>
                </div>

                <div className="grid grid-cols-12 gap-4">
                    <div className="col-span-12 md:col-span-4">
                        <label className="block text-[11px] font-medium text-[#72777f] mb-1.5">Nombre identificador</label>
                        <input
                            disabled={isReadOnly}
                            type="text"
                            value={spaceFormData.nombre}
                            onChange={(e) => setSpaceFormData({ ...spaceFormData, nombre: e.target.value })}
                            className={inputClass}
                            placeholder="Ej: Sala de Juntas A"
                        />
                    </div>
                    <div className="col-span-12 md:col-span-4">
                        <label className="block text-[11px] font-medium text-[#72777f] mb-1.5">Descripción / apellido</label>
                        <input
                            disabled={isReadOnly}
                            type="text"
                            value={spaceFormData.apellido}
                            onChange={(e) => setSpaceFormData({ ...spaceFormData, apellido: e.target.value })}
                            className={inputClass}
                            placeholder="Ej: Nivel 1 - Ala Norte"
                        />
                    </div>
                    <div className="col-span-12 md:col-span-4">
                        <label className="block text-[11px] font-medium text-[#72777f] mb-1.5">Categoría de uso</label>
                        <select
                            disabled={isReadOnly}
                            value={spaceFormData.categoria_uso}
                            onChange={(e) => setSpaceFormData({ ...spaceFormData, categoria_uso: e.target.value })}
                            className={inputClass}
                        >
                            <option value="Residencial">Residencial</option>
                            <option value="Comercial/Oficinas">Comercial / Oficinas</option>
                            <option value="Industrial/Fábricas">Industrial / Fábricas</option>
                            <option value="Científico/Laboratorios">Científico / Laboratorios</option>
                            <option value="Educacional">Educacional</option>
                            <option value="Salud/Hospitalario">Salud / Hospitalario</option>
                            <option value="Exteriores/Urbanismo">Exteriores / Urbanismo</option>
                            <option value="General">General / Otros</option>
                        </select>
                    </div>

                    <div className="col-span-6 md:col-span-3">
                        <label className="block text-[11px] font-medium text-[#72777f] mb-1.5">Tipo de registro</label>
                        <select
                            disabled={isReadOnly}
                            value={spaceFormData.tipo}
                            onChange={(e) => setSpaceFormData({ ...spaceFormData, tipo: e.target.value })}
                            className={inputClass}
                        >
                            <option value="Espacio">Espacio</option>
                            <option value="Elemento">Elemento</option>
                        </select>
                    </div>
                    <div className="col-span-12 md:col-span-5">
                        <label className="block text-[11px] font-medium text-[#72777f] mb-1.5">Nivel asociado</label>
                        <select
                            disabled={isReadOnly}
                            value={spaceFormData.level_id}
                            onChange={(e) => setSpaceFormData({ ...spaceFormData, level_id: e.target.value })}
                            className={inputClass}
                        >
                            <option value="">(Sin nivel)</option>
                            {levels.filter(l => !l.parent_id).map(l => (
                                <option key={l.id} value={l.id}>{l.nombre}</option>
                            ))}
                        </select>
                    </div>
                    <div className="col-span-6 md:col-span-4">
                        <label className="block text-[11px] font-medium text-[#72777f] mb-1.5">Área (m²)</label>
                        <input
                            disabled={isReadOnly}
                            type="number"
                            step="0.01"
                            value={spaceFormData.area}
                            onChange={(e) => setSpaceFormData({ ...spaceFormData, area: e.target.value })}
                            className={inputClass}
                            placeholder="Ej: 25.5"
                        />
                    </div>
                    <div className="col-span-12 md:col-span-6">
                        <label className="block text-[11px] font-medium text-[#72777f] mb-1.5">Categoría de área</label>
                        <select
                            disabled={isReadOnly}
                            value={spaceFormData.area_category}
                            onChange={(e) => setSpaceFormData({ ...spaceFormData, area_category: e.target.value })}
                            className={inputClass}
                        >
                            <option value="Construida">Construida / Cubierta</option>
                            <option value="Descubierta">Descubierta</option>
                        </select>
                    </div>
                    <div className="col-span-12 md:col-span-6">
                        <label className="block text-[11px] font-medium text-[#72777f] mb-1.5">Fase (Revit)</label>
                        <select
                            disabled={isReadOnly}
                            value={spaceFormData.phase}
                            onChange={(e) => setSpaceFormData({ ...spaceFormData, phase: e.target.value })}
                            className={inputClass}
                        >
                            <option value="Existente">Existente</option>
                            <option value="Demolición">Demolición</option>
                            <option value="Nueva Construcción">Nueva Construcción</option>
                        </select>
                    </div>
                </div>

                {spaceFormData.subProject_id === null && (
                    <div className="mt-5 p-3 rounded-lg bg-[#fff7ed] border border-[#fdba74]/60 flex items-start gap-2.5 text-[11px] text-[#9a3412]">
                        <AlertTriangle size={15} className="shrink-0 mt-0.5 text-[#ea580c]" />
                        <span>
                            Estás editando una plantilla maestra. Los cambios aquí no se reflejarán en instancias ya creadas, solo en nuevas clonaciones.
                        </span>
                    </div>
                )}
            </section>

            {/* Elementos del espacio */}
            {selectedSpace?.id && (
                <section className="bg-white rounded-xl border border-[#1c1c19]/12 p-6 shadow-sm">
                    <div className="flex flex-wrap justify-between items-center gap-3 border-b border-[#1c1c19]/10 pb-3.5 mb-5">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-[#f6f3ee] text-[#0f4369] flex items-center justify-center border border-[#1c1c19]/10">
                                <Layers size={16} />
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-[#1c1c19]">Elementos del espacio</h4>
                                <p className="text-[11px] text-[#72777f]">{childElements.length} elementos vinculados</p>
                            </div>
                        </div>
                        {(spaceFormData.subProject_id !== null || isBimManager) && (
                            <button
                                onClick={() => setShowAssignRow(!showAssignRow)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] shadow-sm transition-all"
                            >
                                <Plus size={14} /> Agregar elemento
                            </button>
                        )}
                    </div>

                    {showAssignRow && (
                        <div className="mb-4 p-3.5 rounded-xl border border-[#1c1c19]/12 bg-[#f6f3ee] flex flex-wrap gap-2.5 items-center">
                            <select
                                value={elementToAssign}
                                onChange={(e) => setElementToAssign(e.target.value)}
                                className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                            >
                                <option value="">Seleccionar elemento existente...</option>
                                {spaces.filter(s => s.tipo === 'Elemento' && !s.parent_espacio_id && s.id !== selectedSpace?.id).map(el => (
                                    <option key={el.id} value={el.id}>{el.nombre} {el.apellido}</option>
                                ))}
                            </select>
                            <button
                                onClick={handleAssignExistingElement}
                                disabled={!elementToAssign || isAssigning}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] disabled:opacity-50 transition-all"
                            >
                                <Save size={13} />
                                {isAssigning ? 'Asignando...' : 'Vincular'}
                            </button>
                            <button
                                onClick={() => setShowAssignRow(false)}
                                className="p-2 rounded-lg border border-[#1c1c19]/12 bg-white text-[#72777f] hover:text-[#1c1c19] transition-all"
                                title="Cancelar"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    )}

                    <div className="space-y-2">
                        {childElements.length === 0 ? (
                            <div className="text-xs text-[#72777f] py-8 text-center rounded-xl border border-dashed border-[#1c1c19]/15 bg-[#fcf9f4]">
                                No hay elementos asignados a este espacio.
                            </div>
                        ) : childElements.map(el => (
                            <div
                                key={el.id}
                                className="flex justify-between items-center p-3.5 rounded-xl border border-[#1c1c19]/12 bg-[#fcf9f4]/60 hover:bg-white hover:border-[#0f4369]/35 transition-all cursor-pointer group"
                                onClick={() => {
                                    let parsedComps = [];
                                    try {
                                        parsedComps = typeof el.componentes === 'string'
                                            ? JSON.parse(el.componentes)
                                            : (el.componentes || []);
                                    } catch {
                                        parsedComps = [];
                                    }

                                    setSelectedSpace(el);
                                    setSpaceFormData({ ...el, componentes: Array.isArray(parsedComps) ? parsedComps : [] });
                                    setIsAddMode(false);
                                    setFilterType('Elemento');
                                }}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <span className="w-2.5 h-2.5 rounded-full bg-[#0f4369] shrink-0" />
                                    <div className="min-w-0">
                                        <div className="text-xs font-semibold text-[#1c1c19] truncate">{el.nombre} {el.apellido}</div>
                                        <div className="text-[11px] text-[#72777f]">
                                            {Array.isArray(el.componentes) ? el.componentes.length : 0} componentes asignados
                                        </div>
                                    </div>
                                </div>
                                <div className="p-1.5 rounded-lg text-[#72777f] group-hover:text-[#0f4369] group-hover:bg-[#0f4369]/8 transition-all">
                                    <Edit3 size={14} />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
