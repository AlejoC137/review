import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';

export default function NewSchemaModal({ onSave, onCancel }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave?.(name.trim(), description.trim());
  };

  return (
    <div className="fixed inset-0 z-[400] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#fcf9f4] border-2 border-[#1c1c19] shadow-[8px_8px_0_0_rgba(28,28,25,1)] p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b-2 border-[#1c1c19] pb-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-[#1c1c19]">
            Nuevo Esquema
          </h2>
          <button type="button" onClick={onCancel} className="p-1 hover:bg-[#e5e2dd]">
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
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Esquema Revit BIM - Familias"
              autoFocus
              required
              className="w-full px-3 py-2 bg-white border-2 border-[#1c1c19] text-sm font-medium focus:outline-none focus:border-[#0f4369]"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider mb-1">
              Descripción
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Descripción breve del propósito del esquema"
              className="w-full px-3 py-2 bg-white border-2 border-[#1c1c19] text-sm focus:outline-none focus:border-[#0f4369]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border-2 border-[#1c1c19] text-xs font-black uppercase hover:bg-[#e5e2dd]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-[#0f4369] text-white border-2 border-[#1c1c19] text-xs font-black uppercase flex items-center gap-1.5 hover:bg-[#1c1c19]"
          >
            <Plus size={14} />
            Crear
          </button>
        </div>
      </form>
    </div>
  );
}
