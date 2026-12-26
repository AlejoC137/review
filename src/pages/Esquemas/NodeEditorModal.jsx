import React, { useState } from 'react';
import { X, Save } from 'lucide-react';

export default function NodeEditorModal({ node, parent, onSave, onCancel }) {
  const [name, setName] = useState(node?.name || '');
  const [description, setDescription] = useState(node?.description || '');
  const [type, setType] = useState(node?.type || node?.blockType || 'text');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave?.({
      ...(node || {}),
      name: name.trim(),
      description: description.trim(),
      type,
      parentId: node ? node.parent_id : parent?.id || null
    });
  };

  return (
    <div className="fixed inset-0 z-[400] bg-[#1c1c19]/45 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-[#fcf9f4] border border-[#1c1c19]/12 shadow-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-[#1c1c19]/12 pb-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#1c1c19]">
            {node ? 'Editar Nodo' : `Nuevo Nodo en ${parent?.name || 'Raíz'}`}
          </h2>
          <button type="button" onClick={onCancel} className="p-1 hover:bg-[#e5e2dd]">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1">
              Título
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              className="w-full px-3 py-2 bg-white border border-[#1c1c19]/12 text-sm font-medium focus:outline-none focus:border-[#0f4369]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1">
              Tipo de nodo
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-[#1c1c19]/12 text-xs font-bold uppercase focus:outline-none focus:border-[#0f4369]"
            >
              <option value="text">Texto / Contenido</option>
              <option value="revit_action">Acción Revit</option>
              <option value="revit_schedule">Tabla / Schedule Revit</option>
              <option value="revit_context">Contexto Modelo Revit</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider mb-1">
              Descripción
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 bg-white border border-[#1c1c19]/12 text-sm focus:outline-none focus:border-[#0f4369]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-[#1c1c19]/12 text-xs font-semibold uppercase hover:bg-[#e5e2dd]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-[#0f4369] text-white border border-[#1c1c19]/12 text-xs font-semibold uppercase flex items-center gap-1.5 hover:bg-[#1c1c19]"
          >
            <Save size={14} />
            Guardar
          </button>
        </div>
      </form>
    </div>
  );
}
