import React, { useState, useRef, useEffect } from 'react';
import { Trash2, GripVertical } from 'lucide-react';
import { clsx } from 'clsx';

function LifecycleItem({ activity, stagesCount, totalRows, onUpdate, onDelete }) {
  const [isResizing, setIsResizing] = useState(null);
  const [isMoving, setIsMoving] = useState(false);
  const [tempStart, setTempStart] = useState(activity.start_stage_index);
  const [tempEnd, setTempEnd] = useState(activity.end_stage_index);
  const [tempLevel, setTempLevel] = useState(activity.specificity_level);

  const itemRef = useRef(null);

  const gridColumn = `${tempStart + 1} / ${tempEnd + 2}`;
  const gridRow = Math.min(tempLevel, totalRows * 2) + 1;

  const staggerX = (activity.id.charCodeAt(0) % 6) * 3;
  const staggerY = (activity.id.charCodeAt(1) % 6) * 3;
  const baseZ = 10 + (activity.id.charCodeAt(0) % 30);

  useEffect(() => {
    setTempStart(activity.start_stage_index);
    setTempEnd(activity.end_stage_index);
    setTempLevel(Math.min(activity.specificity_level, totalRows * 2));
  }, [activity.start_stage_index, activity.end_stage_index, activity.specificity_level, totalRows]);

  const handleResizeDown = (e, edge) => {
    e.stopPropagation();
    setIsResizing(edge);

    const startX = e.clientX;
    const initialStart = tempStart;
    const initialEnd = tempEnd;
    const colWidth = itemRef.current?.parentElement?.offsetWidth / stagesCount || 100;

    const onMouseMove = (moveEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const step = Math.round(deltaX / colWidth);

      if (edge === 'left') {
        const newStart = Math.min(initialStart + step, initialEnd);
        setTempStart(Math.max(0, newStart));
      } else if (edge === 'right') {
        const newEnd = Math.max(initialEnd + step, initialStart);
        setTempEnd(Math.min(stagesCount - 1, newEnd));
      }
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      setIsResizing(null);
      if (tempStart !== activity.start_stage_index || tempEnd !== activity.end_stage_index) {
        onUpdate(activity.id, { start_stage_index: tempStart, end_stage_index: tempEnd });
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const handleMoveDown = (e) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setIsMoving(true);

    const startX = e.clientX;
    const startY = e.clientY;
    const initialStart = tempStart;
    const initialEnd = tempEnd;
    const initialLevel = tempLevel;

    const parent = itemRef.current?.parentElement;
    const colWidth = parent?.offsetWidth / stagesCount || 100;
    const rowHeight = parent?.offsetHeight / (totalRows * 2) || 30;

    const onMouseMove = (moveEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      const stepX = Math.round(deltaX / colWidth);
      const stepY = Math.round(deltaY / rowHeight);

      const width = initialEnd - initialStart;
      let newStart = initialStart + stepX;
      let newEnd = initialEnd + stepX;

      if (newStart < 0) {
        newStart = 0;
        newEnd = width;
      }
      if (newEnd >= stagesCount) {
        newEnd = stagesCount - 1;
        newStart = newEnd - width;
      }

      setTempStart(newStart);
      setTempEnd(newEnd);
      setTempLevel(Math.max(1, Math.min(totalRows * 2, initialLevel + stepY)));
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      setIsMoving(false);

      if (tempStart !== activity.start_stage_index || tempLevel !== activity.specificity_level) {
        onUpdate(activity.id, {
          start_stage_index: tempStart,
          end_stage_index: tempEnd,
          specificity_level: tempLevel
        });
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return (
    <div
      ref={itemRef}
      onMouseDown={handleMoveDown}
      style={{
        gridColumn,
        gridRow,
        transform: (isResizing || isMoving) ? 'none' : `translate(${staggerX}px, ${staggerY}px)`,
        zIndex: (isResizing || isMoving) ? 100 : baseZ
      }}
      className={clsx(
        'group relative flex flex-col justify-start p-3 rounded-xl transition-all duration-75 select-none',
        'border border-[#1c1c19]/15 bg-white shadow-sm',
        (isResizing || isMoving)
          ? 'z-[100] shadow-xl scale-[1.03] cursor-grabbing ring-2 ring-[#0f4369]/30 opacity-95'
          : 'hover:z-[90] hover:shadow-md hover:border-[#0f4369]/40 cursor-grab'
      )}
    >
      {/* Color accent bar */}
      <div
        className="absolute top-0 left-0 right-0 h-1 rounded-t-xl"
        style={{ backgroundColor: activity.color_hex || '#0f4369' }}
      />

      {/* Resize Handle Left */}
      <div
        onMouseDown={(e) => handleResizeDown(e, 'left')}
        className="absolute left-0 top-1 bottom-0 w-3.5 cursor-col-resize flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-[#f6f3ee] rounded-bl-xl transition-all z-10"
      >
        <GripVertical size={12} className="text-[#72777f]" />
      </div>

      <div className="flex flex-col h-full pointer-events-none mt-0.5">
        <div className="flex justify-between items-center mb-1">
          <span className="font-mono text-[11px] font-medium text-[#0f4369] bg-[#0f4369]/8 px-1.5 py-0.5 rounded leading-none">
            {activity.id.split('-')[0]}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(activity.id);
            }}
            className="pointer-events-auto p-1 hover:bg-[#fee2e2] text-[#72777f] hover:text-[#dc2626] transition-all rounded-md"
            title="Eliminar"
          >
            <Trash2 size={11} />
          </button>
        </div>

        <h4 className="text-xs font-semibold leading-snug text-[#1c1c19] mb-1.5 line-clamp-2">
          {activity.name}
        </h4>

        <div className="mt-auto flex items-center justify-between gap-2 text-[11px] text-[#72777f]">
          <span className="bg-[#f6f3ee] px-1.5 py-0.5 rounded font-medium">
            Nivel {tempLevel}
          </span>
          <span className="text-[#0f4369] font-medium">
            {tempEnd - tempStart + 1} etapa{tempEnd - tempStart + 1 === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Resize Handle Right */}
      <div
        onMouseDown={(e) => handleResizeDown(e, 'right')}
        className="absolute right-0 top-1 bottom-0 w-3.5 cursor-col-resize flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-[#f6f3ee] rounded-br-xl transition-all z-10"
      >
        <GripVertical size={12} className="text-[#72777f]" />
      </div>

      {(isResizing || isMoving) && (
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-[#0f4369] text-white px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shadow-md">
          {isMoving ? 'Moviendo' : 'Ajustando duración'}
        </div>
      )}
    </div>
  );
}

export default LifecycleItem;
