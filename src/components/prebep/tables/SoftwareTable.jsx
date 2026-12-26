import React from 'react';

export const SoftwareTable = ({ software, visibleColumns }) => (
  <div className="bg-white border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm my-3 w-full text-left">
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#f6f3ee] text-[#1c1c19] border-b border-[#1c1c19]/12">
            {visibleColumns.includes('software') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">SOFTWARE</th>}
            {visibleColumns.includes('version') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider text-center w-24">VERSIÓN</th>}
            {visibleColumns.includes('disciplina') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">DISCIPLINA</th>}
            {visibleColumns.includes('formato_nativo') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider text-center w-28">FORMATO NATIVO</th>}
            {visibleColumns.includes('formato_intercambio') && <th className="px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-wider text-center w-36">FORMATO INTERCAMBIO</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1c1c19]/10">
          {software.length === 0 ? (
            <tr><td colSpan="5" className="p-4 text-center text-xs text-[#72777f] italic">No hay registros de software.</td></tr>
          ) : (
            software.map((s, idx) => (
              <tr key={s.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#fcf9f4]/70'}>
                {visibleColumns.includes('software') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold text-[#0f4369]">{s.nombre || s.software || s.name || '-'}</td>}
                {visibleColumns.includes('version') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 font-mono text-[10.5px] text-center font-semibold text-[#1c1c19]">{s.version || '-'}</td>}
                {visibleColumns.includes('disciplina') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] text-[#72777f]">{s.disciplina || s.discipline || '-'}</td>}
                {visibleColumns.includes('formato_nativo') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 font-mono text-[10.5px] text-center text-[#1c1c19]">{s.formato_nativo || s.native_format || '-'}</td>}
                {visibleColumns.includes('formato_intercambio') && <td className="px-2.5 py-2 font-mono text-[10.5px] text-center text-[#1c1c19]">{s.formato_intercambio || s.exchange_format || 'IFC 2x3 / 4'}</td>}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);
export default SoftwareTable;
