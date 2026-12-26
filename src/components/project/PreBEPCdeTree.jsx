import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabaseClient';
import { buildTreeFromFlatNodes } from '../../utils/schemaUtils';
import { Folder, FileText, HardDrive, File } from 'lucide-react';

export default function PreBEPCdeTree({ plan }) {
  const [mergedData, setMergedData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTree = async () => {
      setLoading(true);
      try {
        let schemaTree = null;
        if (plan.schema_id) {
          const { data: nodes } = await supabase
            .from('esquema_nodes')
            .select('*')
            .eq('esquema_id', plan.schema_id);

          if (nodes && nodes.length > 0) {
            schemaTree = buildTreeFromFlatNodes(nodes);
          } else if (plan.schema?.map_data) {
            schemaTree = plan.schema.map_data;
          }
        }

        if (!schemaTree) {
          setMergedData(null);
          return;
        }

        const delta = plan.plan_data || {};
        const merge = (node) => ({
          ...node,
          ...(delta[node.id] || {}),
          children: node.children?.map(merge) || []
        });

        const fullTree = merge(schemaTree);

        const findNodeByName = (node, keyword) => {
          if (node.name && node.name.toUpperCase().includes(keyword.toUpperCase())) return node;
          if (node.children) {
            for (const child of node.children) {
              const found = findNodeByName(child, keyword);
              if (found) return found;
            }
          }
          return null;
        };

        const targetBranch = findNodeByName(fullTree, "SERVIDOR DE PROYECTO") || findNodeByName(fullTree, "CDE CLOUD");

        if (targetBranch) {
          setMergedData(targetBranch);
        } else {
          setMergedData(fullTree);
        }
      } catch (e) {
        console.error("Error loading CDE tree for plan", e);
      } finally {
        setLoading(false);
      }
    };
    loadTree();
  }, [plan]);

  if (loading) {
    return (
      <div className="p-5 bg-[#fcf9f4] border border-dashed border-[#1c1c19]/15 rounded-xl text-xs text-[#72777f] flex items-center gap-3">
        <div className="w-4 h-4 border border-[#0f4369] border-t-transparent rounded-full animate-spin"></div>
        Procesando estructura de carpetas...
      </div>
    );
  }

  if (!mergedData) {
    return (
      <div className="p-5 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-xl text-xs text-[#72777f]">
        Estructura vacía o sin esquema vinculado.
      </div>
    );
  }

  const renderTreeLines = (node, prefix = '', isLast = true) => {
    const isFolder = node.type?.toLowerCase() === 'folder' || (node.children && node.children.length > 0);

    let Icon = File;
    let iconColor = "text-[#72777f]";
    if (isFolder) {
      Icon = Folder;
      iconColor = "text-[#0f4369]";
    } else if (node.type?.includes('.md')) {
      Icon = FileText;
      iconColor = "text-sky-600";
    } else if (node.type?.includes('.rvt')) {
      Icon = HardDrive;
      iconColor = "text-orange-600";
    }

    const currentLinePrefix = isLast ? '└── ' : '├── ';
    const childPrefix = prefix + (isLast ? '    ' : '│   ');

    return (
      <div key={node.id || node.name || Math.random()} className="flex flex-col">
        <div className="flex items-center gap-2 hover:bg-[#fcf9f4] py-0.5 px-2 -ml-2 rounded-md transition-colors">
          <span className="text-[#72777f]/45 whitespace-pre font-mono leading-none select-none">{prefix}{currentLinePrefix}</span>
          <Icon size={14} className={iconColor} />
          <span className={`text-[11px] font-mono tracking-tight truncate max-w-[500px] ${isFolder ? 'font-semibold text-[#1c1c19]' : 'text-[#72777f]'}`}>
            {node.name}
          </span>
        </div>
        {node.children && node.children.length > 0 && (
          <div>
            {node.children.map((child, idx) =>
              renderTreeLines(child, childPrefix, idx === node.children.length - 1)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 mb-6 overflow-x-auto shadow-sm">
      <div className="flex items-center gap-2.5 mb-4 border-b border-[#1c1c19]/10 pb-3">
        <div className="w-7 h-7 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
          <Folder size={15} />
        </div>
        <span className="font-semibold text-xs text-[#1c1c19]">Raíz: {mergedData.name || 'CDE Structure'}</span>
      </div>
      <div className="font-mono text-[11px] text-[#1c1c19] py-1 pl-1">
        {mergedData.children?.map((child, idx) =>
          renderTreeLines(child, '', idx === mergedData.children.length - 1)
        )}
      </div>
      <div className="mt-4 pt-3 border-t border-[#1c1c19]/10 text-[11px] text-[#72777f] font-mono flex justify-between">
        <span>ARK Digital Twin Engine</span>
        <span>Static Directory Tree</span>
      </div>
    </div>
  );
}
