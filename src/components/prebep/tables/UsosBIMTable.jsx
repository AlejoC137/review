import React from 'react';

export const UsosBIMTable = ({ bimUses }) => (
  <div className="bg-white border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm my-3 w-full text-left">
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#f6f3ee] text-[#1c1c19] border-b border-[#1c1c19]/12">
            <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider w-24 text-center">FASE</th>
            <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">USO BIM</th>
            <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">DESCRIPCIÓN / ALCANCE</th>
            <th className="px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-wider w-24 text-center">PRIORIDAD</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1c1c19]/10">
          {bimUses.length === 0 ? (
            <tr><td colSpan="4" className="p-4 text-center text-xs text-[#72777f] italic">No hay usos BIM registrados.</td></tr>
          ) : (
            bimUses.map((u, idx) => (
              <tr key={u.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#fcf9f4]/70'}>
                <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 font-mono text-[10.5px] font-semibold text-center text-[#1c1c19]">{u.phase || u.fase || 'Diseño'}</td>
                <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold text-[#0f4369]">{u.name || u.nombre || '-'}</td>
                <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] text-[#72777f]">{u.description || u.descripcion || '-'}</td>
                <td className="px-2.5 py-2 text-[10.5px] text-center font-semibold">
                  <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md text-[10.5px] uppercase tracking-wider border border-emerald-200 inline-block">
                    {u.priority || u.prioridad || 'Alta'}
                  </span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);
export default UsosBIMTable;
