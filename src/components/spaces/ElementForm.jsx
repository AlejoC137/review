import React from 'react';
import { Box, Plus, Trash2, Package, AlertTriangle } from 'lucide-react';

export default function ElementForm({
    spaceFormData,
    setSpaceFormData,
    isBimManager,
    spaces,
    selectedSpace,
    allComponents,
    allMaterials,
    handleAddComponent,
    handleRemoveComponent,
    handleUpdateAssignedComponent,
    setActiveCompIdx,
    setShowComponentPicker,
    setShowMaterialPicker
}) {
    const isReadOnly = !isBimManager && spaceFormData.subProject_id === null;
    const inputClass =
        'w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs font-medium text-[#1c1c19] bg-[#fcf9f4]/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]/40 transition-all disabled:opacity-55 disabled:cursor-not-allowed';

    return (
        <div className="space-y-6">
            <section className="bg-white rounded-xl border border-[#1c1c19]/12 p-6 shadow-sm">
                <div className="border-b border-[#1c1c19]/10 pb-3.5 mb-5 flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
                        <Box size={16} />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-[#1c1c19]">Definición de elemento</h3>
                        <p className="text-[11px] text-[#72777f]">Identificación, fase y anidación dentro de un espacio</p>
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
                            placeholder="Ej: Puerta Principal"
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
                            placeholder="Ej: Acceso Sur"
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

                    <div className="col-span-12 md:col-span-4">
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

                    <div className="col-span-12 md:col-span-5">
                        <label className="block text-[11px] font-medium text-[#72777f] mb-1.5">Espacio padre (anidación)</label>
                        <select
                            disabled={isReadOnly}
                            value={spaceFormData.parent_espacio_id || ''}
                            onChange={(e) => setSpaceFormData({ ...spaceFormData, parent_espacio_id: e.target.value })}
                            className={inputClass}
                        >
                            <option value="">(Sin espacio padre)</option>
                            {spaces.filter(s => s.tipo === 'Espacio' && s.id !== selectedSpace?.id).map(s => (
                                <option key={s.id} value={s.id}>{s.nombre} {s.apellido}</option>
                            ))}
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

            {/* Componentes y acabados */}
            <section className="bg-white rounded-xl border border-[#1c1c19]/12 p-6 shadow-sm">
                <div className="flex flex-wrap justify-between items-center gap-3 border-b border-[#1c1c19]/10 pb-3.5 mb-5">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#f6f3ee] text-[#0f4369] flex items-center justify-center border border-[#1c1c19]/10">
                            <Package size={16} />
                        </div>
                        <div>
                            <h4 className="text-sm font-semibold text-[#1c1c19]">Componentes y acabados personalizados</h4>
                            <p className="text-[11px] text-[#72777f]">Asigna subcomponentes y materiales específicos para esta instancia</p>
                        </div>
                    </div>
                    {(spaceFormData.subProject_id !== null || isBimManager) && (
                        <button
                            onClick={handleAddComponent}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] shadow-sm transition-all"
                        >
                            <Plus size={14} /> Asignar componente
                        </button>
                    )}
                </div>

                <div className="space-y-2.5">
                    {spaceFormData.componentes.length > 0 && (
                        <div className="hidden md:grid grid-cols-12 gap-3 px-2 text-[11px] font-medium text-[#72777f]">
                            <div className="col-span-4">Componente del catálogo</div>
                            <div className="col-span-4">Acabado / material específico</div>
                            <div className="col-span-3">Notas de instalación</div>
                            <div className="col-span-1" />
                        </div>
                    )}

                    {spaceFormData.componentes.length === 0 ? (
                        <div className="text-xs text-[#72777f] py-8 text-center rounded-xl border border-dashed border-[#1c1c19]/15 bg-[#fcf9f4]">
                            No hay componentes asignados a esta unidad. Haz clic en "Asignar componente" para empezar.
                        </div>
                    ) : spaceFormData.componentes.map((item, idx) => {
                        const selectedComp = allComponents.find(c => c.id === item.component_id);
                        const selectedMat = allMaterials.find(m => m.id === item.material_id);

                        return (
                            <div key={idx} className="grid grid-cols-12 gap-3 items-center p-3 rounded-xl border border-[#1c1c19]/12 bg-[#fcf9f4]/60 hover:bg-white hover:border-[#0f4369]/30 transition-all">
                                <div className="col-span-12 md:col-span-4">
                                    <button
                                        type="button"
                                        disabled={isReadOnly}
                                        onClick={() => {
                                            setActiveCompIdx(idx);
                                            setShowComponentPicker(true);
                                        }}
                                        className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-white hover:border-[#0f4369]/40 flex flex-col items-start text-left transition-all disabled:opacity-55"
                                    >
                                        {selectedComp ? (
                                            <>
                                                <span className="font-semibold text-[#1c1c19] truncate w-full flex items-center gap-1.5">
                                                    {selectedComp.es_principal && <span className="w-2 h-2 bg-[#0f4369] rounded-full shrink-0" />}
                                                    {selectedComp.subcomponente || selectedComp.element_name || selectedComp.nombre}
                                                </span>
                                                <span className="text-[11px] text-[#72777f] truncate w-full mt-0.5">
                                                    {selectedComp.categoria_revit || selectedComp.discipline || 'Sin categoría'}
                                                </span>
                                            </>
                                        ) : (
                                            <span className="text-[#72777f]">Seleccionar componente...</span>
                                        )}
                                    </button>
                                </div>
                                <div className="col-span-12 md:col-span-4">
                                    <button
                                        type="button"
                                        disabled={isReadOnly}
                                        onClick={() => {
                                            setActiveCompIdx(idx);
                                            setShowMaterialPicker(true);
                                        }}
                                        className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-white hover:border-[#0f4369]/40 flex flex-col items-start text-left transition-all disabled:opacity-55"
                                    >
                                        {selectedMat ? (
                                            <>
                                                <span className="font-semibold text-[#1c1c19] truncate w-full">{selectedMat.Nombre}</span>
                                                <span className="text-[11px] text-[#0f4369] truncate w-full mt-0.5">
                                                    {selectedMat.categoria} · {selectedMat.proveedor || 'S.P'}
                                                </span>
                                            </>
                                        ) : (
                                            <span className="text-[#72777f]">Seleccionar acabado...</span>
                                        )}
                                    </button>
                                </div>
                                <div className="col-span-10 md:col-span-3">
                                    <input
                                        disabled={isReadOnly}
                                        type="text"
                                        value={item.notas}
                                        onChange={(e) => handleUpdateAssignedComponent(idx, 'notas', e.target.value)}
                                        placeholder="Notas..."
                                        className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 disabled:opacity-55"
                                    />
                                </div>
                                <div className="col-span-2 md:col-span-1 flex justify-end">
                                    {(spaceFormData.subProject_id !== null || isBimManager) && (
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveComponent(idx)}
                                            className="p-2 rounded-lg text-[#72777f] hover:text-[#dc2626] hover:bg-[#fee2e2]/70 transition-all"
                                            title="Quitar componente"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {spaceFormData.componentes.length > 0 && (
                    <div className="mt-5 p-3.5 rounded-xl border border-[#0f4369]/15 bg-[#0f4369]/5 flex items-start gap-3">
                        <Package size={16} className="text-[#0f4369] shrink-0 mt-0.5" />
                        <p className="text-xs text-[#0f4369] leading-relaxed">
                            Los materiales seleccionados aquí sobrescriben el acabado por defecto del componente únicamente para este espacio.
                        </p>
                    </div>
                )}
            </section>
        </div>
    );
}
