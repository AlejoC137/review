import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  FileText, Plus, Search, BookOpen,
  Save, Trash2, Edit3, Eye, Download, X,
  ExternalLink, FileDown, Layers, Book, ChevronDown, Sparkles, Copy, Check,
  Loader2, RefreshCw, Printer, Eraser, GripVertical
} from 'lucide-react';
import { useResources } from '../../hooks/useResources';
import ResourcePlaceholder from '../ui/ResourcePlaceholder';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import ContentBlockEditor from '../modules/ContentBlockEditor';
import { PROMPTS } from '../../config/aiPrompts';
import { buildTreeFromFlatNodes } from '../../utils/schemaUtils';
import AiProtocolFillModal from './AiProtocolFillModal';

// localStorage helpers (ZERO DB schema changes)
const readOrder = (key) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const writeOrder = (key, ids) => {
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
};

const applySavedOrder = (items, savedIds) => {
  if (!Array.isArray(savedIds) || savedIds.length === 0) return items;
  const orderMap = new Map(savedIds.map((id, idx) => [String(id), idx]));
  return [...items].sort((a, b) => {
    const idxA = orderMap.has(String(a.id)) ? orderMap.get(String(a.id)) : Number.MAX_SAFE_INTEGER;
    const idxB = orderMap.has(String(b.id)) ? orderMap.get(String(b.id)) : Number.MAX_SAFE_INTEGER;
    return idxA - idxB;
  });
};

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

// --- SUB-COMPONENT: INLINE RESOURCE VIEWER ---
function InlineResourceViewer({ resource, fontSize = 13 }) {
  const { fetchResourceBlocks } = useResources();
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function load() {
      setLoading(true);
      const data = await fetchResourceBlocks(resource.id);
      if (isMounted) {
        if (data && data.length > 0) {
          setBlocks(data);
        } else if (resource.manual) {
          setBlocks([{ type: 'text', content: resource.manual, id: 'migrated-manual' }]);
        }
        setLoading(false);
      }
    }
    load();
    return () => { isMounted = false; };
  }, [resource, fetchResourceBlocks]);

  if (loading) {
    return (
      <div className="p-8 text-xs font-medium text-[#72777f] text-center animate-pulse flex items-center justify-center gap-2">
        <Loader2 size={14} className="animate-spin text-[#0f4369]" />
        Cargando contenido...
      </div>
    );
  }

  if (blocks.length === 0) {
    return (
      <div className="p-8 text-xs text-[#72777f] text-center border-t border-[#1c1c19]/10 bg-[#fcf9f4]/60">
        Este documento no tiene contenido aún.
      </div>
    );
  }

  return (
    <div className="bg-white px-6 py-6 border-t border-[#1c1c19]/10">
      <ContentBlockEditor
        blocks={blocks}
        onChange={() => {}}
        onUploadImage={() => {}}
        isEditing={false}
        fontSize={fontSize}
        projectId={resource?.project_id || ''}
      />
    </div>
  );
}

