import React, { useState } from 'react';
import { X, Wand2 } from 'lucide-react';

export default function BimPlannerModal({ isOpen, onClose, onGenerateSchema }) {
  const [title, setTitle] = useState('Plan de Automatización BIM - Revit');
  const [itemsText, setItemsText] = useState(
    'Familias Paramétricas\nTablas de Cuantificación\nValidación QA/QC\nPlanos y Láminas'
  );

  if (!isOpen) return null;

  const handleGenerate = (e) => {
    e.preventDefault();
    const lines = itemsText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const stamp = Date.now().toString(36);
    const tree = {
      id: `root_${stamp}`,
      name: title.trim() || 'Esquema BIM',
      description: 'Generado con Planificador BIM (Powered by Mark Down Hub)',
      type: 'text',
      isRoot: true,
      children: lines.map((line, idx) => ({
        id: `node_${stamp}_${idx}`,
        name: line,
        description: '',
        type: 'revit_action',
        children: []
      }))
    };
    onGenerateSchema?.(tree);
  };

  return (
    <div className="fixed inset-0 z-[450] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleGenerate}
        className="w-full max-w-lg bg-[#fcf9f4] border-2 border-[#1c1c19] shadow-[8px_8px_0_0_rgba(28,28,25,1)] p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b-2 border-[#1c1c19] pb-3">
          <div className="flex items-center gap-2">
            <Wand2 size={16} className="text-[#0f4369]" />
            <h2 className="text-sm font-black uppercase tracking-wider text-[#1c1c19]">
              Planificador BIM
            </h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 hover:bg-[#e5e2dd]">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider mb-1">
              Nombre del esquema
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 bg-white border-2 border-[#1c1c19] text-sm font-medium focus:outline-none focus:border-[#0f4369]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider mb-1">
              Ramas principales (una por línea)
            </label>
            <textarea
              value={itemsText}
              onChange={(e) => setItemsText(e.target.value)}
              rows={6}
              className="w-full px-3 py-2 bg-white border-2 border-[#1c1c19] text-sm focus:outline-none focus:border-[#0f4369]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border-2 border-[#1c1c19] text-xs font-black uppercase hover:bg-[#e5e2dd]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-[#0f4369] text-white border-2 border-[#1c1c19] text-xs font-black uppercase flex items-center gap-1.5 hover:bg-[#1c1c19]"
          >
            <Wand2 size={14} />
            Generar Esquema
          </button>
        </div>
      </form>
    </div>
  );
}
