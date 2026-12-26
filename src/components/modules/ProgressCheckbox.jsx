import React, { useState } from 'react';
import { useRoadmapProgress } from '../../hooks/useRoadmapProgress';
import { Power, Loader2, Play, Lock } from 'lucide-react';

export default function ProgressCheckbox({ moduleId, currentStatus }) {
  const { updateNodeStatus } = useRoadmapProgress();
  const [loading, setLoading] = useState(false);

  const isCompleted = currentStatus === 'completed';
  const isLocked = currentStatus === 'locked';

  const handleToggle = async () => {
    if (isLocked) return;
    setLoading(true);
    try {
      const newStatus = isCompleted ? 'in_progress' : 'completed';
      await updateNodeStatus(moduleId, newStatus);
    } finally {
      setLoading(false);
    }
  };

  if (isLocked) {
    return (
      <div className="text-[11px] font-display font-semibold tracking-wider text-[#72777f] border border-[#1c1c19]/12 rounded-xl bg-[#fcf9f4] px-4 py-2.5 cursor-not-allowed uppercase flex items-center">
        <Lock size={12} className="mr-2" strokeWidth={2} /> MODULE_LOCKED
      </div>
    );
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading || isLocked}
      className={`relative flex items-center justify-between px-4 py-2.5 border rounded-xl font-display font-semibold text-[11px] sm:text-xs tracking-wider uppercase overflow-hidden group w-full shadow-sm active:scale-[0.99] transition-all
        ${isCompleted 
          ? 'bg-[#f6f3ee] text-[#1c1c19] border-[#1c1c19]/15 hover:bg-[#fcf9f4]' 
          : 'bg-[#0f4369] text-white border-[#0f4369] hover:bg-[#0a2e49]'
        }
      `}
    >
      <div className="flex items-center space-x-2 z-10">
      {loading ? (
        <Loader2 size={14} className="animate-spin" />
      ) : isCompleted ? (
        <Power size={14} strokeWidth={2} className="text-[#0f4369]" />
      ) : (
        <Play size={14} strokeWidth={2} className="fill-current" />
      )}

      <span>
        {loading ? 'PROCESSING...' 
          : isCompleted 
            ? 'VERIFIED_OK' 
            : 'EXEC_COMPLETION'}
      </span>
      </div>

      <div className={`w-5 h-5 rounded-md border transition-all duration-300 ${isCompleted ? 'bg-[#0f4369] border-[#0f4369]' : 'bg-white/90 border-white/40'} `}></div>
    </button>
  );
}
