import React from 'react';

export const PreBEPThumbnails = ({
  pageHeights,
  contentHeightMm
}) => {
  const offsets = [];
  let currentOffset = 0;
  for (let i = 0; i < pageHeights.length; i++) {
    offsets.push(currentOffset);
    currentOffset += pageHeights[i];
  }

  const thumbWidth = 48; // px

  return (
    <div className="no-print w-[82px] md:w-[100px] bg-[#f6f3ee] border-r border-[#1c1c19]/12 flex flex-col items-center py-4 gap-3 overflow-y-auto z-10 flex-shrink-0">
      <div className="text-[11px] font-semibold text-[#72777f] mb-1 text-center select-none">
        Páginas
      </div>
      {pageHeights.map((h, i) => {
        const offsetY = offsets[i];
        const isEmpty = contentHeightMm > 0 && offsetY >= contentHeightMm + 20;
        const thumbHeight = Math.round(thumbWidth * (h / 215.9));

        return (
          <div
            key={i}
            onClick={() => {
              const el = document.getElementById(`page-${i}`);
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="flex flex-col items-center gap-1 cursor-pointer group"
          >
            <div
              className={`border rounded-md transition-all shadow-sm relative bg-white flex flex-col items-center justify-between p-1 select-none ${
                isEmpty
                  ? 'border-red-300 opacity-55 hover:opacity-85'
                  : 'border-[#1c1c19]/15 group-hover:border-[#0f4369] group-hover:shadow-md group-hover:scale-105'
              }`}
              style={{
                width: `${thumbWidth}px`,
                height: `${thumbHeight}px`,
                overflow: 'hidden'
              }}
            >
              <div className="absolute inset-1.5 flex flex-col gap-[3px] opacity-15 pointer-events-none">
                <div className="h-[2px] bg-[#1c1c19] w-3/4 rounded-full"></div>
                <div className="h-[2px] bg-[#1c1c19] w-full rounded-full"></div>
                <div className="h-[2px] bg-[#1c1c19] w-5/6 rounded-full"></div>
                <div className="h-[2px] bg-[#1c1c19] w-full rounded-full"></div>
                <div className="h-[2px] bg-[#1c1c19] w-2/3 rounded-full"></div>
                <div className="h-[2px] bg-[#1c1c19] w-4/5 mt-1 rounded-full"></div>
                <div className="h-[2px] bg-[#1c1c19] w-full rounded-full"></div>
              </div>
              {isEmpty && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-50/70">
                  <span className="text-[10.5px] font-semibold text-red-600 bg-white/95 px-1 rounded shadow-sm border border-red-200 leading-none">
                    Vacía
                  </span>
                </div>
              )}
            </div>
            <span className={`text-[11px] font-mono font-medium ${isEmpty ? 'text-red-500' : 'text-[#72777f] group-hover:text-[#0f4369] transition-colors'}`}>
              {i + 1}
            </span>
          </div>
        );
      })}
    </div>
  );
};
export default PreBEPThumbnails;
