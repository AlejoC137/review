import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ModuleDetailCard from '../components/modules/ModuleDetailCard';
import { useRoadmapProgress } from '../hooks/useRoadmapProgress';
import { ArrowLeft, Loader2 } from 'lucide-react';

export default function ModuleView() {
  const { moduleId } = useParams();
  const navigate = useNavigate();
  const { getModuleDetail, loading } = useRoadmapProgress();
  const moduleData = getModuleDetail(moduleId);

  useEffect(() => {
    if (!loading && !moduleData) {
      navigate(-1);
    }
  }, [loading, moduleData, navigate]);

  return (
    <div className="container mx-auto relative z-10 pt-6 px-4 md:p-8">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors mb-6 group border border-[#1c1c19]/12 rounded-lg px-3.5 py-2 bg-white shadow-sm"
      >
        <ArrowLeft className="group-hover:-translate-x-0.5 transition-transform" size={15} />
        Volver al tablero
      </button>

      {moduleData ? (
        <ModuleDetailCard moduleData={moduleData} />
      ) : (
        <div className="inline-flex items-center gap-2 text-xs font-medium text-[#72777f] bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm px-5 py-3 mt-4">
          <Loader2 size={15} className="animate-spin text-[#0f4369]" />
          <span>Cargando módulo...</span>
        </div>
      )}
    </div>
  );
}
