import React, { useState, useEffect } from 'react';
import { Save, Edit2, Check, X } from 'lucide-react';
import { pluginDataService } from '../services/pluginDataService';

export default function MaterialSyncEditor({ selectedItem, onSaveSuccess }) {
  const [materials, setMaterials] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (selectedItem?.materials && Array.isArray(selectedItem.materials)) {
      setMaterials([...selectedItem.materials]);
    } else {
      setMaterials([]);
    }
  }, [selectedItem]);

  const handleEditClick = (mat) => {
    setEditingId(mat.id);
    setEditName(mat.name);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditName('');
  };

  const handleConfirmEdit = () => {
    setMaterials(prev => prev.map(m => m.id === editingId ? { ...m, name: editName } : m));
    setEditingId(null);
  };

  const handleSaveToDB = async () => {
    setIsSaving(true);
    try {
      await pluginDataService.updateMaterials(selectedItem.id, materials);
      if (onSaveSuccess) onSaveSuccess(materials);
      alert('Materiales actualizados en Supabase. Ahora puedes sincronizar desde Revit.');
    } catch (err) {
      alert('Error al guardar: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (!materials || materials.length === 0) {
    return <p className="text-[#72777f]">No se exportaron materiales en este registro.</p>;
  }

  return (
    <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm p-4 flex flex-col h-[400px]">
      <div className="flex justify-between items-center mb-4">
        <h4 className="font-semibold text-sm text-[#0f4369]">Materiales ({materials.length})</h4>
        <button
          onClick={handleSaveToDB}
          disabled={isSaving}
          className="flex items-center gap-2 px-3.5 py-2 bg-[#0f4369] hover:bg-[#082a43] text-white text-xs font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
        >
          <Save size={14} />
          {isSaving ? 'Guardando...' : 'Guardar Cambios en Nube'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto border border-[#1c1c19]/12 rounded-xl">
        <table className="w-full text-left font-mono text-[11px] border-collapse">
          <thead className="bg-[#f6f3ee] sticky top-0 border-b border-[#1c1c19]/12 text-[#1c1c19]">
            <tr>
              <th className="px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-wider">ID Material</th>
              <th className="px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-wider w-1/2">Nombre de Material</th>
              <th className="px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-wider">Categoría</th>
              <th className="px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-wider">Color RGB</th>
              <th className="px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1c1c19]/10">
            {materials.map((mat) => (
              <tr key={mat.id} className="hover:bg-[#fcf9f4] transition-colors">
                <td className="px-3 py-2.5 font-semibold text-[#0f4369]">{mat.id}</td>
                <td className="px-3 py-2.5">
                  {editingId === mat.id ? (
                    <input
                      autoFocus
                      type="text"
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleConfirmEdit()}
                      className="w-full px-2.5 py-1 border border-[#0f4369] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0f4369]/15"
                    />
                  ) : (
                    <span className="font-semibold text-[#1c1c19]">{mat.name}</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-[#72777f]">{mat.category || 'N/A'}</td>
                <td className="px-3 py-2.5">
                  {mat.color_rgb ? (
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-4 h-4 border border-[#1c1c19]/20 rounded-md"
                        style={{ backgroundColor: `rgb(${mat.color_rgb})` }}
                      ></div>
                      <span className="text-[10.5px] text-[#72777f]">{mat.color_rgb}</span>
                    </div>
                  ) : 'N/A'}
                </td>
                <td className="px-3 py-2.5 text-right">
                  {editingId === mat.id ? (
                    <div className="flex justify-end gap-1">
                      <button onClick={handleConfirmEdit} className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors">
                        <Check size={14} />
                      </button>
                      <button onClick={handleCancelEdit} className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => handleEditClick(mat)} className="p-1.5 text-[#0f4369] hover:bg-[#0f4369]/8 rounded-lg transition-colors">
                      <Edit2 size={14} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
