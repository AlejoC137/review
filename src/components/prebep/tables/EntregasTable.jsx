import React from 'react';
import { formatDate } from '../utils/preBepHelpers';

export const EntregasTable = ({ deliverables, visibleColumns }) => (
  <div className="bg-white border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm my-3 w-full text-left">
    <div className="w-full overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#f6f3ee] text-[#1c1c19] border-b border-[#1c1c19]/12">
            {visibleColumns.includes('codigo') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider w-24 text-center">HITO / CÓDIGO</th>}
            {visibleColumns.includes('fase') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider w-28">FASE</th>}
            {visibleColumns.includes('fecha_entrega') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider text-center w-28">FECHA ENTREGA</th>}
            {visibleColumns.includes('entregables_modelo') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">ENTREGABLES MODELO (BIM)</th>}
            {visibleColumns.includes('entregables_documentos') && <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider">DOCUMENTACIÓN Y PLANOS</th>}
            {visibleColumns.includes('responsable') && <th className="px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-wider w-36">RESPONSABLE</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1c1c19]/10">
          {deliverables.length === 0 ? (
            <tr><td colSpan="6" className="p-4 text-center text-xs text-[#72777f] italic">No hay entregas registradas en el cronograma.</td></tr>
          ) : (
            deliverables.map((d, idx) => (
              <tr key={d.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#fcf9f4]/70'}>
                {visibleColumns.includes('codigo') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 font-mono text-[10.5px] font-semibold text-center text-[#1c1c19]">{d.code || d.codigo || `ENT-${idx + 1}`}</td>}
                {visibleColumns.includes('fase') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold text-[#0f4369]">{d.phase || d.fase || '-'}</td>}
                {visibleColumns.includes('fecha_entrega') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 font-mono text-[10.5px] text-center font-semibold text-[#1c1c19]">{formatDate(d.due_date || d.fecha_entrega || d.date)}</td>}
                {visibleColumns.includes('entregables_modelo') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] text-[#1c1c19]/85">{d.model_deliverables || d.entregables_modelo || d.name || '-'}</td>}
                {visibleColumns.includes('entregables_documentos') && <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] text-[#1c1c19]/85">{d.doc_deliverables || d.entregables_documentos || d.description || '-'}</td>}
                {visibleColumns.includes('responsable') && <td className="px-2.5 py-2 text-[10.5px] text-[#72777f]">{d.responsible || d.responsable || '-'}</td>}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);
export default EntregasTable;
