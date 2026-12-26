import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabaseClient';
import { Network, Link as LinkIcon, Calendar } from 'lucide-react';

export default function PreBEPEsquemaDetails({ plan }) {
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadNodes = async () => {
      setLoading(true);
      try {
        let fetchedNodes = [];
        if (plan.schema_id) {
          const { data } = await supabase
            .from('esquema_nodes')
            .select('*')
            .eq('esquema_id', plan.schema_id);
          if (data) {
            fetchedNodes = data;
          }
        }
        setNodes(fetchedNodes);
      } catch (e) {
        console.error("Error loading nodes for esquema", e);
      } finally {
        setLoading(false);
      }
    };
    loadNodes();
  }, [plan]);

  if (loading) {
    return (
      <div className="p-4 bg-[#fcf9f4] border border-dashed border-[#1c1c19]/20 rounded-xl text-[11px] text-[#72777f] font-mono flex items-center gap-2">
        <div className="w-3.5 h-3.5 border border-[#0f4369] border-t-transparent rounded-full animate-spin"></div>
        Cargando detalles del esquema...
      </div>
    );
  }

  const planData = plan.plan_data || {};

  // Combina la información del nodo con plan_data
  const combinedData = nodes.map(node => {
    const data = planData[node.id] || {};
    return {
      ...node,
      plan_details: data
    };
  });

  if (combinedData.length === 0) {
    return (
      <div className="p-4 bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-xl text-[11px] uppercase text-[#72777f] italic">
        Este esquema no tiene nodos o tareas configuradas.
      </div>
    );
  }

  return (
    <div className="mt-4">
      <div className="overflow-x-auto border border-[#1c1c19]/12 rounded-xl shadow-sm bg-white max-w-full">
        <table className="w-full text-[11px] border-collapse font-sans">
          <thead>
            <tr className="bg-[#f6f3ee] text-[#1c1c19] border-b border-[#1c1c19]/12">
              <th className="px-3 py-2.5 text-left font-mono text-[10.5px] font-semibold uppercase tracking-wider border-r border-[#1c1c19]/10">Nodo / Tarea</th>
              <th className="px-3 py-2.5 text-left font-mono text-[10.5px] font-semibold uppercase tracking-wider border-r border-[#1c1c19]/10">Tipo</th>
              <th className="px-3 py-2.5 text-left font-mono text-[10.5px] font-semibold uppercase tracking-wider border-r border-[#1c1c19]/10">Roles Asignados</th>
              <th className="px-3 py-2.5 text-left font-mono text-[10.5px] font-semibold uppercase tracking-wider border-r border-[#1c1c19]/10">Estado</th>
              <th className="px-3 py-2.5 text-left font-mono text-[10.5px] font-semibold uppercase tracking-wider">Enlaces / Fecha</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1c1c19]/10">
            {combinedData.map((node, idx) => {
              const details = node.plan_details;
              const roles = details.roles || [];
              const status = details.status || 'Pendiente';
              const isOptional = details.isOptional;

              return (
                <tr key={node.id || idx} className="hover:bg-[#fcf9f4] transition-colors">
                  <td className="px-3 py-2.5 border-r border-[#1c1c19]/10 align-top max-w-[220px]">
                    <div className="flex items-start gap-2">
                      <Network size={13} className="text-[#0f4369] mt-0.5 shrink-0" />
                      <div>
                        <span className="font-semibold text-[#1c1c19] uppercase break-words">{node.name || node.label || 'Nodo Sin Nombre'}</span>
                        {isOptional && <span className="ml-1.5 text-[10.5px] bg-[#f6f3ee] text-[#72777f] border border-[#1c1c19]/12 px-1.5 py-0.5 rounded-md">OPCIONAL</span>}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 border-r border-[#1c1c19]/10 align-top uppercase text-[#72777f] font-mono">
                    {node.type || 'Standard'}
                  </td>
                  <td className="px-3 py-2.5 border-r border-[#1c1c19]/10 align-top">
                    {roles.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {roles.map((r, i) => (
                          <span key={i} className="text-[10.5px] bg-[#0f4369]/8 text-[#0f4369] px-1.5 py-0.5 rounded-md font-semibold uppercase border border-[#0f4369]/20">
                            {r}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[10.5px] text-[#72777f]/70 italic">No asignado</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 border-r border-[#1c1c19]/10 align-top">
                    <span className={`text-[10.5px] font-semibold uppercase px-2 py-0.5 rounded-md inline-block ${status.toLowerCase() === 'completado' || status.toLowerCase() === 'done' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'}`}>
                      {status}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    <div className="flex flex-col gap-1.5">
                      {details.url && (
                        <a href={details.url} target="_blank" rel="noopener noreferrer" className="text-[10.5px] text-[#0f4369] hover:underline flex items-center gap-1 break-all">
                          <LinkIcon size={11} /> Enlace adjunto
                        </a>
                      )}
                      {(details.startDate || details.endDate) && (
                        <div className="text-[10.5px] text-[#72777f] flex items-center gap-1 font-mono">
                          <Calendar size={11} /> {details.startDate || '-'} al {details.endDate || '-'}
                        </div>
                      )}
                      {!details.url && !details.startDate && !details.endDate && (
                        <span className="text-[10.5px] text-[#72777f]/70 italic">-</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
