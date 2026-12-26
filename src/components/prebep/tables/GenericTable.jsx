import React from 'react';
import { cleanObjectFromUuids, renderObjectOrValue } from '../utils/preBepHelpers';

export const GenericTable = ({ tableName, records, error }) => {
  if (error) {
    return (
      <div className="p-3 bg-red-50 text-red-700 text-xs border border-red-200 rounded-xl">
        Error al cargar {tableName}: {error}
      </div>
    );
  }

  if (!records || records.length === 0) {
    return (
      <div className="p-3 bg-[#fcf9f4] text-[#72777f] text-xs italic border border-[#1c1c19]/12 rounded-xl">
        No hay registros disponibles en {tableName}.
      </div>
    );
  }

  const columns = Object.keys(records[0]).filter(col => {
    const lower = col.toLowerCase();
    return lower !== 'id' && !lower.endsWith('_id') && !lower.includes('uuid');
  });

  const hasUuid = records.some(row => {
    return Object.entries(row).some(([key, val]) => {
      const isIdKey = key.toLowerCase().includes('id') || key.toLowerCase().includes('uuid') || key.toLowerCase() === 'key';
      const isUuidVal = typeof val === 'string' && /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(val);
      return isIdKey || isUuidVal;
    });
  });

  return (
    <div className="bg-white border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm my-2 w-full text-left">
      <div className="bg-[#0f4369] text-white text-[10.5px] font-semibold uppercase tracking-wider px-3 py-2 flex justify-between items-center">
        <span>TABLA: {tableName}</span>
        <span className="text-[10.5px] text-white/85 font-normal lowercase">{records.length} registros</span>
      </div>
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse table-auto">
          <thead>
            <tr className="bg-[#f6f3ee] border-b border-[#1c1c19]/12">
              {columns.map(col => (
                <th key={col} className="px-2.5 py-2 border-r border-[#1c1c19]/10 last:border-r-0 text-[10.5px] font-semibold uppercase tracking-wider text-[#1c1c19] whitespace-nowrap">
                  {col.replace(/_/g, ' ')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1c1c19]/10">
            {records.map((row, rIdx) => {
              const cleanedRow = cleanObjectFromUuids(row);
              return (
                <tr key={rIdx} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-[#fcf9f4]/70'}>
                  {columns.map((col, cIdx) => (
                    <td key={cIdx} className="px-2.5 py-2 border-r border-[#1c1c19]/10 last:border-r-0 text-[10.5px] text-[#1c1c19]/85 align-top break-words max-w-[220px]">
                      {renderObjectOrValue(cleanedRow[col])}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
export default GenericTable;
