import React from 'react';

export const CalendarioTable = ({ tasks, visibleColumns }) => (
  <div className="bg-white border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm my-3 w-full text-left">
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#f6f3ee] text-[#1c1c19] border-b border-[#1c1c19]/12">
            {visibleColumns.includes('mes') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider w-28">PERIODO / MES</th>}
            {visibleColumns.includes('fase') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider w-32">FASE</th>}
            {visibleColumns.includes('actividades_principales') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">ACTIVIDADES PRINCIPALES</th>}
            {visibleColumns.includes('hitos') && <th className="px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-wider">HITOS / ENTREGABLES</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1c1c19]/10">
          {tasks.length === 0 ? (
            <tr><td colSpan="4" className="p-4 text-center text-xs text-[#72777f] italic">No hay actividades registradas en el calendario.</td></tr>
          ) : (
            tasks.map((t, idx) => (
              <tr key={t.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#fcf9f4]/70'}>
                {visibleColumns.includes('mes') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 font-mono text-[10.5px] font-semibold text-[#1c1c19]">{t.mes || t.month || t.fecha || `Mes ${idx + 1}`}</td>}
                {visibleColumns.includes('fase') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold text-[#0f4369]">{t.fase || t.phase || '-'}</td>}
                {visibleColumns.includes('actividades_principales') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] text-[#1c1c19]/85">{t.actividad || t.nombre || t.title || t.descripcion || '-'}</td>}
                {visibleColumns.includes('hitos') && <td className="px-2.5 py-2 text-[10.5px] text-[#72777f]">{t.hito || t.milestone || t.entregable || '-'}</td>}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);
export default CalendarioTable;
