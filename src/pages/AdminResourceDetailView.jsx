import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useResources } from '../hooks/useResources';
import { useAuth } from '../context/AuthContext';
import { useMediaServer } from '../context/MediaServerContext';
import ResourcePlaceholder from '../components/ui/ResourcePlaceholder';
import {
  ArrowLeft,
  ExternalLink,
  Image as ImageIcon,
  Box,
  Edit2,
  Save,
  X,
  Trash2,
  Database,
  Link as LinkIcon,
  Search,
  Eye,
  Sparkles,
  Copy,
  Check,
  Loader2
} from 'lucide-react';
import { RESOURCE_CATEGORIES } from '../services/sareNames';
import ContentBlockEditor from '../components/modules/ContentBlockEditor';
import { buildTreeFromFlatNodes } from '../utils/schemaUtils';
import { supabase } from '../services/supabaseClient';

// --- SUB-COMPONENT: BLOCKS AI IMPORT MODAL ---
const BlocksAiImportModal = ({ isOpen, onClose, onImport, resourceTitle, associatedEsquemas }) => {
  const [jsonInput, setJsonInput] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const buildSchemaTreeMarkdown = (node, depth = 0) => {
    if (!node) return '';
    let md = '  '.repeat(depth) + '- ' + (node.name || 'Nodo sin nombre') + '\n';
    if (node.description) {
      md += '  '.repeat(depth + 1) + '* Descripción: ' + node.description.replace(/\n/g, ' ') + '\n';
    }
    if (node.children && node.children.length > 0) {
      node.children.forEach(child => {
        md += buildSchemaTreeMarkdown(child, depth + 1);
      });
    }
    return md;
  };

  const handleCopyPrompt = async () => {
    let schemaContext = '1. Toma como referencia la estructura estándar de un BEP (BIM Execution Plan) para organizar la información.';
    if (associatedEsquemas && associatedEsquemas.length > 0) {
      schemaContext = '1. Toma como referencia la siguiente estructura del esquema BIM de nuestro entorno para contextualizar y organizar la información:\n';
      const uniqueEsquemas = [];
      associatedEsquemas.forEach(a => {
        if (!uniqueEsquemas.find(e => e.esquema_id === a.esquema_id)) {
          uniqueEsquemas.push(a);
        }
      });
      for (const esq of uniqueEsquemas) {
        const { data: nodes } = await supabase
          .from('esquema_nodes')
          .select('*')
          .eq('esquema_id', esq.esquema_id);

        if (nodes && nodes.length > 0) {
          const tree = buildTreeFromFlatNodes(nodes);
          if (tree) {
            schemaContext += buildSchemaTreeMarkdown(tree, 1);
          }
        }
      }
    }

    const masterPrompt = `Eres un experto técnico y BIM Manager. Tu objetivo es redactar el contenido para un documento BIM oficial titulado: "${resourceTitle}".

Instrucciones:
${schemaContext}
2. Genera SOLAMENTE la definición del documento y lineamientos generales. Ten en cuenta el contenido global y la existencia de manuales secundarios para cada uno de estos protocolos (los detalles operativos irán en los manuales, no aquí. Solo descríbelos de manera general).
3. NO incluyas fuentes bibliográficas ni enlaces externos.

Tu tarea es responder ÚNICA y EXCLUSIVAMENTE con un objeto JSON válido, sin Markdown extra (nada de \`\`\`json), siguiendo exactamente este esquema:

{
  "blocks": [
    {
      "type": "text",
      "content": "Contenido del bloque en formato Markdown (usa # para títulos, listas, negritas, etc.)"
    }
  ]
}

Genera los bloques que consideres necesarios para separar estas secciones generales. Recuerda escapar correctamente las comillas dobles y saltos de línea en el JSON.`;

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

      if (!parsed.blocks || !Array.isArray(parsed.blocks)) {
        throw new Error("El JSON debe contener un arreglo 'blocks'.");
      }

      const validatedBlocks = parsed.blocks.map((b, i) => ({
        type: b.type || 'text',
        content: b.content || '',
        id: `ai-${Date.now()}-${i}`
      }));

      setPreviewData({ blocks: validatedBlocks });
    } catch (err) {
      setError("Error al parsear JSON. Asegúrate de copiar solo el formato JSON válido. Detalles: " + err.message);
    }
  };

  const handleImport = () => {
    onImport(previewData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-[#1c1c19]/55 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#1c1c19]/12 shadow-2xl w-full max-w-3xl my-8 flex flex-col max-h-[90vh] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#1c1c19]/12 bg-[#f6f3ee] flex justify-between items-center flex-none">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#1c1c19]">Importador de contenido con IA</h3>
              <p className="text-xs text-[#72777f]">Genera bloques Markdown a partir del título y esquemas vinculados</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white transition-all"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded-md bg-[#0f4369] text-white text-[11px] font-semibold">Paso 1</span>
              <h4 className="text-sm font-semibold text-[#1c1c19]">Generar y copiar prompt</h4>
            </div>

            <div className="p-4 rounded-xl bg-[#fcf9f4] border border-[#1c1c19]/12">
              <p className="text-[11px] text-[#72777f]">La IA desarrollará el contenido basado en este título:</p>
              <p className="text-sm font-semibold text-[#0f4369] mt-1">{resourceTitle}</p>
            </div>

            <button
              onClick={handleCopyPrompt}
              className={`w-full py-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-all shadow-sm
                ${copied
                  ? 'bg-[#16a34a] text-white'
                  : 'bg-[#0f4369] text-white hover:bg-[#0c3554]'}`}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Prompt copiado al portapapeles' : 'Copiar prompt de contenido'}
            </button>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#1c1c19]/10">
            <div className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded-md bg-[#0f4369] text-white text-[11px] font-semibold">Paso 2</span>
              <h4 className="text-sm font-semibold text-[#1c1c19]">Pegar y validar resultado</h4>
            </div>

            <div>
              <label className="block text-xs text-[#72777f] mb-1.5">Pega el JSON generado por la IA aquí:</label>
              <textarea
                value={jsonInput}
                onChange={e => { setJsonInput(e.target.value); setPreviewData(null); setError(null); }}
                placeholder="{ ... }"
                className="w-full bg-[#1c1c19] text-[#4ade80] font-mono rounded-xl border border-[#1c1c19]/15 p-4 text-xs focus:outline-none min-h-[150px] custom-scrollbar"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-[#fee2e2]/80 text-[#991b1b] text-xs border border-[#dc2626]/25">
                {error}
              </div>
            )}

            {!previewData ? (
              <button
                onClick={handleValidate}
                disabled={!jsonInput.trim()}
                className="w-full py-2.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/12 text-xs font-medium flex items-center justify-center gap-2 hover:bg-[#eae5dc] disabled:opacity-50 transition-all"
              >
                <Check size={15} /> Validar JSON
              </button>
            ) : (
              <div className="rounded-xl bg-[#f6f3ee] border border-[#1c1c19]/12 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1c1c19]">Vista previa</span>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white text-[#0f4369] border border-[#1c1c19]/10">
                    {previewData.blocks.length} bloques encontrados
                  </span>
                </div>

                <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                  {previewData.blocks.map((b, i) => (
                    <div key={i} className="rounded-lg border border-[#1c1c19]/10 p-2.5 bg-white text-[11px] font-mono text-[#72777f] line-clamp-2">
                      {b.content}
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleImport}
                  className="w-full py-2.5 rounded-lg bg-[#0f4369] hover:bg-[#0c3554] text-white text-xs font-medium flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <Save size={15} /> Confirmar e insertar bloques
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default function AdminResourceDetailView() {
  const { resourceId } = useParams();
  const navigate = useNavigate();
  const {
    fetchResourceById,
    updateResource,
    deleteResource,
    fetchResourceBlocks,
    updateResourceBlocks,
    uploadResourceImage
  } = useResources();
  const { isAdmin, isBimManager } = useAuth();
  const { resolveMediaUrl } = useMediaServer();

  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(true);
  const [formData, setFormData] = useState({});
  const [blocks, setBlocks] = useState([]);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [useNewEditor, setUseNewEditor] = useState(() => {
    return localStorage.getItem('global_use_new_editor') === 'true';
  });

  useEffect(() => {
    if (blocks && blocks.length > 0) {
      const hasAdvanced = blocks.some(b =>
        b.type === 'page-break' ||
        b.type === 'spacer' ||
        (b.width && b.width !== '1' && b.width !== '100%') ||
        b.padding ||
        b.margin ||
        (b.align && b.align !== 'justify' && b.align !== 'center') ||
        b.caption
      );
      if (hasAdvanced) {
        setUseNewEditor(true);
      }
    }
  }, [blocks]);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploadingImage(true);
    try {
      const publicUrl = await uploadResourceImage(file);
      setFormData({ ...formData, image_url: publicUrl });
    } catch {
      alert("Error al subir la imagen. Inténtalo de nuevo.");
    } finally {
      setIsUploadingImage(false);
    }
  };

  const [associatedEsquemas, setAssociatedEsquemas] = useState([]);
  const [showAggregator, setShowAggregator] = useState(false);
  const [allEsquemaNodes, setAllEsquemaNodes] = useState([]);
  const [searchEsquema, setSearchEsquema] = useState('');
  const [allProtocols, setAllProtocols] = useState([]);

  useEffect(() => {
    async function loadResource() {
      const data = await fetchResourceById(resourceId);
      if (data) {
        setResource(data);
        setFormData(data);

        const blockData = await fetchResourceBlocks(resourceId);
        if (blockData && blockData.length > 0) {
          setBlocks(blockData);
        } else if (data.manual) {
          setBlocks([{ type: 'text', content: data.manual, id: 'migrated-manual' }]);
        }

        fetchAssociatedEsquemas(data.id);
      } else {
        navigate('/admin/resources');
      }
      setLoading(false);
    }
    loadResource();
  }, [resourceId, fetchResourceById, fetchResourceBlocks, navigate]);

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

        return {
          esquema_id: esq.id,
          esquema_name: esq.name,
          node_id: link.node_id,
          node_name: nodeNameMap[link.node_id] || `[Eliminado] ${link.node_id}`
        };
      }).filter(Boolean);

      setAssociatedEsquemas(formatted);
    } else {
      setAssociatedEsquemas([]);
    }
  };

  const fetchAllNodes = async () => {
    const { data } = await supabase
      .from('esquema_nodes')
      .select('id, name, esquema_id, esquemas ( name )');
    if (data) {
      const flattened = data.map(node => ({
        esquema_id: node.esquema_id,
        esquema_name: node.esquemas?.name || 'Esquema',
        node_id: node.id,
        node_name: node.name
      }));
      setAllEsquemaNodes(flattened);
    }
  };

  const fetchProtocols = async () => {
    const { data } = await supabase
      .from('resources')
      .select('id, title')
      .eq('category', 'Protocolo');
    if (data) setAllProtocols(data);
  };

  const handleLinkEsquemaNode = async (node) => {
    if (associatedEsquemas.find(a => a.esquema_id === node.esquema_id && a.node_id === node.node_id)) {
      alert("Este nodo ya está asociado a este recurso.");
      return;
    }

    const { error } = await supabase.from('esquema_nodes_resources').insert([{
      esquema_id: node.esquema_id,
      node_id: node.node_id,
      resource_id: resource.id
    }]);

    if (!error) {
      setAssociatedEsquemas(prev => [...prev, node]);
      setSearchEsquema('');
    }
  };

  const handleUnlinkEsquemaNode = async (esquemaId, nodeId) => {
    if (!window.confirm("¿Seguro que deseas desconectar este esquema de este recurso?")) return;
    const { error } = await supabase
      .from('esquema_nodes_resources')
      .delete()
      .eq('esquema_id', esquemaId)
      .eq('node_id', nodeId)
      .eq('resource_id', resource.id);

    if (!error) {
      setAssociatedEsquemas(prev => prev.filter(a => !(a.esquema_id === esquemaId && a.node_id === nodeId)));
    }
  };

  const handleSave = async () => {
    setIsEditing(false);
    try {
      const schemaData = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        url: formData.url,
        image_url: formData.image_url,
        manual: blocks.filter(b => b.type === 'text').map(b => b.content).join('\n\n'),
        sort_order: formData.sort_order || 0,
        published: formData.published === undefined ? true : formData.published,
        project_id: formData.project_id
      };

      const updated = await updateResource(resourceId, schemaData);
      await updateResourceBlocks(resourceId, blocks);
      setResource(updated);
    } catch (e) {
      console.error(e);
      alert("Error al guardar los detalles del recurso.");
    }
  };

  const handleDelete = async () => {
    if (window.confirm("¿Estás seguro de que quieres borrar de forma permanente este recurso y sus dependencias?")) {
      try {
        await deleteResource(resourceId);
        navigate('/admin/resources');
      } catch {
        alert("Error al borrar el recurso.");
      }
    }
  };

  const handleCancel = async () => {
    setFormData(resource);
    const blockData = await fetchResourceBlocks(resourceId);
    if (blockData && blockData.length > 0) {
      setBlocks(blockData);
    } else if (resource.manual) {
      setBlocks([{ type: 'text', content: resource.manual, id: 'migrated-manual' }]);
    } else {
      setBlocks([]);
    }
    setIsEditing(false);
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center h-full gap-2 text-[#72777f]">
        <Loader2 size={24} className="animate-spin text-[#0f4369]" />
        <span className="text-xs font-medium">Cargando recurso...</span>
      </div>
    );
  }

  if (!resource) return null;

  return (
    <div className="min-h-full bg-[#fcf9f4] text-[#1c1c19] pb-20">
      {/* Sticky Toolbar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#1c1c19]/12 px-4 md:px-8 py-3.5 mb-8 shadow-sm print:hidden">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap min-w-0">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors border border-[#1c1c19]/12 rounded-lg px-3 py-1.5 bg-white"
            >
              <ArrowLeft size={14} />
              <span className="hidden sm:inline">Volver</span>
            </button>

            <span className="font-mono text-[11px] font-medium text-[#72777f] bg-[#f6f3ee] px-2.5 py-1 rounded-md border border-[#1c1c19]/10">
              ID: {resource.id.substring(0, 8)}
            </span>

            <div className="flex items-center gap-2">
              <Box size={15} className="text-[#0f4369]" />
              {isEditing ? (
                <select
                  value={formData.category || ''}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer focus:outline-none focus:border-[#0f4369]/40"
                >
                  {RESOURCE_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              ) : (
                <span className="text-xs font-medium text-[#0f4369] bg-[#0f4369]/8 px-2.5 py-1 rounded-full">
                  {resource.category}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => window.open(`/resource/${resourceId}`, '_blank')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#1c1c19] border border-[#1c1c19]/12 text-xs font-medium hover:bg-[#f6f3ee] transition-all"
              title="Ver vista pública del recurso"
            >
              <Eye size={13} />
              <span>Vista previa</span>
            </button>

            {isEditing && (
              <div className="flex bg-[#f6f3ee] p-0.5 rounded-lg border border-[#1c1c19]/12">
                <button
                  type="button"
                  onClick={() => {
                    if (useNewEditor) {
                      if (window.confirm("¿Seguro que deseas volver al editor clásico? Los espaciados, layouts de columna y bloques avanzados podrían no mostrarse correctamente en la edición.")) {
                        setUseNewEditor(false);
                        localStorage.setItem('global_use_new_editor', 'false');
                      }
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${!useNewEditor ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
                >
                  Clásico
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!useNewEditor) {
                      setUseNewEditor(true);
                      localStorage.setItem('global_use_new_editor', 'true');
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${useNewEditor ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
                >
                  Avanzado
                </button>
              </div>
            )}

            {isEditing && (
              <button
                onClick={() => setIsAiModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f5f3ff] text-[#6d28d9] border border-[#6d28d9]/20 text-xs font-medium hover:bg-[#ede9fe] transition-all"
              >
                <Sparkles size={13} />
                <span>Importar IA</span>
              </button>
            )}

            {isEditing && (
              <button
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#dc2626]/25 text-xs font-medium text-[#dc2626] bg-white hover:bg-[#fee2e2] transition-colors"
              >
                <Trash2 size={13} />
                <span>Eliminar</span>
              </button>
            )}

            {isEditing && (
              <button
                onClick={handleCancel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1c1c19]/12 text-xs font-medium bg-white text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors"
              >
                <X size={13} />
                <span>Cancelar</span>
              </button>
            )}

            <button
              onClick={() => {
                if (isEditing) {
                  handleSave();
                } else {
                  setIsEditing(true);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium bg-[#0f4369] text-white hover:bg-[#0c3554] shadow-sm transition-all"
            >
              {isEditing ? (
                <><Save size={13} /> <span>Guardar</span></>
              ) : (
                <><Edit2 size={13} /> <span>Editar</span></>
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 md:px-8 space-y-8">
        {/* Main Resource Card */}
        <section className="bg-white rounded-2xl border border-[#1c1c19]/12 shadow-sm overflow-hidden">
          {/* Hero Image */}
          <div className="relative border-b border-[#1c1c19]/10">
            <div className="h-56 sm:h-80 w-full bg-[#f6f3ee] flex items-center justify-center overflow-hidden">
              {(isEditing ? formData.image_url : resource.image_url) ? (
                <img
                  src={resolveMediaUrl(isEditing ? formData.image_url : resource.image_url)}
                  alt={resource.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <ResourcePlaceholder seed={resource.id} iconSize={56} />
              )}
            </div>
            <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm border border-[#1c1c19]/12 text-[11px] font-medium text-[#0f4369] shadow-sm">
              Archivo de recurso
            </span>
          </div>

          <div className="p-6 md:p-8 space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#0f4369] bg-[#0f4369]/8 px-2.5 py-0.5 rounded-full">
                {isEditing ? formData.category : resource.category}
              </span>
              <span className="text-[#72777f]/50">·</span>
              <span className="text-xs font-mono text-[#72777f]">
                {resource.id.substring(0, 8)}
              </span>
            </div>

            {isEditing ? (
              <input
                type="text"
                value={formData.title || ''}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-xl px-4 py-3 text-xl md:text-3xl text-[#1c1c19] font-bold focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                placeholder="Título del recurso..."
              />
            ) : (
              <h1 className="text-2xl md:text-4xl text-[#1c1c19] font-bold tracking-tight leading-tight max-w-4xl">
                {resource.title}
              </h1>
            )}

            {isEditing && (
              <div className="p-5 rounded-xl bg-[#fcf9f4] border border-[#1c1c19]/12 space-y-3">
                <label className="text-xs font-semibold text-[#1c1c19] block">Imagen de portada (URL o archivo)</label>
                <input
                  type="text"
                  value={formData.image_url || ''}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="https://..."
                  className="w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                />
                <div className="relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={isUploadingImage}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed z-10"
                  />
                  <div className={`flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#1c1c19]/25 px-4 py-3 text-xs font-medium transition-colors ${isUploadingImage ? 'bg-[#f6f3ee] text-[#72777f]' : 'bg-white text-[#0f4369] hover:bg-[#0f4369]/5'}`}>
                    {isUploadingImage ? (
                      <><Loader2 size={15} className="animate-spin" /> Subiendo imagen...</>
                    ) : (
                      <><ImageIcon size={15} /> Haz clic para seleccionar y subir imagen</>
                    )}
                  </div>
                </div>
              </div>
            )}

            {isEditing ? (
              <textarea
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full h-28 bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-xl px-4 py-3 text-[#1c1c19] text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                placeholder="Descripción breve del recurso..."
              />
            ) : (
              <p className="text-[#72777f] text-sm md:text-base max-w-3xl leading-relaxed border-l-2 border-[#0f4369] pl-4">
                {resource.description}
              </p>
            )}

            {isEditing && (
              <div className="p-4 rounded-xl bg-[#f6f3ee] border border-[#1c1c19]/10">
                <label className="flex items-center gap-3 cursor-pointer">
                  <div className="relative">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={formData.published}
                      onChange={(e) => setFormData({ ...formData, published: e.target.checked })}
                    />
                    <div className="w-10 h-5 bg-[#d1ccc4] rounded-full peer peer-checked:bg-[#0f4369] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-5" />
                  </div>
                  <span className="text-xs font-medium text-[#1c1c19]">Publicar documento (visible para usuarios)</span>
                </label>
              </div>
            )}

            {/* Metadata Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-[#1c1c19]/10 items-start">
              {/* Associated Esquemas */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-sm font-semibold text-[#1c1c19] flex items-center gap-2">
                    <Database size={16} className="text-[#0f4369]" />
                    Esquemas BIM asociados
                  </h3>
                  <button
                    onClick={() => {
                      fetchAllNodes();
                      setShowAggregator(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0f4369]/25 text-[#0f4369] bg-[#0f4369]/5 hover:bg-[#0f4369] hover:text-white text-xs font-medium transition-all"
                  >
                    <LinkIcon size={13} /> Vincular esquema
                  </button>
                </div>

                {associatedEsquemas.length === 0 ? (
                  <div className="p-5 rounded-xl border border-dashed border-[#1c1c19]/15 text-center bg-[#fcf9f4] text-xs text-[#72777f]">
                    No hay esquemas BIM asociados a este recurso.
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      {Array.from(new Set(associatedEsquemas.map(a => a.esquema_id))).map(id => {
                        const esq = associatedEsquemas.find(a => a.esquema_id === id);
                        return (
                          <button
                            key={id}
                            onClick={() => navigate(`/esquemas/${id}`)}
                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0c3554] shadow-sm transition-all"
                          >
                            <Database size={13} />
                            <span>{esq.esquema_name}</span>
                            <Eye size={12} className="opacity-75" />
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2">
                      {associatedEsquemas.map((assoc, i) => (
                        <div key={i} className="group rounded-xl bg-[#fcf9f4] border border-[#1c1c19]/12 p-3 flex items-center gap-3 hover:bg-white transition-all">
                          <div className="w-9 h-9 shrink-0 rounded-lg bg-white border border-[#1c1c19]/10 flex items-center justify-center text-[#0f4369]">
                            <Database size={16} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-[11px] font-medium text-[#0f4369] block truncate">
                              {assoc.esquema_name}
                            </span>
                            <h4 className="text-xs font-semibold text-[#1c1c19] truncate">
                              {assoc.node_name}
                            </h4>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => navigate(`/esquemas/${assoc.esquema_id}?selectedNode=${assoc.node_id}`)}
                              className="p-1.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0c3554] transition-all"
                              title="Ver en esquema"
                            >
                              <Eye size={13} />
                            </button>
                            <button
                              onClick={() => handleUnlinkEsquemaNode(assoc.esquema_id, assoc.node_id)}
                              className="p-1.5 rounded-lg border border-[#1c1c19]/12 text-[#72777f] hover:text-[#dc2626] hover:bg-[#fee2e2] opacity-0 group-hover:opacity-100 transition-all"
                              title="Desvincular"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Hierarchy & External URL */}
              <div className="bg-[#fcf9f4] rounded-xl border border-[#1c1c19]/12 p-5 space-y-5">
                {isEditing && (formData.category === 'Manual' || formData.category === 'Plantilla') && (
                  <div className="pb-4 border-b border-[#1c1c19]/10">
                    <label className="block text-xs font-medium text-[#0f4369] mb-1.5">
                      Protocolo maestro asociado (jerarquía)
                    </label>
                    <select
                      value={formData.image_url || ''}
                      onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                      onFocus={fetchProtocols}
                      className="w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                    >
                      <option value="">Ninguno (es un maestro)</option>
                      {allProtocols.map(p => (
                        <option key={p.id} value={p.id}>{p.title}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <span className="block text-xs font-medium text-[#72777f] mb-1.5">
                    URL externa / integración Drive
                  </span>
                  {isEditing ? (
                    <input
                      type="text"
                      value={formData.url || ''}
                      onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                      className="w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                      placeholder="https://..."
                    />
                  ) : resource.url ? (
                    <a
                      href={resource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 text-xs font-medium text-white bg-[#0f4369] hover:bg-[#0c3554] px-4 py-2.5 rounded-lg transition-colors shadow-sm w-full"
                    >
                      <ExternalLink size={14} />
                      Abrir recurso externo
                    </a>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-[#72777f] border border-dashed border-[#1c1c19]/15 rounded-lg px-4 py-2.5 bg-white">
                      <X size={13} /> Sin URL externa definida
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Documentation Blocks Section */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div>
              <h3 className="text-base font-semibold text-[#1c1c19]">Documentación del recurso</h3>
              <p className="text-xs text-[#72777f]">Edita, organiza o importa bloques de contenido Markdown</p>
            </div>
            {isEditing && (
              <button
                onClick={() => setIsAiModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#f5f3ff] text-[#6d28d9] border border-[#6d28d9]/20 text-xs font-medium hover:bg-[#ede9fe] transition-all"
              >
                <Sparkles size={14} /> Importar con IA
              </button>
            )}
          </div>

          <div className="bg-white/60 rounded-2xl border border-[#1c1c19]/10 p-4 md:p-6">
            <ContentBlockEditor
              blocks={blocks}
              onChange={setBlocks}
              onUploadImage={uploadResourceImage}
              isEditing={isEditing}
              useNewEditor={useNewEditor}
              setUseNewEditor={setUseNewEditor}
              hideModeSelector={true}
              projectId={resource?.project_id || ''}
            />
          </div>
        </section>
      </div>

      {/* BIM Schema Linker Aggregator */}
      {showAggregator && (
        <div className="fixed inset-0 z-[100] flex flex-col bg-[#fcf9f4]">
          <div className="bg-white border-b border-[#1c1c19]/12 px-6 py-4 sticky top-0 z-10 flex flex-wrap justify-between items-center gap-4 shadow-sm">
            <div>
              <h2 className="font-semibold text-[#1c1c19] text-base">Vinculador de esquemas BIM</h2>
              <p className="text-xs text-[#72777f] mt-0.5">Busca y vincula este recurso a un nodo específico de cualquier esquema.</p>
            </div>
            <button
              onClick={() => setShowAggregator(false)}
              className="px-4 py-2 rounded-lg bg-[#0f4369] hover:bg-[#0c3554] text-white text-xs font-medium transition-colors"
            >
              Cerrar
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 max-w-7xl mx-auto w-full space-y-5">
            <div className="relative">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#72777f]" />
              <input
                autoFocus
                value={searchEsquema}
                onChange={e => setSearchEsquema(e.target.value)}
                placeholder="Buscar nodo de esquema... (ej. ISO, MEP, LOD)"
                className="w-full pl-11 pr-4 py-3 rounded-xl bg-white border border-[#1c1c19]/12 shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-16">
              {allEsquemaNodes
                .filter(n => n.node_name.toLowerCase().includes(searchEsquema.toLowerCase()) || n.esquema_name.toLowerCase().includes(searchEsquema.toLowerCase()))
                .map((node, i) => {
                  const isLinked = associatedEsquemas.some(a => a.esquema_id === node.esquema_id && a.node_id === node.node_id);
                  return (
                    <div
                      key={`${node.esquema_id}-${node.node_id}-${i}`}
                      className={`bg-white rounded-xl border p-4 flex flex-col justify-between transition-all ${isLinked ? 'border-[#1c1c19]/10 opacity-55' : 'border-[#1c1c19]/12 hover:border-[#0f4369]/40 hover:shadow-sm'}`}
                    >
                      <div className="mb-3.5">
                        <div className="flex items-center gap-1.5 mb-1">
                          <Database size={13} className="text-[#0f4369]" />
                          <span className="text-[11px] font-medium text-[#0f4369] truncate">{node.esquema_name}</span>
                        </div>
                        <h4 className="font-semibold text-xs text-[#1c1c19] line-clamp-2">{node.node_name}</h4>
                      </div>
                      <button
                        disabled={isLinked}
                        onClick={() => handleLinkEsquemaNode(node)}
                        className={`w-full py-2 rounded-lg text-xs font-medium transition-all ${isLinked ? 'bg-[#f6f3ee] text-[#72777f] cursor-not-allowed' : 'bg-[#0f4369] text-white hover:bg-[#0c3554]'}`}
                      >
                        {isLinked ? 'Vinculado' : 'Vincular nodo'}
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      <BlocksAiImportModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onImport={(data) => {
          setBlocks(prev => [...prev, ...data.blocks]);
        }}
        resourceTitle={resource.title}
        associatedEsquemas={associatedEsquemas}
      />
    </div>
  );
}
