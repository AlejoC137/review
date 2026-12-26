import React from 'react';

export const ObjetivosTable = ({ objectives, bimUses, visibleColumns }) => (
  <div className="bg-white border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm my-3 w-full text-left">
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#f6f3ee] text-[#1c1c19] border-b border-[#1c1c19]/12">
            {visibleColumns.includes('codigo') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider w-20 text-center">CÓDIGO</th>}
            {visibleColumns.includes('prioridad') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider w-24 text-center">PRIORIDAD</th>}
            {visibleColumns.includes('objetivo_cliente') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">OBJETIVO DEL CLIENTE</th>}
            {visibleColumns.includes('objetivo_proyecto') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">OBJETIVO BIM DEL PROYECTO</th>}
            {visibleColumns.includes('usos_bim_asociados') && <th className="px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-wider">USOS BIM ASOCIADOS</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1c1c19]/10">
          {objectives.length === 0 ? (
            <tr><td colSpan="5" className="p-4 text-center text-xs text-[#72777f] italic">No hay objetivos BIM registrados.</td></tr>
          ) : (
            objectives.map((o, idx) => {
              const uses = bimUses.filter(u => String(u.priority) === String(o.prioridad || o.priority));
              return (
                <tr key={o.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#fcf9f4]/70'}>
                  {visibleColumns.includes('codigo') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 font-mono text-[10.5px] font-semibold text-center text-[#1c1c19]">{o.codigo || o.code || `OBJ-${idx + 1}`}</td>}
                  {visibleColumns.includes('prioridad') && (
                    <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] text-center font-semibold">
                      <span className="bg-amber-50 text-amber-800 px-2 py-0.5 rounded-md text-[10.5px] uppercase tracking-wider border border-amber-200 inline-block">
                        {o.prioridad || o.priority || 'Media'}
                      </span>
                    </td>
                  )}
                  {visibleColumns.includes('objetivo_cliente') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] text-[#1c1c19]/85">{o.objetivo_cliente || o.client_goal || o.descripcion || '-'}</td>}
                  {visibleColumns.includes('objetivo_proyecto') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold text-[#0f4369]">{o.objetivo_proyecto || o.bim_goal || o.nombre || '-'}</td>}
                  {visibleColumns.includes('usos_bim_asociados') && (
                    <td className="px-2.5 py-2 text-[10.5px] text-[#72777f]">
                      {o.usos_bim || (uses.length > 0 ? uses.map(u => u.name || u.nombre).join(', ') : '-')}
                    </td>
                  )}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </div>
);
export default ObjetivosTable;
