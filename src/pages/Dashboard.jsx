import React, { useEffect } from 'react';
import RoadmapLayout from '../components/layout/RoadmapLayout';
import { useRoadmapProgress } from '../hooks/useRoadmapProgress';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';

export default function Dashboard() {
  const { roadmapData, loading, fetchProgress } = useRoadmapProgress();
  const { t } = useTranslation();

  useEffect(() => {
    fetchProgress();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {loading ? (
        <div className="h-full flex flex-col justify-center items-center gap-3 text-[#72777f]">
          <Loader2 size={28} className="animate-spin text-[#0f4369]" />
          <div className="text-xs font-medium bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm px-5 py-2.5 text-[#1c1c19]">
            {t('dashboard.loading')}
          </div>
        </div>
      ) : (
        <div id="roadmap-container" className="relative z-10 w-full lg:max-w-7xl mx-auto min-h-full pb-32 pt-8 px-4 md:px-8">
          <div className="absolute top-2 right-4 text-[11px] font-medium text-[#72777f] flex flex-col items-end">
            <span>{t('dashboard.scale')}</span>
            <span className="text-[#0f4369]">{t('dashboard.rev')}</span>
          </div>
          <RoadmapLayout roadmapData={roadmapData} />
        </div>
      )}
    </>
  );
}
