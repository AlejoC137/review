import React from 'react';
import { X } from 'lucide-react';

export default function UniversalPreviewModal({ node, onClose }) {
  if (!node) return null;

  return (
    <div className="fixed inset-0 z-[450] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-[#fcf9f4] border-2 border-[#1c1c19] shadow-[8px_8px_0_0_rgba(28,28,25,1)] p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 border-b-2 border-[#1c1c19] pb-3">
          <div>
            <span className="inline-block px-2 py-0.5 text-[10px] font-black uppercase bg-[#0f4369] text-white mb-1">
              {node.type || 'text'}
            </span>
            <h2 className="text-lg font-black uppercase text-[#1c1c19]">{node.name}</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-[#e5e2dd]">
            <X size={18} />
          </button>
        </div>

        {node.description && (
          <p className="text-sm text-[#1c1c19]/80 whitespace-pre-wrap">{node.description}</p>
        )}

        {Array.isArray(node.blocks) && node.blocks.length > 0 && (
          <div className="space-y-2">
            {node.blocks.map((block, idx) => (
              <div key={block.id || idx} className="p-3 bg-white border border-[#1c1c19]/20 text-xs whitespace-pre-wrap">
                {typeof block.content === 'string' ? block.content : JSON.stringify(block, null, 2)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
