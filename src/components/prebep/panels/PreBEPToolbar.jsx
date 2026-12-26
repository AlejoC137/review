import React from 'react';
import { RefreshCw, LayoutGrid, FileText, Printer } from 'lucide-react';

export const PreBEPToolbar = ({
  project,
  refreshing,
  loadData,
  activeView,
  setActiveView,
  pageHeights,
  addPage,
  deletePage,
  resetPages,
  configSaveStatus
}) => {
  return (
    <div className="no-print bg-white border-b border-[#1c1c19]/12 px-5 py-3 flex justify-between items-center z-10 shadow-sm flex-wrap gap-3">
      <div className="flex items-center gap-3.5">
        <button
          onClick={() => loadData(true)}
          className="px-3 py-2 border border-[#1c1c19]/12 rounded-lg bg-[#fcf9f4] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369] transition-colors flex items-center gap-2 text-xs font-semibold"
          title="Recargar datos del proyecto"
          disabled={refreshing}
        >
          <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">Recargar</span>
        </button>
        <div className="border-l border-[#1c1c19]/12 pl-3.5 flex flex-col">
          <span className="text-[11px] text-[#72777f] font-medium leading-tight">Proyecto activo</span>
          <span className="text-sm font-bold text-[#0f4369] tracking-tight leading-tight">
            {project?.name || 'Pre-BEP Compilación'}
          </span>
        </div>
      </div>

      {/* Selector de Vistas */}
      <div className="flex bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-lg p-1 gap-1">
        <button
          onClick={() => setActiveView('document')}
          className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
            activeView === 'document'
              ? 'bg-white text-[#0f4369] shadow-sm'
              : 'text-[#72777f] hover:text-[#1c1c19]'
          }`}
        >
          <FileText size={14} /> Documento
        </button>
        <button
          onClick={() => setActiveView('control_panel')}
          className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
            activeView === 'control_panel'
              ? 'bg-white text-[#0f4369] shadow-sm'
              : 'text-[#72777f] hover:text-[#1c1c19]'
          }`}
        >
          <LayoutGrid size={14} /> Panel de Control
        </button>
      </div>

      {/* Acciones principales */}
      <div className="flex items-center gap-2.5">
        {activeView === 'document' && (
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 bg-[#0f4369] text-white rounded-lg px-4 py-2 text-xs font-semibold hover:bg-[#0c3654] transition-all shadow-sm"
          >
            <Printer size={15} /> Imprimir / PDF
          </button>
        )}
      </div>
    </div>
  );
};
export default PreBEPToolbar;