// --- SUB-COMPONENT: AI IMPORT MODAL ---
const AiImportModal = ({ isOpen, onClose, onImport, projectId }) => {
  const [userInput, setUserInput] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  if (!isOpen) return null;

  const handleCopyPrompt = () => {
    if (!userInput) {
      alert("Por favor, ingresa primero lo que necesitas.");
      return;
    }
    const masterPrompt = PROMPTS.protocolsStructure;

    navigator.clipboard.writeText(masterPrompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleValidate = () => {
    setError(null);
    setPreviewData(null);
    try {
      let cleanJson = jsonInput.trim();
      if (cleanJson.startsWith('```json')) cleanJson = cleanJson.replace(/```json/g, '').trim();
      if (cleanJson.endsWith('```')) cleanJson = cleanJson.replace(/```/g, '').trim();

      const parsed = JSON.parse(cleanJson);

      if (!parsed.title || !parsed.description) {
        throw new Error("El JSON debe contener 'title' y 'description' para el protocolo.");
      }

      setPreviewData(parsed);
    } catch (err) {
      setError("Error al parsear JSON. Asegúrate de copiar solo el formato JSON válido. Detalles: " + err.message);
    }
  };

  const handleCreate = async () => {
    setIsImporting(true);
    try {
      await onImport(previewData);
      onClose();
    } catch (err) {
      setError("Error al importar en base de datos: " + err.message);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-[#1c1c19]/45 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-2xl w-full max-w-3xl my-8 flex flex-col max-h-[90vh] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#1c1c19]/12 bg-[#0f4369] text-white flex justify-between items-center flex-none">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <Sparkles size={18} className="text-amber-300" />
            </div>
            <div>
              <h3 className="text-base font-bold tracking-tight">Importador BIM con IA</h3>
              <p className="text-xs text-white/75">Genera protocolos, manuales y plantillas desde JSON</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 md:p-8 flex-1 overflow-y-auto custom-scrollbar space-y-6 bg-[#fcf9f4]">
          {/* PASO 1 */}
          <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#1c1c19]/10">
              <span className="bg-[#0f4369] text-white font-bold text-[11px] px-2.5 py-0.5 rounded-md">
                Paso 1
              </span>
              <h4 className="text-sm font-bold text-[#1c1c19]">Configurar y Copiar Prompt</h4>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#72777f]">
                ¿Qué protocolo necesitas estructurar?
              </label>
              <textarea
                value={userInput}
                onChange={e => setUserInput(e.target.value)}
                placeholder="Ej: Necesito un protocolo BIM para el diseño de un hospital..."
                className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg p-3 text-sm focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none min-h-[80px] transition-all"
              />
            </div>

            <button
              onClick={handleCopyPrompt}
              className={`w-full py-2.5 rounded-lg font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-sm ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#1c1c19] text-white hover:bg-[#0f4369]'
              }`}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Prompt copiado al portapapeles' : 'Copiar prompt maestro para IA'}
            </button>
          </div>

          {/* PASO 2 */}
          <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-[#1c1c19]/10">
              <span className="bg-[#0f4369] text-white font-bold text-[11px] px-2.5 py-0.5 rounded-md">
                Paso 2
              </span>
              <h4 className="text-sm font-bold text-[#1c1c19]">Pegar y Validar Resultado</h4>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#72777f]">
                Pega el JSON generado por la IA aquí:
              </label>
              <textarea
                value={jsonInput}
                onChange={e => { setJsonInput(e.target.value); setPreviewData(null); setError(null); }}
                placeholder="{ ... }"
                className="w-full bg-[#1c1c19] text-emerald-300 font-mono border border-[#1c1c19]/20 rounded-lg p-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f4369]/30 min-h-[150px] custom-scrollbar"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-medium rounded-lg">
                {error}
              </div>
            )}

            {!previewData ? (
              <button
                onClick={handleValidate}
                disabled={!jsonInput.trim()}
                className="w-full py-2.5 bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg font-semibold text-xs flex items-center justify-center gap-2 hover:bg-[#eae6df] transition-all disabled:opacity-50"
              >
                <Check size={15} /> Validar JSON
              </button>
            ) : (
              <div className="bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-xl p-4 space-y-3">
                <span className="text-[11px] font-semibold bg-[#0f4369] text-white px-2.5 py-0.5 rounded-md inline-block">
                  Vista Previa
                </span>
                <div>
                  <strong className="text-sm text-[#1c1c19]">{previewData.title}</strong>
                </div>
                <div className="text-xs text-[#72777f]">{previewData.description}</div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <div className="border border-[#1c1c19]/12 rounded-lg p-3 bg-white">
                    <div className="text-[11px] font-bold text-[#1c1c19] mb-1">
                      {(previewData.manuals || []).length} Manuales
                    </div>
                    <ul className="text-xs list-disc pl-4 text-[#72777f] space-y-0.5">
                      {(previewData.manuals || []).slice(0, 3).map((m, i) => <li key={i}>{m.title}</li>)}
                      {(previewData.manuals?.length > 3) && <li>...</li>}
                    </ul>
                  </div>
                  <div className="border border-[#1c1c19]/12 rounded-lg p-3 bg-white">
                    <div className="text-[11px] font-bold text-[#1c1c19] mb-1">
                      {(previewData.templates || []).length} Plantillas
                    </div>
                    <ul className="text-xs list-disc pl-4 text-[#72777f] space-y-0.5">
                      {(previewData.templates || []).slice(0, 3).map((t, i) => <li key={i}>{t.title}</li>)}
                      {(previewData.templates?.length > 3) && <li>...</li>}
                    </ul>
                  </div>
                </div>

                <button
                  onClick={handleCreate}
                  disabled={isImporting}
                  className="w-full mt-3 py-2.5 bg-[#0f4369] text-white rounded-lg font-semibold text-xs flex items-center justify-center gap-2 hover:bg-[#0c3654] transition-all shadow-sm disabled:opacity-50"
                >
                  {isImporting ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  {isImporting ? 'Creando...' : 'Confirmar y Crear Protocolo'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ProtocolsModule({ project }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resourceIdParam = searchParams.get('resourceId');
  const { user, isAdmin, isBimManager } = useAuth();
  const isUnlocked = isAdmin || isBimManager;

  const {
    fetchProjectResources,
    createResource,
    updateResource,
    deleteResource
  } = useResources();

  const [resources, setResources] = useState([]);
  const [protocols, setProtocols] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedProtocols, setExpandedProtocols] = useState({});
  const [isSyncing, setIsSyncing] = useState(false);
  const [bepSchemaName, setBepSchemaName] = useState(null);
  const [bepSchemaId, setBepSchemaId] = useState(null);

  // Drag & Drop ordering for main protocols (localStorage only)
  const protocolsOrderKey = `review_protocols_order_${project?.id || 'GENERAL'}`;
  const [protocolOrder, setProtocolOrder] = useState(() => readOrder(protocolsOrderKey));
  const [draggingProtocolId, setDraggingProtocolId] = useState(null);
  const [dragOverProtocolId, setDragOverProtocolId] = useState(null);
  const [toast, setToast] = useState(null);

  // Creation/Edit state
  const [isCreating, setIsCreating] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isAiFillModalOpen, setIsAiFillModalOpen] = useState(false);
  const [selectedProtocolForAi, setSelectedProtocolForAi] = useState(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    setProtocolOrder(readOrder(`review_protocols_order_${project?.id || 'GENERAL'}`));
  }, [project?.id]);

  const handleOpenAiFillModal = (protocol) => {
    setSelectedProtocolForAi(protocol);
    setIsAiFillModalOpen(true);
  };

  const [formData, setFormData] = useState({
    title: '',
    category: 'Protocolo',
    description: '',
    url: '',
    image_url: null,
    published: true,
    manual: '',
    project_id: project?.id
  });

  const loadResources = useCallback(async () => {
    if (!project?.id) return;
    setLoading(true);
    try {
      const allData = await fetchProjectResources(project.id);
      const mainProtocols = allData.filter(r => r.category === 'Protocolo');
      const protocolIds = mainProtocols.map(p => p.id);

      let allSubDocs = [];
      if (protocolIds.length > 0) {
        const { data: subDocs, error: subError } = await supabase
          .from('resources')
          .select('*')
          .in('image_url', protocolIds);

        if (!subError && subDocs) {
          allSubDocs = subDocs;
        }
      }

      setProtocols(mainProtocols);
      setResources(allSubDocs);
    } catch (err) {
      console.error('Error loading protocols:', err);
    } finally {
      setLoading(false);
    }
  }, [project?.id, fetchProjectResources]);

  const fetchBepSchemaInfo = useCallback(async () => {
    if (!project?.id) return;
    try {
      const { data: schemas } = await supabase
        .from('esquemas')
        .select('id, name')
        .eq('project', project.id)
        .limit(1);

      if (schemas && schemas.length > 0) {
        setBepSchemaName(schemas[0].name);
        setBepSchemaId(schemas[0].id);
      } else {
        setBepSchemaName(null);
        setBepSchemaId(null);
      }
    } catch (err) {
      console.error("Error fetching BEP schema:", err);
    }
  }, [project?.id]);

  useEffect(() => {
    loadResources();
    fetchBepSchemaInfo();
  }, [loadResources, fetchBepSchemaInfo]);

  useEffect(() => {
    if (!resourceIdParam || loading || protocols.length === 0) return;

    // 1. Is it a main protocol?
    const mainProtocol = protocols.find(p => p.id === resourceIdParam);
    if (mainProtocol) {
      setExpandedProtocols(prev => ({ ...prev, [resourceIdParam]: true }));
      setTimeout(() => {
        const element = document.getElementById(`protocol-card-${resourceIdParam}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          element.classList.add('ring-4', 'ring-[#0f4369]/40', 'duration-300');
          setTimeout(() => {
            element.classList.remove('ring-4', 'ring-[#0f4369]/40');
          }, 3000);
        }
      }, 300);
      return;
    }

    // 2. Is it a child item?
    const childDoc = resources.find(r => r.id === resourceIdParam);
    if (childDoc && childDoc.image_url) {
      const parentId = childDoc.image_url;
      setExpandedProtocols(prev => ({ ...prev, [parentId]: true }));
    }
  }, [resourceIdParam, protocols, resources, loading]);

  const handleAddChild = (category, parentId) => {
    setFormData({
      ...formData,
      category,
      image_url: parentId,
      project_id: project?.id
    });
    setIsCreating(true);
  };

  const toggleProtocol = (id) => {
    setExpandedProtocols(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const dataToSave = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        url: formData.url,
        image_url: (formData.category === 'Manual' || formData.category === 'Plantilla' || formData.category === 'Requisito') ? formData.image_url : null,
        manual: formData.manual,
        published: formData.published,
        project_id: project.id,
        sort_order: 0
      };

      if ((formData.category === 'Manual' || formData.category === 'Plantilla' || formData.category === 'Requisito') && !formData.image_url) {
        alert("Debes seleccionar un Protocolo Maestro asociado.");
        return;
      }

      await createResource(dataToSave);
      setIsCreating(false);
      setFormData({
        title: '',
        category: 'Protocolo',
        description: '',
        url: '',
        image_url: null,
        published: true,
        manual: '',
        project_id: project?.id
      });
      loadResources();
    } catch (err) {
      alert("Error al crear el documento.");
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("¿Estás seguro de eliminar este documento y sus dependencias?")) {
      await deleteResource(id);
      loadResources();
    }
  };

  const getChildren = (parentId) => {
    return resources.filter(r => r.image_url === parentId);
  };

  const handleSyncBep = async () => {
    if (!project?.id) return;
    setIsSyncing(true);
    try {
      const { data: schemas, error: schemaError } = await supabase
        .from('esquemas')
        .select('id')
        .eq('project', project.id);

      if (schemaError || !schemas || schemas.length === 0) {
        alert("No se encontró un esquema BEP asociado a este proyecto.");
        setIsSyncing(false);
        return;
      }

      const { data: allProjectResources } = await supabase
        .from('resources')
        .select('id, title, category')
        .eq('project_id', project.id);

      const existingResourcesMap = {};
      if (allProjectResources) {
        allProjectResources.forEach(res => {
          const key = `${res.category?.trim()}-${res.title?.trim()}`.toLowerCase();
          existingResourcesMap[key] = res.id;
        });
      }

      let syncStats = {
        new: 0,
        linkedExisting: 0,
        updated: 0
      };

      console.log(`[Sync] Iniciando sincronización del BEP en ${schemas.length} esquemas...`);

      const isValidUUID = (str) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

      const linkResourceToModuleIfNeeded = async (esquemaId, nodeId, resourceId) => {
        if (!isValidUUID(esquemaId)) {
          return;
        }

        const { data: nodeModuleLinks, error: nmErr } = await supabase
          .from('esquema_nodes_modules')
          .select('module_id')
          .eq('esquema_id', esquemaId)
          .eq('node_id', nodeId);

        if (nmErr || !nodeModuleLinks || nodeModuleLinks.length === 0) {
          return;
        }

        for (const link of nodeModuleLinks) {
          const { error: mrErr } = await supabase
            .from('module_resources')
            .insert([{ module_id: link.module_id, resource_id: resourceId, sort_order: 0 }]);

          if (mrErr) {
            if (mrErr.code !== '23505') {
              console.error(`[Sync Error] Error al vincular recurso con módulo:`, mrErr);
            }
          } else {
            syncStats.linkedToModule = (syncStats.linkedToModule || 0) + 1;
          }
        }
      };

      for (const esquema of schemas) {
        const { data: nodes, error: nodesErr } = await supabase
          .from('esquema_nodes')
          .select('*')
          .eq('esquema_id', esquema.id);

        if (nodesErr || !nodes || nodes.length === 0) {
          continue;
        }

        const mapData = buildTreeFromFlatNodes(nodes);
        if (!mapData || !mapData.children || mapData.children.length === 0) {
          continue;
        }

        const { data: existingLinks } = await supabase
          .from('esquema_nodes_resources')
          .select('node_id, resource_id')
          .eq('esquema_id', esquema.id);

        const nodeToResource = {};
        if (existingLinks) {
          existingLinks.forEach(link => {
            nodeToResource[link.node_id] = link.resource_id;
          });
        }

        const processNodeAsync = async (node, parentProtocolId) => {
          let nextProtocolId = parentProtocolId;

          if (node.category === 'Protocolo' || node.category === 'Manual' || node.category === 'Plantilla' || node.category === 'Requisito') {
            const resourceData = {
              title: node.name?.trim(),
              description: node.description || '',
              category: node.category,
              url: node.externalLinks?.[0]?.url || '',
              published: true,
              project_id: project.id,
              sort_order: 0
            };

            if (node.category === 'Manual' || node.category === 'Plantilla') {
              resourceData.image_url = parentProtocolId;
            }

            let existingResourceId = nodeToResource[node.id];

            if (!existingResourceId) {
              const key = `${node.category?.trim()}-${node.name?.trim()}`.toLowerCase();
              if (existingResourcesMap[key]) {
                existingResourceId = existingResourcesMap[key];

                const { error: linkErr } = await supabase.from('esquema_nodes_resources').insert([{
                  esquema_id: esquema.id,
                  node_id: node.id,
                  resource_id: existingResourceId
                }]);

                if (!linkErr) {
                  await supabase.from('esquema_nodes').update({ recurso_id: existingResourceId }).eq('id', node.id);
                  nodeToResource[node.id] = existingResourceId;
                  syncStats.linkedExisting++;
                  await linkResourceToModuleIfNeeded(esquema.id, node.id, existingResourceId);
                } else {
                  console.error(`[Sync Error]`, linkErr);
                }
              }
            } else {
              await supabase.from('esquema_nodes').update({ recurso_id: existingResourceId }).eq('id', node.id);
              await linkResourceToModuleIfNeeded(esquema.id, node.id, existingResourceId);
            }

            if (existingResourceId) {
              const updateData = { ...resourceData };
              if (!updateData.url) delete updateData.url;
              const { error: updErr } = await supabase.from('resources').update(updateData).eq('id', existingResourceId);
              if (updErr) console.error(`[Sync Error] Error al actualizar recurso:`, updErr);
              else syncStats.updated++;

              if (node.category === 'Protocolo') nextProtocolId = existingResourceId;
            } else {
              const { data: newRes, error: insErr } = await supabase
                .from('resources')
                .insert([resourceData])
                .select()
                .single();

              if (insErr) {
                console.error(`[Sync Error] Error al crear recurso:`, insErr);
              } else if (newRes) {
                const { error: linkErr } = await supabase.from('esquema_nodes_resources').insert([{
                  esquema_id: esquema.id,
                  node_id: node.id,
                  resource_id: newRes.id
                }]);
                if (linkErr) console.error(`[Sync Error] Error al vincular recurso con nodo:`, linkErr);
                else {
                  await supabase.from('esquema_nodes').update({ recurso_id: newRes.id }).eq('id', node.id);
                  syncStats.new++;
                  await linkResourceToModuleIfNeeded(esquema.id, node.id, newRes.id);
                }

                const key = `${node.category?.trim()}-${node.name?.trim()}`.toLowerCase();
                existingResourcesMap[key] = newRes.id;
                if (node.category === 'Protocolo') nextProtocolId = newRes.id;
              }
            }
          }

          if (node.children && node.children.length > 0) {
            for (const child of node.children) {
              await processNodeAsync(child, nextProtocolId);
            }
          }
        };

        await processNodeAsync(mapData, null);
      }

      alert("¡Estructura del BEP sincronizada con éxito basándose en las etiquetas!");
      loadResources();
    } catch (err) {
      console.error("Error syncing BEP:", err);
      alert("Ocurrió un error al sincronizar el BEP.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleResetBepDocs = async () => {
    if (!window.confirm("⚠️ ¿Estás seguro de que quieres ELIMINAR TODOS LOS PROTOCOLOS, MANUALES Y PLANTILLAS de este proyecto y limpiar las vinculaciones? Esta acción NO se puede deshacer.")) {
      return;
    }

    setIsSyncing(true);
    try {
      const { data: schemas } = await supabase.from('esquemas').select('id').eq('project', project.id);
      if (schemas && schemas.length > 0) {
        const schemaIds = schemas.map(s => s.id);
        await supabase.from('esquema_nodes_resources').delete().in('esquema_id', schemaIds);
      }

      await supabase.from('resources')
        .delete()
        .eq('project_id', project.id)
        .in('category', ['Protocolo', 'Manual', 'Plantilla', 'protocolo', 'manual', 'plantilla']);

      alert("¡Limpieza completa! Todos los protocolos han sido eliminados y los nodos desvinculados. Ahora puedes importar de nuevo.");
      loadResources();
    } catch (e) {
      console.error("Error reseteando:", e);
      alert("Error al limpiar: " + e.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleAiImport = async (data) => {
    const protocolData = {
      title: data.title,
      description: data.description || '',
      category: 'Protocolo',
      url: '',
      published: true,
      project_id: project.id,
      sort_order: 0
    };

    const { data: protoRes, error: protoErr } = await supabase
      .from('resources')
      .insert([protocolData])
      .select()
      .single();

    if (protoErr) throw protoErr;

    const protocolId = protoRes.id;
    const childInserts = [];

    if (data.manuals && Array.isArray(data.manuals)) {
      data.manuals.forEach(m => {
        childInserts.push({
          title: m.title,
          description: m.description || '',
          category: 'Manual',
          url: '',
          image_url: protocolId,
          published: true,
          project_id: project.id,
          sort_order: 0
        });
      });
    }

    if (data.templates && Array.isArray(data.templates)) {
      data.templates.forEach(t => {
        childInserts.push({
          title: t.title,
          url: t.url || '',
          description: t.description || '',
          category: 'Plantilla',
          image_url: protocolId,
          published: true,
          project_id: project.id,
          sort_order: 0
        });
      });
    }

    if (childInserts.length > 0) {
      const { error: childErr } = await supabase.from('resources').insert(childInserts);
      if (childErr) throw childErr;
    }

    loadResources();
  };

  const handleClearProtocolContent = async (protocol, protocolChildren) => {
    if (!window.confirm("⚠️ ¿Estás seguro de que quieres VACIAR el contenido de este protocolo y de sus manuales asociados? Esto borrará todos los textos, pero mantendrá la estructura de documentos (los manuales y plantillas seguirán existiendo).")) {
      return;
    }

    setLoading(true);
    try {
      const { error: mainErr } = await supabase
        .from('resources')
        .update({ manual: '' })
        .eq('id', protocol.id);

      if (mainErr) throw mainErr;

      await supabase
        .from('resource_content_blocks')
        .delete()
        .eq('resource_id', protocol.id);

      const childManuals = protocolChildren.filter(c => c.category === 'Manual');
      const childManualIds = childManuals.map(m => m.id);

      if (childManualIds.length > 0) {
        const { error: childErr } = await supabase
          .from('resources')
          .update({ manual: '' })
          .in('id', childManualIds);

        if (childErr) throw childErr;

        await supabase
          .from('resource_content_blocks')
          .delete()
          .in('resource_id', childManualIds);
      }

      alert("¡Contenido vaciado con éxito! La estructura se ha conservado.");
      loadResources();
    } catch (e) {
      console.error("Error clearing content:", e);
      alert("Error al vaciar contenido: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const orderedProtocols = useMemo(
    () => applySavedOrder(protocols, protocolOrder),
    [protocols, protocolOrder]
  );

  const filteredProtocols = orderedProtocols.filter(p =>
    p.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleReorderProtocols = (sourceId, targetId) => {
    if (!sourceId || !targetId || String(sourceId) === String(targetId)) return;
    const allIds = orderedProtocols.map(p => String(p.id));
    const fromIdx = allIds.indexOf(String(sourceId));
    const toIdx = allIds.indexOf(String(targetId));
    if (fromIdx === -1 || toIdx === -1) return;

    const updated = [...allIds];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);

    setProtocolOrder(updated);
    writeOrder(protocolsOrderKey, updated);
    showToast('Orden de protocolos actualizado');
  };

  if (loading && resources.length === 0) {
    return (
      <div className="flex-1 flex justify-center items-center h-full bg-[#fcf9f4]">
        <div className="flex items-center gap-3 text-sm font-medium text-[#72777f] bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm px-6 py-4">
          <Loader2 size={16} className="animate-spin text-[#0f4369]" />
          <span>Cargando jerarquía de protocolos...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#fcf9f4] overflow-hidden relative">
      {/* Inline Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[200] flex items-center gap-2 px-4 py-2.5 bg-[#1c1c19] text-white text-xs font-medium rounded-xl shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Check size={14} className="text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex-none px-6 py-4 border-b border-[#1c1c19]/12 bg-white flex flex-col xl:flex-row justify-between xl:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#0f4369] rounded-xl flex items-center justify-center text-white shadow-sm shrink-0">
            <Layers size={18} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#1c1c19] tracking-tight leading-tight">
              Protocolos Maestros
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-0.5">
              <span className="text-xs text-[#72777f]">
                Gestión jerárquica de documentación · Arrastra para reordenar
              </span>
              {isUnlocked && (
                bepSchemaName ? (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#0f4369]/8 text-[#0f4369] border border-[#0f4369]/15">
                    <span>BEP: {bepSchemaName}</span>
                    <button
                      onClick={() => navigate(`/esquemas/${bepSchemaId}?projectId=${project.id}`)}
                      className="hover:text-[#1c1c19] transition-colors"
                      title="Ver Esquema"
                    >
                      <ExternalLink size={11} />
                    </button>
                  </span>
                ) : (
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-red-50 text-red-600 border border-red-200">
                    BEP no conectado
                  </span>
                )
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full xl:w-auto">
          <div className="relative flex-1 min-w-[200px] xl:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
            <input
              type="text"
              placeholder="Filtrar protocolos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg text-xs text-[#1c1c19] placeholder:text-[#72777f] focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none transition-all"
            />
          </div>

          {isUnlocked && (
            <>
              <button
                onClick={handleSyncBep}
                disabled={isSyncing || !bepSchemaName}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg font-semibold text-xs hover:bg-[#f6f3ee] shadow-sm transition-all disabled:opacity-50"
              >
                {isSyncing ? <Loader2 size={14} className="animate-spin text-[#0f4369]" /> : <RefreshCw size={14} className="text-[#72777f]" />}
                <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar'}</span>
              </button>
              <button
                onClick={handleResetBepDocs}
                disabled={isSyncing}
                className="flex items-center gap-1.5 px-3 py-2 bg-white text-red-600 border border-red-200 rounded-lg font-semibold text-xs hover:bg-red-50 shadow-sm transition-all disabled:opacity-50"
                title="Eliminar todos los protocolos y vinculaciones"
              >
                <Trash2 size={14} /> <span>Limpiar</span>
              </button>
              <button
                onClick={() => setIsAiModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg font-semibold text-xs hover:bg-[#ebe6de] shadow-sm transition-all"
              >
                <Sparkles size={14} className="text-amber-500" /> <span>IA Import</span>
              </button>
              <button
                onClick={() => setIsCreating(true)}
                className="flex items-center gap-1.5 px-4 py-2 bg-[#0f4369] text-white rounded-lg font-semibold text-xs shadow-sm hover:bg-[#0c3654] transition-all"
              >
                <Plus size={14} /> <span>Nuevo Doc</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Content List */}
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        {filteredProtocols.length === 0 ? (
          <div className="py-16 bg-white border border-dashed border-[#1c1c19]/20 rounded-xl text-center">
            <div className="text-sm font-semibold text-[#1c1c19] mb-1">
              No hay protocolos maestros configurados
            </div>
            <p className="text-xs text-[#72777f]">
              Crea un protocolo para comenzar a asociar manuales, plantillas y requisitos.
            </p>
          </div>
        ) : (
          <div className="space-y-4 max-w-6xl mx-auto">
            {filteredProtocols.map(protocol => (
              <ProtocolGroup
                key={protocol.id}
                projectId={project?.id}
                protocol={protocol}
                children={getChildren(protocol.id)}
                isExpanded={expandedProtocols[protocol.id]}
                onToggle={() => toggleProtocol(protocol.id)}
                onNavigate={() => navigate(`/admin/resourceEdit/${protocol.id}`)}
                onDelete={handleDelete}
                isUnlocked={isUnlocked}
                onAddChild={handleAddChild}
                highlightResourceId={resourceIdParam}
                isBimManager={isBimManager}
                onOpenAiFill={handleOpenAiFillModal}
                onClearContent={handleClearProtocolContent}
                onShowToast={showToast}
                isDragging={String(draggingProtocolId) === String(protocol.id)}
                isDragOver={String(dragOverProtocolId) === String(protocol.id) && String(draggingProtocolId) !== String(protocol.id)}
                onDragStart={(e) => {
                  setDraggingProtocolId(protocol.id);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', `protocol:${protocol.id}`);
                }}
                onDragOver={(e) => {
                  if (draggingProtocolId) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (String(dragOverProtocolId) !== String(protocol.id)) {
                      setDragOverProtocolId(protocol.id);
                    }
                  }
                }}
                onDragLeave={() => {
                  if (String(dragOverProtocolId) === String(protocol.id)) {
                    setDragOverProtocolId(null);
                  }
                }}
                onDrop={(e) => {
                  const data = e.dataTransfer.getData('text/plain') || '';
                  if (data.startsWith('protocol:')) {
                    e.preventDefault();
                    handleReorderProtocols(data.replace('protocol:', ''), protocol.id);
                  } else if (draggingProtocolId) {
                    e.preventDefault();
                    handleReorderProtocols(draggingProtocolId, protocol.id);
                  }
                  setDraggingProtocolId(null);
                  setDragOverProtocolId(null);
                }}
                onDragEnd={() => {
                  setDraggingProtocolId(null);
                  setDragOverProtocolId(null);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create Hierarchical Doc Modal */}
      {isCreating && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-[#1c1c19]/45 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-2xl w-full max-w-2xl my-8 overflow-hidden">
            <div className="px-6 py-4 border-b border-[#1c1c19]/12 bg-[#0f4369] text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Plus size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold tracking-tight">Registrar Documento Jerárquico</h3>
                  <p className="text-xs text-white/75">Añade un protocolo, manual, plantilla o requisito</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreating(false)}
                className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-5 bg-[#fcf9f4]">
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-semibold text-[#72777f]">
                  Título del Documento
                </label>
                <input
                  required
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-[#1c1c19] focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none"
                  placeholder="Nombre del documento"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#72777f]">
                  Categoría Técnica
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#1c1c19] focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none"
                >
                  <option value="Protocolo">Protocolo (Maestro)</option>
                  <option value="Manual">Manual (Secundario)</option>
                  <option value="Plantilla">Plantilla (Enlace)</option>
                  <option value="Requisito">Requisito (Normativo)</option>
                </select>
              </div>

              {formData.category !== 'Protocolo' && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#72777f]">
                    Protocolo Maestro Asociado
                  </label>
                  <select
                    required
                    value={formData.image_url || ''}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    className="w-full bg-white border border-red-300 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#1c1c19] focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none"
                  >
                    <option value="">-- Seleccionar padre --</option>
                    {protocols.map(p => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                </div>
              )}

              {formData.category === 'Plantilla' && (
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-[#72777f]">
                    URL del Recurso / Enlace Drive
                  </label>
                  <input
                    required
                    type="text"
                    value={formData.url || ''}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    className="w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none"
                    placeholder="https://drive.google.com/..."
                  />
                </div>
              )}

              <div className="md:col-span-2 pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  className="px-5 py-2.5 bg-white border border-[#1c1c19]/12 rounded-lg text-xs font-semibold text-[#1c1c19] hover:bg-[#f6f3ee] transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#0f4369] text-white rounded-lg font-semibold text-xs shadow-sm hover:bg-[#0c3654] transition-all flex items-center justify-center gap-2"
                >
                  <Save size={15} /> Guardar en Jerarquía
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AiImportModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onImport={handleAiImport}
        projectId={project?.id}
      />

      <AiProtocolFillModal
        isOpen={isAiFillModalOpen}
        onClose={() => setIsAiFillModalOpen(false)}
        protocol={selectedProtocolForAi}
        project={project}
        onComplete={loadResources}
      />
    </div>
  );
}

function ProtocolGroup({
  projectId,
  protocol,
  children,
  isExpanded,
  onToggle,
  onNavigate,
  onDelete,
  isUnlocked,
  onAddChild,
  highlightResourceId,
  isBimManager,
  onOpenAiFill,
  onClearContent,
  onShowToast,
  isDragging,
  isDragOver,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd
}) {
  const navigate = useNavigate();
  const [expandedItems, setExpandedItems] = useState({});
  const toggleItem = (id) => setExpandedItems(prev => ({ ...prev, [id]: !prev[id] }));

  // Sub-document DnD state persisted in localStorage
  const subOrderKey = `review_protocol_subdocs_order_${projectId || 'GENERAL'}_${protocol.id}`;
  const [subOrder, setSubOrder] = useState(() => readOrder(subOrderKey));
  const [draggingSubId, setDraggingSubId] = useState(null);
  const [dragOverSubId, setDragOverSubId] = useState(null);

  useEffect(() => {
    setSubOrder(readOrder(`review_protocol_subdocs_order_${projectId || 'GENERAL'}_${protocol.id}`));
  }, [projectId, protocol.id]);

  const orderedChildren = useMemo(
    () => applySavedOrder(children, subOrder),
    [children, subOrder]
  );

  const manuals = orderedChildren.filter(c => c.category === 'Manual');
  const templates = orderedChildren.filter(c => c.category === 'Plantilla');
  const requirements = orderedChildren.filter(c => c.category === 'Requisito' || c.category === 'requisito');
  const hasRequirements = requirements.length > 0;
  const showFullProtocolActions = isBimManager;

  const handleReorderSubdocs = (groupItems, sourceId, targetId) => {
    if (!sourceId || !targetId || String(sourceId) === String(targetId)) return;
    const allIds = orderedChildren.map(c => String(c.id));
    const fromIdx = allIds.indexOf(String(sourceId));
    const toIdx = allIds.indexOf(String(targetId));
    if (fromIdx === -1 || toIdx === -1) return;

    const updated = [...allIds];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);

    setSubOrder(updated);
    writeOrder(subOrderKey, updated);
    if (onShowToast) onShowToast('Orden de sub-documentos actualizado');
  };

  useEffect(() => {
    if (!highlightResourceId) return;
    const hasChild = children.some(c => c.id === highlightResourceId);
    if (hasChild && isExpanded) {
      setExpandedItems(prev => ({ ...prev, [highlightResourceId]: true }));
      setTimeout(() => {
        const element = document.getElementById(`subdoc-card-${highlightResourceId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          element.classList.add('ring-4', 'ring-[#0f4369]/40', 'duration-300');
          setTimeout(() => {
            element.classList.remove('ring-4', 'ring-[#0f4369]/40');
          }, 3000);
        }
      }, 400);
    }
  }, [highlightResourceId, isExpanded, children]);

  return (
    <div
      id={`protocol-card-${protocol.id}`}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={`border rounded-xl bg-white shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden ${
        isDragging ? 'opacity-50 scale-[0.99]' : ''
      } ${
        isDragOver
          ? 'border-[#0f4369] ring-2 ring-[#0f4369]/25'
          : 'border-[#1c1c19]/12'
      }`}
    >
      {/* Protocol Accordion Header */}
      <div
        className={`px-5 py-4 flex items-center justify-between gap-4 transition-colors cursor-pointer select-none ${
          isExpanded
            ? 'bg-[#0f4369] text-white border-b border-[#0f4369]'
            : 'bg-white text-[#1c1c19] hover:bg-[#fcf9f4]'
        }`}
        onClick={onToggle}
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <span
            onClick={(e) => e.stopPropagation()}
            className={`p-1 rounded-md cursor-grab active:cursor-grabbing shrink-0 transition-colors ${
              isExpanded
                ? 'text-white/60 hover:text-white hover:bg-white/10'
                : 'text-[#72777f]/50 hover:text-[#1c1c19] hover:bg-[#f6f3ee]'
            }`}
            title="Arrastrar para reordenar protocolo"
          >
            <GripVertical size={16} />
          </span>

          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
            isExpanded
              ? 'bg-white/15 text-white border-white/20'
              : 'bg-[#f6f3ee] text-[#0f4369] border-[#1c1c19]/10'
          }`}>
            <BookOpen size={18} />
          </div>

          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight leading-snug truncate">
              {protocol.title}
            </h3>
            <div className="flex items-center gap-2.5 mt-1 flex-wrap">
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                isExpanded
                  ? 'bg-white/15 text-white'
                  : 'bg-[#0f4369]/8 text-[#0f4369]'
              }`}>
                Protocolo Maestro
              </span>
              <span className={`text-xs ${isExpanded ? 'text-white/75' : 'text-[#72777f]'}`}>
                {children.length} {children.length === 1 ? 'sub-documento' : 'sub-documentos'}
              </span>
              {protocol.url && (
                <span
                  className={`text-xs font-medium underline flex items-center gap-1 ${
                    isExpanded ? 'text-amber-200 hover:text-white' : 'text-[#0f4369] hover:text-[#1c1c19]'
                  }`}
                  onClick={(e) => { e.stopPropagation(); window.open(protocol.url, '_blank'); }}
                >
                  <ExternalLink size={11} /> Drive
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => navigate(`/resourceView/${protocol.id}`)}
            className={`p-2 rounded-lg border transition-all ${
              isExpanded
                ? 'border-white/20 text-white hover:bg-white hover:text-[#0f4369]'
                : 'border-[#1c1c19]/12 bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369]'
            }`}
            title="Ver Vista Completa de Lectura"
          >
            <Eye size={14} />
          </button>

          {showFullProtocolActions && (
            <>
              <button
                onClick={() => onOpenAiFill(protocol)}
                className={`p-2 rounded-lg border transition-all ${
                  isExpanded
                    ? 'border-white/20 text-amber-300 hover:bg-white hover:text-[#0f4369]'
                    : 'border-[#1c1c19]/12 bg-[#f6f3ee] text-amber-500 hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369]'
                }`}
                title="Llenar con IA"
              >
                <Sparkles size={14} />
              </button>

              <button
                onClick={() => onClearContent(protocol, children)}
                className={`p-2 rounded-lg border transition-all ${
                  isExpanded
                    ? 'border-white/20 text-white/80 hover:bg-red-500 hover:text-white hover:border-red-500'
                    : 'border-red-200 bg-white text-red-500 hover:bg-red-500 hover:text-white hover:border-red-500'
                }`}
                title="Vaciar Contenido (sin borrar estructura)"
              >
                <Eraser size={14} />
              </button>
            </>
          )}

          <button
            onClick={() => window.open(`/print/protocol/${protocol.id}`, '_blank')}
            className={`p-2 rounded-lg border transition-all ${
              isExpanded
                ? 'border-white/20 text-white hover:bg-white hover:text-[#0f4369]'
                : 'border-[#1c1c19]/12 bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369]'
            }`}
            title="Imprimir Protocolo y Anexos"
          >
            <Printer size={14} />
          </button>

          {isUnlocked && showFullProtocolActions && (
            <>
              <button
                onClick={onNavigate}
                className={`p-2 rounded-lg border transition-all ${
                  isExpanded
                    ? 'border-white/20 text-white hover:bg-white hover:text-[#0f4369]'
                    : 'border-[#1c1c19]/12 bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white hover:border-[#0f4369]'
                }`}
                title="Editar Contenido del Protocolo"
              >
                <Edit3 size={14} />
              </button>
              <button
                onClick={() => onDelete(protocol.id)}
                className={`p-2 rounded-lg border transition-all ${
                  isExpanded
                    ? 'border-white/20 text-white/75 hover:bg-red-500 hover:text-white hover:border-red-500'
                    : 'border-red-200 bg-white text-red-500 hover:bg-red-500 hover:text-white hover:border-red-500'
                }`}
                title="Eliminar Protocolo"
              >
                <Trash2 size={14} />
              </button>
            </>
          )}

          <button
            onClick={onToggle}
            className={`p-1.5 ml-1 rounded-lg transition-transform duration-200 ${
              isExpanded ? 'rotate-180 text-white' : 'text-[#72777f]'
            }`}
          >
            <ChevronDown size={18} />
          </button>
        </div>
      </div>

      {/* Protocol Accordion Body */}
      {isExpanded && (
        <div className="bg-[#fcf9f4] p-5 md:p-6 animate-in slide-in-from-top-2 duration-200 space-y-6">
          {/* Main Content Inline Panel */}
          <div className="border border-[#1c1c19]/12 rounded-xl bg-white shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#1c1c19]/10 bg-[#f6f3ee] text-xs font-semibold text-[#1c1c19] flex justify-between items-center">
              <span className="flex items-center gap-2">
                <BookOpen size={14} className="text-[#0f4369]" />
                Contenido Principal del Protocolo
              </span>
              <span className="text-[11px] font-medium text-[#72777f]">
                Vista previa de lectura
              </span>
            </div>
            <div className="bg-white">
              <InlineResourceViewer resource={protocol} fontSize={14} />
            </div>
          </div>

          {/* Children Documents Grid */}
          <div className={`grid grid-cols-1 ${hasRequirements ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-6`}>
            {/* Manuales Secundarios */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#1c1c19]/12 pb-2">
                <div className="flex items-center gap-2">
                  <Book size={15} className="text-[#0f4369]" />
                  <span className="text-xs font-bold text-[#1c1c19]">Manuales Secundarios</span>
                  <span className="text-[11px] text-[#72777f]">({manuals.length})</span>
                </div>
                {isUnlocked && (
                  <button
                    onClick={() => onAddChild('Manual', protocol.id)}
                    className="p-1.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0c3654] transition-colors"
                    title="Añadir Manual Secundario"
                  >
                    <Plus size={12} />
                  </button>
                )}
              </div>
              {manuals.length === 0 ? (
                <p className="text-xs text-[#72777f] p-4 bg-white border border-dashed border-[#1c1c19]/15 rounded-xl text-center">
                  No hay manuales asociados.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {manuals.map(m => {
                    const isSubDragging = String(draggingSubId) === String(m.id);
                    const isSubDragOver = String(dragOverSubId) === String(m.id) && String(draggingSubId) !== String(m.id);

                    return (
                      <div
                        id={`subdoc-card-${m.id}`}
                        key={m.id}
                        draggable
                        onDragStart={(e) => {
                          e.stopPropagation();
                          setDraggingSubId(m.id);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', `subdoc:${m.id}`);
                        }}
                        onDragOver={(e) => {
                          if (draggingSubId) {
                            e.preventDefault();
                            e.stopPropagation();
                            e.dataTransfer.dropEffect = 'move';
                            if (String(dragOverSubId) !== String(m.id)) setDragOverSubId(m.id);
                          }
                        }}
                        onDragLeave={() => {
                          if (String(dragOverSubId) === String(m.id)) setDragOverSubId(null);
                        }}
                        onDrop={(e) => {
                          e.stopPropagation();
                          const data = e.dataTransfer.getData('text/plain') || '';
                          if (data.startsWith('subdoc:')) {
                            e.preventDefault();
                            handleReorderSubdocs(manuals, data.replace('subdoc:', ''), m.id);
                          }
                          setDraggingSubId(null);
                          setDragOverSubId(null);
                        }}
                        onDragEnd={() => {
                          setDraggingSubId(null);
                          setDragOverSubId(null);
                        }}
                        className={`bg-white border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group ${
                          isSubDragging ? 'opacity-50' : ''
                        } ${
                          isSubDragOver
                            ? 'border-[#0f4369] ring-2 ring-[#0f4369]/25'
                            : 'border-[#1c1c19]/12'
                        }`}
                      >
                        <div
                          className="p-3 flex justify-between items-center gap-2 cursor-pointer hover:bg-[#fcf9f4]"
                          onClick={() => toggleItem(m.id)}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              onClick={(e) => e.stopPropagation()}
                              className="text-[#72777f]/50 hover:text-[#1c1c19] cursor-grab active:cursor-grabbing shrink-0"
                              title="Arrastrar para reordenar"
                            >
                              <GripVertical size={13} />
                            </span>
                            <div className="w-8 h-8 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/10 text-[#0f4369] flex items-center justify-center shrink-0">
                              <FileText size={14} />
                            </div>
                            <div className="min-w-0">
                              <span className="text-xs font-semibold block truncate text-[#1c1c19] group-hover:text-[#0f4369] transition-colors">
                                {m.title}
                              </span>
                              <span className="text-[11px] text-[#72777f] block">
                                {estimateReadingTime(null, m.manual)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => toggleItem(m.id)}
                              className="p-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white transition-all"
                              title="Expandir contenido"
                            >
                              <ChevronDown size={12} className={`transition-transform duration-200 ${expandedItems[m.id] ? 'rotate-180' : ''}`} />
                            </button>

                            <button
                              onClick={() => navigate(`/resourceView/${m.id}`)}
                              className="p-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white transition-all"
                              title="Ver detalles completos"
                            >
                              <Eye size={12} />
                            </button>

                            {isUnlocked && showFullProtocolActions && (
                              <div className="flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => navigate(`/admin/resourceEdit/${m.id}`)}
                                  className="p-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white transition-all"
                                  title="Editar"
                                >
                                  <Edit3 size={12} />
                                </button>
                                <button
                                  onClick={() => onDelete(m.id)}
                                  className="p-1.5 rounded-lg bg-white border border-red-200 text-red-500 hover:bg-red-500 hover:text-white transition-all"
                                  title="Eliminar"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {expandedItems[m.id] && (
                          <div className="border-t border-[#1c1c19]/10">
                            <InlineResourceViewer resource={m} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Plantillas de Descarga */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-[#1c1c19]/12 pb-2">
                <div className="flex items-center gap-2">
                  <FileDown size={15} className="text-[#0f4369]" />
                  <span className="text-xs font-bold text-[#1c1c19]">Plantillas de Descarga</span>
                  <span className="text-[11px] text-[#72777f]">({templates.length})</span>
                </div>
                {isUnlocked && showFullProtocolActions && (
                  <button
                    onClick={() => onAddChild('Plantilla', protocol.id)}
                    className="p-1.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0c3654] transition-colors"
                    title="Añadir Plantilla"
                  >
                    <Plus size={12} />
                  </button>
                )}
              </div>
              {templates.length === 0 ? (
                <p className="text-xs text-[#72777f] p-4 bg-white border border-dashed border-[#1c1c19]/15 rounded-xl text-center">
                  No hay plantillas vinculadas.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {templates.map(t => {
                    const isSubDragging = String(draggingSubId) === String(t.id);
                    const isSubDragOver = String(dragOverSubId) === String(t.id) && String(draggingSubId) !== String(t.id);

                    return (
                      <div
                        id={`subdoc-card-${t.id}`}
                        key={t.id}
                        draggable
                        onDragStart={(e) => {
                          e.stopPropagation();
                          setDraggingSubId(t.id);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', `subdoc:${t.id}`);
                        }}
                        onDragOver={(e) => {
                          if (draggingSubId) {
                            e.preventDefault();
                            e.stopPropagation();
                            e.dataTransfer.dropEffect = 'move';
                            if (String(dragOverSubId) !== String(t.id)) setDragOverSubId(t.id);
                          }
                        }}
                        onDragLeave={() => {
                          if (String(dragOverSubId) === String(t.id)) setDragOverSubId(null);
                        }}
                        onDrop={(e) => {
                          e.stopPropagation();
                          const data = e.dataTransfer.getData('text/plain') || '';
                          if (data.startsWith('subdoc:')) {
                            e.preventDefault();
                            handleReorderSubdocs(templates, data.replace('subdoc:', ''), t.id);
                          }
                          setDraggingSubId(null);
                          setDragOverSubId(null);
                        }}
                        onDragEnd={() => {
                          setDraggingSubId(null);
                          setDragOverSubId(null);
                        }}
                        className={`bg-white border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group ${
                          isSubDragging ? 'opacity-50' : ''
                        } ${
                          isSubDragOver
                            ? 'border-[#0f4369] ring-2 ring-[#0f4369]/25'
                            : 'border-[#1c1c19]/12'
                        }`}
                      >
                        <div
                          className="p-3 flex justify-between items-center gap-2 cursor-pointer hover:bg-[#fcf9f4]"
                          onClick={() => toggleItem(t.id)}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              onClick={(e) => e.stopPropagation()}
                              className="text-[#72777f]/50 hover:text-[#1c1c19] cursor-grab active:cursor-grabbing shrink-0"
                              title="Arrastrar para reordenar"
                            >
                              <GripVertical size={13} />
                            </span>
                            <div className="w-8 h-8 rounded-lg bg-[#0f4369] text-white flex items-center justify-center shrink-0">
                              <Download size={14} />
                            </div>
                            <div className="min-w-0">
                              <span className="text-xs font-semibold block truncate text-[#1c1c19] group-hover:text-[#0f4369] transition-colors">
                                {t.title}
                              </span>
                              <span className="text-[11px] text-[#72777f] block">
                                Plantilla descargable
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => toggleItem(t.id)}
                              className="p-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white transition-all"
                              title="Expandir contenido"
                            >
                              <ChevronDown size={12} className={`transition-transform duration-200 ${expandedItems[t.id] ? 'rotate-180' : ''}`} />
                            </button>

                            {t.url ? (
                              <a
                                href={t.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0c3654] transition-colors"
                                title="Descargar desde Drive"
                              >
                                <Download size={12} />
                              </a>
                            ) : (
                              <span className="text-[11px] font-medium bg-red-50 border border-red-200 text-red-600 px-1.5 py-0.5 rounded-md">
                                Sin URL
                              </span>
                            )}

                            <button
                              onClick={() => navigate(`/resourceView/${t.id}`)}
                              className="p-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white transition-all"
                              title="Ver detalles"
                            >
                              <Eye size={12} />
                            </button>

                            {isUnlocked && showFullProtocolActions && (
                              <div className="flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => navigate(`/admin/resourceEdit/${t.id}`)}
                                  className="p-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white transition-all"
                                  title="Editar"
                                >
                                  <Edit3 size={12} />
                                </button>
                                <button
                                  onClick={() => onDelete(t.id)}
                                  className="p-1.5 rounded-lg bg-white border border-red-200 text-red-500 hover:bg-red-500 hover:text-white transition-all"
                                  title="Eliminar"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {expandedItems[t.id] && (
                          <div className="border-t border-[#1c1c19]/10">
                            <InlineResourceViewer resource={t} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Requisitos de Información if any */}
            {hasRequirements && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#1c1c19]/12 pb-2">
                  <div className="flex items-center gap-2">
                    <FileText size={15} className="text-emerald-600" />
                    <span className="text-xs font-bold text-[#1c1c19]">Requisitos Asociados</span>
                    <span className="text-[11px] text-[#72777f]">({requirements.length})</span>
                  </div>
                  {isUnlocked && showFullProtocolActions && (
                    <button
                      onClick={() => onAddChild('Requisito', protocol.id)}
                      className="p-1.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0c3654] transition-colors"
                      title="Añadir Requisito"
                    >
                      <Plus size={12} />
                    </button>
                  )}
                </div>
                <div className="space-y-2.5">
                  {requirements.map(req => {
                    const isSubDragging = String(draggingSubId) === String(req.id);
                    const isSubDragOver = String(dragOverSubId) === String(req.id) && String(draggingSubId) !== String(req.id);

                    return (
                      <div
                        id={`subdoc-card-${req.id}`}
                        key={req.id}
                        draggable
                        onDragStart={(e) => {
                          e.stopPropagation();
                          setDraggingSubId(req.id);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', `subdoc:${req.id}`);
                        }}
                        onDragOver={(e) => {
                          if (draggingSubId) {
                            e.preventDefault();
                            e.stopPropagation();
                            e.dataTransfer.dropEffect = 'move';
                            if (String(dragOverSubId) !== String(req.id)) setDragOverSubId(req.id);
                          }
                        }}
                        onDragLeave={() => {
                          if (String(dragOverSubId) === String(req.id)) setDragOverSubId(null);
                        }}
                        onDrop={(e) => {
                          e.stopPropagation();
                          const data = e.dataTransfer.getData('text/plain') || '';
                          if (data.startsWith('subdoc:')) {
                            e.preventDefault();
                            handleReorderSubdocs(requirements, data.replace('subdoc:', ''), req.id);
                          }
                          setDraggingSubId(null);
                          setDragOverSubId(null);
                        }}
                        onDragEnd={() => {
                          setDraggingSubId(null);
                          setDragOverSubId(null);
                        }}
                        className={`bg-white border border-l-4 border-l-emerald-500 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all group ${
                          isSubDragging ? 'opacity-50' : ''
                        } ${
                          isSubDragOver
                            ? 'border-[#0f4369] ring-2 ring-[#0f4369]/25'
                            : 'border-[#1c1c19]/12'
                        }`}
                      >
                        <div
                          className="p-3 flex justify-between items-center gap-2 cursor-pointer hover:bg-[#fcf9f4]"
                          onClick={() => toggleItem(req.id)}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              onClick={(e) => e.stopPropagation()}
                              className="text-[#72777f]/50 hover:text-[#1c1c19] cursor-grab active:cursor-grabbing shrink-0"
                              title="Arrastrar para reordenar"
                            >
                              <GripVertical size={13} />
                            </span>
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                              <FileText size={14} />
                            </div>
                            <div className="min-w-0">
                              <span className="text-xs font-semibold block truncate text-[#1c1c19] group-hover:text-[#0f4369] transition-colors">
                                {req.title}
                              </span>
                              <span className="text-[11px] text-[#72777f] block">
                                Requisito de información
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => toggleItem(req.id)}
                              className="p-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white transition-all"
                              title="Expandir contenido"
                            >
                              <ChevronDown size={12} className={`transition-transform duration-200 ${expandedItems[req.id] ? 'rotate-180' : ''}`} />
                            </button>

                            <button
                              onClick={() => navigate(`/resourceView/${req.id}`)}
                              className="p-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white transition-all"
                              title="Ver detalles"
                            >
                              <Eye size={12} />
                            </button>

                            {isUnlocked && showFullProtocolActions && (
                              <div className="flex items-center gap-1 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => navigate(`/admin/resourceEdit/${req.id}`)}
                                  className="p-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white transition-all"
                                  title="Editar"
                                >
                                  <Edit3 size={12} />
                                </button>
                                <button
                                  onClick={() => onDelete(req.id)}
                                  className="p-1.5 rounded-lg bg-white border border-red-200 text-red-500 hover:bg-red-500 hover:text-white transition-all"
                                  title="Eliminar"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {expandedItems[req.id] && (
                          <div className="border-t border-[#1c1c19]/10">
                            <InlineResourceViewer resource={req} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
