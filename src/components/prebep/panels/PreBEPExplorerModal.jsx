import React from 'react';
import { X, Search } from 'lucide-react';
import { TABLE_METADATA } from '../../../services/databaseReportService';
import GenericTable from '../tables/GenericTable';

export const PreBEPExplorerModal = ({
  selectedExplorerTable,
  setSelectedExplorerTable,
  searchQuery,
  setSearchQuery,
  dbData,
  projectId
}) => {
  if (!selectedExplorerTable) return null;

  const currentRecords = dbData[selectedExplorerTable]?.records || [];
  const currentError = dbData[selectedExplorerTable]?.error || null;
  const filteredRecords = currentRecords.filter(r => {
    if (!searchQuery) return true;
    return Object.values(r).some(val =>
      String(val).toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="no-print fixed inset-0 z-50 bg-[#1c1c19]/45 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-[#1c1c19]/12 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="bg-[#0f4369] text-white px-6 py-4 flex justify-between items-center">
          <div>
            <span className="text-[11px] text-white/75 font-medium block">
              Explorador de tabla Supabase
            </span>
            <h2 className="text-lg font-bold text-white flex items-center gap-2.5 tracking-tight">
              <span>{TABLE_METADATA[selectedExplorerTable]?.displayName || selectedExplorerTable}</span>
              <span className="text-[11px] bg-white/15 px-2.5 py-0.5 rounded-md font-mono font-medium">
                {currentRecords.length} registros
              </span>
            </h2>
          </div>
          <button
            onClick={() => { setSelectedExplorerTable(''); setSearchQuery(''); }}
            className="p-2 hover:bg-white/15 rounded-lg transition-colors text-white/80 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Toolbar */}
        <div className="px-6 py-3.5 border-b border-[#1c1c19]/12 bg-[#f6f3ee] flex gap-3 items-center flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" size={15} />
            <input
              type="text"
              placeholder="Buscar en todos los campos..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-[#1c1c19]/12 rounded-lg text-xs focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 bg-white"
            />
          </div>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs font-semibold text-[#72777f] hover:text-[#1c1c19]"
            >
              Limpiar filtro
            </button>
          )}
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-auto p-6 bg-[#fcf9f4]">
          <GenericTable
            tableName={TABLE_METADATA[selectedExplorerTable]?.displayName || selectedExplorerTable}
            records={filteredRecords}
            error={currentError}
          />
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-[#1c1c19]/12 bg-[#f6f3ee] flex justify-between items-center text-xs">
          <span className="text-[#72777f] font-mono text-[11px]">
            Mostrando {filteredRecords.length} de {currentRecords.length} registros
          </span>
          <button
            onClick={() => { setSelectedExplorerTable(''); setSearchQuery(''); }}
            className="px-4 py-2 bg-[#0f4369] text-white rounded-lg font-semibold text-xs hover:bg-[#0c3654] transition-colors shadow-sm"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
export default PreBEPExplorerModal;
