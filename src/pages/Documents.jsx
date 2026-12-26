import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Plus, Search, FileText, Trash2, Edit3, Save, X, Printer,
  Loader2, Maximize2, Type, Receipt, Layers, FolderOpen,
  GripVertical, CheckCircle2, RotateCcw
} from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import MarkdownEditor from '../components/ui/MarkdownEditor';
import RevitSheetsManager from '../components/project/RevitSheetsManager';
import { useAuth } from '../context/AuthContext';
import { useSearchParams } from 'react-router-dom';

const PAGE_WIDTH = 816; // 8.5in * 96dpi
const PAGE_HEIGHT = 1056; // 11in * 96dpi

const CDE_STATES = [
  { id: 'ALL', label: 'Todos', short: 'Todos', droppable: false, badgeClass: 'bg-[#f6f3ee] text-[#493f36]' },
  { id: 'ADMIN', label: '00 Admin', short: 'Admin', droppable: true, badgeClass: 'bg-slate-100 text-slate-700' },
  { id: 'WIP', label: '01 WIP', short: 'WIP', droppable: true, badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200/70' },
  { id: 'SHARED', label: '02 Shared', short: 'Shared', droppable: true, badgeClass: 'bg-sky-50 text-[#0f4369] border border-sky-200/70' },
  { id: 'PUBLISHED', label: '03 Published', short: 'Published', droppable: true, badgeClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200/70' },
  { id: 'ARCHIVE', label: '04 Archive', short: 'Archive', droppable: true, badgeClass: 'bg-stone-100 text-stone-600 border border-stone-200/70' },
];

const CDE_STATE_MAP = Object.fromEntries(CDE_STATES.map((s) => [s.id, s]));

const DOC_TYPE_LABELS = {
  md: 'Markdown',
  quote: 'Propuesta BIM',
  invoice: 'Factura BIM',
  pdf: 'Documento PDF',
  gdoc: 'Google Doc',
};

const Documents = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('projectId');
  const storageKey = `review_cde_state_${projectId || 'GENERAL'}`;

  const [sectionMode, setSectionMode] = useState(searchParams.get('tab') === 'docs' ? 'docs' : 'sheets');
  const [projectName, setProjectName] = useState('');

  const [documents, setDocuments] = useState([]);
  const [activeTab, setActiveTab] = useState(null); // Stores the ID of the active document
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [editContent, setEditContent] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editType, setEditType] = useState('quote');
  const [editDate, setEditDate] = useState('');
  const [editAmount, setEditAmount] = useState(0);
  const [editProjectId, setEditProjectId] = useState('GENERAL');

  const [docWidth] = useState(8.5); // Useful for print calculation
  const [docScale, setDocScale] = useState(0.85); // Interface zoom
  const [docFontSize, setDocFontSize] = useState(12); // Real content font size
  const [docMargin, setDocMargin] = useState(24); // Document margin in px

  const [docSearch, setDocSearch] = useState('');
  const [cdeFilter, setCdeFilter] = useState('ALL');

  // LocalStorage-persisted manual CDE state overrides (no DB schema changes)
  const [cdeOverrides, setCdeOverrides] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // HTML5 Drag & Drop UI state
  const [draggedDocId, setDraggedDocId] = useState(null);
  const [dragOverState, setDragOverState] = useState(null);

  // Inline toast notification
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const [isCreating, setIsCreating] = useState(false);
  const [newDoc, setNewDoc] = useState({
    title: '',
    type: 'quote',
    doc_date: new Date().toISOString().split('T')[0],
    content: '# Nuevo Documento\n\nComienza a escribir aquí...',
    amount: 0,
    project_id: projectId || 'GENERAL'
  });

  // Sync CDE overrides when projectId changes
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setCdeOverrides(saved ? JSON.parse(saved) : {});
    } catch {
      setCdeOverrides({});
    }
  }, [storageKey]);

  // Cleanup toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const inferCdeState = useCallback((doc) => {
    if (!doc) return 'WIP';
    const text = `${doc.title || ''} ${doc.type || ''}`.toLowerCase();
    if (['quote', 'invoice'].includes(doc.type) || text.includes('admin') || text.includes('bep')) return 'ADMIN';
    if (text.includes('archiv') || text.includes('old')) return 'ARCHIVE';
    if (text.includes('publi') || doc.type === 'pdf') return 'PUBLISHED';
    if (text.includes('shared') || text.includes('compart') || doc.type === 'gdoc') return 'SHARED';
    if (text.includes('wip') || text.includes('borrador') || doc.type === 'md') return 'WIP';
    return 'WIP';
  }, []);

  const getDocCdeState = useCallback((doc) => {
    if (!doc) return 'WIP';
    const override = cdeOverrides[doc.id];
    if (override && CDE_STATE_MAP[override] && override !== 'ALL') {
      return override;
    }
    return inferCdeState(doc);
  }, [cdeOverrides, inferCdeState]);

  const moveDocumentToCde = useCallback((docId, targetState) => {
    if (!docId || !targetState || targetState === 'ALL' || !CDE_STATE_MAP[targetState]) return;
    const targetDoc = documents.find((d) => String(d.id) === String(docId));
    if (!targetDoc) return;

    const currentState = getDocCdeState(targetDoc);
    if (currentState === targetState) return;

    const nextOverrides = {
      ...cdeOverrides,
      [targetDoc.id]: targetState,
    };
    setCdeOverrides(nextOverrides);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextOverrides));
    } catch (err) {
      console.error('Error saving CDE state override:', err);
    }

    const label = CDE_STATE_MAP[targetState]?.label || targetState;
    showToast(`Movido a ${label}`);
  }, [documents, getDocCdeState, cdeOverrides, storageKey, showToast]);

  const cdeCounts = useMemo(() => {
    const counts = { ALL: documents.length, ADMIN: 0, WIP: 0, SHARED: 0, PUBLISHED: 0, ARCHIVE: 0 };
    documents.forEach((doc) => {
      const state = getDocCdeState(doc);
      if (counts[state] !== undefined) counts[state] += 1;
    });
    return counts;
  }, [documents, getDocCdeState]);

  const filteredDocuments = useMemo(() => {
    const term = docSearch.trim().toLowerCase();
    return documents.filter((doc) => {
      if (term) {
        const text = `${doc.title || ''} ${doc.type || ''}`.toLowerCase();
        if (!text.includes(term)) return false;
      }
      if (cdeFilter === 'ALL') return true;
      return getDocCdeState(doc) === cdeFilter;
    });
  }, [documents, docSearch, cdeFilter, getDocCdeState]);

  const handleDragStart = (e, docId) => {
    setDraggedDocId(String(docId));
    try {
      e.dataTransfer.setData('text/plain', String(docId));
      e.dataTransfer.effectAllowed = 'move';
    } catch {
      // Fallback via React state
    }
  };

  const handleDragEnd = () => {
    setDraggedDocId(null);
    setDragOverState(null);
  };

  const handleFolderDragOver = (e, stateId) => {
    if (stateId === 'ALL') return;
    e.preventDefault();
    try {
      e.dataTransfer.dropEffect = 'move';
    } catch {
      // ignore
    }
    if (dragOverState !== stateId) {
      setDragOverState(stateId);
    }
  };

  const handleFolderDragLeave = (e, stateId) => {
    if (dragOverState === stateId && !e.currentTarget.contains(e.relatedTarget)) {
      setDragOverState(null);
    }
  };

  const handleFolderDrop = (e, stateId) => {
    e.preventDefault();
    setDragOverState(null);
    if (stateId === 'ALL') return;
    let docId = draggedDocId;
    try {
      const transferred = e.dataTransfer.getData('text/plain');
      if (transferred) docId = transferred;
    } catch {
      // use draggedDocId
    }
    if (docId) {
      moveDocumentToCde(docId, stateId);
    }
    setDraggedDocId(null);
  };

  useEffect(() => {
    if (user) {
      fetchDocuments();
    }
    if (projectId) {
      supabase.from('projects').select('name').eq('id', projectId).maybeSingle().then(({ data }) => {
        if (data?.name) setProjectName(data.name);
      });
    }
  }, [user, projectId]);

  const fetchDocuments = async () => {
    if (!user) return;
    setIsLoading(true);
    let query = supabase
      .from('admin_documents')
      .select('*')
      .eq('user_id', user.id);

    if (projectId) {
      query = query.eq('project_id', projectId);
    }

    const { data, error } = await query.order('doc_date', { ascending: false });

    if (error) {
      console.error('Error fetching documents:', error);
    } else {
      const filteredDocs = (data || []).filter(d => d.type !== 'revit_sheets_queue');
      setDocuments(filteredDocs);
      if (filteredDocs.length > 0) {
        if (!activeTab || !filteredDocs.find(d => d.id === activeTab)) {
          setActiveTab(filteredDocs[0].id);
        }
      } else {
        setActiveTab(null);
      }
    }
    setIsLoading(false);
  };

  const activeDoc = documents.find(doc => doc.id === activeTab);

  useEffect(() => {
    if (activeDoc) {
      setEditContent(activeDoc.content);
      setEditTitle(activeDoc.title || '');
      setEditType(activeDoc.type || 'quote');
      setEditDate(activeDoc.doc_date ? new Date(activeDoc.doc_date).toISOString().split('T')[0] : '');
      setEditAmount(activeDoc.amount || 0);
      setEditProjectId(activeDoc.project_id || 'GENERAL');
    }
  }, [activeDoc]);

  const handleSave = async () => {
    if (!activeDoc) return;

    setIsLoading(true);
    const { error } = await supabase
      .from('admin_documents')
      .update({
        content: editContent,
        title: editTitle,
        type: editType,
        doc_date: editDate,
        amount: editAmount,
        project_id: editProjectId
      })
      .eq('id', activeDoc.id);

    if (error) {
      console.error('Error updating document:', error);
      alert("Error al guardar los cambios");
    } else {
      setIsEditing(false);
      await fetchDocuments();
      showToast('Cambios guardados');
    }
    setIsLoading(false);
  };

  const handleCreate = async () => {
    if (!newDoc.title) {
      alert("Por favor ingresa un título");
      return;
    }
    if (!user) {
      alert("No hay sesión de usuario activa");
      return;
    }

    setIsLoading(true);
    const { data, error } = await supabase
      .from('admin_documents')
      .insert([
        {
          title: newDoc.title,
          type: newDoc.type,
          doc_date: newDoc.doc_date,
          content: newDoc.content,
          project_id: newDoc.project_id || projectId || 'GENERAL',
          amount: newDoc.amount,
          user_id: user.id
        }
      ])
      .select();

    if (error) {
      console.error('Error creating document:', error);
      alert("Error al crear el documento");
    } else {
      setIsCreating(false);
      setNewDoc({
        title: '',
        type: 'quote',
        doc_date: new Date().toISOString().split('T')[0],
        content: '# Nuevo Documento\n\nComienza a escribir aquí...',
        amount: 0,
        project_id: projectId || 'GENERAL'
      });
      await fetchDocuments();
      if (data && data.length > 0) {
        setActiveTab(data[0].id);
      }
      showToast('Documento creado');
    }
    setIsLoading(false);
  };

  const handleDelete = async () => {
    if (!activeDoc) return;
    if (!window.confirm('¿Seguro que deseas eliminar este documento? Esta acción no se puede deshacer.')) return;

    setIsLoading(true);
    const { error } = await supabase
      .from('admin_documents')
      .delete()
      .eq('id', activeDoc.id);

    if (error) {
      console.error('Error deleting document:', error);
      alert('Error al eliminar el documento');
    } else {
      setActiveTab(null);
      await fetchDocuments();
      showToast('Documento eliminado');
    }
    setIsLoading(false);
  };

  const handlePrint = () => {
    window.print();
  };

  const activeDocCdeState = activeDoc ? getDocCdeState(activeDoc) : 'WIP';
  const activeDocCdeMeta = CDE_STATE_MAP[activeDocCdeState] || CDE_STATE_MAP.WIP;

  return (
    <div className="flex flex-col h-full bg-[#f6f3ee] text-[#1c1c19] overflow-hidden selection:bg-[#0f4369] selection:text-white print:bg-white print:h-auto print:overflow-visible w-full">
      <style>
        {`
          @media print {
            @page {
              size: letter;
              margin: 0;
            }
            body {
              background: white !important;
              margin: 0 !important;
              padding: 0 !important;
            }
            .no-print {
              display: none !important;
            }
            .print-document {
              width: 8.5in !important;
              padding: 0 !important;
              margin: 0 !important;
              border: none !important;
              box-shadow: none !important;
            }
            .print-content {
              width: 8.5in !important;
              transform: none !important;
            }
            /* Force page breaks for elements exceeding page height if needed */
            .page-break-marker {
              display: block;
              height: 0;
              page-break-after: always;
              border: none;
            }
          }
        `}
      </style>

      {/* INLINE TOAST NOTIFICATION */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="print:hidden fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-[#1c1c19] text-white px-4 py-2.5 rounded-xl shadow-lg border border-white/10 text-xs font-medium"
        >
          <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 text-white/60 hover:text-white transition-colors"
            aria-label="Cerrar notificación"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* TOP MODE SWITCHER BAR: Forma Data Management style */}
      <div className="print:hidden bg-white px-4 md:px-6 border-b border-[#1c1c19]/12 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setSectionMode('sheets')}
            className={`px-3.5 py-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors ${
              sectionMode === 'sheets'
                ? 'border-[#0f4369] text-[#0f4369]'
                : 'border-transparent text-[#72777f] hover:text-[#1c1c19]'
            }`}
          >
            <Layers size={14} />
            Planos Revit (Sheets)
          </button>
          <button
            onClick={() => setSectionMode('docs')}
            className={`px-3.5 py-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition-colors ${
              sectionMode === 'docs'
                ? 'border-[#0f4369] text-[#0f4369]'
                : 'border-transparent text-[#72777f] hover:text-[#1c1c19]'
            }`}
          >
            <FolderOpen size={14} />
            Documentos CDE ({documents.length})
          </button>
        </div>
        <div className="text-xs font-medium text-[#72777f] flex items-center gap-2 py-2">
          <span>
            Proyecto: <strong className="text-[#1c1c19] font-semibold">{projectName || projectId || 'Activo'}</strong>
          </span>
          <span className="text-[#1c1c19]/20">|</span>
          <span className="hidden sm:inline text-[#0f4369] font-semibold">ISO 19650 CDE</span>
        </div>
      </div>

      {sectionMode === 'sheets' ? (
        <div className="flex-1 flex overflow-hidden">
          <RevitSheetsManager projectId={projectId} projectName={projectName} />
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden flex-col md:flex-row print:block print:overflow-visible">

          {/* LEFT SUBPANEL - Virtual CDE Folder Drop Targets & Draggable Document List */}
          <div id="docs-archive-panel" className="print:hidden w-full md:w-80 border-r border-[#1c1c19]/12 bg-white flex flex-col shrink-0 overflow-hidden">
            <div className="p-4 border-b border-[#1c1c19]/12 bg-[#fcf9f4] space-y-3 shrink-0">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold tracking-wider uppercase text-[#1c1c19]">Archivo CDE</h2>
                <button
                  id="add-doc-btn"
                  onClick={() => {
                    setIsCreating(true);
                    setIsEditing(false);
                    setActiveTab(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f4369] hover:bg-[#0c3554] text-white text-xs font-semibold shadow-sm transition-colors"
                >
                  <Plus size={14} />
                  Nuevo
                </button>
              </div>
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
                <input
                  type="text"
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  placeholder="Buscar documento..."
                  className="w-full bg-white border border-[#1c1c19]/12 rounded-lg py-2 pl-9 pr-3 text-xs text-[#1c1c19] placeholder:text-[#72777f] focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                />
              </div>

              {/* Virtual ISO 19650 CDE state pills (Drop Targets) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#72777f]">
                  <span className="font-medium">Carpetas ISO 19650</span>
                  {draggedDocId && (
                    <span className="text-[#0f4369] font-semibold animate-pulse">
                      Suelta aquí
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CDE_STATES.map((state) => {
                    const isSelected = cdeFilter === state.id;
                    const isDropTarget = state.droppable && draggedDocId !== null;
                    const isOver = dragOverState === state.id;
                    const count = cdeCounts[state.id] ?? 0;

                    return (
                      <button
                        key={state.id}
                        type="button"
                        onClick={() => setCdeFilter(state.id)}
                        onDragOver={(e) => handleFolderDragOver(e, state.id)}
                        onDragEnter={(e) => handleFolderDragOver(e, state.id)}
                        onDragLeave={(e) => handleFolderDragLeave(e, state.id)}
                        onDrop={(e) => handleFolderDrop(e, state.id)}
                        title={state.droppable ? `Filtrar o soltar documento para mover a ${state.label}` : 'Mostrar todos los documentos'}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all duration-150 ${
                          isOver
                            ? 'bg-[#0f4369]/15 text-[#0f4369] border-[#0f4369] ring-2 ring-[#0f4369]/40 scale-[1.04] shadow-sm'
                            : isSelected
                              ? 'bg-[#0f4369] text-white border-[#0f4369] shadow-sm'
                              : isDropTarget
                                ? 'bg-[#fcf9f4] text-[#0f4369] border-dashed border-[#0f4369]/50'
                                : 'bg-[#f6f3ee] text-[#493f36] border-transparent hover:border-[#1c1c19]/15 hover:bg-[#ece8e1]'
                        }`}
                      >
                        <span>{state.label}</span>
                        <span
                          className={`text-[10px] px-1 py-0.2 rounded-md leading-tight ${
                            isSelected && !isOver
                              ? 'bg-white/20 text-white'
                              : isOver
                                ? 'bg-[#0f4369]/20 text-[#0f4369]'
                                : 'bg-white/70 text-[#72777f]'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-2.5 space-y-1.5 flex-1 overflow-y-auto custom-scrollbar">
              {isLoading && documents.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-[#72777f]">
                  <Loader2 size={20} className="animate-spin mb-2 text-[#0f4369]" />
                  <span className="text-xs font-medium">Cargando documentos...</span>
                </div>
              ) : filteredDocuments.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center text-[#72777f] border border-dashed border-[#1c1c19]/15 rounded-xl m-1 bg-[#fcf9f4]/60">
                  <FolderOpen size={24} className="mb-2 opacity-50" />
                  <p className="text-xs font-medium text-[#1c1c19]">Sin documentos en esta vista</p>
                  <p className="text-[11px] mt-1">Arrastra un archivo aquí o cambia el filtro.</p>
                </div>
              ) : (
                filteredDocuments.map((doc) => {
                  const isActive = activeTab === doc.id;
                  const isDragging = draggedDocId === String(doc.id);
                  const docCde = getDocCdeState(doc);
                  const cdeMeta = CDE_STATE_MAP[docCde] || CDE_STATE_MAP.WIP;

                  return (
                    <div
                      key={doc.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, doc.id)}
                      onDragEnd={handleDragEnd}
                      onClick={() => {
                        setActiveTab(doc.id);
                        setIsCreating(false);
                        setIsEditing(false);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveTab(doc.id);
                          setIsCreating(false);
                          setIsEditing(false);
                        }
                      }}
                      className={`group w-full text-left p-3 rounded-xl border transition-all duration-150 flex flex-col gap-2 cursor-grab active:cursor-grabbing select-none ${
                        isDragging
                          ? 'opacity-45 border-dashed border-[#0f4369] bg-[#0f4369]/5'
                          : isActive
                            ? 'bg-[#0f4369]/[0.07] border-[#0f4369]/35 shadow-sm'
                            : 'bg-white border-[#1c1c19]/8 hover:border-[#1c1c19]/20 hover:bg-[#fcf9f4]'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <span
                          className="mt-0.5 text-[#72777f]/50 group-hover:text-[#0f4369]/80 transition-colors shrink-0"
                          title="Arrastra para mover a una carpeta CDE"
                        >
                          <GripVertical size={14} />
                        </span>
                        {doc.type === 'invoice' ? (
                          <Receipt size={15} className={`mt-0.5 shrink-0 ${isActive ? 'text-[#0f4369]' : 'text-[#72777f]'}`} />
                        ) : (
                          <FileText size={15} className={`mt-0.5 shrink-0 ${isActive ? 'text-[#0f4369]' : 'text-[#72777f]'}`} />
                        )}
                        <span className={`text-xs font-semibold leading-snug line-clamp-2 flex-1 ${isActive ? 'text-[#0f4369]' : 'text-[#1c1c19]'}`}>
                          {doc.title}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pl-5 text-[11px] text-[#72777f]">
                        <span>{new Date(doc.doc_date).toLocaleDateString()}</span>
                        <div className="flex items-center gap-1.5">
                          <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${cdeMeta.badgeClass}`}>
                            {cdeMeta.short}
                          </span>
                          <span className="font-semibold uppercase px-1.5 py-0.5 rounded-md bg-[#f6f3ee] text-[#493f36] text-[10px]">
                            {doc.type || 'doc'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-4 py-3 border-t border-[#1c1c19]/12 bg-[#fcf9f4] text-xs text-[#72777f] flex items-center justify-between shrink-0">
              <span className="truncate font-medium text-[#1c1c19]">{projectName || 'General'}</span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/70 text-emerald-700 font-semibold text-[11px]">
                CDE Activo
              </span>
            </div>
          </div>

          {/* MAIN VIEWER AREA */}
          <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar bg-[#fcf9f4] relative print:block print:overflow-visible print:bg-white print:p-0">

            {isCreating ? (
              <div className="max-w-4xl mx-auto flex flex-col gap-6 print:hidden">
                {/* Create Header & Metadata Card */}
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm p-6">
                  <div className="flex items-start justify-between gap-4 pb-5 mb-5 border-b border-[#1c1c19]/10">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0f4369] bg-[#0f4369]/8 px-2.5 py-1 rounded-md mb-2">
                        <Plus size={12} />
                        Creación de documento CDE
                      </span>
                      <h1 className="text-2xl font-bold tracking-tight text-[#1c1c19]">Nuevo documento</h1>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsCreating(false)}
                      className="p-2 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors"
                      title="Cerrar"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex flex-col gap-1.5 md:col-span-2">
                      <label className="text-[11px] font-semibold text-[#72777f] uppercase tracking-wide">Título</label>
                      <input
                        type="text"
                        value={newDoc.title}
                        onChange={e => setNewDoc({ ...newDoc, title: e.target.value })}
                        placeholder="Ej: Cotización remodelación oficina..."
                        className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg px-3 py-2.5 text-sm font-medium text-[#1c1c19] placeholder:text-[#72777f]/70 focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-semibold text-[#72777f] uppercase tracking-wide">Tipo de documento</label>
                      <select
                        value={newDoc.type}
                        onChange={e => setNewDoc({ ...newDoc, type: e.target.value })}
                        className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg px-3 py-2.5 text-sm font-medium text-[#1c1c19] focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                      >
                        <option value="md">Markdown (.md)</option>
                        <option value="quote">Cotización / Propuesta (md)</option>
                        <option value="invoice">Factura / Invoice (md)</option>
                        <option value="pdf">PDF externo (URL)</option>
                        <option value="gdoc">Google Docs (URL)</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-semibold text-[#72777f] uppercase tracking-wide">Fecha</label>
                      <input
                        type="date"
                        value={newDoc.doc_date}
                        onChange={e => setNewDoc({ ...newDoc, doc_date: e.target.value })}
                        className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg px-3 py-2.5 text-sm font-medium text-[#1c1c19] focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-semibold text-[#72777f] uppercase tracking-wide">Monto (COP)</label>
                      <input
                        type="number"
                        value={newDoc.amount}
                        onChange={e => setNewDoc({ ...newDoc, amount: Number(e.target.value) })}
                        placeholder="0"
                        className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg px-3 py-2.5 text-sm font-medium text-[#1c1c19] focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[11px] font-semibold text-[#72777f] uppercase tracking-wide">Proyecto ID</label>
                      <input
                        type="text"
                        value={newDoc.project_id}
                        onChange={e => setNewDoc({ ...newDoc, project_id: e.target.value.toUpperCase() })}
                        placeholder="GENERAL"
                        className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg px-3 py-2.5 text-sm font-medium text-[#1c1c19] uppercase focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* Create Content Card */}
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm p-6 flex flex-col min-h-[540px]">
                  {newDoc.type === 'pdf' || newDoc.type === 'gdoc' ? (
                    <div className="flex flex-col gap-3 flex-1">
                      <label className="text-[11px] font-semibold uppercase tracking-wide text-[#72777f]">URL del documento</label>
                      <input
                        type="text"
                        value={newDoc.content}
                        onChange={e => setNewDoc({ ...newDoc, content: e.target.value })}
                        placeholder="https://..."
                        className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg px-3.5 py-2.5 text-sm font-mono text-[#1c1c19] w-full focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
                      />
                      {newDoc.content && (
                        <iframe
                          src={newDoc.content}
                          className="w-full flex-1 border border-[#1c1c19]/12 rounded-lg mt-2 min-h-[460px] bg-white"
                          title="Vista previa del documento"
                        />
                      )}
                    </div>
                  ) : (
                    <MarkdownEditor
                      value={newDoc.content}
                      onChange={content => setNewDoc({ ...newDoc, content })}
                      isEditing={true}
                      height="500px"
                      className="flex-1"
                      fontSize="text-[13px]"
                    />
                  )}
                </div>

                <div className="flex justify-end gap-3 pb-8">
                  <button
                    onClick={() => setIsCreating(false)}
                    className="px-5 py-2.5 bg-white text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg font-semibold text-xs hover:bg-[#f6f3ee] transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    disabled={isLoading}
                    onClick={handleCreate}
                    className="px-5 py-2.5 bg-[#0f4369] text-white rounded-lg font-semibold text-xs hover:bg-[#0c3554] shadow-sm transition-colors flex items-center gap-2 disabled:opacity-60"
                  >
                    {isLoading ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    Crear documento
                  </button>
                </div>
              </div>
            ) : !activeDoc ? (
              <div className="h-full min-h-[420px] flex flex-col items-center justify-center text-[#72777f] print:hidden">
                <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-sm px-10 py-12 flex flex-col items-center text-center max-w-sm">
                  <div className="w-12 h-12 rounded-xl bg-[#f6f3ee] flex items-center justify-center mb-4 text-[#0f4369]">
                    <FileText size={24} strokeWidth={1.75} />
                  </div>
                  <p className="font-semibold text-sm text-[#1c1c19]">Selecciona un documento</p>
                  <p className="text-xs text-[#72777f] mt-1.5 leading-relaxed">
                    Elige un archivo del panel CDE o arrástralo entre las carpetas ISO 19650 para organizarlo.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreating(true);
                      setIsEditing(false);
                    }}
                    className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f4369] hover:bg-[#0c3554] text-white text-xs font-semibold shadow-sm transition-colors"
                  >
                    <Plus size={14} />
                    Nuevo documento
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-w-5xl mx-auto flex flex-col gap-5">
                {/* Header Card for Viewer / Editor */}
                <div id="doc-viewer-header" className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm p-5 md:p-6 relative z-10 print:hidden">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2.5">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#0f4369]/8 text-[#0f4369]">
                          {isEditing ? 'Editando documento' : (DOC_TYPE_LABELS[activeDoc.type] || 'Documento')}
                        </span>
                        <label className="inline-flex items-center gap-1.5">
                          <span className="sr-only">Estado CDE</span>
                          <select
                            value={activeDocCdeState}
                            onChange={(e) => moveDocumentToCde(activeDoc.id, e.target.value)}
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0f4369]/25 ${activeDocCdeMeta.badgeClass}`}
                            title="Cambiar estado ISO 19650 CDE"
                          >
                            {CDE_STATES.filter((s) => s.droppable).map((state) => (
                              <option key={state.id} value={state.id} className="bg-white text-[#1c1c19]">
                                {state.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      {!isEditing && (
                        <>
                          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-[#1c1c19] leading-snug mb-2 break-words">
                            {activeDoc.title}
                          </h1>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#72777f]">
                            <span>
                              Fecha: <strong className="text-[#1c1c19] font-medium">{new Date(activeDoc.doc_date).toLocaleDateString()}</strong>
                            </span>
                            <span>
                              Proyecto: <strong className="text-[#0f4369] font-semibold">{activeDoc.project_id || 'GENERAL'}</strong>
                            </span>
                            <span>
                              Monto: <strong className="text-[#1c1c19] font-semibold">{activeDoc.amount ? `$${activeDoc.amount.toLocaleString()} COP` : 'N/A'}</strong>
                            </span>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isEditing ? (
                        <>
                          <button
                            disabled={isLoading}
                            onClick={() => {
                              setIsEditing(false);
                              setEditContent(activeDoc.content);
                            }}
                            className="px-4 py-2 bg-white text-red-700 border border-red-200 rounded-lg font-semibold text-xs hover:bg-red-50 transition-colors disabled:opacity-50"
                          >
                            Cancelar
                          </button>
                          <button
                            disabled={isLoading}
                            onClick={handleSave}
                            className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold text-xs hover:bg-emerald-700 shadow-sm transition-colors disabled:opacity-50 flex items-center gap-2"
                          >
                            {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                            Guardar cambios
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={handleDelete}
                            className="p-2 bg-white text-[#72777f] hover:text-red-600 border border-[#1c1c19]/12 rounded-lg hover:bg-red-50 hover:border-red-200 transition-colors"
                            title="Eliminar documento"
                          >
                            <Trash2 size={16} />
                          </button>
                          <button
                            onClick={() => setIsEditing(true)}
                            className="px-4 py-2 bg-white text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg font-semibold text-xs hover:bg-[#f6f3ee] transition-colors flex items-center gap-1.5"
                          >
                            <Edit3 size={14} />
                            Editar
                          </button>
                          <button
                            id="doc-print-btn"
                            onClick={handlePrint}
                            title="Imprimir documento"
                            className="p-2 bg-[#0f4369] text-white rounded-lg hover:bg-[#0c3554] shadow-sm transition-colors"
                          >
                            <Printer size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="flex flex-col gap-4 mt-4 pt-4 border-t border-[#1c1c19]/10">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                        <div className="flex flex-col gap-1 lg:col-span-2">
                          <label className="text-[11px] font-semibold text-[#72777f]">Título</label>
                          <input
                            type="text"
                            value={editTitle}
                            onChange={e => setEditTitle(e.target.value)}
                            className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg px-3 py-2 text-xs font-medium text-[#1c1c19] focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-semibold text-[#72777f]">Tipo</label>
                          <select
                            value={editType}
                            onChange={e => setEditType(e.target.value)}
                            className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg px-3 py-2 text-xs font-medium text-[#1c1c19] focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                          >
                            <option value="md">Markdown (.md)</option>
                            <option value="quote">Cotización / Propuesta (md)</option>
                            <option value="invoice">Factura / Invoice (md)</option>
                            <option value="pdf">PDF externo (URL)</option>
                            <option value="gdoc">Google Docs (URL)</option>
                          </select>
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-semibold text-[#72777f]">Fecha</label>
                          <input
                            type="date"
                            value={editDate}
                            onChange={e => setEditDate(e.target.value)}
                            className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg px-3 py-2 text-xs font-medium text-[#1c1c19] focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-semibold text-[#72777f]">Monto (COP)</label>
                          <input
                            type="number"
                            value={editAmount}
                            onChange={e => setEditAmount(Number(e.target.value))}
                            className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg px-3 py-2 text-xs font-medium text-[#1c1c19] focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-semibold text-[#72777f]">Proyecto ID</label>
                          <input
                            type="text"
                            value={editProjectId}
                            onChange={e => setEditProjectId(e.target.value.toUpperCase())}
                            className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-lg px-3 py-2 text-xs font-medium text-[#1c1c19] uppercase focus:bg-white focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                          />
                        </div>
                      </div>

                      {/* Interactive Page Controls */}
                      <div className="flex flex-wrap items-center gap-6 px-4 py-3 bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-xl">
                        <div className="flex-1 min-w-[170px] flex items-center gap-3">
                          <label className="text-[11px] font-semibold text-[#1c1c19] whitespace-nowrap">
                            Zoom: {(docScale * 100).toFixed(0)}%
                          </label>
                          <input
                            type="range"
                            min="0.3"
                            max="1.5"
                            step="0.05"
                            value={docScale}
                            onChange={e => setDocScale(Number(e.target.value))}
                            className="flex-1 accent-[#0f4369]"
                          />
                        </div>
                        <div className="flex-1 min-w-[170px] flex items-center gap-3">
                          <label className="text-[11px] font-semibold text-[#1c1c19] whitespace-nowrap flex items-center gap-1.5">
                            <Type size={12} className="text-[#72777f]" /> Fuente: {docFontSize}px
                          </label>
                          <input
                            type="range"
                            min="8"
                            max="32"
                            step="1"
                            value={docFontSize}
                            onChange={e => setDocFontSize(Number(e.target.value))}
                            className="flex-1 accent-[#0f4369]"
                          />
                        </div>
                        <div className="flex-1 min-w-[170px] flex items-center gap-3">
                          <label className="text-[11px] font-semibold text-[#1c1c19] whitespace-nowrap flex items-center gap-1.5">
                            <Maximize2 size={12} className="text-[#72777f]" /> Margen: {docMargin}px
                          </label>
                          <input
                            type="range"
                            min="0"
                            max="96"
                            step="4"
                            value={docMargin}
                            onChange={e => setDocMargin(Number(e.target.value))}
                            className="flex-1 accent-[#0f4369]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => { setDocScale(0.85); setDocFontSize(12); setDocMargin(24); }}
                          className="inline-flex items-center gap-1.5 bg-white border border-[#1c1c19]/12 rounded-lg px-3 py-1.5 text-[11px] font-semibold text-[#1c1c19] hover:bg-[#ece8e1] transition-colors"
                        >
                          <RotateCcw size={12} />
                          Restablecer
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Document Content - Desk view */}
                <div className="flex-1 bg-[#f0ede7] border border-[#1c1c19]/12 rounded-xl overflow-auto p-6 md:p-10 print:hidden custom-scrollbar">
                  {((isEditing ? editType : activeDoc.type) === 'pdf' || (isEditing ? editType : activeDoc.type) === 'gdoc') ? (
                    <div className="mx-auto w-full max-w-5xl flex flex-col gap-4">
                      {isEditing && (
                        <div className="flex flex-col gap-1.5">
                          <label className="text-[11px] font-semibold uppercase tracking-wide text-[#72777f]">URL del documento</label>
                          <input
                            type="text"
                            value={editContent}
                            onChange={e => setEditContent(e.target.value)}
                            placeholder="https://..."
                            className="bg-white border border-[#1c1c19]/12 rounded-lg px-3.5 py-2.5 text-sm font-mono w-full focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 shadow-sm"
                          />
                        </div>
                      )}
                      <iframe
                        src={isEditing ? editContent : activeDoc.content}
                        className="w-full flex-1 border border-[#1c1c19]/12 rounded-xl shadow-md bg-white min-h-[760px]"
                        title="Document Viewer"
                      />
                    </div>
                  ) : (
                    <div
                      className="mx-auto bg-white border border-[#1c1c19]/10 rounded-lg shadow-md transition-all duration-300 relative"
                      style={{
                        width: `${PAGE_WIDTH}px`,
                        transform: `scale(${docScale})`,
                        transformOrigin: 'top center',
                        marginBottom: '64px',
                        minHeight: `${PAGE_HEIGHT}px`
                      }}
                    >
                      <div
                        className="flex-1 flex flex-col break-words hyphens-auto relative bg-white rounded-lg"
                        style={{
                          padding: `${docMargin}px`,
                          minHeight: `${PAGE_HEIGHT}px`,
                        }}
                      >
                        {/* Page boundary marker */}
                        <div
                          className="absolute left-0 right-0 border-b border-dashed border-rose-400/50 pointer-events-none"
                          style={{ top: `${PAGE_HEIGHT}px` }}
                        >
                          <span className="absolute right-3 top-[-10px] bg-rose-50 text-rose-700 border border-rose-200 rounded px-2 py-0.5 text-[10px] font-semibold">
                            Límite página 1
                          </span>
                        </div>

                        {/* Blueprint Titleblock Header */}
                        <div className="mt-1 mb-4 pb-3 border-b border-[#1c1c19]/12 flex flex-row items-center justify-between gap-6 relative z-8 w-full">
                          <div className="flex items-center gap-3.5">
                            <div className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-lg bg-[#1c1c19] text-white shrink-0">
                              R
                            </div>
                            <div className="flex flex-col text-left">
                              <span style={{ fontSize: `${Math.max(10, docFontSize * 0.9)}px` }} className="font-bold text-[#1c1c19] tracking-wide leading-tight">
                                REVIEW
                              </span>
                              <span style={{ fontSize: `${Math.max(9, docFontSize * 0.7)}px` }} className="font-medium text-[#72777f] leading-tight">
                                BIM Management System
                              </span>
                            </div>
                            <div
                              className="font-medium text-[#72777f] ml-2 border-l border-[#1c1c19]/15 pl-3.5 py-0.5"
                              style={{ fontSize: `${Math.max(9, docFontSize * 0.75)}px` }}
                            >
                              Fecha: {isEditing ? editDate : (activeDoc?.doc_date || '')}
                            </div>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span style={{ fontSize: `${Math.max(9, docFontSize * 0.75)}px` }} className="font-semibold text-[#72777f] tracking-widest uppercase">
                              ARCA
                            </span>
                            <div className="px-3 py-1 bg-[#f6f3ee] border border-[#1c1c19]/15 rounded-md">
                              <span style={{ fontSize: `${Math.max(10, docFontSize * 0.85)}px` }} className="font-bold text-[#0f4369] tracking-wide">
                                {activeDocCdeMeta.short}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="relative z-10 print:block h-full flex flex-col">
                          <MarkdownEditor
                            value={isEditing ? editContent : activeDoc.content}
                            onChange={setEditContent}
                            isEditing={isEditing}
                            height="auto"
                            className="print:border-none print:shadow-none"
                            fontSize={docFontSize}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Print Version (Isolated from Desk view) */}
                <div className="hidden print:block bg-white w-full">
                  {((isEditing ? editType : activeDoc.type) === 'pdf' || (isEditing ? editType : activeDoc.type) === 'gdoc') ? (
                    <div className="text-center p-8 border border-dashed border-[#1c1c19]/30 rounded-lg">
                      <h2 className="text-xl font-bold uppercase mb-4">Documento externo</h2>
                      <p className="text-sm">Este es un documento {(isEditing ? editType : activeDoc.type).toUpperCase()} externo.</p>
                      <a href={isEditing ? editContent : activeDoc.content} target="_blank" rel="noopener noreferrer" className="text-[#0f4369] underline">
                        {isEditing ? editContent : activeDoc.content}
                      </a>
                    </div>
                  ) : (
                    <div className="print-document bg-white mx-auto">
                      <div className="print-content bg-white min-h-[11in]" style={{ padding: `${docMargin}px` }}>
                        <div className="mt-1 mb-4 pb-3 border-b border-[#1c1c19]/15 flex flex-row items-center justify-between gap-6 relative z-8 w-full">
                          <div className="flex items-center gap-3.5">
                            <div className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-lg bg-[#1c1c19] text-white shrink-0">
                              R
                            </div>
                            <div className="flex flex-col text-left">
                              <span style={{ fontSize: `${Math.max(10, docFontSize * 0.9)}px` }} className="font-bold text-[#1c1c19] tracking-wide leading-tight">
                                REVIEW
                              </span>
                              <span style={{ fontSize: `${Math.max(9, docFontSize * 0.7)}px` }} className="font-medium text-[#72777f] leading-tight">
                                BIM Management System
                              </span>
                            </div>
                            <div
                              className="font-medium text-[#72777f] ml-2 border-l border-[#1c1c19]/15 pl-3.5 py-0.5"
                              style={{ fontSize: `${Math.max(9, docFontSize * 0.75)}px` }}
                            >
                              Fecha: {isEditing ? editDate : (activeDoc?.doc_date || '')}
                            </div>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span style={{ fontSize: `${Math.max(9, docFontSize * 0.75)}px` }} className="font-semibold text-[#72777f] tracking-widest uppercase">
                              ARCA
                            </span>
                            <div className="px-3 py-1 bg-[#f6f3ee] border border-[#1c1c19]/15 rounded-md">
                              <span style={{ fontSize: `${Math.max(10, docFontSize * 0.85)}px` }} className="font-bold text-[#0f4369] tracking-wide">
                                {activeDocCdeMeta.short}
                              </span>
                            </div>
                          </div>
                        </div>

                        <MarkdownEditor
                          value={activeDoc.content}
                          isEditing={false}
                          fontSize={docFontSize}
                          className="print:border-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Subtle Footer Info */}
            <div className="max-w-5xl mx-auto mt-6 flex justify-between items-center text-[11px] text-[#72777f]/70 select-none print:hidden">
              <span>REVIEW CDE · ISO 19650</span>
              <span className="hidden sm:inline">Arrastra documentos hacia las carpetas CDE para cambiar su estado</span>
              <span>{documents.length} {documents.length === 1 ? 'documento' : 'documentos'}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Documents;
