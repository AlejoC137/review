import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
    X, ClipboardList, Plus, Database, Trash2,
    Link as LinkIcon, AlertCircle, Folder, Table, Zap, FileText, ArrowLeft, ArrowRight
} from 'lucide-react';

// Layout & Context
import { useAuth } from '../context/AuthContext';
import { usePlannerLogic } from './Esquemas/usePlannerLogic';

// Components
import BimImplementationPlanner from '../components/BIM/BimImplementationPlanner';
import BimFolderExplorer from '../components/BIM/BimFolderExplorer';
import BimFolderAssistant from '../components/BIM/BimFolderAssistant';
import { generateImplementationBat, generateCloudReport } from '../utils/batGenerator';

export default function PlannerView() {
    const { t } = useTranslation();
    const { isAdmin, isBimManager } = useAuth();
    const { schemaId } = useParams(); // URL uses schemaId but here it will be planId
    const [searchParams] = useSearchParams();
    const projectId = searchParams.get('projectId');
    const navigate = useNavigate();

    const { state, handlers } = usePlannerLogic(schemaId, isAdmin, projectId);

    const {
        plans, activePlan, isLoading, isSaving, isDirty, esquemas
    } = state;

    const {
        handleCreatePlan, handleConnectSchema, handleUpdatePlanNode, handleDeletePlan
    } = handlers;

    const [activeTab, setActiveTab] = useState('planner'); // 'planner' or 'explorer'
    const [isNewPlanModalOpen, setIsNewPlanModalOpen] = useState(false);
    const [isAssistantOpen, setIsAssistantOpen] = useState(false);
    const [newPlanName, setNewPlanName] = useState('');
    const [newPlanDesc, setNewPlanDesc] = useState('');
    const [selectedSchemaForNewPlan, setSelectedSchemaForNewPlan] = useState(null);

    const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);

    const onCreatePlan = async () => {
        if (!newPlanName) return;
        const plan = await handleCreatePlan(newPlanName, newPlanDesc, projectId);
        if (plan && selectedSchemaForNewPlan) {
            await handleConnectSchema(plan.id, selectedSchemaForNewPlan);
        }
        setIsNewPlanModalOpen(false);
        setNewPlanName('');
        setNewPlanDesc('');
        setSelectedSchemaForNewPlan(null);
        if (plan) navigate(`/planner/${plan.id}${projectId ? `?projectId=${projectId}` : ''}`);
    };

    return (
        <div className="flex-1 flex flex-col h-full bg-[#fcf9f4] overflow-auto">
            {!activePlan ? (
                /* Plan Dashboard */
                <div className="flex-1 flex flex-col p-6 md:p-8 max-w-7xl w-full mx-auto overflow-auto">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6 pb-5 border-b border-[#1c1c19]/12">
                        <div className="flex items-center gap-3.5">
                            <div className="w-11 h-11 bg-[#0f4369] text-white rounded-xl flex items-center justify-center shadow-sm shrink-0">
                                <ClipboardList size={22} />
                            </div>
                            <div>
                                <h1 className="text-xl md:text-2xl font-bold text-[#1c1c19] tracking-tight leading-tight">
                                    Plan de Implementación BIM
                                </h1>
                                <p className="text-xs text-[#72777f] mt-0.5">
                                    Gestor de instancias y despliegue de ecosistemas · v1.0
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {projectId && (
                                <button
                                    onClick={() => navigate(`/pre-bep?projectId=${projectId}`)}
                                    className="flex items-center gap-2 bg-amber-50 text-amber-800 border border-amber-200 px-4 py-2.5 rounded-lg text-xs font-semibold shadow-sm hover:bg-amber-100 transition-all"
                                >
                                    <FileText size={15} />
                                    PRE BEP
                                </button>
                            )}
                            {isBimManager && (
                                <button
                                    onClick={() => setIsNewPlanModalOpen(true)}
                                    className="flex items-center gap-2 bg-[#0f4369] text-white px-4 py-2.5 rounded-lg text-xs font-semibold shadow-sm hover:bg-[#0c3654] transition-all"
                                >
                                    <Plus size={15} />
                                    Nuevo Plan
                                </button>
                            )}
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center p-20 text-[#72777f]">
                            <div className="w-8 h-8 border border-[#0f4369]/30 border-t-[#0f4369] rounded-full animate-spin mb-3" />
                            <span className="text-xs font-medium">Sincronizando planes con el servidor...</span>
                        </div>
                    ) : plans.length === 0 ? (
                        <div className="text-center p-16 bg-white border border-dashed border-[#1c1c19]/20 rounded-xl">
                            <AlertCircle size={40} className="mx-auto text-[#72777f]/60 mb-3" />
                            <p className="font-semibold text-[#1c1c19] text-sm mb-1">No hay planes activos</p>
                            <p className="text-xs text-[#72777f] max-w-md mx-auto">
                                Crea un nuevo plan de implementación para comenzar la conexión de ecosistemas.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {plans.map(plan => (
                                <div
                                    key={plan.id}
                                    onClick={() => navigate(`/planner/${plan.id}`)}
                                    className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm hover:shadow-md hover:border-[#0f4369]/30 cursor-pointer transition-all flex flex-col group relative overflow-hidden"
                                >
                                    {plan.schema_id && (
                                        <div className="mb-3">
                                            <span className="inline-flex items-center gap-1.5 bg-[#0f4369]/8 text-[#0f4369] border border-[#0f4369]/15 px-2.5 py-0.5 rounded-md text-[11px] font-semibold">
                                                <LinkIcon size={11} />
                                                Vinculado: {plan.schema?.name}
                                            </span>
                                        </div>
                                    )}

                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="w-10 h-10 bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-xl flex items-center justify-center shrink-0">
                                            <Database size={18} className="text-[#0f4369]" />
                                        </div>
                                        <h3 className="font-bold text-[#1c1c19] tracking-tight text-base leading-snug line-clamp-2">
                                            {plan.name}
                                        </h3>
                                    </div>

                                    <p className="text-xs text-[#72777f] mb-5 line-clamp-2 leading-relaxed">
                                        {plan.description || "Sin descripción técnica."}
                                    </p>

                                    <div className="mt-auto flex justify-between items-center border-t border-[#1c1c19]/10 pt-3.5">
                                        <span className="text-[11px] font-mono text-[#72777f]">
                                            ID: {plan.id.substring(0, 8)}
                                        </span>
                                        <div className="flex items-center gap-2.5">
                                            {isBimManager && (
                                                <button
                                                    onClick={(e) => handleDeletePlan(e, plan.id)}
                                                    className="p-1.5 rounded-lg text-[#72777f] hover:text-red-600 hover:bg-red-50 transition-colors"
                                                    title="Eliminar plan"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            )}
                                            <span className="text-[#0f4369] text-xs font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                                                Ir al plan <ArrowRight size={13} />
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            ) : (
                /* Active Plan View */
                <div className="flex-1 flex flex-col h-full relative">
                    {/* Internal Navigation Header */}
                    {!searchParams.get('embedded') && (
                        <div className="z-[160] flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-5 py-3.5 bg-white border-b border-[#1c1c19]/12 no-print">
                            <div className="flex items-center gap-3 min-w-0">
                                <button
                                    onClick={() => navigate('/planner')}
                                    className="px-3.5 py-2 bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg text-xs font-semibold hover:bg-[#ebe6de] transition-all flex items-center gap-1.5 shrink-0"
                                >
                                    <ArrowLeft size={14} />
                                    Volver
                                </button>

                                <div className="flex items-center gap-3 border-l border-[#1c1c19]/12 pl-3 min-w-0">
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-[11px] font-medium text-[#72777f] leading-tight">
                                            Plan Activo
                                        </span>
                                        <span className="text-sm font-bold text-[#1c1c19] tracking-tight truncate">
                                            {activePlan.name}
                                        </span>
                                    </div>

                                    {activePlan.schema_id && (
                                        <div className="hidden sm:flex flex-col border-l border-[#1c1c19]/12 pl-3">
                                            <span className="text-[11px] font-medium text-[#0f4369] leading-tight">
                                                Vinculado a
                                            </span>
                                            <span className="text-xs font-semibold text-[#1c1c19]">
                                                {activePlan.schema?.name}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Tabs Navigation */}
                            <div className="flex items-center gap-1 bg-[#f6f3ee] border border-[#1c1c19]/12 p-1 rounded-lg self-start lg:self-auto">
                                <button
                                    onClick={() => setActiveTab('planner')}
                                    className={`px-4 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                                        activeTab === 'planner'
                                            ? 'bg-white text-[#0f4369] shadow-sm'
                                            : 'text-[#72777f] hover:text-[#1c1c19]'
                                    }`}
                                >
                                    <Table size={14} />
                                    Planificación
                                </button>
                                <button
                                    onClick={() => setActiveTab('explorer')}
                                    className={`px-4 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                                        activeTab === 'explorer'
                                            ? 'bg-white text-[#0f4369] shadow-sm'
                                            : 'text-[#72777f] hover:text-[#1c1c19]'
                                    }`}
                                >
                                    <Folder size={14} />
                                    Explorador
                                </button>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-wrap items-center gap-2">
                                {activePlan.schema_id && (
                                    <button
                                        onClick={() => setIsAssistantOpen(true)}
                                        className="px-3.5 py-2 bg-[#0f4369] text-white rounded-lg text-xs font-semibold shadow-sm hover:bg-[#0c3654] transition-all flex items-center gap-1.5"
                                    >
                                        <Zap size={14} />
                                        Asistente de Creación
                                    </button>
                                )}
                                {projectId && (
                                    <button
                                        onClick={() => navigate(`/pre-bep?projectId=${projectId}`)}
                                        className="px-3.5 py-2 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold shadow-sm hover:bg-amber-100 transition-all flex items-center gap-1.5"
                                    >
                                        <FileText size={14} />
                                        PRE BEP
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="flex-1 w-full h-full p-0 bg-[#f6f3ee] flex flex-col items-center overflow-auto">
                        {activePlan.schema_id ? (
                            <div className="w-full h-full">
                                {activeTab === 'planner' ? (
                                    <BimImplementationPlanner
                                        mapData={activePlan.merged_data}
                                        title={activePlan.name}
                                        onUpdateNode={handleUpdatePlanNode}
                                        isAdmin={isAdmin}
                                    />
                                ) : (
                                    <div className="w-full max-w-5xl h-full mx-auto p-6 pt-8">
                                        <BimFolderExplorer
                                            mapData={activePlan.merged_data}
                                            title={activePlan.name}
                                            isStatic={searchParams.get('static') === 'true'}
                                        />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center flex-1 p-12 text-center">
                                <div className="w-16 h-16 bg-white border border-dashed border-[#1c1c19]/25 rounded-2xl flex items-center justify-center mb-5 shadow-sm">
                                    <LinkIcon size={26} className="text-[#72777f]" />
                                </div>
                                <h2 className="text-lg font-bold text-[#1c1c19] mb-2">
                                    Plan sin estructura
                                </h2>
                                <p className="text-xs text-[#72777f] max-w-sm leading-relaxed mb-7">
                                    Este plan aún no tiene una estructura de datos asociada. Vincula un esquema del módulo "Esquemas" para generar el árbol de implementación.
                                </p>
                                <button
                                    onClick={() => setIsConnectModalOpen(true)}
                                    className="bg-[#0f4369] text-white px-6 py-2.5 rounded-lg text-xs font-semibold shadow-sm hover:bg-[#0c3654] transition-all"
                                >
                                    Elegir Ecosistema Base
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Status Overlay */}
                    {(isSaving || isDirty) && (
                        <div className="fixed bottom-6 right-6 z-[200] flex items-center gap-2.5 bg-white border border-[#1c1c19]/12 rounded-xl px-4 py-2.5 shadow-lg animate-in slide-in-from-bottom-4 duration-300">
                            <div className={`w-2 h-2 rounded-full ${isSaving ? 'bg-amber-500 animate-ping' : 'bg-red-500'}`} />
                            <span className="text-xs font-semibold text-[#1c1c19]">
                                {isSaving ? 'Sincronizando con la nube...' : 'Cambios pendientes'}
                            </span>
                        </div>
                    )}
                </div>
            )}

            {/* Folder Assistant Modal */}
            <BimFolderAssistant
                isOpen={isAssistantOpen}
                onClose={() => setIsAssistantOpen(false)}
                mapData={activePlan?.merged_data}
                planName={activePlan?.name}
                onDownloadBat={() => generateImplementationBat(activePlan?.merged_data, activePlan?.name)}
                onDownloadCloud={() => generateCloudReport(activePlan?.merged_data, activePlan?.name)}
            />

            {/* New Plan Modal */}
            {isNewPlanModalOpen && (
                <div className="fixed inset-0 z-[300] bg-[#1c1c19]/45 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white border border-[#1c1c19]/12 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
                        <div className="bg-[#0f4369] text-white px-6 py-4 flex justify-between items-center">
                            <div>
                                <h2 className="font-bold text-base tracking-tight">Nuevo Plan BIM</h2>
                                <p className="text-xs text-white/75">Crea una instancia de implementación</p>
                            </div>
                            <button
                                onClick={() => setIsNewPlanModalOpen(false)}
                                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="p-6 flex flex-col gap-5 bg-[#fcf9f4]">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold text-[#72777f]">
                                    Nombre del Plan
                                </label>
                                <input
                                    autoFocus
                                    className="bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#1c1c19] focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none"
                                    placeholder="Ej: Plan de Implementación - Fase A"
                                    value={newPlanName}
                                    onChange={(e) => setNewPlanName(e.target.value)}
                                />
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold text-[#72777f] flex items-center justify-between">
                                    <span>Vincular ecosistema base (opcional)</span>
                                    <Database size={13} className={selectedSchemaForNewPlan ? "text-emerald-600" : "text-[#72777f]/60"} />
                                </label>
                                <select
                                    className="bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#1c1c19] focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none cursor-pointer"
                                    onChange={(e) => {
                                        const esq = esquemas.find(s => s.id === e.target.value);
                                        setSelectedSchemaForNewPlan(esq || null);
                                    }}
                                    value={selectedSchemaForNewPlan?.id || ""}
                                >
                                    <option value="">-- Sin vincular --</option>
                                    {esquemas.map(esq => (
                                        <option key={esq.id} value={esq.id}>{esq.name}</option>
                                    ))}
                                </select>
                                {selectedSchemaForNewPlan && (
                                    <p className="text-[11px] text-emerald-700 font-medium">
                                        Se vinculará la estructura de "{selectedSchemaForNewPlan.name}"
                                    </p>
                                )}
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold text-[#72777f]">
                                    Descripción (opcional)
                                </label>
                                <textarea
                                    className="bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm text-[#1c1c19] focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none h-28 resize-none"
                                    placeholder="Detalles sobre el alcance de este plan..."
                                    value={newPlanDesc}
                                    onChange={(e) => setNewPlanDesc(e.target.value)}
                                />
                            </div>

                            <div className="flex justify-end gap-2.5 pt-1">
                                <button
                                    onClick={() => setIsNewPlanModalOpen(false)}
                                    className="px-4 py-2.5 bg-white border border-[#1c1c19]/12 rounded-lg text-xs font-semibold text-[#1c1c19] hover:bg-[#f6f3ee] transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={onCreatePlan}
                                    disabled={!newPlanName}
                                    className="px-5 py-2.5 bg-[#0f4369] text-white rounded-lg text-xs font-semibold hover:bg-[#0c3654] shadow-sm transition-all disabled:opacity-50"
                                >
                                    Crear Instancia
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Connect Schema Modal */}
            {isConnectModalOpen && (
                <div className="fixed inset-0 z-[300] bg-[#1c1c19]/45 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white border border-[#1c1c19]/12 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[80vh] overflow-hidden">
                        <div className="bg-[#0f4369] text-white px-6 py-4 flex justify-between items-center">
                            <h2 className="font-bold text-base tracking-tight flex items-center gap-2.5">
                                <Database size={18} />
                                Seleccionar Ecosistema Base
                            </h2>
                            <button
                                onClick={() => setIsConnectModalOpen(false)}
                                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto bg-[#fcf9f4]">
                            <p className="text-xs text-[#72777f] mb-5">
                                Elige un esquema de la librería para generar la estructura de carpetas y enlaces.
                            </p>
                            <div className="grid grid-cols-1 gap-3">
                                {esquemas.map(esq => (
                                    <div
                                        key={esq.id}
                                        onClick={() => { handleConnectSchema(activePlan.id, esq); setIsConnectModalOpen(false); }}
                                        className="group flex items-center justify-between p-4 bg-white border border-[#1c1c19]/12 rounded-xl hover:border-[#0f4369] hover:shadow-md transition-all cursor-pointer shadow-sm"
                                    >
                                        <div className="flex flex-col">
                                            <span className="font-bold text-[#1c1c19] text-sm group-hover:text-[#0f4369] transition-colors">
                                                {esq.name}
                                            </span>
                                            <span className="text-[11px] text-[#72777f] mt-0.5">
                                                Ecosistema Base
                                            </span>
                                        </div>
                                        <span className="text-xs font-semibold text-[#0f4369] inline-flex items-center gap-1 opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                                            Vincular <ArrowRight size={13} />
                                        </span>
                                    </div>
                                ))}
                            </div>
                            {esquemas.length === 0 && (
                                <p className="text-center py-10 text-xs text-[#72777f]">
                                    No hay esquemas disponibles.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
