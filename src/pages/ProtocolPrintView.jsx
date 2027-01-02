import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import ContentBlockEditor from '../components/modules/ContentBlockEditor';
import { deserializeBlocks } from '../utils/blockSerializer';
import { Layers, Book, Download, FileText, CheckCircle2 } from 'lucide-react';

export default function ProtocolPrintView() {
  const { protocolId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const { data: protocolData, error: protocolError } = await supabase
          .from('resources')
          .select('*')
          .eq('id', protocolId)
          .single();

        if (protocolError) throw protocolError;

        const { data: childrenData, error: childrenError } = await supabase
          .from('resources')
          .select('*')
          .eq('image_url', protocolId);

        if (childrenError) throw childrenError;

        const fetchBlocks = async (resource) => {
          const { data: blocks } = await supabase
            .from('resource_content_blocks')
            .select('*')
            .eq('resource_id', resource.id)
            .order('sort_order', { ascending: true });

          if (blocks && blocks.length > 0) return deserializeBlocks(blocks);
          if (resource.manual) return [{ type: 'text', content: resource.manual, id: `migrated-${resource.id}` }];
          return [];
        };

        const protocolBlocks = await fetchBlocks(protocolData);

        const childrenWithBlocks = await Promise.all(childrenData.map(async (child) => {
          const blocks = await fetchBlocks(child);
          return { ...child, blocks };
        }));

        const manuals = childrenWithBlocks.filter(c => c.category === 'Manual');
        const templates = childrenWithBlocks.filter(c => c.category === 'Plantilla');

        setData({
          protocol: { ...protocolData, blocks: protocolBlocks },
          manuals,
          templates
        });

        setTimeout(() => {
          window.print();
        }, 2000);
      } catch (err) {
        console.error("Error loading for print:", err);
      } finally {
        setLoading(false);
      }
    }

    if (protocolId) {
      loadData();
    }
  }, [protocolId]);

  if (loading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#fcf9f4]">
        <div className="w-12 h-12 border border-[#0f4369]/30 border-t-[#0f4369] rounded-full animate-spin mb-4"></div>
        <div className="text-sm font-semibold text-[#1c1c19]">Generando documento...</div>
      </div>
    );
  }

  if (!data) {
    return <div className="p-8 text-center text-sm font-semibold text-red-600">Error al cargar el protocolo.</div>;
  }

  return (
    <div className="bg-white text-[#1c1c19] min-h-screen font-sans print:bg-white print:p-0">
      <style>{`
        @media print {
          @page { size: letter; margin: 15mm; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background-color: white !important; }
          .page-break { page-break-before: always; break-before: page; display: block; height: 0px; overflow: hidden; }
          .avoid-break { page-break-inside: avoid; break-inside: avoid; }
          .cover-page {
             height: 240mm !important;
             page-break-after: always !important;
             break-after: page !important;
             margin-bottom: 0 !important;
             display: flex;
             flex-direction: column;
          }
        }
      `}</style>

      {/* PORTADA (COVER PAGE) */}
      <div className="p-12 min-h-screen flex flex-col border border-[#1c1c19]/15 rounded-2xl m-4 print:m-0 print:rounded-none print:border-[#1c1c19]/25 box-border relative overflow-hidden cover-page bg-[#fcf9f4]">
        <div className="absolute top-0 right-0 w-56 h-56 border-b border-l border-[#0f4369]/15 rounded-bl-3xl"></div>
        <div className="absolute bottom-0 left-0 w-56 h-56 border-t border-r border-[#0f4369]/15 rounded-tr-3xl"></div>

        <div className="flex-1 flex flex-col justify-center items-center text-center relative z-10">
          <div className="mb-10">
            <div className="w-20 h-20 bg-[#0f4369] text-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-md">
              <Layers size={40} />
            </div>
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-[#0f4369] border-b border-[#0f4369]/25 pb-2 inline-block">
              Protocolo Oficial de Proyecto
            </div>
          </div>

          <h1 className="text-4xl lg:text-6xl font-bold leading-tight tracking-tight mb-8 text-[#1c1c19] max-w-4xl">
            {data.protocol.title}
          </h1>

          {data.protocol.description && (
            <div className="bg-white border border-[#1c1c19]/12 border-l-4 border-l-[#0f4369] rounded-xl p-6 max-w-2xl text-left shadow-sm">
              <p className="text-base text-[#1c1c19]/85 leading-relaxed">{data.protocol.description}</p>
            </div>
          )}
        </div>

        <div className="mt-auto grid grid-cols-2 gap-8 border-t border-[#1c1c19]/12 pt-6 w-full z-10">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#72777f] mb-1">
              Fecha de generación
            </div>
            <div className="text-sm font-semibold text-[#1c1c19]">
              {new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#72777f] mb-1">
              Estado del documento
            </div>
            <div className="text-sm font-semibold flex items-center justify-end gap-1.5 text-emerald-700">
              <CheckCircle2 size={16} className="text-emerald-600" /> Aprobado
            </div>
          </div>
        </div>
      </div>

      <div className="page-break"></div>

      {/* ÍNDICE (TABLE OF CONTENTS) */}
      <div className="max-w-4xl mx-auto p-12 print:p-0 mt-12 print:mt-0 mb-24 print:mb-8">
        <h2 className="text-2xl font-bold tracking-tight border-b border-[#0f4369] pb-3 mb-8 text-[#1c1c19]">
          Índice del Documento
        </h2>

        <div className="space-y-5 text-base font-semibold">
          <div className="flex justify-between items-end border-b border-dotted border-[#1c1c19]/25 pb-2">
            <span>1. Protocolo Maestro: {data.protocol.title}</span>
          </div>

          {data.manuals.length > 0 && (
            <div className="pl-6 space-y-3 pt-2">
              <div className="text-xs text-[#72777f] uppercase tracking-wider font-semibold mb-2">
                Manuales Secundarios
              </div>
              {data.manuals.map((m, idx) => (
                <div key={m.id} className="flex justify-between items-end border-b border-dotted border-[#1c1c19]/15 pb-2 text-sm font-medium">
                  <span>2.{idx + 1} {m.title}</span>
                </div>
              ))}
            </div>
          )}

          {data.templates.length > 0 && (
            <div className="pl-6 space-y-3 pt-2">
              <div className="text-xs text-[#72777f] uppercase tracking-wider font-semibold mb-2">
                Plantillas y Anexos
              </div>
              {data.templates.map((t, idx) => (
                <div key={t.id} className="flex justify-between items-end border-b border-dotted border-[#1c1c19]/15 pb-2 text-sm font-medium">
                  <span>3.{idx + 1} {t.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="page-break"></div>

      <div className="max-w-4xl mx-auto p-12 print:p-0">
        {/* PROTOCOL CONTENT */}
        <div className="mb-16">
          <div className="flex items-center gap-3.5 border-b border-[#0f4369]/25 pb-4 mb-8">
            <div className="w-10 h-10 bg-[#0f4369] text-white rounded-xl flex items-center justify-center font-bold text-lg shadow-sm">
              1
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#1c1c19]">Protocolo Maestro</h2>
          </div>

          <div className="prose prose-lg max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-a:text-[#0f4369]">
            {data.protocol.blocks.length > 0 ? (
              <ContentBlockEditor blocks={data.protocol.blocks} isEditing={false} onChange={() => {}} onUploadImage={() => {}} projectId={data.protocol.project_id || ''} />
            ) : (
              <p className="text-sm text-[#72777f] border-l border-[#1c1c19]/20 pl-4">
                No hay contenido redactado para el protocolo principal.
              </p>
            )}
          </div>
        </div>

        {/* MANUALS */}
        {data.manuals.length > 0 && (
          <div className="mt-16">
            <div className="page-break"></div>
            <div className="flex items-center gap-3.5 border-b border-[#0f4369]/25 pb-4 mb-10">
              <div className="w-10 h-10 bg-[#1c1c19] text-white rounded-xl flex items-center justify-center font-bold text-lg shadow-sm">
                2
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-[#1c1c19]">Manuales Secundarios</h2>
            </div>

            <div className="space-y-12">
              {data.manuals.map((manual, idx) => (
                <div key={manual.id} className="avoid-break mb-10">
                  <div className="bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-xl p-6 mb-6 shadow-sm">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Book size={16} className="text-[#0f4369]" />
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#72777f]">
                        Manual 2.{idx + 1}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-[#1c1c19]">{manual.title}</h3>
                    {manual.description && <p className="mt-2 text-sm text-[#72777f]">{manual.description}</p>}
                  </div>

                  <div className="pl-3 prose max-w-none prose-headings:font-bold prose-a:text-[#0f4369]">
                    {manual.blocks.length > 0 ? (
                      <ContentBlockEditor blocks={manual.blocks} isEditing={false} onChange={() => {}} onUploadImage={() => {}} projectId={manual.project_id || data.protocol.project_id || ''} />
                    ) : (
                      <p className="text-sm text-[#72777f] border-l border-[#1c1c19]/20 pl-4">
                        No hay contenido redactado para este manual.
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TEMPLATES */}
        {data.templates.length > 0 && (
          <div className="mt-16 page-break">
            <div className="flex items-center gap-3.5 border-b border-[#0f4369]/25 pb-4 mb-10">
              <div className="w-10 h-10 bg-white text-[#0f4369] border border-[#0f4369]/30 rounded-xl flex items-center justify-center font-bold text-lg shadow-sm">
                3
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-[#1c1c19]">Plantillas y Anexos</h2>
            </div>

            <div className="grid grid-cols-1 gap-6">
              {data.templates.map((template, idx) => (
                <div key={template.id} className="avoid-break border border-[#1c1c19]/12 rounded-xl bg-white p-6 relative overflow-hidden shadow-sm">
                  <span className="absolute top-4 right-4 bg-[#f6f3ee] border border-[#1c1c19]/12 text-[#72777f] text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
                    Anexo
                  </span>

                  <div className="flex items-start gap-4 mb-5 pr-16">
                    <div className="w-11 h-11 rounded-xl bg-[#0f4369] flex items-center justify-center flex-none shadow-sm">
                      <FileText size={20} className="text-white" />
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#72777f] mb-1">
                        Plantilla 3.{idx + 1}
                      </div>
                      <h4 className="text-lg font-bold leading-snug text-[#1c1c19]">{template.title}</h4>
                      {template.description && <p className="text-sm mt-1.5 text-[#72777f]">{template.description}</p>}
                    </div>
                  </div>

                  {template.url && (
                    <div className="bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-lg p-3.5 flex items-center justify-between gap-3 mb-5">
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <Download size={15} className="text-[#0f4369] flex-none" />
                        <span className="text-xs font-mono text-[#1c1c19] truncate">{template.url}</span>
                      </div>
                      <a
                        href={template.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold bg-[#0f4369] text-white px-3 py-1.5 rounded-md flex-none hover:bg-[#0c3654] print:hidden transition-colors"
                      >
                        Abrir enlace
                      </a>
                    </div>
                  )}

                  <div className="mt-5 border-t border-[#1c1c19]/10 pt-5">
                    {template.blocks.length > 0 ? (
                      <div className="prose max-w-none text-sm">
                        <ContentBlockEditor blocks={template.blocks} isEditing={false} onChange={() => {}} onUploadImage={() => {}} projectId={template.project_id || data.protocol.project_id || ''} />
                      </div>
                    ) : (
                      <p className="text-xs text-[#72777f] text-center">Sin detalles adicionales.</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
