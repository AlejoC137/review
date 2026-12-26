import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../services/supabaseClient';
import { Layers, Plus, Trash2, Edit, Check, X, Copy, FileText } from 'lucide-react';

// Placeholder for the actual composer that will be built in Phase 3
function DocumentComposer({ documentId }) {
  return (
    <div className="flex-1 w-full h-full flex items-center justify-center bg-[#fcf9f4] p-8">
      <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-sm p-10 text-center max-w-md">
        <div className="w-12 h-12 rounded-xl bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center mx-auto mb-4">
          <Layers size={22} />
        </div>
        <h2 className="text-lg font-semibold text-[#1c1c19] mb-1.5">Compositor de Documento</h2>
        <p className="text-xs text-[#72777f] font-mono mb-1">ID: {documentId}</p>
        <p className="text-xs text-[#72777f]">Modo de edición de grilla en construcción (Fase 3)</p>
      </div>
    </div>
  );
}

export default function DocumentComposerManager() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  useNavigate();

  const projectId = searchParams.get('project');
  const activeDocId = searchParams.get('doc');

  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState("");
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [cloneName, setCloneName] = useState("");
  const [cloneSourceId, setCloneSourceId] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (user && projectId) {
      fetchDocuments();
    } else if (!projectId) {
      setLoading(false);
    }
  }, [user, projectId]);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('admin_documents')
        .select('*')
        .eq('user_id', user.id)
        .eq('project_id', projectId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      let loadedDocs = data || [];

      if (loadedDocs.length === 0) {
        const defaultDoc = {
          project_id: projectId,
          user_id: user.id,
          title: "Documento Principal",
          type: "compositor",
          content: JSON.stringify({
            pages: [{ id: 'PAGE_1', left: [], center: [], right: [] }]
          })
        };
        const { data: newDocData, error: insertError } = await supabase
          .from('admin_documents')
          .insert([defaultDoc])
          .select();

        if (!insertError && newDocData) {
          loadedDocs = newDocData;
        }
      }

      setDocuments(loadedDocs);

      if (!activeDocId || !loadedDocs.some(d => String(d.id) === activeDocId)) {
        if (loadedDocs.length > 0) {
          setSearchParams({ project: projectId, doc: loadedDocs[0].id }, { replace: true });
        }
      }
    } catch (err) {
      console.error("Error loading documents list:", err);
    } finally {
      setLoading(false);
    }
  };

  const activeDoc = documents.find(d => String(d.id) === activeDocId) || documents[0];

  const startEditName = () => {
    if (!activeDoc) return;
    setEditedName(activeDoc.title);
    setIsEditingName(true);
  };

  const saveEditedName = async () => {
    if (!editedName.trim() || !activeDoc) return;
    try {
      const { error } = await supabase
        .from("admin_documents")
        .update({ title: editedName.trim() })
        .eq("id", activeDoc.id);

      if (error) throw error;

      setDocuments(documents.map(d => d.id === activeDoc.id ? { ...d, title: editedName.trim() } : d));
      setIsEditingName(false);
    } catch (err) {
      console.error("Error updating name:", err);
      alert("Error al actualizar el nombre");
    }
  };

  const handleCloneMenu = async () => {
    if (!cloneSourceId) return;
    const sourceDoc = documents.find(d => String(d.id) === String(cloneSourceId));
    if (!sourceDoc) return;

    const finalName = cloneName.trim() || `Copia de ${sourceDoc.title}`;
    setIsCreating(true);
    try {
      const newDoc = {
        project_id: projectId,
        user_id: user.id,
        title: finalName,
        type: sourceDoc.type || "compositor",
        content: sourceDoc.content
      };

      const { data, error } = await supabase
        .from("admin_documents")
        .insert([newDoc])
        .select();

      if (error) throw error;

      setShowCloneModal(false);
      setCloneName("");

      if (data && data.length > 0) {
        setSearchParams({ project: projectId, doc: data[0].id });
        await fetchDocuments();
      }
    } catch (err) {
      console.error("Error cloning document:", err);
      alert("Error al clonar");
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteDoc = async () => {
    if (!activeDoc) return;
    if (documents.length <= 1) {
      alert("Debe existir al menos un documento en el proyecto.");
      return;
    }

    if (!window.confirm(`¿Estás seguro de eliminar el documento "${activeDoc.title}"?`)) {
      return;
    }

    try {
      const { error } = await supabase.from("admin_documents").delete().eq("id", activeDoc.id);
      if (error) throw error;

      const remainingDocs = documents.filter(d => d.id !== activeDoc.id);
      if (remainingDocs.length > 0) {
        setSearchParams({ project: projectId, doc: remainingDocs[0].id });
      }
      await fetchDocuments();
    } catch (err) {
      console.error("Error deleting document:", err);
      alert("Error al eliminar");
    }
  };

  if (!projectId) {
    return (
      <div className="flex-1 w-full flex flex-col items-center justify-center min-h-screen bg-[#fcf9f4] p-6">
        <div className="bg-white p-8 rounded-xl border border-[#1c1c19]/12 shadow-sm text-sm font-medium text-[#1c1c19]">
          Falta el parámetro <span className="font-mono text-[#0f4369]">?project=</span> en la URL
        </div>
      </div>
    );
  }

  if (loading && documents.length === 0) {
    return (
      <div className="flex-1 w-full flex flex-col items-center justify-center min-h-screen bg-[#fcf9f4] text-xs font-medium text-[#72777f] animate-pulse">
        Cargando gestor de documentos...
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-[#fcf9f4] relative">
      {/* Barra de Controles */}
      <div className="flex-none w-full z-[120] bg-white border-b border-[#1c1c19]/12 text-[#1c1c19] h-16 flex items-center justify-between px-5 shadow-sm print:hidden">
        {/* Lado Izquierdo */}
        <div className="flex items-center gap-3.5 shrink-0">
          <div className="flex items-center gap-1.5 bg-[#0f4369] text-white font-medium text-xs px-3 py-1.5 rounded-lg shadow-sm">
            <Layers size={14} />
            <span>Docs</span>
          </div>

          <div className="flex items-center gap-2">
            {isEditingName ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  className="h-8 border border-[#1c1c19]/20 rounded-lg text-sm bg-[#fcf9f4] px-2.5 max-w-[220px] outline-none focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveEditedName();
                    if (e.key === "Escape") setIsEditingName(false);
                  }}
                />
                <button
                  onClick={saveEditedName}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg p-1.5 transition-colors"
                >
                  <Check size={14} />
                </button>
                <button
                  onClick={() => setIsEditingName(false)}
                  className="bg-[#f6f3ee] hover:bg-[#ebe7df] text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg p-1.5 transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-sm text-[#1c1c19] max-w-[240px] truncate">
                  {activeDoc?.title || 'Documento'}
                </span>
                <button
                  onClick={startEditName}
                  className="hover:bg-[#f6f3ee] p-1.5 rounded-lg transition-colors text-[#72777f] hover:text-[#0f4369]"
                  title="Renombrar documento"
                >
                  <Edit size={14} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Centro: Pestañas */}
        <div className="flex-1 mx-5 flex items-center justify-start overflow-x-auto gap-1.5 py-2 custom-scrollbar scroll-smooth">
          {documents.map((d) => {
            const isActive = String(d.id) === String(activeDoc?.id);
            return (
              <button
                key={d.id}
                onClick={() => {
                  setSearchParams({ project: projectId, doc: d.id });
                  setIsEditingName(false);
                }}
                className={`flex items-center gap-1.5 shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                  isActive
                    ? "bg-[#0f4369] text-white border-[#0f4369] shadow-sm"
                    : "bg-[#fcf9f4] text-[#1c1c19] border-[#1c1c19]/12 hover:bg-[#f6f3ee]"
                }`}
              >
                <FileText size={13} />
                <span>{d.title}</span>
              </button>
            );
          })}
        </div>

        {/* Lado Derecho */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => {
              setCloneSourceId(activeDoc?.id || (documents[0]?.id));
              setShowCloneModal(true);
            }}
            className="bg-white hover:bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg font-medium text-xs h-9 px-3.5 transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Plus size={14} />
            <span className="hidden sm:inline">Clonar</span>
          </button>

          <button
            onClick={handleDeleteDoc}
            className="bg-white hover:bg-red-50 text-red-600 border border-red-200 rounded-lg h-9 px-3 transition-colors flex items-center"
            title="Eliminar documento"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Renderizado del Documento */}
      {activeDoc && (
        <DocumentComposer documentId={activeDoc.id} documentData={activeDoc} />
      )}

      {/* Modal Clonar */}
      {showCloneModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#1c1c19]/50 backdrop-blur-sm p-4">
          <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 bg-[#f6f3ee] border-b border-[#1c1c19]/12">
              <h3 className="font-semibold text-base flex items-center gap-2 text-[#1c1c19]">
                <Copy size={17} className="text-[#0f4369]" />
                <span>Clonar Documento</span>
              </h3>
              <button
                onClick={() => setShowCloneModal(false)}
                className="p-1.5 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-[#1c1c19]/5 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-medium text-[#72777f] mb-1.5 block">
                  Nombre del nuevo documento
                </label>
                <input
                  type="text"
                  value={cloneName}
                  onChange={(e) => setCloneName(e.target.value)}
                  placeholder="Ej: Especificaciones Eléctricas"
                  className="border border-[#1c1c19]/15 rounded-lg text-sm bg-[#fcf9f4] w-full px-3.5 py-2.5 outline-none focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#72777f] mb-1.5 block">
                  Copiar estructura de
                </label>
                <select
                  value={cloneSourceId}
                  onChange={(e) => setCloneSourceId(e.target.value)}
                  className="w-full border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] px-3.5 py-2.5 text-sm outline-none focus:bg-white focus:border-[#0f4369]"
                >
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#f6f3ee] border-t border-[#1c1c19]/12 flex gap-3 justify-end">
              <button
                onClick={() => setShowCloneModal(false)}
                className="bg-white hover:bg-[#fcf9f4] text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg font-medium text-xs px-4 py-2 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleCloneMenu}
                disabled={isCreating}
                className="bg-[#0f4369] hover:bg-[#0a314e] text-white rounded-lg font-medium text-xs px-5 py-2 transition-colors shadow-sm disabled:opacity-50"
              >
                {isCreating ? "Clonando..." : "Crear clon"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
