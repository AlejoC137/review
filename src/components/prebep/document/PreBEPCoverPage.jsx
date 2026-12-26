import React from 'react';
import { Info } from 'lucide-react';

export const PreBEPCoverPage = ({ project, projectId, availableTablesCount }) => {
  return (
    <div className="w-full pb-10 pt-16 flex flex-col" style={{ boxSizing: 'border-box' }}>
      <div className="border-b border-[#0f4369] pb-8">
        <h2 className="text-[#0f4369] font-semibold uppercase tracking-widest text-xs mb-3">
          Plan de Ejecución BIM Preliminar (Pre-BEP)
        </h2>
        <h1 className="text-4xl md:text-5xl font-bold text-[#1c1c19] mb-4 leading-tight tracking-tight break-words">
          {project?.name || 'Proyecto BIM'}
        </h1>
        <h2 className="text-xl font-normal text-[#72777f] tracking-wide">
          Compilación Integral de Requisitos y Base de Datos
        </h2>
      </div>

      <div className="flex flex-col gap-5 my-10 max-w-xl">
        <div className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#0f4369] mb-2.5 flex items-center gap-2">
            <Info size={15} /> Información de Entrega
          </h3>
          <p className="text-xs leading-relaxed text-[#72777f]">
            Este documento compila el estado preliminar del Plan de Ejecución BIM. Contiene la información general del proyecto, la matriz de entregables de información, directorio, protocolos activos y el catálogo maestro de especificaciones de materiales.
          </p>
        </div>
      </div>

      <div className="mt-10 border-t border-[#1c1c19]/12 pt-6 flex flex-wrap justify-between items-end gap-4 text-xs">
        <div>
          <p className="text-[#72777f] text-[11px] font-semibold uppercase tracking-wider mb-1">
            ID de Proyecto (Supabase)
          </p>
          <p className="font-mono text-[11px] bg-[#f6f3ee] px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/12 text-[#1c1c19] select-all">
            {projectId}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[#1c1c19] text-xs font-medium">
            Fecha extracción: {new Date().toLocaleDateString('es-CO')}
          </p>
          <p className="text-[11px] text-[#72777f] font-mono mt-1">
            Tablas activas en Supabase: {availableTablesCount || 0}
          </p>
        </div>
      </div>
    </div>
  );
};
export default PreBEPCoverPage;
