import React from 'react';

export const HerramientasTable = ({ plans }) => (
  <div className="bg-white border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm my-3 w-full text-left">
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#f6f3ee] text-[#1c1c19] border-b border-[#1c1c19]/12">
            <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider w-32">CATEGORÍA</th>
            <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">HERRAMIENTA / RECURSO</th>
            <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">PROPÓSITO / USO</th>
            <th className="px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-wider w-32 text-center">ACCESO / ESTADO</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1c1c19]/10">
          {plans.length === 0 ? (
            <tr><td colSpan="4" className="p-4 text-center text-xs text-[#72777f] italic">No hay herramientas BIM registradas.</td></tr>
          ) : (
            plans.map((p, idx) => (
              <tr key={p.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#fcf9f4]/70'}>
                <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold text-[#0f4369]">{p.categoria || p.category || 'Herramienta BIM'}</td>
                <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold text-[#1c1c19]">{p.nombre || p.name || p.herramienta || '-'}</td>
                <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] text-[#72777f]">{p.descripcion || p.proposito || p.description || '-'}</td>
                <td className="px-2.5 py-2 text-[10.5px] text-center">
                  <span className="bg-[#0f4369]/8 text-[#0f4369] px-2 py-0.5 rounded-md text-[10.5px] uppercase tracking-wider border border-[#0f4369]/20 font-mono inline-block">
                    {p.estado || p.acceso || 'Disponible'}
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
export default HerramientasTable;
