import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Lock, Play, ArrowRight } from 'lucide-react';

export default function RoadmapNode({ node, showStar }) {
  const navigate = useNavigate();

  const isCompleted = node.finished === 'completed';
  const isInProgress = node.finished === 'in_progress';
  const isLocked = node.finished === 'locked';

  let borderClass = isLocked
    ? 'border-[#1c1c19]/10'
    : 'border-[#1c1c19]/12 hover:border-[#0f4369]/40';
  let shadowClass = isLocked
    ? 'shadow-none opacity-75'
    : 'shadow-sm hover:shadow-md hover:-translate-y-0.5';
  let bgClass = isCompleted ? 'bg-[#fcf9f4]' : 'bg-white';

  let Icon = Lock;
  let statusText = 'Bloqueado';
  let badgeClass = 'bg-[#f6f3ee] text-[#72777f]';
  let barClass = 'w-0 bg-[#72777f]';

  if (isCompleted) {
    Icon = Check;
    statusText = 'Completado';
    badgeClass = 'bg-[#16a34a]/10 text-[#15803d]';
    barClass = 'w-full bg-[#16a34a]';
  } else if (isInProgress) {
    Icon = Play;
    statusText = 'En progreso';
    badgeClass = 'bg-[#0f4369]/10 text-[#0f4369]';
    barClass = 'w-1/3 bg-[#0f4369]';
  }

  const handleClick = () => {
    if (!isLocked) {
      navigate(`/module/${node.id}`);
    }
  };

  return (
    <div className="relative w-full group">
      {showStar && !isLocked && (
        <div className="absolute -top-2.5 -right-2 text-[#0f4369] text-lg z-20 pointer-events-none hidden md:block">
          ★
        </div>
      )}

      <button
        className={`w-full flex flex-col md:flex-row items-stretch rounded-xl border transition-all duration-200 text-left overflow-hidden focus:outline-none relative z-10 ${borderClass} ${shadowClass} ${bgClass}`}
        onClick={handleClick}
        disabled={isLocked}
      >
        {/* 1. Name and Status */}
        <div className="flex flex-col flex-1 min-w-[160px] p-4 md:p-5 border-b md:border-b-0 md:border-r border-[#1c1c19]/8">
          <div className="flex items-center gap-2 mb-2.5">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${badgeClass}`}>
              <Icon size={11} />
              {statusText}
            </span>
          </div>
          <h3 className={`text-sm font-semibold leading-snug ${isLocked ? 'text-[#72777f]' : 'text-[#1c1c19]'}`}>
            {node.title}
          </h3>

          <div className="mt-auto pt-4 hidden md:block">
            <div className="h-1.5 w-full max-w-[120px] rounded-full overflow-hidden bg-[#f6f3ee]">
              <div className={`h-full rounded-full transition-all duration-700 ${barClass}`} />
            </div>
          </div>
        </div>

        {/* 2. Preview */}
        <div className="w-full md:w-[150px] lg:w-[180px] shrink-0 min-h-[100px] md:min-h-[115px] border-b md:border-b-0 md:border-r border-[#1c1c19]/8 bg-[#f6f3ee] relative flex items-center justify-center overflow-hidden">
          {node.image_url ? (
            <img
              src={node.image_url}
              alt={node.title}
              className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ${isLocked ? 'grayscale opacity-40' : 'group-hover:scale-105'}`}
            />
          ) : null}
          {!isLocked && (
            <div className="relative z-10 w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm shadow-sm flex items-center justify-center text-[#0f4369] group-hover:scale-110 transition-transform">
              <Play size={15} className="ml-0.5" />
            </div>
          )}
          {isLocked && (
            <div className="relative z-10 w-9 h-9 rounded-full bg-white/80 flex items-center justify-center text-[#72777f]">
              <Lock size={15} />
            </div>
          )}
        </div>

        {/* 3. Explanation */}
        <div className="flex flex-col justify-center flex-[1.5] p-4 md:p-5 border-b md:border-b-0 md:border-r border-[#1c1c19]/8">
          <p className="text-xs leading-relaxed text-[#72777f] line-clamp-2 md:line-clamp-3">
            {node.description || 'Este módulo incluye diagramas arquitectónicos y explicaciones fundamentales para construir componentes estructurales sólidos.'}
          </p>
        </div>

        {/* 4. Action */}
        <div className={`w-full md:w-[96px] shrink-0 flex items-center justify-center p-3 md:p-4 bg-[#fcf9f4] transition-colors ${!isLocked ? 'group-hover:bg-[#0f4369]' : ''}`}>
          <div className={`flex items-center md:flex-col gap-1.5 text-[11px] font-medium ${isLocked ? 'text-[#72777f]/60' : 'text-[#0f4369] group-hover:text-white transition-colors'}`}>
            <span>{isLocked ? 'Cerrado' : 'Abrir'}</span>
            {!isLocked && <ArrowRight size={15} />}
          </div>
        </div>
      </button>
    </div>
  );
}
