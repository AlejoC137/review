import React, { useState } from 'react';
import { Folder, File, FileText, ChevronRight, ChevronDown, ExternalLink, HardDrive } from 'lucide-react';
import { PROMPTS } from '../../config/aiPrompts';

const FolderNode = ({ node, level = 0, currentPath = [], isStatic = false }) => {
  const [isOpen, setIsOpen] = useState(isStatic ? true : level < 2);
  const [isCopied, setIsCopied] = useState(false);
  const newPath = [...currentPath, node.name];
  const children = node.children || [];
  const isFolder = node.type?.toLowerCase() === 'folder' || children.length > 0;

  const handleCopyPrompt = (e) => {
    e.stopPropagation();
    const promptPath = newPath.join(' > ');
    const cleanNode = { ...node };
    delete cleanNode.children;

    const fullPrompt = PROMPTS.bimFolderExplorer(node.name, promptPath, cleanNode);

    navigator.clipboard.writeText(fullPrompt);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const getIcon = () => {
    if (isFolder) return isOpen ? <ChevronDown size={14} className="text-[#72777f]" /> : <ChevronRight size={14} className="text-[#72777f]" />;
    if (node.type?.includes('.md')) return <FileText size={14} className="text-[#0f4369]" />;
    if (node.type?.includes('.rvt')) return <HardDrive size={14} className="text-amber-600" />;
    return <File size={14} className="text-[#72777f]/60" />;
  };

  return (
    <div>
      <div
        className="flex items-center gap-2.5 py-2 px-3 hover:bg-[#f6f3ee] cursor-pointer rounded-lg transition-colors group"
        onClick={() => !isStatic && setIsOpen(!isOpen)}
        style={{ paddingLeft: `${level * 20 + 8}px` }}
      >
        <span>{getIcon()}</span>
        <div className="flex items-center gap-2 overflow-hidden">
          {isFolder && (
            <Folder size={16} className={`${isOpen ? 'text-[#0f4369]' : 'text-[#72777f]'} shrink-0`} />
          )}
          <span className={`text-xs truncate ${isFolder ? 'font-semibold text-[#1c1c19]' : 'text-[#72777f]'}`}>
            {node.name}
          </span>
        </div>

        {/* AI COMMAND BUTTON */}
        {!isStatic && (
          <button
            onClick={handleCopyPrompt}
            className={`ml-2 px-2 py-0.5 rounded-md text-[10.5px] font-semibold transition-all border shrink-0 ${
              isCopied
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
            }`}
            title="Copiar AI Command"
          >
            {isCopied ? 'Copiado' : 'AI Command'}
          </button>
        )}

        {node.url && (
          <a
            href={node.url}
            target="_blank"
            rel="noreferrer"
            className="ml-auto opacity-0 group-hover:opacity-100 p-1.5 text-[#72777f] hover:bg-[#0f4369] hover:text-white rounded-md transition-all"
          >
            <ExternalLink size={12} />
          </a>
        )}
      </div>

      {isOpen && children.length > 0 && (
        <div className="border-l border-[#1c1c19]/10 ml-5 my-0.5">
          {children.map((child, idx) => (
            <FolderNode key={child.id || idx} node={child} level={level + 1} currentPath={newPath} isStatic={isStatic} />
          ))}
        </div>
      )}
    </div>
  );
};

export default function BimFolderExplorer({ mapData, title, isStatic = false }) {
  if (!mapData) return (
    <div className="p-16 text-center bg-white border border-dashed border-[#1c1c19]/15 rounded-xl">
      <div className="flex flex-col items-center gap-3 text-[#72777f]">
        <HardDrive size={36} className="opacity-40" />
        <span className="text-xs font-medium">Estructura vacía</span>
      </div>
    </div>
  );

  return (
    <div className="bg-white border border-[#1c1c19]/12 rounded-xl h-full flex flex-col shadow-sm overflow-hidden">
      <div className="bg-[#0f4369] px-5 py-3.5 flex justify-between items-center">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
          <h3 className="text-white font-bold text-sm tracking-tight">{title || 'Estructura CDE'}</h3>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-mono text-white/75 hidden md:block">ISO 19650 Sync: Activo</span>
          <div className="px-2.5 py-0.5 rounded-md bg-white/15 text-white text-[11px] font-medium">
            Estructura visual
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-5 custom-scrollbar bg-[#fcf9f4]/50">
        <FolderNode node={mapData} isStatic={isStatic} />
      </div>
      <div className="px-5 py-2.5 border-t border-[#1c1c19]/10 bg-[#f6f3ee] text-[11px] text-[#72777f] flex justify-between items-center">
        <span>ARK Digital Twin Engine</span>
        <span className="font-mono">Sincronización de nodos</span>
      </div>
    </div>
  );
}
