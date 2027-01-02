import React, { useState } from 'react';
import {
  Trash2,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  FileText,
  Plus,
  Loader2,
  X,
  LayoutTemplate,
  Scissors,
  ArrowDownUp,
  CheckSquare,
  ListX,
  Bot,
  Type,
  Ruler
} from 'lucide-react';
import MarkdownEditor from '../ui/MarkdownEditor';
import { getCustomFonts, addCustomFont } from '../../utils/fontManager';
import ContentBlockEditorClassic from './ContentBlockEditorClassic';
import { useMediaServer } from '../../context/MediaServerContext';
import ModelingRuleBlock, { parseModelingRuleBlockConfig } from './ModelingRuleBlock';
import { modelingRulesService } from '../../services/modelingRulesService';

const ContentBlockEditor = (props) => {
  const { resolveMediaUrl } = useMediaServer();
  const { blocks = [], onChange, onUploadImage, isEditing = false, fontSize = 12, hideGuidelines = false, projectId = '' } = props;

  const hasAdvancedBlocks = blocks.some(b =>
    b.type === 'page-break' ||
    b.type === 'spacer' ||
    b.type === 'modeling-rule' ||
    (b.width && b.width !== '1' && b.width !== '100%') ||
    b.padding ||
    b.margin ||
    (b.align && b.align !== 'justify' && b.align !== 'center') ||
    b.caption
  );

  const [localUseNewEditor, setLocalUseNewEditor] = useState(() => {
    return hasAdvancedBlocks || localStorage.getItem('global_use_new_editor') === 'true';
  });

  const useNewEditor = props.useNewEditor !== undefined ? props.useNewEditor : localUseNewEditor;
  const setUseNewEditor = props.setUseNewEditor !== undefined ? props.setUseNewEditor : setLocalUseNewEditor;

  const [uploading, setUploading] = useState(null);
  const [localPreviews, setLocalPreviews] = useState({});
  const [selectedBlocks, setSelectedBlocks] = useState([]);
  const [showAppendModal, setShowAppendModal] = useState(false);
  const [appendJsonText, setAppendJsonText] = useState('');
  const [projectRules, setProjectRules] = useState([]);
  const [loadingRules, setLoadingRules] = useState(false);

  React.useEffect(() => {
    if (!isEditing || !projectId) return;
    let active = true;
    setLoadingRules(true);
    modelingRulesService
      .listRules(projectId, { include_borrowed: true })
      .then((res) => {
        if (active) setProjectRules(Array.isArray(res?.rules) ? res.rules : []);
      })
      .catch(() => {
        if (active) setProjectRules([]);
      })
      .finally(() => {
        if (active) setLoadingRules(false);
      });
    return () => {
      active = false;
    };
  }, [isEditing, projectId]);

  React.useEffect(() => {
    return () => {
      Object.values(localPreviews).forEach(url => {
        if (typeof url === 'string' && url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
  }, [localPreviews]);

  const handleAddBlock = (type, insertIndex = undefined, originWidth = '1') => {
    const newBlock = {
      type,
      content:
        type === 'modeling-rule'
          ? JSON.stringify({ mode: 'single', rule_id: '', discipline: '', min_lod: '', category: '', display: 'card', title: '' })
          : '',
      width: originWidth,
      id: `temp-${Date.now()}`
    };
    onChange(prev => {
      if (insertIndex !== undefined) {
        const newBlocks = [...prev];
        newBlocks.splice(insertIndex, 0, newBlock);
        return newBlocks;
      }
      return [...prev, newBlock];
    });
  };

  const handleRemoveBlock = (index) => {
    const isSelected = selectedBlocks.includes(blocks[index].id);
    if (isSelected && selectedBlocks.length > 1) {
      if (window.confirm(`¿Eliminar ${selectedBlocks.length} bloques seleccionados?`)) {
        onChange(prev => prev.filter(b => !selectedBlocks.includes(b.id)));
        setSelectedBlocks([]);
      }
    } else {
      onChange(prev => prev.filter((_, i) => i !== index));
      setSelectedBlocks(prev => prev.filter(id => id !== blocks[index].id));
    }
  };

  const handleMoveBlock = (index, direction) => {
    const isSelected = selectedBlocks.includes(blocks[index].id);

    if (isSelected && selectedBlocks.length > 1) {
      const selectedIndices = blocks
        .map((b, i) => selectedBlocks.includes(b.id) ? i : -1)
        .filter(i => i !== -1);

      if (direction === -1) {
        if (selectedIndices[0] === 0) return;
        onChange(prev => {
          const newBlocks = [...prev];
          for (const i of selectedIndices) {
            const temp = newBlocks[i];
            newBlocks[i] = newBlocks[i - 1];
            newBlocks[i - 1] = temp;
          }
          return newBlocks;
        });
      } else {
        if (selectedIndices[selectedIndices.length - 1] === blocks.length - 1) return;
        onChange(prev => {
          const newBlocks = [...prev];
          for (let i = selectedIndices.length - 1; i >= 0; i--) {
            const idx = selectedIndices[i];
            const temp = newBlocks[idx];
            newBlocks[idx] = newBlocks[idx + 1];
            newBlocks[idx + 1] = temp;
          }
          return newBlocks;
        });
      }
    } else {
      if (index + direction < 0 || index + direction >= blocks.length) return;
      onChange(prev => {
        const newBlocks = [...prev];
        const [movedBlock] = newBlocks.splice(index, 1);
        newBlocks.splice(index + direction, 0, movedBlock);
        return newBlocks;
      });
    }
  };

  const handleUpdateBlock = (index, updates) => {
    onChange(prev => {
      const newBlocks = [...prev];
      newBlocks[index] = { ...newBlocks[index], ...updates };
      return newBlocks;
    });

    if (updates.content === '') {
      setLocalPreviews(prev => {
        const next = { ...prev };
        delete next[index];
        return next;
      });
    }
  };

  const handleFileChange = async (index, e) => {
    const file = e.target.files[0];
    if (!file) return;

    const localUrl = URL.createObjectURL(file);
    const blockId = blocks[index]?.id;
    setLocalPreviews(prev => ({ ...prev, [blockId]: localUrl }));

    setUploading(index);
    try {
      const publicUrl = await onUploadImage(file);
      handleUpdateBlock(index, { content: publicUrl });
    } catch {
      alert("Error al subir la imagen");
      handleUpdateBlock(index, { content: '' });
      setLocalPreviews(prev => {
        const next = { ...prev };
        delete next[blockId];
        return next;
      });
    } finally {
      setUploading(null);
      setTimeout(() => {
        setLocalPreviews(prev => {
          const next = { ...prev };
          const urlToRemove = next[blockId];
          delete next[blockId];
          if (typeof urlToRemove === 'string' && urlToRemove.startsWith('blob:')) {
            URL.revokeObjectURL(urlToRemove);
          }
          return next;
        });
      }, 1000);
    }
  };

  const [uploadingFont, setUploadingFont] = React.useState(false);
  const handleUploadFont = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const fontName = prompt("Introduce un nombre para esta fuente:");
    if (!fontName) {
      e.target.value = '';
      return;
    }

    setUploadingFont(true);
    try {
      const url = await onUploadImage(file);
      addCustomFont(fontName, url);
      alert(`Fuente "${fontName}" instalada correctamente para todo el sitio.`);
    } catch (err) {
      console.error(err);
      alert("Error al subir la fuente.");
    } finally {
      e.target.value = '';
      setUploadingFont(false);
    }
  };

  const getWidthPercent = (widthVal) => {
    if (!widthVal) return '100%';
    const val = widthVal.toString().trim();

    if (val.includes('%')) return val;

    if (val.includes('/')) {
      const [num, den] = val.split('/');
      const n = parseFloat(num);
      const d = parseFloat(den);
      if (!isNaN(n) && !isNaN(d) && d !== 0) {
        return `${(n / d) * 100}%`;
      }
    }

    const num = parseFloat(val);
    if (!isNaN(num) && num > 0) {
      return `${100 / num}%`;
    }

    return '100%';
  };

  const STANDARD_FONTS = [
    '', 'Arial', 'Times New Roman', 'Courier New', 'Helvetica',
    'Georgia', 'Verdana', 'Trebuchet MS', 'Impact', 'Comic Sans MS'
  ];
  const [siteFonts, setSiteFonts] = React.useState(() => getCustomFonts().map(f => f.name));
  React.useEffect(() => {
    const handleUpdate = () => setSiteFonts(getCustomFonts().map(f => f.name));
    window.addEventListener('custom-fonts-updated', handleUpdate);
    return () => window.removeEventListener('custom-fonts-updated', handleUpdate);
  }, []);
  const allFonts = [...new Set([...STANDARD_FONTS, ...siteFonts])];

  // ---------------- VIEW MODE ----------------
  if (!isEditing) {
    return (
      <div className="flex flex-wrap -mx-4">
        {blocks.map((block, index) => {
          if (block.type === 'image' && !block.content) return null;

          if (block.type === 'page-break') {
            return (
              <div key={block.id || index} className="w-full print:block" style={{ breakAfter: 'page', pageBreakAfter: 'always', height: 0 }} />
            );
          }

          if (block.type === 'custom-font') {
            if (!block.content || !block.caption) return null;
            return (
              <style key={block.id || index}>
                {`@font-face { font-family: '${block.caption}'; src: url('${block.content}'); }`}
              </style>
            );
          }

          if (block.type === 'spacer') {
            return (
              <div key={block.id || index} className="w-full" style={{ height: block.content || '50px' }} />
            );
          }

          return (
            <div
              key={block.id || index}
              className="px-4"
              style={{
                width: getWidthPercent(block.width),
                marginTop: block.margin || undefined,
                marginBottom: block.margin || '2rem'
              }}
            >
              <div
                style={{ padding: block.padding || undefined }}
                className={`h-full print:h-auto print:border-none ${hideGuidelines ? '' : 'border border-dashed border-[#1c1c19]/10 rounded-xl'}`}
              >
                {block.type === 'text' ? (
                  <MarkdownEditor
                    value={block.content}
                    isEditing={false}
                    fontSize={fontSize}
                    customFont={block.caption || ''}
                    textAlign={block.align || 'justify'}
                  />
                ) : block.type === 'modeling-rule' ? (
                  <ModelingRuleBlock config={block.content} projectId={projectId} />
                ) : (
                  <div className={`flex flex-col h-full justify-center w-full ${block.align === 'left' ? 'items-start' : block.align === 'right' ? 'items-end' : 'items-center'}`}>
                    <img
                      src={(typeof block.content === 'string' && block.content.startsWith('blob:')) ? '' : resolveMediaUrl(block.content)}
                      alt={block.caption || ''}
                      className="object-contain rounded-xl border border-[#1c1c19]/12 shadow-sm transition-all"
                      style={{
                        height: block.imageHeight || 'auto',
                        width: block.imageWidth || 'auto',
                        maxHeight: block.imageHeight ? 'none' : '1200px',
                        maxWidth: '100%'
                      }}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                    <div className="mt-3 flex items-center gap-2">
                      <span className="h-px w-6 bg-[#1c1c19]/15" />
                      <span className="text-[11px] font-medium text-[#72777f]">
                        {block.caption || `Figura ${index + 1}`}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // ---------------- CLASSIC EDIT MODE ----------------
  if (!useNewEditor) {
    return (
      <div className="space-y-5">
        {!props.hideModeSelector && (
          <div className="p-4 rounded-xl bg-[#fffbeb] border border-[#f59e0b]/35 flex flex-wrap justify-between items-center gap-3 shadow-sm">
            <div>
              <span className="text-xs font-semibold text-[#92400e]">Editor de texto clásico</span>
              <p className="text-[11px] text-[#b45309] mt-0.5">
                Puedes cambiar al editor avanzado de bloques con columnas, espaciados y fuentes personalizadas.
              </p>
            </div>
            <button
              onClick={() => {
                setUseNewEditor(true);
                localStorage.setItem('global_use_new_editor', 'true');
              }}
              className="px-4 py-2 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-medium shadow-sm transition-all"
            >
              Cambiar a editor avanzado
            </button>
          </div>
        )}
        <ContentBlockEditorClassic {...props} />
      </div>
    );
  }

  // ---------------- ADVANCED BLOCK EDIT MODE ----------------
  const blockLabel = (type) => {
    switch (type) {
      case 'text': return 'Bloque de texto';
      case 'image': return 'Bloque de imagen';
      case 'page-break': return 'Salto de página';
      case 'spacer': return 'Espaciador';
      case 'modeling-rule': return 'Regla de modelado (Viva)';
      default: return 'Fuente personalizada';
    }
  };

  return (
    <div className="space-y-5">
      {!props.hideModeSelector && (
        <div className="p-4 rounded-xl bg-[#ecfdf5] border border-[#10b981]/30 flex flex-wrap justify-between items-center gap-3 shadow-sm">
          <div>
            <span className="text-xs font-semibold text-[#065f46]">Editor avanzado de bloques activo</span>
            <p className="text-[11px] text-[#047857] mt-0.5">
              Soporte para Tiptap WYSIWYG, columnas, espaciados y fuentes personalizadas.
            </p>
          </div>
          <button
            onClick={() => {
              if (window.confirm("¿Seguro que deseas volver al editor clásico? Los espaciados, layouts de columna y bloques avanzados podrían no mostrarse correctamente en la edición.")) {
                setUseNewEditor(false);
                localStorage.setItem('global_use_new_editor', 'false');
              }
            }}
            className="px-3.5 py-1.5 rounded-lg bg-white text-[#065f46] border border-[#10b981]/35 hover:bg-[#d1fae5] text-xs font-medium transition-all"
          >
            Volver a editor clásico
          </button>
        </div>
      )}

      <div className="flex flex-wrap -mx-3 pb-10">
        {blocks.map((block, index) => {
          const isSelected = selectedBlocks.includes(block.id);

          return (
            <div
              key={block.id || index}
              className="px-3 transition-all mb-5"
              style={{
                width: getWidthPercent(block.width),
                marginTop: block.margin || undefined,
                marginBottom: block.margin || undefined
              }}
            >
              <div
                className={`relative group/block rounded-xl border transition-all h-full flex flex-col
                  ${isSelected
                    ? 'border-[#0f4369] bg-[#0f4369]/[0.03] shadow-md ring-1 ring-[#0f4369]/15'
                    : 'border-[#1c1c19]/12 bg-white shadow-sm hover:border-[#0f4369]/35'}`}
                style={{ padding: block.padding || '1.25rem' }}
              >
                {/* Floating Block Controls */}
                <div className="absolute right-3 bottom-3 flex items-center gap-1.5 opacity-0 group-hover/block:opacity-100 transition-opacity z-20">
                  <div className="flex items-center gap-1 bg-white rounded-lg border border-[#1c1c19]/12 shadow-sm px-2 py-1 text-[#1c1c19]">
                    <LayoutTemplate size={13} className="text-[#72777f]" />
                    <input
                      type="text"
                      value={block.width !== undefined ? block.width : '1'}
                      onChange={(e) => handleUpdateBlock(index, { width: e.target.value })}
                      placeholder="2/3"
                      title="Ancho: '1' (100%), '2' (50%), '2/3' (66.6%), o '80%'"
                      className="w-11 text-center bg-transparent text-xs font-medium outline-none placeholder-[#72777f]/50"
                    />
                  </div>

                  <div className="flex items-center gap-0.5 bg-[#f6f3ee] rounded-lg border border-[#1c1c19]/12 shadow-sm p-1 text-[#0f4369]">
                    <button
                      onClick={() => handleAddBlock('text', index + 1, block.width)}
                      className="p-1 rounded-md hover:bg-[#0f4369] hover:text-white transition-all flex items-center gap-0.5"
                      title="Añadir texto después"
                    >
                      <Plus size={10} />
                      <FileText size={12} />
                    </button>
                    <button
                      onClick={() => handleAddBlock('image', index + 1, block.width)}
                      className="p-1 rounded-md hover:bg-[#0f4369] hover:text-white transition-all flex items-center gap-0.5"
                      title="Añadir imagen después"
                    >
                      <Plus size={10} />
                      <ImageIcon size={12} />
                    </button>
                    <button
                      onClick={() => handleAddBlock('page-break', index + 1, '1')}
                      className="p-1 rounded-md hover:bg-[#0f4369] hover:text-white transition-all flex items-center gap-0.5"
                      title="Añadir salto de página después"
                    >
                      <Plus size={10} />
                      <Scissors size={12} />
                    </button>
                    <button
                      onClick={() => handleAddBlock('spacer', index + 1, '1')}
                      className="p-1 rounded-md hover:bg-[#0f4369] hover:text-white transition-all flex items-center gap-0.5"
                      title="Añadir espaciador después"
                    >
                      <Plus size={10} />
                      <ArrowDownUp size={12} />
                    </button>
                    <button
                      onClick={() => handleAddBlock('modeling-rule', index + 1, '1')}
                      className="p-1 rounded-md hover:bg-[#0f4369] hover:text-white transition-all flex items-center gap-0.5"
                      title="Añadir regla de modelado viva después"
                    >
                      <Plus size={10} />
                      <Ruler size={12} />
                    </button>
                  </div>

                  <button
                    onClick={() => handleMoveBlock(index, -1)}
                    disabled={index === 0}
                    className="p-1.5 rounded-lg bg-white border border-[#1c1c19]/12 text-[#1c1c19] hover:bg-[#f6f3ee] disabled:opacity-30 shadow-sm transition-all"
                    title="Subir bloque"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    onClick={() => handleMoveBlock(index, 1)}
                    disabled={index === blocks.length - 1}
                    className="p-1.5 rounded-lg bg-white border border-[#1c1c19]/12 text-[#1c1c19] hover:bg-[#f6f3ee] disabled:opacity-30 shadow-sm transition-all"
                    title="Bajar bloque"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    onClick={() => handleRemoveBlock(index)}
                    className="p-1.5 rounded-lg bg-white border border-[#1c1c19]/12 text-[#dc2626] hover:bg-[#fee2e2] shadow-sm transition-all"
                    title="Eliminar bloque"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                {/* Block Header */}
                <div className="flex items-center justify-between mb-3.5 pb-2.5 border-b border-[#1c1c19]/8 flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => {
                        setSelectedBlocks(prev =>
                          prev.includes(block.id) ? prev.filter(id => id !== block.id) : [...prev, block.id]
                        );
                      }}
                      className={`w-6 h-6 rounded-md flex items-center justify-center font-semibold text-[11px] shrink-0 border transition-all
                        ${isSelected
                          ? 'bg-[#0f4369] text-white border-[#0f4369]'
                          : 'bg-[#f6f3ee] text-[#1c1c19] border-[#1c1c19]/12 hover:border-[#0f4369]/40'}`}
                      title={isSelected ? 'Deseleccionar' : 'Seleccionar'}
                    >
                      {isSelected ? <CheckSquare size={13} /> : index + 1}
                    </button>
                    <span className="text-xs font-medium text-[#72777f]">
                      {blockLabel(block.type)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap text-[11px] text-[#72777f]">
                    <div className="flex items-center gap-1.5">
                      <span>Pad:</span>
                      <input
                        type="text"
                        placeholder="2rem"
                        value={block.padding || ''}
                        onChange={(e) => handleUpdateBlock(index, { padding: e.target.value })}
                        className="w-14 px-1.5 py-0.5 rounded-md border border-[#1c1c19]/12 bg-[#fcf9f4] text-[11px] text-[#1c1c19] text-center outline-none focus:border-[#0f4369]/40"
                      />
                      <span className="ml-1">Mar:</span>
                      <input
                        type="text"
                        placeholder="10px"
                        value={block.margin || ''}
                        onChange={(e) => handleUpdateBlock(index, { margin: e.target.value })}
                        className="w-14 px-1.5 py-0.5 rounded-md border border-[#1c1c19]/12 bg-[#fcf9f4] text-[11px] text-[#1c1c19] text-center outline-none focus:border-[#0f4369]/40"
                      />
                      <span className="ml-1">Alineación:</span>
                      <select
                        value={block.align || 'justify'}
                        onChange={(e) => handleUpdateBlock(index, { align: e.target.value })}
                        className="px-1.5 py-0.5 rounded-md border border-[#1c1c19]/12 bg-[#fcf9f4] text-[11px] text-[#1c1c19] outline-none focus:border-[#0f4369]/40"
                      >
                        <option value="left">Izq</option>
                        <option value="center">Centro</option>
                        <option value="right">Der</option>
                        <option value="justify">Justif</option>
                      </select>
                    </div>

                    {block.type === 'image' && (
                      <div className="flex items-center gap-1.5 border-l border-[#1c1c19]/12 pl-3">
                        <span>Ancho:</span>
                        <input
                          type="text"
                          placeholder="auto"
                          value={block.imageWidth || ''}
                          onChange={(e) => handleUpdateBlock(index, { imageWidth: e.target.value })}
                          className="w-16 px-1.5 py-0.5 rounded-md border border-[#1c1c19]/12 bg-[#fcf9f4] text-[11px] text-[#1c1c19] text-center outline-none focus:border-[#0f4369]/40"
                        />
                        <span className="ml-1">Alto:</span>
                        <input
                          type="text"
                          placeholder="auto"
                          value={block.imageHeight || ''}
                          onChange={(e) => handleUpdateBlock(index, { imageHeight: e.target.value })}
                          className="w-16 px-1.5 py-0.5 rounded-md border border-[#1c1c19]/12 bg-[#fcf9f4] text-[11px] text-[#1c1c19] text-center outline-none focus:border-[#0f4369]/40"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Block Body */}
                {block.type === 'text' ? (
                  <div className="flex-1 flex flex-col gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[11px] font-medium text-[#72777f]">Fuente:</span>
                      <select
                        value={block.caption || ''}
                        onChange={(e) => handleUpdateBlock(index, { caption: e.target.value })}
                        className="flex-1 px-3 py-1.5 rounded-lg border border-[#1c1c19]/12 text-xs bg-[#fcf9f4] focus:bg-white outline-none focus:border-[#0f4369]/40"
                        title="Selecciona una fuente"
                      >
                        {allFonts.map(f => (
                          <option key={f} value={f}>{f || 'Por defecto'}</option>
                        ))}
                      </select>
                      <label
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/12 hover:bg-[#eae5dc] text-xs font-medium transition-all whitespace-nowrap ${uploadingFont ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                        title="Cargar archivo de fuente"
                      >
                        {uploadingFont ? <Loader2 size={13} className="animate-spin" /> : <Type size={13} />}
                        <span className="hidden sm:inline">{uploadingFont ? 'Subiendo...' : 'Subir fuente'}</span>
                        <input type="file" accept=".ttf,.otf,.woff,.woff2" className="hidden" onChange={handleUploadFont} disabled={uploadingFont} />
                      </label>
                    </div>
                    <MarkdownEditor
                      value={block.content}
                      onChange={(val) => handleUpdateBlock(index, { content: val })}
                      isEditing={true}
                      height="300px"
                      customFont={block.caption || ''}
                      textAlign={block.align || 'justify'}
                    />
                  </div>
                ) : block.type === 'page-break' ? (
                  <div className="flex-1 flex items-center justify-center py-6 select-none">
                    <div className="h-0 border-t border-dashed border-[#1c1c19]/25 w-full relative flex items-center justify-center">
                      <div className="bg-white px-3 flex items-center gap-1.5 text-[#72777f] font-medium text-xs">
                        <Scissors size={14} />
                        <span>Salto de página</span>
                      </div>
                    </div>
                  </div>
                ) : block.type === 'spacer' ? (
                  <div className="flex-1 flex flex-col items-center justify-center py-3">
                    <div
                      className="flex items-center justify-center w-full min-h-[50px] rounded-lg border border-dashed border-[#1c1c19]/20 bg-[#fcf9f4] transition-all"
                      style={{ height: block.content || '50px' }}
                    >
                      <div className="bg-white rounded-lg border border-[#1c1c19]/12 px-3 py-1.5 flex items-center gap-2 shadow-sm">
                        <ArrowDownUp size={13} className="text-[#72777f]" />
                        <span className="text-[11px] font-medium text-[#72777f]">Altura:</span>
                        <input
                          type="text"
                          value={block.content || '50px'}
                          onChange={(e) => handleUpdateBlock(index, { content: e.target.value })}
                          placeholder="50px, 2rem"
                          className="w-20 text-xs px-1.5 py-0.5 rounded-md border border-[#1c1c19]/12 bg-[#fcf9f4] text-center outline-none focus:border-[#0f4369]/40"
                        />
                      </div>
                    </div>
                  </div>
                ) : block.type === 'modeling-rule' ? (
                  (() => {
                    const cfg = parseModelingRuleBlockConfig(block.content);
                    const updateCfg = (patch) => {
                      const next = { ...cfg, ...patch };
                      handleUpdateBlock(index, { content: JSON.stringify(next) });
                    };
                    const disciplines = [...new Set(projectRules.map(r => r.discipline).filter(Boolean))];
                    return (
                      <div className="flex-1 flex flex-col gap-3">
                        <div className="rounded-xl bg-[#fcf9f4] border border-[#0f4369]/20 p-3.5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="inline-flex rounded-lg border border-[#1c1c19]/12 bg-white p-0.5 text-xs">
                              <button
                                type="button"
                                onClick={() => updateCfg({ mode: 'single' })}
                                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                                  cfg.mode === 'single' ? 'bg-[#0f4369] text-white' : 'text-[#72777f] hover:text-[#1c1c19]'
                                }`}
                              >
                                Regla específica
                              </button>
                              <button
                                type="button"
                                onClick={() => updateCfg({ mode: 'group', rule_id: '' })}
                                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                                  cfg.mode === 'group' ? 'bg-[#0f4369] text-white' : 'text-[#72777f] hover:text-[#1c1c19]'
                                }`}
                              >
                                Grupo dinámico
                              </button>
                            </div>

                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-[#72777f] font-medium">Vista:</span>
                              <select
                                value={cfg.display || 'card'}
                                onChange={(e) => updateCfg({ display: e.target.value })}
                                className="px-2 py-1 rounded-md border border-[#1c1c19]/15 bg-white text-xs text-[#1c1c19] outline-none focus:border-[#0f4369]"
                              >
                                <option value="card">Tarjeta técnica</option>
                                <option value="table">Tabla</option>
                                <option value="compact">Compacta</option>
                              </select>
                            </div>
                          </div>

                          {cfg.mode === 'single' ? (
                            <div className="space-y-1">
                              <label className="block text-[11px] font-semibold text-[#72777f]">
                                Regla del proyecto (fuente viva en Local Server)
                              </label>
                              <select
                                value={cfg.rule_id || ''}
                                onChange={(e) => updateCfg({ rule_id: e.target.value })}
                                className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-white text-xs text-[#1c1c19] outline-none focus:border-[#0f4369]"
                              >
                                <option value="">
                                  {loadingRules
                                    ? 'Cargando reglas del proyecto...'
                                    : projectRules.length === 0
                                      ? 'Sin reglas disponibles (verifica Local Server o crea una en ModelingRules)'
                                      : '— Selecciona una regla —'}
                                </option>
                                {projectRules.map((r) => (
                                  <option key={r.id} value={r.id}>
                                    {r.code} — {r.name} [{r.discipline || 'General'} · LOD {r.min_lod || 300}+]
                                    {r.access_mode === 'borrowed' ? ` (🔒 Prestada de ${r.owner_project_name || 'otro BEP'})` : ''}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div>
                                <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Disciplina</label>
                                <select
                                  value={cfg.discipline || ''}
                                  onChange={(e) => updateCfg({ discipline: e.target.value })}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-white text-xs outline-none focus:border-[#0f4369]"
                                >
                                  <option value="">Todas</option>
                                  {disciplines.map((d) => (
                                    <option key={d} value={d}>{d}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-[#72777f] mb-1">LOD mínimo</label>
                                <select
                                  value={cfg.min_lod || ''}
                                  onChange={(e) => updateCfg({ min_lod: e.target.value })}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-white text-xs outline-none focus:border-[#0f4369]"
                                >
                                  <option value="">Cualquiera</option>
                                  {[100, 200, 300, 350, 400].map((l) => (
                                    <option key={l} value={l}>LOD {l}</option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Categoría Revit</label>
                                <input
                                  type="text"
                                  value={cfg.category || ''}
                                  onChange={(e) => updateCfg({ category: e.target.value })}
                                  placeholder="Ej: OST_Walls"
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-white text-xs font-mono outline-none focus:border-[#0f4369]"
                                />
                              </div>
                            </div>
                          )}

                          <div>
                            <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                              Título opcional del bloque
                            </label>
                            <input
                              type="text"
                              value={cfg.title || ''}
                              onChange={(e) => updateCfg({ title: e.target.value })}
                              placeholder="Ej: Criterio de modelado de particiones interiores"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-white text-xs outline-none focus:border-[#0f4369]"
                            />
                          </div>
                        </div>

                        <div className="pt-1">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#72777f] mb-1.5">
                            Vista previa en vivo (cero texto duplicado)
                          </div>
                          <ModelingRuleBlock config={cfg} projectId={projectId} />
                        </div>
                      </div>
                    );
                  })()
                ) : block.type === 'custom-font' ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 rounded-xl text-[#72777f] border border-dashed border-[#1c1c19]/15 bg-[#f6f3ee]/60 text-xs text-center">
                    Este bloque de fuente quedó obsoleto. La fuente se administra ahora desde el selector en cada bloque de texto.
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 flex-1 min-h-[240px] justify-center">
                    {block.content || localPreviews[block.id] ? (
                      <div className="relative flex flex-col justify-center">
                        <div className={`flex w-full overflow-hidden items-center ${block.align === 'left' ? 'justify-start' : block.align === 'right' ? 'justify-end' : 'justify-center'}`}>
                          <img
                            src={(typeof block.content === 'string' && !block.content.startsWith('blob:')) ? resolveMediaUrl(block.content) : (localPreviews[block.id] || '')}
                            alt={block.caption || ''}
                            className="object-contain rounded-xl border border-[#1c1c19]/12 shadow-sm transition-all"
                            style={{
                              height: block.imageHeight || 'auto',
                              width: block.imageWidth || 'auto',
                              maxHeight: block.imageHeight ? 'none' : '500px',
                              maxWidth: '100%'
                            }}
                          />
                        </div>
                        <button
                          onClick={() => handleUpdateBlock(index, { content: '' })}
                          className="absolute top-3 right-3 p-1.5 rounded-lg bg-white border border-[#1c1c19]/15 text-[#72777f] hover:text-[#dc2626] hover:bg-[#fee2e2] shadow-sm transition-all"
                          title="Quitar imagen"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ) : (
                      <label className="relative rounded-xl border border-dashed border-[#1c1c19]/20 p-10 flex flex-col items-center justify-center h-full gap-3 cursor-pointer hover:bg-[#f6f3ee] hover:border-[#0f4369]/40 transition-all bg-[#fcf9f4]/70">
                        {uploading === index ? (
                          <div className="flex flex-col items-center gap-2.5">
                            <Loader2 size={28} className="animate-spin text-[#0f4369]" />
                            <p className="text-xs font-medium text-[#0f4369]">Subiendo imagen...</p>
                          </div>
                        ) : (
                          <>
                            <div className="w-12 h-12 rounded-xl bg-white border border-[#1c1c19]/12 shadow-sm flex items-center justify-center text-[#0f4369]">
                              <ImageIcon size={20} />
                            </div>
                            <div className="text-center">
                              <span className="text-xs font-semibold text-[#1c1c19] block">Seleccionar imagen</span>
                              <span className="text-[11px] text-[#72777f] mt-0.5 block">PNG, JPG, WEBP · Máx. 10MB</span>
                            </div>
                          </>
                        )}
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={(e) => handleFileChange(index, e)}
                          disabled={uploading !== null}
                        />
                      </label>
                    )}

                    <div className="pt-3 border-t border-[#1c1c19]/10">
                      <label className="block text-[11px] font-medium text-[#72777f] mb-1">Pie de imagen (caption)</label>
                      <input
                        type="text"
                        value={block.caption || ''}
                        onChange={(e) => handleUpdateBlock(index, { caption: e.target.value })}
                        placeholder={`Ej: Figura ${index + 1}`}
                        className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/12 text-xs bg-[#fcf9f4] focus:bg-white outline-none focus:border-[#0f4369]/40"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Add Block Buttons */}
        <div className="w-full flex justify-center gap-2.5 pt-6 mt-6 border-t border-dashed border-[#1c1c19]/15 mx-3 flex-wrap">
          {[
            { type: 'text', label: 'Texto', icon: <FileText size={14} /> },
            { type: 'image', label: 'Imagen', icon: <ImageIcon size={14} /> },
            { type: 'modeling-rule', label: 'Regla BIM (Viva)', icon: <Ruler size={14} /> },
            { type: 'page-break', label: 'Salto de página', icon: <Scissors size={14} /> },
            { type: 'spacer', label: 'Espaciador', icon: <ArrowDownUp size={14} /> },
            { type: 'custom-font', label: 'Fuente', icon: <Type size={14} /> }
          ].map(btn => (
            <button
              key={btn.type}
              onClick={() => handleAddBlock(btn.type)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-[#1c1c19]/12 text-[#1c1c19] text-xs font-medium hover:border-[#0f4369]/40 hover:text-[#0f4369] shadow-sm transition-all"
            >
              {btn.icon}
              <span>{btn.label}</span>
            </button>
          ))}

          <button
            onClick={() => setShowAppendModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#f5f3ff] border border-[#6d28d9]/25 text-[#6d28d9] text-xs font-medium hover:bg-[#ede9fe] shadow-sm transition-all"
          >
            <Bot size={14} />
            <span>Bloques desde JSON</span>
          </button>
        </div>

        {/* Floating Selection Bar */}
        {selectedBlocks.length > 0 && isEditing && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200]">
            <div className="bg-[#1c1c19] text-white rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-xl">
              <div className="flex items-center gap-2 text-xs font-medium">
                <CheckSquare size={15} className="text-[#fde047]" />
                <span>{selectedBlocks.length} {selectedBlocks.length === 1 ? 'bloque seleccionado' : 'bloques seleccionados'}</span>
              </div>
              <div className="w-px h-4 bg-white/20" />
              <button
                onClick={() => setSelectedBlocks([])}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium transition-colors"
              >
                <ListX size={13} />
                Limpiar
              </button>
            </div>
          </div>
        )}

        {/* Append JSON Modal */}
        {showAppendModal && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center bg-[#1c1c19]/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl border border-[#1c1c19]/12 shadow-2xl max-w-2xl w-full overflow-hidden">
              <div className="flex justify-between items-center px-6 py-4 bg-[#f6f3ee] border-b border-[#1c1c19]/12">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#6d28d9]/10 text-[#6d28d9] flex items-center justify-center">
                    <Bot size={18} />
                  </div>
                  <h3 className="font-semibold text-sm text-[#1c1c19]">Añadir bloques desde JSON</h3>
                </div>
                <button
                  onClick={() => setShowAppendModal(false)}
                  className="p-1.5 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white transition-all"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#72777f] mb-1.5">
                    Pega el arreglo JSON devuelto por la IA para añadir al final
                  </label>
                  <textarea
                    value={appendJsonText}
                    onChange={(e) => setAppendJsonText(e.target.value)}
                    placeholder='[ { "type": "text", "content": "..." } ]'
                    className="w-full p-3.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] font-mono text-xs outline-none focus:bg-white focus:ring-2 focus:ring-[#6d28d9]/20 min-h-[200px]"
                  />
                </div>
              </div>

              <div className="px-6 py-3.5 bg-[#f6f3ee] border-t border-[#1c1c19]/12 flex gap-2 justify-end">
                <button
                  onClick={() => setShowAppendModal(false)}
                  className="px-4 py-2 rounded-lg bg-white border border-[#1c1c19]/12 text-xs font-medium text-[#1c1c19] hover:bg-[#eae5dc] transition-all"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    if (!appendJsonText.trim()) return;
                    try {
                      let jsonString = appendJsonText.trim();
                      if (jsonString.startsWith('```json')) {
                        jsonString = jsonString.replace(/^```json/m, '');
                        if (jsonString.endsWith('```')) jsonString = jsonString.slice(0, -3);
                      } else if (jsonString.startsWith('```')) {
                        jsonString = jsonString.replace(/^```/m, '');
                        if (jsonString.endsWith('```')) jsonString = jsonString.slice(0, -3);
                      }

                      const parsedBlocks = JSON.parse(jsonString.trim());
                      if (Array.isArray(parsedBlocks)) {
                        const newBlocks = parsedBlocks.map(b => {
                          let type = b.type || 'text';
                          let content = b.content || '';
                          if (['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(type)) {
                            const prefix = '#'.repeat(parseInt(type[1], 10)) + ' ';
                            content = prefix + content;
                            type = 'text';
                          } else if (['paragraph', 'title', 'subtitle', 'header'].includes(type)) {
                            type = 'text';
                          } else if (type === 'divider') {
                            type = 'spacer';
                          } else if (!['text', 'image', 'page-break', 'spacer', 'custom-font', 'modeling-rule'].includes(type)) {
                            type = 'text';
                          }
                          return {
                            ...b,
                            type,
                            content,
                            id: b.id || `block-${Date.now()}-${Math.random()}`
                          };
                        });
                        onChange(prev => [...prev, ...newBlocks]);
                        setShowAppendModal(false);
                        setAppendJsonText('');
                      } else {
                        alert("El JSON no es un array válido de bloques.");
                      }
                    } catch {
                      alert("Error parseando JSON.");
                    }
                  }}
                  className="px-5 py-2 rounded-lg bg-[#6d28d9] hover:bg-[#5b21b6] text-white text-xs font-medium shadow-sm transition-all"
                >
                  Añadir bloques
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ContentBlockEditor;
