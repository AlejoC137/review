import React, { useMemo } from 'react';
import { X, FileText, CheckCircle, Clock, Layout, PenTool, HardHat, Sparkles } from 'lucide-react';

const HouseReportModal = ({ isOpen, onClose, project, tasks }) => {
    if (!isOpen || !project) return null;

    const formatDay = (date) => {
        const d = new Date(date);
        const days = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        return `${days[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}`;
    };

    const getStageInfo = (task) => {
        const stageName = (task.stage?.name || task.stage_name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (stageName.includes('idea') || stageName.includes('diseno')) {
            return { label: 'Idea Básica', icon: <Sparkles size={11} />, color: 'bg-[#fef9c3] text-[#854d0e] border-[#fde047]/70' };
        }
        if (stageName.includes('desarrollo')) {
            return { label: 'Técnico', icon: <PenTool size={11} />, color: 'bg-[#dbeafe] text-[#1e40af] border-[#93c5fd]/70' };
        }
        if (stageName.includes('muebles')) {
            return { label: 'Muebles', icon: <Layout size={11} />, color: 'bg-[#f3e8ff] text-[#6b21a8] border-[#d8b4fe]/70' };
        }
        return { label: 'Obra', icon: <HardHat size={11} />, color: 'bg-[#ffedd5] text-[#9a3412] border-[#fdba74]/70' };
    };

    const weeks = useMemo(() => {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        const weekStarts = [];
        const curr = new Date(start);
        while (curr.getDay() !== 1) curr.setDate(curr.getDate() - 1);

        while (curr <= end) {
            weekStarts.push(new Date(curr));
            curr.setDate(curr.getDate() + 7);
        }

        return weekStarts.map((wStart, idx) => {
            const wEnd = new Date(wStart);
            wEnd.setDate(wEnd.getDate() + 6);

            const tasksInWeek = tasks.filter(t => {
                const date = t.fecha_fin_estimada ? new Date(t.fecha_fin_estimada) : (t.fecha_inicio ? new Date(t.fecha_inicio) : null);
                return date && date >= wStart && date <= wEnd;
            });

            return {
                number: idx + 1,
                start: wStart,
                end: wEnd,
                tasks: tasksInWeek
            };
        });
    }, [tasks]);

    const currentMonthLabel = new Date().toLocaleString('es', { month: 'long', year: 'numeric' });

    return (
        <div className="fixed inset-0 bg-[#1c1c19]/55 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-6xl h-[92vh] rounded-2xl border border-[#1c1c19]/12 shadow-2xl flex flex-col overflow-hidden">
                {/* Header - No Print */}
                <div className="px-6 py-4 border-b border-[#1c1c19]/12 bg-[#f6f3ee] flex items-center justify-between flex-shrink-0 z-10 no-print">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
                            <FileText size={18} />
                        </div>
                        <div>
                            <h2 className="text-sm font-semibold text-[#1c1c19]">Informe mensual de control</h2>
                            <p className="text-xs text-[#72777f] capitalize">{project.name} · {currentMonthLabel}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white border border-transparent hover:border-[#1c1c19]/12 transition-all"
                        title="Cerrar"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Printable Report Body */}
                <div id="house-report-container" className="flex-1 overflow-y-auto p-8 lg:p-10 bg-white print:p-0 custom-scrollbar">
                    <div className="max-w-5xl mx-auto space-y-8">
                        <div className="border-b border-[#1c1c19]/15 pb-5 flex flex-wrap justify-between items-end gap-4">
                            <div>
                                <h1 className="text-3xl font-bold tracking-tight text-[#1c1c19] leading-tight">
                                    {project.name} <span className="text-[#0f4369] font-normal">/</span> <span className="text-[#72777f] font-medium capitalize">{currentMonthLabel}</span>
                                </h1>
                                <div className="flex items-center gap-3 mt-1.5 text-xs text-[#72777f]">
                                    <span>Plan de entregas semanales</span>
                                    <span>·</span>
                                    <span>{tasks.length} hitos programados</span>
                                </div>
                            </div>
                            <div className="text-[11px] font-medium text-[#72777f] text-right leading-relaxed">
                                Review BIM Platform<br />Informe de control interno
                            </div>
                        </div>

                        {weeks.length === 0 ? (
                            <div className="text-center py-16 rounded-xl border border-dashed border-[#1c1c19]/15 bg-[#fcf9f4] text-sm text-[#72777f]">
                                No se registran hitos para el periodo actual.
                            </div>
                        ) : (
                            <div className="space-y-6">
                                {weeks.map((week) => (
                                    <div key={week.number} className="flex flex-col sm:flex-row gap-5">
                                        {/* Week Badge */}
                                        <div className="sm:w-28 flex-shrink-0">
                                            <div className="bg-[#0f4369] text-white rounded-xl p-4 shadow-sm text-center">
                                                <span className="block text-[11px] text-white/75 mb-0.5">Semana</span>
                                                <span className="block text-3xl font-bold leading-none tabular-nums">{week.number}</span>
                                            </div>
                                            <div className="mt-2 text-[11px] text-[#72777f] text-center leading-tight">
                                                {week.start.getDate()} {week.start.toLocaleString('es', { month: 'short' })} – {week.end.getDate()} {week.end.toLocaleString('es', { month: 'short' })}
                                            </div>
                                        </div>

                                        {/* Tasks Area */}
                                        <div className="flex-1 bg-[#fcf9f4] rounded-xl border border-[#1c1c19]/12 p-5 shadow-sm">
                                            <div className="flex justify-between items-center mb-4 border-b border-[#1c1c19]/10 pb-2.5">
                                                <h3 className="text-xs font-semibold text-[#1c1c19]">Entregables y avances</h3>
                                                <span className="text-[11px] font-medium bg-white border border-[#1c1c19]/12 text-[#72777f] px-2.5 py-0.5 rounded-full">
                                                    {week.tasks.length} {week.tasks.length === 1 ? 'hito' : 'hitos'}
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                {week.tasks.length === 0 ? (
                                                    <span className="text-xs text-[#72777f]">Periodo sin entregas programadas.</span>
                                                ) : (
                                                    week.tasks.map((task) => {
                                                        const stage = getStageInfo(task);
                                                        const date = task.fecha_fin_estimada ? new Date(task.fecha_fin_estimada) : (task.fecha_inicio ? new Date(task.fecha_inicio) : null);
                                                        const isDone = task.finished === 'completed' || task.finished === true;

                                                        return (
                                                            <div
                                                                key={task.id}
                                                                className="flex items-start gap-3 p-3 rounded-xl bg-white border border-[#1c1c19]/10 hover:border-[#0f4369]/30 transition-all"
                                                            >
                                                                <div className="mt-0.5 shrink-0">
                                                                    {isDone ? (
                                                                        <CheckCircle size={15} className="text-[#16a34a]" />
                                                                    ) : (
                                                                        <span className="block w-3.5 h-3.5 rounded-full border border-[#1c1c19]/30 mt-0.5" />
                                                                    )}
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <p className={`text-xs font-medium leading-snug mb-2 ${isDone ? 'line-through text-[#72777f]' : 'text-[#1c1c19]'}`}>
                                                                        {task.description || task.task_description}
                                                                    </p>
                                                                    <div className="flex items-center flex-wrap gap-1.5">
                                                                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border flex items-center gap-1 ${stage.color}`}>
                                                                            {stage.icon} {stage.label}
                                                                        </span>
                                                                        <span className="text-[11px] text-[#72777f] flex items-center gap-1 bg-[#f6f3ee] px-2 py-0.5 rounded-full">
                                                                            <Clock size={10} /> {date ? formatDay(date) : '-'}
                                                                        </span>
                                                                        {task.staff?.name && (
                                                                            <span className="text-[11px] font-medium text-[#0f4369]">
                                                                                · {task.staff.name.split(' ')[0]}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        );
                                                    })
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-3 bg-[#f6f3ee] border-t border-[#1c1c19]/12 text-[#72777f] text-[11px] flex justify-between items-center no-print">
                    <span>Generado: {new Date().toLocaleString()}</span>
                    <span>Review BIM Control · Uso interno</span>
                </div>
            </div>

            <style>{`
                @media print {
                    body * { visibility: hidden; }
                    #house-report-container, #house-report-container * { visibility: visible; }
                    #house-report-container {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100%;
                        background: white !important;
                        padding: 0 !important;
                    }
                    .no-print { display: none !important; }
                }
            `}</style>
        </div>
    );
};

export default HouseReportModal;
