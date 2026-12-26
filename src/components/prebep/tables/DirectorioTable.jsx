import React from 'react';

export const DirectorioTable = ({ dataArray, tableId, visibleColumns }) => (
  <div className="bg-white border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm my-3 w-full text-left">
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#f6f3ee] text-[#1c1c19] border-b border-[#1c1c19]/12">
            {visibleColumns.includes('nombre') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">NOMBRE COMPLETO</th>}
            {visibleColumns.includes('empresa') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">EMPRESA / ORGANIZACIÓN</th>}
            {visibleColumns.includes('disciplina') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">DISCIPLINA / ROL</th>}
            {visibleColumns.includes('email') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">CORREO ELECTRÓNICO</th>}
            {visibleColumns.includes('telefono') && <th className="px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-wider">TELÉFONO DE CONTACTO</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1c1c19]/10">
          {dataArray.length === 0 ? (
            <tr><td colSpan="5" className="p-4 text-center text-xs text-[#72777f] italic">No hay contactos registrados.</td></tr>
          ) : (
            dataArray.map((c, idx) => (
              <tr key={c.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#fcf9f4]/70'}>
                {visibleColumns.includes('nombre') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold text-[#0f4369]">{c.nombre || c.name || '-'}</td>}
                {visibleColumns.includes('empresa') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] text-[#1c1c19]/85">{c.empresa || c.company || '-'}</td>}
                {visibleColumns.includes('disciplina') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] text-[#72777f]">{c.disciplina || c.rol || c.role || c.cargo || '-'}</td>}
                {visibleColumns.includes('email') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-mono text-[#72777f]">{c.email || '-'}</td>}
                {visibleColumns.includes('telefono') && <td className="px-2.5 py-2 text-[10.5px] font-mono text-[#72777f]">{c.telefono || c.phone || '-'}</td>}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);
export default DirectorioTable;
