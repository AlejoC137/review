import React, { useState, useEffect } from 'react';
import { Bell, AlertTriangle, Clock, MapPin, User, ChevronRight, CheckCircle, Plus } from 'lucide-react';
import { projectService } from '../../services/projectService';

export default function CallsModule({ project }) {
  const [calls, setCalls] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchIncidents = async () => {
      if (!project?.id) return;
      try {
        setLoading(true);
        const data = await projectService.getIncidents(project.id);
        setCalls(data.map(item => ({
          id: item.id,
          title: item.title,
          priority: item.priority,
          finished: item.finished,
          time: new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          loc: item.location,
          user: item.reporter?.name || 'Desconocido'
        })) || []);
      } catch (error) {
        console.error("Error fetching incidents:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchIncidents();
  }, [project?.id]);

  const getPriorityColor = (p) => {
    if (p === 'CRÍTICA' || p === 'ALTA') return 'text-red-700 border-red-200 bg-red-50';
    if (p === 'MEDIA') return 'text-amber-700 border-amber-200 bg-amber-50';
    return 'text-[#72777f] border-[#1c1c19]/12 bg-[#f6f3ee]';
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto h-full overflow-y-auto space-y-8">
      <div className="flex flex-wrap justify-between items-center gap-4 border-b border-[#1c1c19]/10 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
            <Bell size={20} />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#1c1c19]">Centro de Llamados</h2>
            <p className="text-xs text-[#72777f] mt-0.5">Monitoreo de incidencias y coordinación en tiempo real.</p>
          </div>
        </div>
        <button className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0b3350] shadow-sm transition-colors">
          <Plus size={15} /> Nuevo reporte
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-xl">
          <span className="text-xs font-medium text-[#72777f] block mb-1">Total hoy</span>
          <div className="text-3xl font-bold text-[#1c1c19] tabular-nums">12</div>
        </div>
        <div className="p-5 bg-red-50 border border-red-200 rounded-xl text-red-700">
          <span className="text-xs font-medium block mb-1">Críticos</span>
          <div className="text-3xl font-bold tabular-nums">02</div>
        </div>
        <div className="p-5 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm">
          <span className="text-xs font-medium text-[#72777f] block mb-1">Pendientes</span>
          <div className="text-3xl font-bold text-[#0f4369] tabular-nums">05</div>
        </div>
        <div className="p-5 bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-xl">
          <span className="text-xs font-medium text-[#72777f] block mb-1">Resueltos</span>
          <div className="text-3xl font-bold text-[#72777f] tabular-nums">248</div>
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="p-10 text-center bg-white border border-[#1c1c19]/12 rounded-xl text-xs text-[#72777f]">
            Cargando llamados...
          </div>
        ) : calls.length === 0 ? (
          <div className="p-10 text-center bg-white border border-dashed border-[#1c1c19]/15 rounded-xl text-xs text-[#72777f]">
            No hay llamados o incidencias registradas.
          </div>
        ) : calls.map(call => (
          <div
            key={call.id}
            className="group relative bg-white border border-[#1c1c19]/12 rounded-xl p-5 hover:shadow-md transition-all cursor-pointer shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden"
          >
            {call.priority === 'CRÍTICA' && (
              <div className="absolute top-0 left-0 w-1 h-full bg-red-500"></div>
            )}

            <div className="flex gap-4 items-center">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                  call.finished === 'RESUELTO'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-[#fcf9f4] border-[#1c1c19]/12 text-[#72777f]'
                }`}
              >
                {call.finished === 'RESUELTO' ? (
                  <CheckCircle size={20} />
                ) : (
                  <AlertTriangle size={20} className={call.priority === 'CRÍTICA' ? 'text-red-500 animate-pulse' : ''} />
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${getPriorityColor(call.priority)}`}>
                    {call.priority}
                  </span>
                  <span className="text-[11px] font-mono text-[#72777f]">{call.finished}</span>
                </div>
                <h3 className="text-base font-semibold text-[#1c1c19]">{call.title}</h3>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#72777f] mt-1">
                  <span className="flex items-center gap-1"><MapPin size={12} /> {call.loc}</span>
                  <span className="flex items-center gap-1"><Clock size={12} /> {call.time}</span>
                  <span className="flex items-center gap-1"><User size={12} /> {call.user}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button className="px-3.5 py-2 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/12 text-xs font-medium text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-colors">
                Ver detalle
              </button>
              <ChevronRight size={18} className="text-[#72777f]/50 group-hover:text-[#0f4369] transition-colors" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
