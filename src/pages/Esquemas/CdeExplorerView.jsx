import React from 'react';
import { Folder, FileText, Plus, Edit, Eye } from 'lucide-react';

function TreeRow({ node, depth = 0, onPreviewNode, onEditNode, onAddChild }) {
  if (!node) return null;
  const hasChildren = Array.isArray(node.children) && node.children.length > 0;

  return (
    <div>
      <div
        style={{ paddingLeft: `${depth * 20 + 12}px` }}
        className="flex items-center justify-between gap-2 py-2 pr-3 border-b border-[#1c1c19]/10 hover:bg-[#e5e2dd]/50"
      >
        <div className="flex items-center gap-2 min-w-0">
          {hasChildren ? (
            <Folder size={15} className="text-[#0f4369] shrink-0" />
          ) : (
            <FileText size={15} className="text-[#1c1c19]/60 shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-xs font-black text-[#1c1c19] truncate">{node.name}</div>
            {node.description && (
              <div className="text-[11px] text-[#1c1c19]/60 truncate">{node.description}</div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onPreviewNode?.(node)}
            className="p-1 hover:bg-white border border-transparent hover:border-[#1c1c19]"
            title="Vista previa"
          >
            <Eye size={13} />
          </button>
          <button
            type="button"
            onClick={() => onEditNode?.(node)}
            className="p-1 hover:bg-white border border-transparent hover:border-[#1c1c19]"
            title="Editar"
          >
            <Edit size={13} />
          </button>
          <button
            type="button"
            onClick={() => onAddChild?.(node)}
            className="p-1 hover:bg-white border border-transparent hover:border-[#1c1c19]"
            title="Agregar hijo"
          >
            <Plus size={13} />
          </button>
        </div>
      </div>
      {hasChildren &&
        node.children.map((ch) => (
          <TreeRow
            key={ch.id}
            node={ch}
            depth={depth + 1}
            onPreviewNode={onPreviewNode}
            onEditNode={onEditNode}
            onAddChild={onAddChild}
          />
        ))}
    </div>
  );
}

export default function CdeExplorerView({ mapData, onPreviewNode, onEditNode, onAddChild }) {
  return (
    <div className="max-w-5xl mx-auto bg-[#fcf9f4] border-2 border-[#1c1c19] shadow-[6px_6px_0_0_rgba(28,28,25,1)] overflow-hidden">
      <div className="px-4 py-3 bg-[#0f4369] text-white border-b-2 border-[#1c1c19] flex items-center justify-between">
        <span className="text-xs font-black uppercase tracking-wider">Explorador CDE — {mapData?.name || 'Esquema'}</span>
      </div>
      <div className="bg-white">
        {mapData ? (
          <TreeRow
            node={mapData}
            onPreviewNode={onPreviewNode}
            onEditNode={onEditNode}
            onAddChild={onAddChild}
          />
        ) : (
          <div className="p-6 text-center text-xs text-[#1c1c19]/60">No hay datos de esquema para explorar.</div>
        )}
      </div>
    </div>
  );
}
