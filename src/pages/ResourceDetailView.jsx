import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useResources } from '../hooks/useResources';
import { useAuth } from '../context/AuthContext';
import { useMediaServer } from '../context/MediaServerContext';
import {
  ArrowLeft, ExternalLink, Box, Database, Eye,
  BookOpen, FileText, Download, Printer, Edit3,
  ChevronDown, Clock, Info, Compass, HelpCircle,
  ChevronLeft, ChevronRight, Lock
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import ContentBlockEditor from '../components/modules/ContentBlockEditor';

// --- SUB-COMPONENT: INLINE SUB-DOCUMENT VIEWER ---
function InlineSubdocViewer({ resource }) {
  const { fetchResourceBlocks } = useResources();
  const { isDemo } = useAuth();
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      setLoading(true);
      const data = await fetchResourceBlocks(resource.id);
      if (isMounted) {
        let activeBlocks = [];
        if (data && data.length > 0) {
          activeBlocks = data;
        } else if (resource.manual) {
          activeBlocks = [{ type: 'text', content: resource.manual, id: 'migrated-manual' }];
        }

        if (isDemo && activeBlocks.length > 0) {
          const textBlock = activeBlocks.find(b => b.type === 'text');
          if (textBlock && textBlock.content) {
            textBlock.content = textBlock.content.substring(0, 250) + '...\n\n> [!CAUTION]\n> Contenido truncado por restricciones del Modo Demo.';
            activeBlocks = [textBlock];
          } else {
            activeBlocks = activeBlocks.slice(0, 1);
          }
        }

        setBlocks(activeBlocks);
        setLoading(false);
      }
    }
    load();
    return () => { isMounted = false; };
  }, [resource, fetchResourceBlocks, isDemo]);

  if (loading) {
    return (
      <div className="p-8 text-center bg-[#fcf9f4] border-t border-[#1c1c19]/10 flex items-center justify-center gap-3">
        <div className="animate-spin rounded-full h-4 w-4 border border-[#0f4369] border-t-transparent"></div>
        <span className="text-xs font-medium text-[#72777f]">Cargando documento...</span>
      </div>
    );
  }

  if (blocks.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-[#72777f] bg-[#fcf9f4] border-t border-[#1c1c19]/10">
        Este documento no contiene información estructurada aún.
      </div>
    );
  }

  return (
    <div className="bg-[#fcf9f4] px-6 py-6 border-t border-[#1c1c19]/10 animate-in fade-in duration-300 relative">
      <ContentBlockEditor
        blocks={blocks}
        onChange={() => {}}
        onUploadImage={() => {}}
        isEditing={false}
        fontSize={14}
        projectId={resource?.project_id || ''}
      />
      {isDemo && (
        <div className="mt-8 relative">
          <div className="absolute bottom-full left-0 w-full h-24 bg-gradient-to-t from-[#fcf9f4] to-transparent pointer-events-none"></div>
          <div className="bg-[#1c1c19] text-white p-6 rounded-xl border border-[#0f4369]/40 text-center shadow-md">
            <Lock className="w-7 h-7 text-sky-400 mx-auto mb-3" />
            <h4 className="font-semibold text-sm mb-1.5">Modo Demo activo</h4>
            <p className="text-xs text-white/75 mb-4 max-w-sm mx-auto leading-relaxed">
              Adquiere una licencia de plataforma para desbloquear el 100% del contenido técnico, manuales y plantillas.
            </p>
            <a
              href="mailto:contacto@arca.com"
              className="inline-block bg-[#0f4369] text-white font-medium px-5 py-2 rounded-lg text-xs hover:bg-white hover:text-[#1c1c19] transition-colors"
            >
              Solicitar acceso total
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

// Helper: Estimate reading time
function estimateReadingTime(blocks, manualText) {
  let wordCount = 0;
  if (blocks && blocks.length > 0) {
    blocks.forEach(b => {
      if (b.type === 'text' && b.content) {
        wordCount += b.content.split(/\s+/).length;
      }
    });
  } else if (manualText) {
    wordCount = manualText.split(/\s+/).length;
  }

  const minutes = Math.ceil(wordCount / 200);
  return minutes > 0 ? `${minutes} min` : 'Lectura rápida';
}

export default function ResourceDetailView() {
  const { resourceId } = useParams();
  const navigate = useNavigate();
  const {
    fetchResourceById,
    fetchResourceBlocks
  } = useResources();
  const { isAdmin, isBimManager, isDemo } = useAuth();
  const { resolveMediaUrl } = useMediaServer();
  const isUnlocked = isAdmin || isBimManager;

  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [blocks, setBlocks] = useState([]);
  const [associatedEsquemas, setAssociatedEsquemas] = useState([]);
  const [showSidebar, setShowSidebar] = useState(true);

  const [subdocs, setSubdocs] = useState({ manuals: [], templates: [], requirements: [] });
  const [parentProtocol, setParentProtocol] = useState(null);
  const [siblingDocs, setSiblingDocs] = useState([]);
  const [expandedSubdocId, setExpandedSubdocId] = useState(null);
  const [tocHeadings, setTocHeadings] = useState([]);

  useEffect(() => {
    async function loadResource() {
      setLoading(true);
      const data = await fetchResourceById(resourceId);
      if (data) {
        if (!isAdmin && data.published === false) {
          navigate('/resources');
          return;
        }
        setResource(data);

        const blockData = await fetchResourceBlocks(resourceId);
        let activeBlocks = [];
        if (blockData && blockData.length > 0) {
          activeBlocks = blockData;
        } else if (data.manual) {
          activeBlocks = [{ type: 'text', content: data.manual, id: 'migrated-manual' }];
        }

        if (isDemo && activeBlocks.length > 0) {
          const textBlock = activeBlocks.find(b => b.type === 'text');
          if (textBlock && textBlock.content) {
            textBlock.content = textBlock.content.substring(0, 350) + '...\n\n> [!CAUTION]\n> Contenido ofuscado. Licencia requerida para continuar la lectura.';
            activeBlocks = [textBlock];
          } else {
            activeBlocks = activeBlocks.slice(0, 1);
          }
        }

        setBlocks(activeBlocks);
        fetchAssociatedEsquemas(data.id);

        if (data.category === 'Protocolo') {
          setParentProtocol(null);
          setSiblingDocs([]);

          const { data: children, error: childErr } = await supabase
            .from('resources')
            .select('*')
            .eq('image_url', data.id)
            .order('sort_order', { ascending: true })
            .order('title', { ascending: true });

          if (!childErr && children) {
            setSubdocs({
              manuals: children.filter(c => c.category === 'Manual'),
              templates: children.filter(c => c.category === 'Plantilla'),
              requirements: children.filter(c => c.category === 'Requisito' || c.category === 'requisito'),
            });
          }
        } else if (['Manual', 'Plantilla', 'Requisito', 'manual', 'plantilla', 'requisito'].includes(data.category?.toLowerCase()) && data.image_url) {
          setSubdocs({ manuals: [], templates: [], requirements: [] });

          const { data: parentData, error: parentErr } = await supabase
            .from('resources')
            .select('*')
            .eq('id', data.image_url)
            .single();

          if (!parentErr && parentData) {
            setParentProtocol(parentData);
          }

          const { data: siblings, error: sibErr } = await supabase
            .from('resources')
            .select('*')
            .eq('image_url', data.image_url)
            .order('sort_order', { ascending: true })
            .order('title', { ascending: true });

          if (!sibErr && siblings) {
            setSiblingDocs(siblings.filter(s => s.id !== data.id));
          }
        } else {
          setSubdocs({ manuals: [], templates: [], requirements: [] });
          setParentProtocol(null);
          setSiblingDocs([]);
        }
      } else {
        navigate('/');
      }
      setLoading(false);
    }
    loadResource();
  }, [resourceId, fetchResourceById, fetchResourceBlocks, navigate, isAdmin]);

  useEffect(() => {
    if (blocks && blocks.length > 0) {
      const headings = [];
      blocks.forEach((block) => {
        if (block.type === 'text' && block.content) {
          const lines = block.content.split('\n');
          lines.forEach(line => {
            const match = line.match(/^(#{2,4})\s+(.+)$/);
            if (match) {
              const level = match[1].length;
              const text = match[2].replace(/[_*`#]/g, '').trim();
              const id = text
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
              headings.push({ level, text, id });
            }
          });
        }
      });
      setTocHeadings(headings);
    } else {
      setTocHeadings([]);
    }
  }, [blocks]);

  const fetchAssociatedEsquemas = async (resId) => {
    const { data: assocData } = await supabase
      .from('esquema_nodes_resources')
      .select('node_id, esquema_id, esquemas ( id, name )')
      .eq('resource_id', resId);

    if (assocData && assocData.length > 0) {
      const nodeIds = assocData.map(link => link.node_id);
      const { data: nodesData } = await supabase
        .from('esquema_nodes')
        .select('id, name')
        .in('id', nodeIds);

      const nodeNameMap = {};
      if (nodesData) {
        nodesData.forEach(n => {
          nodeNameMap[n.id] = n.name;
        });
      }

      const formatted = assocData.map(link => {
        const esq = link.esquemas;
        if (!esq) return null;

        const nodeName = nodeNameMap[link.node_id];
        if (!nodeName) return null;

        return {
          esquema_id: esq.id,
          esquema_name: esq.name,
          node_id: link.node_id,
          node_name: nodeName
        };
      }).filter(Boolean);

      setAssociatedEsquemas(formatted);
    } else {
      setAssociatedEsquemas([]);
    }
  };

  const handleScrollToHeading = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const getCategoryLabel = (cat) => {
    switch (cat?.toLowerCase()) {
      case 'protocolo': return 'Protocolo Maestro';
      case 'manual': return 'Manual Secundario';
      case 'plantilla': return 'Plantilla de Descarga';
      case 'requisito': return 'Requisito de Información';
      default: return cat || 'Recurso Técnico';
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[60vh]">
        <div className="flex items-center gap-3 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm px-6 py-4">
          <div className="animate-spin rounded-full h-5 w-5 border border-[#0f4369] border-t-transparent"></div>
          <span className="text-sm font-medium text-[#1c1c19]">Cargando recurso...</span>
        </div>
      </div>
    );
  }

  if (!resource) return null;

  const totalReadingTime = estimateReadingTime(blocks, resource.manual);
  const hasSubdocs = subdocs.manuals.length > 0 || subdocs.templates.length > 0 || subdocs.requirements.length > 0;

  return (
    <div className="container mx-auto relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24 pt-6 px-4 lg:px-8">
      {/* Top Header Navigation Panel */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6 pb-4 border-b border-[#1c1c19]/10">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#1c1c19] bg-white hover:bg-[#f6f3ee] transition-colors border border-[#1c1c19]/15 rounded-lg px-3.5 py-2 shadow-sm"
        >
          <ArrowLeft size={14} />
          Volver
        </button>

        <div className="flex items-center gap-2 text-xs text-[#72777f] flex-wrap">
          <span>Proyecto</span>
          <span className="opacity-40">/</span>
          {parentProtocol ? (
            <>
              <Link to={`/resourceView/${parentProtocol.id}`} className="hover:text-[#0f4369] hover:underline font-medium transition-colors">
                {parentProtocol.title.substring(0, 28)}{parentProtocol.title.length > 28 && '...'}
              </Link>
              <span className="opacity-40">/</span>
            </>
          ) : (
            <>
              <span>Protocolos</span>
              <span className="opacity-40">/</span>
            </>
          )}
          <span className="text-[#1c1c19] font-semibold">
            {resource.title.substring(0, 34)}{resource.title.length > 34 && '...'}
          </span>
        </div>

        {isUnlocked && (
          <button
            onClick={() => navigate(`/admin/resourceEdit/${resource.id}`)}
            className="inline-flex items-center gap-2 text-xs font-medium text-white bg-[#0f4369] hover:bg-[#0b3350] transition-colors rounded-lg px-4 py-2 shadow-sm"
          >
            <Edit3 size={13} />
            Editar documento
          </button>
        )}
      </div>

      {/* Main Flex Layout */}
      <div className="flex flex-col lg:flex-row items-start w-full relative gap-6">
        {/* LEFT COLUMN: Main content reader */}
        <div className="flex-1 min-w-0 space-y-6 relative w-full">
          {/* Sticky sidebar toggle on desktop */}
          <div className="hidden lg:block sticky top-24 h-0 z-40 pointer-events-none">
            <button
              onClick={() => setShowSidebar(!showSidebar)}
              className="absolute -right-3 top-0 -translate-y-1/2 w-6 h-10 rounded-full bg-white border border-[#1c1c19]/15 text-[#72777f] hover:text-[#0f4369] hover:border-[#0f4369]/40 shadow-sm flex items-center justify-center transition-colors pointer-events-auto"
              title={showSidebar ? "Ocultar barra lateral" : "Mostrar barra lateral"}
            >
              {showSidebar ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
          </div>

          <article className="w-full bg-white border border-[#1c1c19]/12 rounded-2xl shadow-sm relative overflow-hidden p-6 md:p-10">
            {/* Document Header Info */}
            <div className="flex flex-wrap items-center gap-2.5 mb-5">
              <span className="inline-flex items-center text-[11px] font-semibold text-[#0f4369] bg-[#0f4369]/8 border border-[#0f4369]/20 px-2.5 py-0.5 rounded-full">
                {getCategoryLabel(resource.category)}
              </span>
              <span className="text-[11px] font-mono text-[#72777f]">
                REF: {resource.id.substring(0, 8)}
              </span>
              <span className="text-[#1c1c19]/20">•</span>
              <span className="text-xs text-[#72777f] flex items-center gap-1">
                <Clock size={12} /> {totalReadingTime}
              </span>
            </div>

            {/* Title */}
            <h1 className="text-2xl md:text-3xl text-[#1c1c19] font-bold tracking-tight mb-5 leading-tight border-b border-[#1c1c19]/10 pb-5">
              {resource.title}
            </h1>

            {/* Description */}
            {resource.description && (
              <div className="border-l-2 border-[#0f4369] pl-4 py-0.5 mb-7 bg-[#fcf9f4] rounded-r-lg pr-4">
                <p className="text-[#1c1c19]/80 text-sm md:text-base leading-relaxed">
                  {resource.description}
                </p>
              </div>
            )}

            {/* Cover Image if exists */}
            {resource.image_url && !['Manual', 'Plantilla', 'Requisito', 'manual', 'plantilla', 'requisito'].includes(resource.category?.toLowerCase()) && (
              <div className="mb-8 rounded-xl border border-[#1c1c19]/12 overflow-hidden max-h-96 bg-[#f6f3ee]">
                <img
                  src={resolveMediaUrl(resource.image_url)}
                  alt={resource.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* SUB-DOCUMENTS HIERARCHY SECTION */}
            {resource.category === 'Protocolo' && hasSubdocs && (
              <div className="mt-8 mb-10 border border-[#1c1c19]/12 rounded-xl bg-[#fcf9f4] p-5 md:p-6">
                <h3 className="text-sm font-semibold text-[#1c1c19] mb-5 pb-2.5 border-b border-[#1c1c19]/10 flex items-center gap-2">
                  <BookOpen size={16} className="text-[#0f4369]" />
                  Estructura de documentos relacionados
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Manuales Secundarios */}
                  <div>
                    <span className="block text-[11px] font-semibold text-[#72777f] uppercase tracking-wider mb-3">
                      Manuales secundarios ({subdocs.manuals.length})
                    </span>
                    {subdocs.manuals.length === 0 ? (
                      <p className="text-xs text-[#72777f] italic">No hay manuales asociados.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {subdocs.manuals.map(m => (
                          <div key={m.id} className="border border-[#1c1c19]/12 rounded-xl bg-white overflow-hidden shadow-sm">
                            <div className="p-3 flex items-center justify-between gap-3">
                              <div
                                className="flex-1 min-w-0 cursor-pointer flex items-center gap-2.5 group"
                                onClick={() => setExpandedSubdocId(expandedSubdocId === m.id ? null : m.id)}
                              >
                                <div className="w-8 h-8 rounded-lg bg-[#f6f3ee] text-[#0f4369] flex items-center justify-center shrink-0">
                                  <FileText size={14} />
                                </div>
                                <div className="truncate">
                                  <h4 className="text-xs font-semibold text-[#1c1c19] truncate group-hover:text-[#0f4369] transition-colors">{m.title}</h4>
                                  <span className="text-[11px] text-[#72777f] block">
                                    {estimateReadingTime(null, m.manual)} · Clic para leer
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  onClick={() => setExpandedSubdocId(expandedSubdocId === m.id ? null : m.id)}
                                  className="p-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#e5e2dd] transition-colors"
                                  title="Ver en línea"
                                >
                                  <ChevronDown size={14} className={`transition-transform duration-300 ${expandedSubdocId === m.id ? 'rotate-180' : ''}`} />
                                </button>
                                <button
                                  onClick={() => navigate(`/resourceView/${m.id}`)}
                                  className="p-1.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0b3350] transition-colors"
                                  title="Ir a página de recurso"
                                >
                                  <Eye size={14} />
                                </button>
                              </div>
                            </div>

                            {expandedSubdocId === m.id && <InlineSubdocViewer resource={m} />}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Plantillas y Requisitos */}
                  <div className="space-y-5">
                    <div>
                      <span className="block text-[11px] font-semibold text-[#72777f] uppercase tracking-wider mb-3">
                        Plantillas y recursos ({subdocs.templates.length})
                      </span>
                      {subdocs.templates.length === 0 ? (
                        <p className="text-xs text-[#72777f] italic">No hay plantillas asociadas.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {subdocs.templates.map(t => (
                            <div key={t.id} className="border border-[#1c1c19]/12 rounded-xl bg-white shadow-sm p-3 flex items-center justify-between gap-3">
                              <div
                                className="flex-1 min-w-0 cursor-pointer flex items-center gap-2.5"
                                onClick={() => navigate(`/resourceView/${t.id}`)}
                              >
                                <div className="w-8 h-8 rounded-lg bg-[#0f4369] text-white flex items-center justify-center shrink-0">
                                  <Download size={14} />
                                </div>
                                <div className="truncate">
                                  <h4 className="text-xs font-semibold text-[#1c1c19] truncate hover:text-[#0f4369] transition-colors">{t.title}</h4>
                                  <span className="text-[11px] text-[#72777f] block">Plantilla descargable</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {t.url ? (
                                  <a
                                    href={isDemo ? "#" : t.url}
                                    onClick={(e) => {
                                      if (isDemo) {
                                        e.preventDefault();
                                        alert("La descarga de plantillas está reservada para usuarios con licencia.");
                                      }
                                    }}
                                    target={isDemo ? "_self" : "_blank"}
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg bg-[#1c1c19] text-white hover:bg-[#0f4369] transition-colors"
                                    title="Descargar plantilla"
                                  >
                                    <Download size={14} />
                                  </a>
                                ) : (
                                  <span className="text-[11px] bg-red-50 text-red-700 px-2 py-0.5 rounded-md border border-red-200">Sin URL</span>
                                )}
                                <button
                                  onClick={() => navigate(`/resourceView/${t.id}`)}
                                  className="p-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#e5e2dd] transition-colors"
                                  title="Ver detalles"
                                >
                                  <Eye size={14} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {subdocs.requirements.length > 0 && (
                      <div>
                        <span className="block text-[11px] font-semibold text-[#72777f] uppercase tracking-wider mb-3">
                          Requisitos asociados ({subdocs.requirements.length})
                        </span>
                        <div className="space-y-2.5">
                          {subdocs.requirements.map(req => (
                            <div key={req.id} className="border border-[#1c1c19]/12 rounded-xl bg-white shadow-sm overflow-hidden">
                              <div className="p-3 flex items-center justify-between gap-3">
                                <div
                                  className="flex-1 min-w-0 cursor-pointer flex items-center gap-2.5"
                                  onClick={() => setExpandedSubdocId(expandedSubdocId === req.id ? null : req.id)}
                                >
                                  <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                                    <FileText size={14} />
                                  </div>
                                  <div className="truncate">
                                    <h4 className="text-xs font-semibold text-[#1c1c19] truncate hover:text-[#0f4369] transition-colors">{req.title}</h4>
                                    <span className="text-[11px] text-[#72777f] block">Requisito técnico</span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    onClick={() => setExpandedSubdocId(expandedSubdocId === req.id ? null : req.id)}
                                    className="p-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#e5e2dd] transition-colors"
                                  >
                                    <ChevronDown size={14} className={`transition-transform duration-300 ${expandedSubdocId === req.id ? 'rotate-180' : ''}`} />
                                  </button>
                                  <button
                                    onClick={() => navigate(`/resourceView/${req.id}`)}
                                    className="p-1.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0b3350] transition-colors"
                                  >
                                    <Eye size={14} />
                                  </button>
                                </div>
                              </div>

                              {expandedSubdocId === req.id && <InlineSubdocViewer resource={req} />}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Document Content Blocks */}
            <div className="mt-6">
              {blocks.length === 0 ? (
                <div className="p-10 text-center border border-dashed border-[#1c1c19]/15 rounded-xl bg-[#fcf9f4]">
                  <p className="text-xs text-[#72777f] flex items-center justify-center gap-2">
                    <HelpCircle size={15} />
                    Este recurso no posee bloques de contenido documentados.
                  </p>
                </div>
              ) : (
                <div className="prose prose-slate max-w-none">
                  <div className="flex items-center gap-3 mb-7">
                    <div className="h-px flex-1 bg-[#1c1c19]/10"></div>
                    <span className="text-[11px] font-medium text-[#72777f] uppercase tracking-wider">
                      Contenido del documento
                    </span>
                    <div className="h-px flex-1 bg-[#1c1c19]/10"></div>
                  </div>

                  <ContentBlockEditor
                    blocks={blocks}
                    onChange={() => {}}
                    onUploadImage={() => {}}
                    isEditing={false}
                    fontSize={15}
                    projectId={resource?.project_id || ''}
                  />

                  {isDemo && (
                    <div className="mt-12 relative w-full">
                      <div className="absolute bottom-full left-0 w-full h-28 bg-gradient-to-t from-white to-transparent pointer-events-none"></div>
                      <div className="bg-[#1c1c19] text-white p-8 md:p-10 rounded-2xl border border-[#0f4369]/40 text-center shadow-lg">
                        <Lock className="w-10 h-10 text-sky-400 mx-auto mb-3" />
                        <h4 className="font-semibold text-lg md:text-xl mb-2">Modo Demo restringido</h4>
                        <p className="text-sm text-white/75 mb-6 max-w-lg mx-auto leading-relaxed">
                          Has llegado al límite de la vista previa. Adquiere una licencia oficial para desbloquear la base de datos completa de protocolos, manuales operativos, plantillas descargables y esquemas BIM.
                        </p>
                        <a
                          href="mailto:contacto@arca.com"
                          className="inline-block bg-white text-[#1c1c19] font-semibold px-6 py-3 rounded-lg text-xs hover:bg-[#0f4369] hover:text-white transition-colors"
                        >
                          Solicitar licencia
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </article>
        </div>

        {/* RIGHT COLUMN: Sticky Sidebar */}
        <div
          className={`space-y-4 lg:sticky lg:top-6 relative transition-all duration-300 ease-in-out shrink-0 ${
            showSidebar ? 'w-full lg:w-[310px]' : 'w-full lg:w-[56px]'
          }`}
        >
          {!showSidebar ? (
            <div className="flex flex-col items-center gap-3 w-full animate-in fade-in duration-200 print:hidden">
              {parentProtocol && (
                <Link
                  to={`/resourceView/${parentProtocol.id}`}
                  className="w-10 h-10 rounded-xl bg-white border border-[#1c1c19]/12 flex items-center justify-center text-[#0f4369] hover:bg-[#f6f3ee] transition-colors shadow-sm"
                  title={`Protocolo Maestro: ${parentProtocol.title}`}
                >
                  <Box size={16} />
                </Link>
              )}

              {resource.url && (
                <a
                  href={isDemo ? "#" : resource.url}
                  onClick={(e) => {
                    if (isDemo) {
                      e.preventDefault();
                      alert("Los enlaces externos a Drive están restringidos en Modo Demo.");
                    }
                  }}
                  target={isDemo ? "_self" : "_blank"}
                  rel="noopener noreferrer"
                  className="w-10 h-10 rounded-xl bg-[#0f4369] text-white flex items-center justify-center hover:bg-[#0b3350] transition-colors shadow-sm"
                  title="Abrir enlace externo (Drive)"
                >
                  <ExternalLink size={16} />
                </a>
              )}

              {resource.category === 'Protocolo' && (
                <button
                  onClick={() => {
                    if (isDemo) {
                      alert("La impresión y exportación de protocolos está deshabilitada en el Modo Demo.");
                    } else {
                      window.open(`/print/protocol/${resource.id}`, '_blank');
                    }
                  }}
                  className="w-10 h-10 rounded-xl bg-white border border-[#1c1c19]/12 text-[#1c1c19] flex items-center justify-center hover:bg-[#f6f3ee] transition-colors shadow-sm"
                  title="Imprimir protocolo y anexos"
                >
                  <Printer size={16} />
                </button>
              )}

              {tocHeadings.length > 0 && (
                <div className="relative group">
                  <button
                    className="w-10 h-10 rounded-xl bg-white border border-[#1c1c19]/12 text-[#1c1c19] flex items-center justify-center hover:bg-[#f6f3ee] transition-colors shadow-sm"
                    title="Ver índice de lectura"
                  >
                    <Info size={16} />
                  </button>
                  <div className="absolute right-12 top-0 z-50 bg-white border border-[#1c1c19]/12 rounded-xl p-4 shadow-lg w-64 hidden group-hover:block max-h-[300px] overflow-y-auto custom-scrollbar">
                    <span className="block text-[11px] font-semibold text-[#72777f] uppercase tracking-wider mb-2 pb-1.5 border-b border-[#1c1c19]/10">
                      Índice de lectura
                    </span>
                    <nav className="space-y-1">
                      {tocHeadings.map((h, i) => (
                        <button
                          key={i}
                          onClick={() => handleScrollToHeading(h.id)}
                          className="w-full text-left py-1 px-2 rounded-md hover:bg-[#f6f3ee] text-[#1c1c19]/80 hover:text-[#0f4369] text-xs block transition-colors"
                          style={{ paddingLeft: `${(h.level - 1) * 8}px` }}
                        >
                          {h.text}
                        </button>
                      ))}
                    </nav>
                  </div>
                </div>
              )}

              {associatedEsquemas.length > 0 && (
                <div className="relative group">
                  <button
                    className="w-10 h-10 rounded-xl bg-white border border-[#1c1c19]/12 text-[#1c1c19] flex items-center justify-center hover:bg-[#f6f3ee] transition-colors shadow-sm"
                    title="Ver vinculaciones BIM"
                  >
                    <Database size={16} />
                  </button>
                  <div className="absolute right-12 top-0 z-50 bg-white border border-[#1c1c19]/12 rounded-xl p-4 shadow-lg w-64 hidden group-hover:block space-y-2">
                    <span className="block text-[11px] font-semibold text-[#72777f] uppercase tracking-wider mb-2 pb-1.5 border-b border-[#1c1c19]/10">
                      Vinculaciones BIM
                    </span>
                    {associatedEsquemas.map((assoc, i) => (
                      <div key={i} className="p-2.5 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-lg flex flex-col gap-1">
                        <div className="flex justify-between items-center gap-1">
                          <span className="text-[11px] text-[#0f4369] font-medium truncate">{assoc.esquema_name}</span>
                          <button
                            onClick={() => navigate(`/esquemas/${assoc.esquema_id}?selectedNode=${assoc.node_id}`)}
                            className="text-[#0f4369] hover:text-[#1c1c19]"
                          >
                            <Eye size={12} />
                          </button>
                        </div>
                        <span className="text-xs font-medium text-[#1c1c19] truncate">{assoc.node_name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="w-full space-y-4 animate-in fade-in duration-200">
              {/* Quick Actions Card */}
              <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm">
                <h3 className="text-xs font-semibold text-[#72777f] uppercase tracking-wider mb-4 pb-2 border-b border-[#1c1c19]/10 flex items-center gap-2">
                  <Compass size={14} className="text-[#0f4369]" />
                  Acciones y enlaces
                </h3>

                <div className="space-y-3">
                  {parentProtocol && (
                    <div className="p-3 bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg flex flex-col gap-1">
                      <span className="text-[11px] font-medium text-[#0f4369] flex items-center gap-1">
                        <Box size={12} /> Protocolo maestro
                      </span>
                      <Link
                        to={`/resourceView/${parentProtocol.id}`}
                        className="text-xs font-semibold text-[#1c1c19] hover:text-[#0f4369] hover:underline leading-snug"
                      >
                        {parentProtocol.title}
                      </Link>
                    </div>
                  )}

                  {resource.url ? (
                    <a
                      href={isDemo ? "#" : resource.url}
                      onClick={(e) => {
                        if (isDemo) {
                          e.preventDefault();
                          alert("Los enlaces externos a Drive están restringidos en Modo Demo.");
                        }
                      }}
                      target={isDemo ? "_self" : "_blank"}
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 w-full text-xs font-medium text-white bg-[#0f4369] hover:bg-[#0b3350] rounded-lg py-2.5 transition-colors shadow-sm"
                    >
                      <ExternalLink size={14} />
                      Abrir enlace externo
                    </a>
                  ) : (
                    <div className="text-center p-3 text-xs text-[#72777f] bg-[#fcf9f4] border border-dashed border-[#1c1c19]/15 rounded-lg">
                      Sin enlace externo configurado
                    </div>
                  )}

                  {resource.category === 'Protocolo' && (
                    <button
                      onClick={() => {
                        if (isDemo) {
                          alert("La impresión y exportación de protocolos está deshabilitada en el Modo Demo.");
                        } else {
                          window.open(`/print/protocol/${resource.id}`, '_blank');
                        }
                      }}
                      className="flex items-center justify-center gap-2 w-full text-xs font-medium text-[#1c1c19] bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-lg py-2.5 hover:bg-[#e5e2dd] transition-colors"
                    >
                      <Printer size={14} />
                      Imprimir protocolo
                    </button>
                  )}
                </div>
              </div>

              {/* Sibling Manuals Navigation Card */}
              {siblingDocs.length > 0 && (
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm">
                  <h3 className="text-xs font-semibold text-[#72777f] uppercase tracking-wider mb-3 pb-2 border-b border-[#1c1c19]/10 flex items-center gap-2">
                    <FileText size={14} className="text-[#0f4369]" />
                    Documentos del protocolo
                  </h3>

                  <div className="space-y-1.5">
                    <div className="px-3 py-2 bg-[#0f4369] text-white rounded-lg flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0"></span>
                      <span className="text-xs font-medium truncate">{resource.title}</span>
                      <span className="text-[11px] ml-auto opacity-75">Actual</span>
                    </div>

                    {siblingDocs.map(sib => (
                      <Link
                        key={sib.id}
                        to={`/resourceView/${sib.id}`}
                        className="px-3 py-2 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-lg hover:bg-[#f6f3ee] flex items-center gap-2 group transition-colors"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#72777f]/50 group-hover:bg-[#0f4369] shrink-0"></span>
                        <span className="text-xs font-medium text-[#1c1c19] group-hover:text-[#0f4369] truncate transition-colors">
                          {sib.title}
                        </span>
                        <span className="text-[11px] ml-auto text-[#72777f] shrink-0">
                          {sib.category}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Table of Contents */}
              {tocHeadings.length > 0 && (
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm max-h-[380px] overflow-y-auto custom-scrollbar">
                  <h3 className="text-xs font-semibold text-[#72777f] uppercase tracking-wider mb-3 pb-2 border-b border-[#1c1c19]/10 flex items-center gap-2">
                    <Info size={14} className="text-[#0f4369]" />
                    Índice de lectura
                  </h3>

                  <nav className="space-y-0.5">
                    {tocHeadings.map((h, i) => (
                      <button
                        key={i}
                        onClick={() => handleScrollToHeading(h.id)}
                        className="w-full text-left py-1.5 px-2 rounded-md border-l border-[#1c1c19]/10 hover:border-[#0f4369] hover:bg-[#f6f3ee] text-[#1c1c19]/75 hover:text-[#0f4369] text-xs block transition-colors"
                        style={{ paddingLeft: `${(h.level - 1) * 10}px` }}
                      >
                        {h.text}
                      </button>
                    ))}
                  </nav>
                </div>
              )}

              {/* Associated BIM Schemas */}
              <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm">
                <h3 className="text-xs font-semibold text-[#72777f] uppercase tracking-wider mb-3 pb-2 border-b border-[#1c1c19]/10 flex items-center gap-2">
                  <Database size={14} className="text-[#0f4369]" />
                  Vinculación esquemas BIM
                </h3>

                {associatedEsquemas.length === 0 ? (
                  <div className="p-3 border border-dashed border-[#1c1c19]/15 rounded-lg text-center bg-[#fcf9f4] text-xs text-[#72777f]">
                    Sin vinculaciones en el BEP
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {associatedEsquemas.map((assoc, i) => (
                      <div
                        key={i}
                        className="p-3 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-lg flex flex-col gap-1 hover:border-[#0f4369]/30 transition-colors"
                      >
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-[11px] bg-white text-[#0f4369] px-2 py-0.5 rounded-md border border-[#1c1c19]/10 font-medium truncate">
                            {assoc.esquema_name}
                          </span>
                          <button
                            onClick={() => navigate(`/esquemas/${assoc.esquema_id}?selectedNode=${assoc.node_id}`)}
                            className="text-[#0f4369] hover:text-[#1c1c19] shrink-0"
                            title="Ver esquema completo"
                          >
                            <Eye size={13} />
                          </button>
                        </div>
                        <span className="text-xs font-medium text-[#1c1c19] leading-snug">
                          {assoc.node_name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
