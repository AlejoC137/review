import React, { useState, useMemo } from 'react';
import {
  X, Cloud, HardDrive, Download, ArrowRight, Zap
} from 'lucide-react';

const BimFolderAssistant = ({ isOpen, onClose, mapData, planName, onDownloadBat, onDownloadCloud }) => {
  const [excludedModes, setExcludedModes] = useState(new Set());

  const structureStats = useMemo(() => {
    if (!mapData) return { counts: { LOCAL: 0, CLOUD: 0 } };

    const counts = { LOCAL: 0, CLOUD: 0 };
    const traverseCounts = (node, parentMode = 'LOCAL') => {
      const currentMode = !node.storage_mode || node.storage_mode === 'INHERIT' ? parentMode : node.storage_mode;

      if (currentMode === 'LOCAL' || currentMode === 'BOTH') counts.LOCAL++;
      if (currentMode === 'CLOUD' || currentMode === 'BOTH') counts.CLOUD++;

      if (node.children) node.children.forEach(child => traverseCounts(child, currentMode));
    };

    traverseCounts(mapData);
    return { counts };
  }, [mapData]);

  if (!isOpen) return null;

  const toggleMode = (mode) => {
    const newExcluded = new Set(excludedModes);
    if (newExcluded.has(mode)) newExcluded.delete(mode);
    else newExcluded.add(mode);
    setExcludedModes(newExcluded);
  };

  const filterOptions = [
    { id: 'LOCAL', label: 'Almacenamiento Local', icon: HardDrive, color: 'text-amber-600', iconBg: 'bg-amber-50 border-amber-200' },
    { id: 'CLOUD', label: 'Cloud / Nube', icon: Cloud, color: 'text-[#0f4369]', iconBg: 'bg-[#0f4369]/8 border-[#0f4369]/15' }
  ];

  return (
    <div className="fixed inset-0 z-[500] bg-[#1c1c19]/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-[#1c1c19]/12 rounded-2xl w-full max-w-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden relative">
        <div className="bg-[#0f4369] text-white px-6 py-4 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center">
              <Zap size={20} className="text-amber-300" />
            </div>
            <div>
              <h2 className="font-bold text-base tracking-tight">Asistente de Carpetas</h2>
              <p className="text-xs text-white/75">Materialización selectiva: {planName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-8 md:p-10 bg-[#fcf9f4] gap-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full max-w-2xl">
            {filterOptions.map(opt => {
              const isActive = !excludedModes.has(opt.id);
              const count = structureStats.counts[opt.id];
              return (
                <button
                  key={opt.id}
                  onClick={() => toggleMode(opt.id)}
                  className={`flex flex-col items-center gap-4 p-8 rounded-2xl border transition-all relative group ${
                    isActive
                      ? 'bg-white border-[#0f4369]/30 shadow-md hover:shadow-lg hover:-translate-y-0.5'
                      : 'bg-[#f6f3ee] border-[#1c1c19]/10 text-[#72777f] opacity-60 hover:opacity-85'
                  }`}
                >
                  <div className={`w-16 h-16 rounded-2xl border flex items-center justify-center ${isActive ? opt.iconBg : 'bg-white border-[#1c1c19]/10'}`}>
                    <opt.icon size={32} className={isActive ? opt.color : 'text-[#72777f]/50'} />
                  </div>
                  <div className="flex flex-col items-center text-center">
                    <span className="text-4xl font-bold text-[#1c1c19] leading-none mb-1.5 font-mono">
                      {count}
                    </span>
                    <span className="text-xs font-semibold text-[#72777f]">{opt.label}</span>
                  </div>
                  <div className={`absolute top-4 right-4 w-6 h-6 rounded-md border flex items-center justify-center ${
                    isActive
                      ? 'bg-[#0f4369] border-[#0f4369] text-white'
                      : 'bg-white border-[#1c1c19]/15 text-transparent'
                  }`}>
                    {isActive && <ArrowRight size={13} />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="w-full max-w-xl">
            <button
              onClick={() => { onDownloadBat(excludedModes); onClose(); }}
              className="w-full bg-[#0f4369] text-white p-5 rounded-xl flex items-center justify-center gap-4 shadow-md hover:bg-[#0c3654] transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Download size={22} />
              </div>
              <div className="flex flex-col items-start">
                <span className="text-base font-bold tracking-tight">Materializar Estructura</span>
                <span className="text-xs text-white/80">Generar script .BAT automatizado</span>
              </div>
            </button>
          </div>

          <p className="text-xs text-[#72777f] text-center">
            El script creará la jerarquía completa hasta los nodos seleccionados.
          </p>
        </div>

        <div className="bg-[#f6f3ee] border-t border-[#1c1c19]/12 px-6 py-3 flex justify-center shrink-0">
          <button
            onClick={onClose}
            className="text-xs font-semibold text-[#72777f] hover:text-[#1c1c19] transition-colors"
          >
            Cerrar y cancelar
          </button>
        </div>
      </div>
    </div>
  );
};

export default BimFolderAssistant;
