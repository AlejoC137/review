import React from 'react';

export const EquipoTable = ({ bepTeam, staff, visibleColumns }) => (
  <div className="bg-white border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm my-3 w-full text-left">
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#f6f3ee] text-[#1c1c19] border-b border-[#1c1c19]/12">
            {visibleColumns.includes('rol_bep') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">ROL EN EL PROYECTO (BEP)</th>}
            {visibleColumns.includes('nombre') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">NOMBRE</th>}
            {visibleColumns.includes('empresa') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">EMPRESA</th>}
            {visibleColumns.includes('email') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">EMAIL</th>}
            {visibleColumns.includes('telefono') && <th className="px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-wider">TELÉFONO</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1c1c19]/10">
          {bepTeam.length === 0 ? (
            <tr><td colSpan="5" className="p-4 text-center text-xs text-[#72777f] italic">No hay miembros del equipo BEP registrados.</td></tr>
          ) : (
            bepTeam.map((member, idx) => {
              const s = staff.find(st => st.id === (member.staff_id || member.id)) || member;
              return (
                <tr key={member.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#fcf9f4]/70'}>
                  {visibleColumns.includes('rol_bep') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold text-[#0f4369]">{member.bep_role || member.rol_bep || member.role || '-'}</td>}
                  {visibleColumns.includes('nombre') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold text-[#1c1c19]">{s.nombre || s.name || '-'}</td>}
                  {visibleColumns.includes('empresa') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] text-[#72777f]">{s.empresa || s.company || 'Interno'}</td>}
                  {visibleColumns.includes('email') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-mono text-[#72777f]">{s.email || '-'}</td>}
                  {visibleColumns.includes('telefono') && <td className="px-2.5 py-2 text-[10.5px] font-mono text-[#72777f]">{s.telefono || s.phone || '-'}</td>}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </div>
);
export default EquipoTable;
