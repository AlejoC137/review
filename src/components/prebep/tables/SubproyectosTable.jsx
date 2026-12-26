import React from 'react';

export const SubproyectosTable = ({ spaces, visibleColumns }) => (
  <div className="bg-white border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm my-3 w-full text-left">
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#f6f3ee] text-[#1c1c19] border-b border-[#1c1c19]/12">
            {visibleColumns.includes('codigo') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider w-24">CÓDIGO</th>}
            {visibleColumns.includes('nombre') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">NOMBRE / ESPACIO</th>}
            {visibleColumns.includes('descripcion') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">DESCRIPCIÓN</th>}
            {visibleColumns.includes('estado') && <th className="px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-wider w-24 text-center">ESTADO</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1c1c19]/10">
          {spaces.length === 0 ? (
            <tr><td colSpan="4" className="p-4 text-center text-xs text-[#72777f] italic">No hay subproyectos o espacios registrados.</td></tr>
          ) : (
            spaces.map((s, idx) => (
              <tr key={s.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#fcf9f4]/70'}>
                {visibleColumns.includes('codigo') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 font-mono text-[10.5px] font-semibold text-[#1c1c19]">{s.codigo || s.code || `SP-${idx + 1}`}</td>}
                {visibleColumns.includes('nombre') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold text-[#0f4369]">{s.nombre || s.name || '-'}</td>}
                {visibleColumns.includes('descripcion') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] text-[#72777f]">{s.descripcion || s.description || '-'}</td>}
                {visibleColumns.includes('estado') && (
                  <td className="px-2.5 py-2 text-[10.5px] text-center font-semibold">
                    <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md text-[10.5px] uppercase tracking-wider border border-emerald-200 inline-block">
                      {s.estado || 'Activo'}
                    </span>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);
export default SubproyectosTable;
