import React, { useEffect } from 'react';
import { Edit, Plus, Trash2, Copy, FileJson } from 'lucide-react';

export default function ContextMenu({
  x,
  y,
  node,
  onClose,
  onEdit,
  onAddChild,
  onDelete,
  onDuplicate,
  onOpenJson
}) {
  useEffect(() => {
    const handleClick = () => onClose?.();
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('click', handleClick);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('click', handleClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  if (!node) return null;

  const items = [
    { label: 'Editar nodo', icon: Edit, onClick: onEdit },
    { label: 'Agregar hijo', icon: Plus, onClick: onAddChild },
    { label: 'Duplicar rama', icon: Copy, onClick: onDuplicate },
    { label: 'Operaciones JSON / IA', icon: FileJson, onClick: onOpenJson },
    { label: 'Eliminar nodo', icon: Trash2, onClick: onDelete, danger: true }
  ];

  return (
    <div
      style={{ top: y, left: x }}
      onClick={(e) => e.stopPropagation()}
      className="fixed z-[450] min-w-[200px] bg-[#fcf9f4] border-2 border-[#1c1c19] shadow-[6px_6px_0_0_rgba(28,28,25,1)] py-1"
    >
      <div className="px-3 py-1.5 border-b border-[#1c1c19]/20 text-[10px] font-black uppercase truncate text-[#0f4369]">
        {node.name}
      </div>
      {items.map(({ label, icon: Icon, onClick, danger }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          className={`w-full px-3 py-2 text-left text-xs font-bold flex items-center gap-2 transition-colors ${
            danger
              ? 'text-red-700 hover:bg-red-100'
              : 'text-[#1c1c19] hover:bg-[#e5e2dd]'
          }`}
        >
          <Icon size={13} />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
