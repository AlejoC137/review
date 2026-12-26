import React, { useMemo, useRef, useState, useEffect } from 'react';
import { X, Calendar, ZoomIn, ZoomOut } from 'lucide-react';

const COLUMN_WIDTH = 35;
const HEADER_HEIGHT = 54;
const ROW_HEIGHT = 36;
const SIDEBAR_WIDTH = 420;

const HouseGanttModal = ({ isOpen, onClose, project, tasks }) => {
    if (!isOpen || !project) return null;

    const [zoom, setZoom] = useState(1);
    const scrollContainerRef = useRef(null);
    const pixelPerDay = COLUMN_WIDTH * zoom;

    const formatDate = (date) => {
        if (!date) return '-';
        const d = new Date(date);
        if (isNaN(d.getTime())) return '-';
        return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getFullYear()).slice(-2)}`;
    };

    const diffInDays = (d1, d2) => {
        const t1 = new Date(d1).getTime();
        const t2 = new Date(d2).getTime();
        return Math.floor((t1 - t2) / (1000 * 60 * 60 * 24));
    };

    const addDays = (date, days) => {
        const d = new Date(date);
        d.setDate(d.getDate() + days);
        return d;
    };

    const { processedTasks, timelineStart, totalDays } = useMemo(() => {
        const filteredTasks = tasks.filter(t => t.fecha_inicio);

        if (filteredTasks.length === 0) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            return {
                processedTasks: [],
                timelineStart: addDays(today, -5),
                totalDays: 35
            };
        }

        const sorted = [...filteredTasks].sort((a, b) => new Date(a.fecha_inicio) - new Date(b.fecha_inicio));

        let minDate = new Date(sorted[0].fecha_inicio);
        let maxDate = new Date(sorted[0].fecha_inicio);

        sorted.forEach(t => {
            const start = new Date(t.fecha_inicio);
            const end = t.fecha_fin_estimada ? new Date(t.fecha_fin_estimada) : start;
            if (start < minDate) minDate = start;
            if (end > maxDate) maxDate = end;
        });

        minDate = addDays(minDate, -7);
        maxDate = addDays(maxDate, 14);
        const days = diffInDays(maxDate, minDate) + 1;

        return {
            processedTasks: sorted,
            timelineStart: minDate,
            totalDays: days
        };
    }, [tasks]);

    const daysArray = useMemo(() => {
        return Array.from({ length: totalDays }, (_, i) => addDays(timelineStart, i));
    }, [timelineStart, totalDays]);

    const months = useMemo(() => {
        const monthsData = [];
        const current = new Date(timelineStart);
        current.setDate(1);

        const end = new Date(timelineStart);
        end.setDate(end.getDate() + totalDays);

        while (current <= end) {
            const mStart = current < timelineStart ? new Date(timelineStart) : new Date(current);
            const mEnd = new Date(current.getFullYear(), current.getMonth() + 1, 0);
            const actualEnd = mEnd > end ? end : mEnd;

            if (mStart <= actualEnd) {
                const daysInSpan = diffInDays(actualEnd, mStart) + 1;
                monthsData.push({
                    label: current.toLocaleString('es', { month: 'long', year: 'numeric' }),
                    width: daysInSpan * pixelPerDay
                });
            }
            current.setMonth(current.getMonth() + 1);
            current.setDate(1);
        }
        return monthsData;
    }, [timelineStart, totalDays, pixelPerDay]);

    useEffect(() => {
        if (isOpen && scrollContainerRef.current) {
            const today = new Date();
            const diff = diffInDays(today, timelineStart);
            if (diff > 0) {
                const scrollPos = (diff * pixelPerDay) - 200;
                scrollContainerRef.current.scrollLeft = scrollPos > 0 ? scrollPos : 0;
            }
        }
    }, [isOpen, timelineStart, pixelPerDay]);

    return (
        <div className="fixed inset-0 bg-[#1c1c19]/55 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-[96vw] h-[92vh] rounded-2xl border border-[#1c1c19]/12 shadow-2xl flex flex-col overflow-hidden">
                {/* Header */}
                <div className="px-6 py-4 border-b border-[#1c1c19]/12 bg-[#f6f3ee] flex items-center justify-between flex-shrink-0 z-50">
                    <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-[#0f4369] text-white flex items-center justify-center shadow-sm">
                            <Calendar size={20} />
                        </div>
                        <div>
                            <h2 className="text-base font-semibold text-[#1c1c19] leading-tight">Cronograma maestro</h2>
                            <div className="flex items-center gap-2 mt-0.5 text-xs text-[#72777f]">
                                <span>{project.name}</span>
                                <span>·</span>
                                <span>{processedTasks.length} actividades</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex items-center bg-white rounded-lg border border-[#1c1c19]/12 p-1 shadow-sm">
                            <button
                                onClick={() => setZoom(Math.max(0.3, zoom - 0.2))}
                                className="p-1.5 rounded-md text-[#72777f] hover:text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors"
                                title="Alejar"
                            >
                                <ZoomOut size={15} />
                            </button>
                            <span className="text-xs font-medium w-12 text-center tabular-nums text-[#1c1c19]">
                                {Math.round(zoom * 100)}%
                            </span>
                            <button
                                onClick={() => setZoom(Math.min(1.5, zoom + 0.2))}
                                className="p-1.5 rounded-md text-[#72777f] hover:text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors"
                                title="Acercar"
                            >
                                <ZoomIn size={15} />
                            </button>
                        </div>

                        <button
                            onClick={onClose}
                            className="p-2 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white border border-transparent hover:border-[#1c1c19]/12 transition-all"
                            title="Cerrar"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                {/* Main Gantt Content */}
                <div className="flex-1 overflow-auto custom-scrollbar relative bg-white select-none" ref={scrollContainerRef}>
                    <div className="inline-block relative min-w-full" style={{ height: (processedTasks.length * ROW_HEIGHT) + HEADER_HEIGHT }}>
                        {/* Sticky Left Header */}
                        <div
                            className="sticky top-0 left-0 z-50 bg-[#f6f3ee] border-b border-r border-[#1c1c19]/12 flex items-center text-[11px] font-semibold text-[#72777f]"
                            style={{ width: `${SIDEBAR_WIDTH}px`, height: `${HEADER_HEIGHT}px` }}
                        >
                            <div className="w-[240px] px-4 border-r border-[#1c1c19]/10 h-full flex items-center text-[#1c1c19]">Actividad técnica</div>
                            <div className="w-[54px] px-1 border-r border-[#1c1c19]/10 h-full flex items-center justify-center">Días</div>
                            <div className="w-[126px] px-1 h-full flex items-center justify-center">Ventana temporal</div>
                        </div>

                        {/* Timeline Headers */}
                        <div
                            className="sticky top-0 z-40 bg-white flex border-b border-[#1c1c19]/12"
                            style={{ paddingLeft: `${SIDEBAR_WIDTH}px`, marginTop: `-${HEADER_HEIGHT}px`, height: `${HEADER_HEIGHT}px`, width: 'fit-content' }}
                        >
                            <div className="flex flex-col h-full">
                                <div className="h-[26px] flex border-b border-[#1c1c19]/10 bg-[#0f4369] text-white">
                                    {months.map((m, i) => (
                                        <div
                                            key={i}
                                            className="flex items-center px-3 border-r border-white/15 text-[11px] font-medium capitalize whitespace-nowrap overflow-hidden"
                                            style={{ width: m.width }}
                                        >
                                            {m.label}
                                        </div>
                                    ))}
                                </div>
                                <div className="h-[28px] flex bg-[#fcf9f4]">
                                    {daysArray.map((day, i) => {
                                        const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                                        const isToday = day.toDateString() === new Date().toDateString();
                                        return (
                                            <div
                                                key={i}
                                                className={`flex-shrink-0 flex items-center justify-center text-[11px] border-r border-[#1c1c19]/6 tabular-nums
                                                    ${isToday ? 'bg-[#0f4369] text-white font-semibold' : isWeekend ? 'bg-[#f6f3ee] text-[#72777f]/70' : 'text-[#72777f]'}`}
                                                style={{ width: pixelPerDay }}
                                            >
                                                {day.getDate()}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Left Task Rows */}
                        <div
                            className="sticky left-0 z-30 bg-white border-r border-[#1c1c19]/12 shadow-sm"
                            style={{ width: `${SIDEBAR_WIDTH}px`, float: 'left', minHeight: `calc(100% - ${HEADER_HEIGHT}px)` }}
                        >
                            {processedTasks.length === 0 ? (
                                <div className="p-6 text-center text-xs text-[#72777f]">
                                    No hay actividades con fecha de inicio.
                                </div>
                            ) : processedTasks.map((task) => {
                                const start = new Date(task.fecha_inicio);
                                const end = task.fecha_fin_estimada ? new Date(task.fecha_fin_estimada) : start;
                                const duration = diffInDays(end, start) + 1;

                                return (
                                    <div
                                        key={task.id}
                                        className="flex items-center border-b border-[#1c1c19]/8 bg-white hover:bg-[#fcf9f4] transition-colors text-xs"
                                        style={{ height: `${ROW_HEIGHT}px` }}
                                    >
                                        <div className="w-[240px] px-4 font-medium text-[#1c1c19] border-r border-[#1c1c19]/6 h-full flex items-center truncate">
                                            <span className={task.finished === 'completed' ? 'line-through text-[#72777f]' : 'truncate'}>
                                                {task.task_description || task.description || task.name}
                                            </span>
                                        </div>
                                        <div className="w-[54px] px-1 text-[11px] font-medium text-[#0f4369] border-r border-[#1c1c19]/6 h-full flex items-center justify-center tabular-nums">
                                            {duration}d
                                        </div>
                                        <div className="w-[126px] px-1 text-[11px] text-[#72777f] h-full flex items-center justify-center gap-1 tabular-nums">
                                            <span>{formatDate(start)}</span>
                                            <span className="opacity-40">→</span>
                                            <span>{formatDate(end)}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Bars Grid */}
                        <div className="relative z-10" style={{ paddingLeft: `${SIDEBAR_WIDTH}px`, width: 'fit-content' }}>
                            <div className="absolute inset-0 z-0 flex pointer-events-none">
                                {daysArray.map((day, i) => (
                                    <div
                                        key={i}
                                        className={`flex-shrink-0 h-full border-r ${day.getDay() === 1 ? 'border-[#1c1c19]/15' : 'border-[#1c1c19]/5'}`}
                                        style={{ width: pixelPerDay }}
                                    />
                                ))}
                            </div>

                            {/* Today Line */}
                            <div
                                className="absolute top-0 bottom-0 w-0.5 bg-[#dc2626] z-20 pointer-events-none"
                                style={{ left: (diffInDays(new Date(), timelineStart) * pixelPerDay) + SIDEBAR_WIDTH }}
                            />

                            {processedTasks.map((task) => {
                                const start = new Date(task.fecha_inicio);
                                const end = task.fecha_fin_estimada ? new Date(task.fecha_fin_estimada) : start;
                                const left = diffInDays(start, timelineStart) * pixelPerDay;
                                const width = Math.max(pixelPerDay, (diffInDays(end, start) + 1) * pixelPerDay);

                                const colorClass = task.finished === 'completed'
                                    ? 'bg-[#16a34a]/75'
                                    : 'bg-[#0f4369]';

                                return (
                                    <div
                                        key={task.id}
                                        className="border-b border-[#1c1c19]/6 relative flex items-center group"
                                        style={{ height: `${ROW_HEIGHT}px` }}
                                    >
                                        <div
                                            className={`h-5 rounded-md shadow-sm flex items-center px-2.5 text-[11px] font-medium text-white whitespace-nowrap overflow-hidden transition-all group-hover:brightness-110 ${colorClass}`}
                                            style={{ left, width, position: 'absolute' }}
                                        >
                                            {width > 56 && (task.task_description || task.description || task.name)}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HouseGanttModal;
