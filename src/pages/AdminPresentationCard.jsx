import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../services/supabaseClient';
import { Plus, Edit, Trash2, Image as ImageIcon, CreditCard, LayoutTemplate, QrCode, FileText, Save, Move, Type, AlignLeft, AlignCenter, AlignRight, AlignJustify, Wrench, Zap, Lock, Unlock, ArrowUp, ArrowDown, Layers } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import AiMarketingFillModal from '../components/project/AiMarketingFillModal';
import EvidenceUploader from '../components/common/EvidenceUploader';

const TYPE_ICONS = {
  tarjeta: CreditCard,
  volante: LayoutTemplate,
  qr_poster: QrCode,
};

const generateId = () => Math.random().toString(36).substr(2, 9);

const getTemplate = (type) => {
  const t = {
    tarjeta: {
      width_cm: "8.5", height_cm: "5.5",
      sides: {
        A: {
          bg_color: "#ffffff", bg_image: "", bg_size: "cover",
          elements: [
            { id: generateId(), type: "text", content: "Review", x: 20, y: 30, width: 200, height: 30, fontSize: 16, fontWeight: "900", color: "#1c1c19", textAlign: "left" },
            { id: generateId(), type: "text", content: "Transformando la gestión y coordinación.", x: 20, y: 60, width: 200, height: 40, fontSize: 10, fontWeight: "700", color: "#0f4369", textAlign: "left" },
            { id: generateId(), type: "text", content: "admin@review.com", x: 20, y: 160, width: 120, height: 20, fontSize: 9, fontWeight: "400", color: "#1c1c19", textAlign: "left", fontFamily: "monospace" },
            { id: generateId(), type: "text", content: "www.review.com", x: 180, y: 160, width: 120, height: 20, fontSize: 9, fontWeight: "400", color: "#1c1c19", textAlign: "right", fontFamily: "monospace" }
          ]
        },
        B: {
          bg_color: "#0f4369", bg_image: "", bg_size: "cover",
          elements: [
            { id: generateId(), type: "text", content: "Conectemos", x: 60, y: 70, width: 200, height: 30, fontSize: 16, fontWeight: "900", color: "#ffffff", textAlign: "center" },
            { id: generateId(), type: "text", content: "Soluciones BIM Avanzadas", x: 60, y: 100, width: 200, height: 20, fontSize: 10, fontWeight: "400", color: "#ffffff", textAlign: "center", fontFamily: "monospace" }
          ]
        }
      }
    },
    volante: {
      width_cm: "10", height_cm: "15",
      sides: {
        A: {
          bg_color: "#f6f3ee", bg_image: "", bg_size: "cover",
          elements: [
            { id: generateId(), type: "text", content: "Descubre el futuro", x: 20, y: 100, width: 340, height: 40, fontSize: 24, fontWeight: "900", color: "#1c1c19", textAlign: "center" },
            { id: generateId(), type: "text", content: "Gestiona proyectos BIM como nunca antes.", x: 20, y: 140, width: 340, height: 40, fontSize: 10, fontWeight: "400", color: "#1c1c19", textAlign: "center" }
          ]
        },
        B: {
          bg_color: "#ffffff", bg_image: "", bg_size: "cover",
          elements: [
            { id: generateId(), type: "text", content: "Nuestros Servicios", x: 20, y: 40, width: 340, height: 40, fontSize: 24, fontWeight: "900", color: "#1c1c19", textAlign: "left" },
            { id: generateId(), type: "text", content: "1. Planner\n2. Esquemas\n3. Materiales", x: 20, y: 80, width: 340, height: 100, fontSize: 10, fontWeight: "400", color: "#1c1c19", textAlign: "left" }
          ]
        }
      }
    },
    qr_poster: {
      width_cm: "15", height_cm: "20",
      sides: {
        A: {
          bg_color: "#ffffff", bg_image: "", bg_size: "cover",
          elements: [
            { id: generateId(), type: "text", content: "Síguenos en IG", x: 50, y: 50, width: 460, height: 40, fontSize: 16, fontWeight: "900", color: "#1c1c19", textAlign: "center" },
            { id: generateId(), type: "text", content: "@review_app", x: 50, y: 400, width: 460, height: 40, fontSize: 10, fontWeight: "700", color: "#0f4369", textAlign: "center", fontFamily: "monospace" }
          ]
        },
        B: {
          bg_color: "#1c1c19", bg_image: "", bg_size: "cover",
          elements: [
            { id: generateId(), type: "text", content: "Visita nuestra Web", x: 50, y: 200, width: 460, height: 40, fontSize: 16, fontWeight: "900", color: "#ffffff", textAlign: "center" },
            { id: generateId(), type: "text", content: "www.review.com", x: 50, y: 250, width: 460, height: 40, fontSize: 12, fontWeight: "700", color: "#ffffff", textAlign: "center", fontFamily: "monospace" }
          ]
        }
      }
    }
  };
  return t[type];
};

const CanvasZoomWrapper = ({ item, children, zooms, setZooms }) => {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleWheel = (e) => {
      e.preventDefault();
      const zoomSpeed = 0.05;
      const direction = e.deltaY > 0 ? -1 : 1;
      setZooms(prev => {
        const currentZoom = prev[item.id] || 1;
        return { ...prev, [item.id]: Math.min(Math.max(0.2, currentZoom + direction * zoomSpeed), 5) };
      });
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [item.id, setZooms]);

  const currentZoom = zooms[item.id] || 1;

  return (
    <div ref={containerRef} className="flex-1 flex justify-center items-center w-full h-full overflow-hidden relative" title="Usa el scroll para hacer zoom">
      <div className="absolute top-2 right-2 bg-[#1c1c19]/70 text-white text-[11px] font-medium px-2.5 py-1 rounded-lg font-mono z-50 pointer-events-none">
        Zoom: {Math.round(currentZoom * 100)}%
      </div>
      <div style={{ transform: `scale(${currentZoom})`, transformOrigin: 'center', transition: 'transform 0.05s ease-out' }}>
        {children}
      </div>
    </div>
  );
};

export default function AdminPresentationCard() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeSides, setActiveSides] = useState({});
  const [zooms, setZooms] = useState({});

  // Inline Edit State
  const [editingId, setEditingId] = useState(null);
  const [editingData, setEditingData] = useState(null);
  const [selectedElementId, setSelectedElementId] = useState(null);
  const [draggingElement, setDraggingElement] = useState(null);
  const [resizingElement, setResizingElement] = useState(null);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const canvasRef = useRef(null);

  useEffect(() => {
    fetchMaterials();
  }, []);

  const fetchMaterials = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('marketing_materials')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const migrated = (data || []).map(m => {
        if (!m.data.sides) {
          const old = m.data;
          m.data = {
            width_cm: old.width_cm || "8.5",
            height_cm: old.height_cm || "5.5",
            sides: {
              A: {
                bg_color: old.a_bg_color || "#ffffff", bg_image: "", bg_size: "cover",
                elements: [
                  { id: generateId(), type: "text", content: old.a_title || "Título", x: 20, y: 20, width: 250, height: 30, fontSize: 16, fontWeight: "900", color: "#1c1c19", textAlign: "left" },
                  { id: generateId(), type: "text", content: old.a_subtitle || "Subtítulo", x: 20, y: 55, width: 250, height: 30, fontSize: 10, fontWeight: "700", color: "#0f4369", textAlign: "left" }
                ]
              },
              B: {
                bg_color: old.b_bg_color || "#0f4369", bg_image: "", bg_size: "cover",
                elements: [
                  { id: generateId(), type: "text", content: old.b_title || "Reverso", x: 20, y: 50, width: 250, height: 30, fontSize: 16, fontWeight: "900", color: "#ffffff", textAlign: "center" }
                ]
              }
            }
          };
        }
        return m;
      });

      setMaterials(migrated);
    } catch (err) {
      console.error("Error fetching materials:", err);
    } finally {
      setLoading(false);
    }
  };

  const toggleSide = (id, side) => {
    setActiveSides(prev => ({ ...prev, [id]: side }));
    setSelectedElementId(null);
  };

  const startCreating = async (type) => {
    try {
      const newMaterial = {
        title: `Nuevo ${type}`,
        type: type,
        data: getTemplate(type)
      };

      const { data, error } = await supabase
        .from('marketing_materials')
        .insert([newMaterial])
        .select();

      if (error) throw error;

      if (data && data.length > 0) {
        setMaterials([data[0], ...materials]);
        startEditing(data[0]);
      }
    } catch (err) {
      console.error("Error creating material:", err);
      alert("Error al crear el material");
    }
  };

  const startEditing = (item) => {
    setEditingId(item.id);
    setEditingData({ title: item.title, data: JSON.parse(JSON.stringify(item.data)) });
    setSelectedElementId(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingData(null);
    setSelectedElementId(null);
  };

  const updateEditingDataRoot = (key, value) => {
    setEditingData(prev => ({
      ...prev,
      data: {
        ...prev.data,
        [key]: value
      }
    }));
  };

  const updateSideData = (side, key, value) => {
    setEditingData(prev => ({
      ...prev,
      data: {
        ...prev.data,
        sides: {
          ...prev.data.sides,
          [side]: {
            ...prev.data.sides[side],
            [key]: value
          }
        }
      }
    }));
  };

  const updateElement = (side, elementId, changes) => {
    setEditingData(prev => ({
      ...prev,
      data: {
        ...prev.data,
        sides: {
          ...prev.data.sides,
          [side]: {
            ...prev.data.sides[side],
            elements: prev.data.sides[side].elements.map(el =>
              el.id === elementId ? { ...el, ...changes } : el
            )
          }
        }
      }
    }));
  };

  const addElement = (side, type = 'text') => {
    const newElement = {
      id: generateId(),
      type: type,
      x: 50,
      y: 50,
      width: 150,
      zIndex: 10,
      locked: false,
      ...(type === 'text' ? {
        height: 30,
        content: "Nuevo Texto",
        fontSize: 12,
        fontWeight: "normal",
        color: "#1c1c19",
        textAlign: "left",
        fontFamily: "sans-serif"
      } : {
        height: 150,
        imageUrl: "https://via.placeholder.com/150",
        objectFit: "contain"
      })
    };

    setEditingData(prev => ({
      ...prev,
      data: {
        ...prev.data,
        sides: {
          ...prev.data.sides,
          [side]: {
            ...prev.data.sides[side],
            elements: [...prev.data.sides[side].elements, newElement]
          }
        }
      }
    }));
    setSelectedElementId(newElement.id);
  };

  const removeElement = (side, elementId) => {
    setEditingData(prev => ({
      ...prev,
      data: {
        ...prev.data,
        sides: {
          ...prev.data.sides,
          [side]: {
            ...prev.data.sides[side],
            elements: prev.data.sides[side].elements.filter(el => el.id !== elementId)
          }
        }
      }
    }));
    if (selectedElementId === elementId) setSelectedElementId(null);
  };

  const updateEditingTitle = (title) => {
    setEditingData(prev => ({ ...prev, title }));
  };

  const saveEditing = async (item) => {
    try {
      const { error } = await supabase
        .from('marketing_materials')
        .update({
          title: editingData.title,
          data: editingData.data,
          updated_at: new Date()
        })
        .eq('id', item.id);

      if (error) throw error;

      setMaterials(materials.map(m => m.id === item.id ? { ...m, title: editingData.title, data: editingData.data } : m));
      setEditingId(null);
      setEditingData(null);
      setSelectedElementId(null);
    } catch (err) {
      console.error("Error saving material:", err);
      alert("Error al guardar el material");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar este material?")) return;
    try {
      const { error } = await supabase
        .from('marketing_materials')
        .delete()
        .eq('id', id);
      if (error) throw error;
      setMaterials(materials.filter(m => m.id !== id));
      if (editingId === id) cancelEditing();
    } catch (err) {
      console.error("Error deleting material:", err);
      alert("Error al eliminar");
    }
  };

  const exportNodeToJPG = async (node, filename) => {
    try {
      const parent = node.parentElement;
      const originalStyle = parent.style.cssText;

      parent.style.cssText = 'position: absolute; top: 0; left: 0; z-index: -9999; opacity: 1; visibility: visible; pointer-events: none;';
      await new Promise(r => setTimeout(r, 100));

      const target = node.firstElementChild || node;
      const canvas = await html2canvas(target, {
        scale: 3,
        useCORS: true,
        backgroundColor: null
      });

      parent.style.cssText = originalStyle;

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const link = document.createElement('a');
      link.href = imgData;
      link.download = `${filename}.jpg`;
      link.click();
    } catch (err) {
      console.error('Error exporting JPG:', err);
    }
  };

  const handleDownloadJPG = async (id, title) => {
    const nodeA = document.getElementById(`export-node-A-${id}`);
    if (nodeA) await exportNodeToJPG(nodeA, `${title.replace(/\s+/g, '_')}_Lado_A`);

    setTimeout(async () => {
      const nodeB = document.getElementById(`export-node-B-${id}`);
      if (nodeB) await exportNodeToJPG(nodeB, `${title.replace(/\s+/g, '_')}_Lado_B`);
    }, 500);
  };

  const handleDownloadPDF = async (id, title) => {
    const nodeA = document.getElementById(`export-node-A-${id}`);
    const nodeB = document.getElementById(`export-node-B-${id}`);
    if (!nodeA) return;

    const parent = nodeA.parentElement;
    const originalStyle = parent.style.cssText;

    try {
      parent.style.cssText = 'position: absolute; top: 0; left: 0; z-index: -9999; opacity: 1; visibility: visible; pointer-events: none;';
      await new Promise(r => setTimeout(r, 100));

      const targetA = nodeA.firstElementChild || nodeA;
      const canvasA = await html2canvas(targetA, {
        scale: 3,
        useCORS: true,
        backgroundColor: null
      });
      const imgDataA = canvasA.toDataURL('image/jpeg', 0.95);

      const pdf = new jsPDF({
        orientation: canvasA.width > canvasA.height ? 'landscape' : 'portrait',
        unit: 'px',
        format: [canvasA.width, canvasA.height]
      });
      pdf.addImage(imgDataA, 'JPEG', 0, 0, canvasA.width, canvasA.height);

      if (nodeB) {
        const targetB = nodeB.firstElementChild || nodeB;
        const canvasB = await html2canvas(targetB, {
          scale: 3,
          useCORS: true,
          backgroundColor: null
        });
        const imgDataB = canvasB.toDataURL('image/jpeg', 0.95);
        pdf.addPage([canvasB.width, canvasB.height], canvasB.width > canvasB.height ? 'landscape' : 'portrait');
        pdf.addImage(imgDataB, 'JPEG', 0, 0, canvasB.width, canvasB.height);
      }

      pdf.save(`${title.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('Error exporting PDF:', err);
    } finally {
      parent.style.cssText = originalStyle;
    }
  };

  // Drag and Drop Mouse Handlers
  const handleMouseDown = (e, element, side) => {
    if (!editingId) return;
    e.stopPropagation();
    setSelectedElementId(element.id);

    const canvasRect = canvasRef.current?.getBoundingClientRect();
    if (!canvasRect) return;

    setDraggingElement({
      id: element.id,
      side: side,
      startX: element.x,
      startY: element.y,
      startMouseX: e.clientX,
      startMouseY: e.clientY
    });
  };

  const handleResizeMouseDown = (e, element, side) => {
    if (!editingId) return;
    e.stopPropagation();
    setSelectedElementId(element.id);

    setResizingElement({
      id: element.id,
      side: side,
      startWidth: element.width || 150,
      startHeight: element.height || 30,
      startMouseX: e.clientX,
      startMouseY: e.clientY
    });
  };

  useEffect(() => {
    const handleMouseMove = (e) => {
      const currentZoom = zooms[editingId] || 1;
      if (draggingElement) {
        const dx = (e.clientX - draggingElement.startMouseX) / currentZoom;
        const dy = (e.clientY - draggingElement.startMouseY) / currentZoom;
        updateElement(draggingElement.side, draggingElement.id, {
          x: draggingElement.startX + dx,
          y: draggingElement.startY + dy
        });
      } else if (resizingElement) {
        const dx = (e.clientX - resizingElement.startMouseX) / currentZoom;
        const dy = (e.clientY - resizingElement.startMouseY) / currentZoom;
        updateElement(resizingElement.side, resizingElement.id, {
          width: Math.max(20, resizingElement.startWidth + dx),
          height: Math.max(20, resizingElement.startHeight + dy)
        });
      }
    };

    const handleMouseUp = () => {
      setDraggingElement(null);
      setResizingElement(null);
    };

    if (draggingElement || resizingElement) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [draggingElement, resizingElement, zooms, editingId]);

  const renderSideContent = (type, data, side, isEditing) => {
    const sideData = data.sides[side];
    const w = data.width_cm ? `${parseFloat(data.width_cm) * 37.795275591}px` : '100%';
    const h = data.height_cm ? `${parseFloat(data.height_cm) * 37.795275591}px` : 'auto';

    return (
      <div
        ref={isEditing ? canvasRef : null}
        className="relative overflow-hidden shrink-0 border border-[#1c1c19]/20 shadow-lg"
        style={{
          width: w,
          height: h,
          backgroundColor: sideData.bg_color,
          backgroundImage: sideData.bg_image ? `url(${sideData.bg_image})` : 'none',
          backgroundSize: sideData.bg_size || 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
        onClick={() => { if (isEditing) setSelectedElementId(null); }}
      >
        {sideData.elements.map(el => {
          const isSelected = isEditing && selectedElementId === el.id;

          return (
            <div
              key={el.id}
              onMouseDown={(e) => (isEditing && !el.locked && !isSelected) ? handleMouseDown(e, el, side) : null}
              onClick={(e) => {
                e.stopPropagation();
                if (!isEditing || el.locked) return;
                setSelectedElementId(el.id);
              }}
              className={`absolute group ${isEditing && !el.locked && !isSelected ? 'cursor-move hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#0f4369]/60' : ''} ${isSelected ? 'outline outline-2 outline-[#0f4369]' : ''}`}
              style={{
                left: el.x,
                top: el.y,
                width: el.width,
                minHeight: el.type === 'image' ? el.height : undefined,
                height: el.type === 'image' ? el.height : 'auto',
                overflow: el.type === 'image' ? 'hidden' : 'visible',
                zIndex: isSelected ? 9999 : (el.zIndex || 10),
                pointerEvents: (isEditing && el.locked && !isSelected) ? 'none' : 'auto'
              }}
            >
              {isSelected && !el.locked && (
                <>
                  <div
                    className="absolute -top-3 -left-3 w-6 h-6 bg-[#0f4369] text-white flex items-center justify-center rounded-full cursor-move shadow-md z-[10000]"
                    onMouseDown={(e) => handleMouseDown(e, el, side)}
                    title="Arrastrar"
                  >
                    <Move size={12} />
                  </div>
                  <div
                    className="absolute -top-3 -right-3 w-6 h-6 bg-red-600 text-white flex items-center justify-center rounded-full cursor-pointer shadow-md z-[10000]"
                    onClick={(e) => { e.stopPropagation(); removeElement(side, el.id); }}
                    title="Eliminar"
                  >
                    <Trash2 size={12} />
                  </div>
                  <div
                    className="absolute -bottom-3 -right-3 w-6 h-6 bg-emerald-600 text-white flex items-center justify-center rounded-full cursor-se-resize shadow-md z-[10000]"
                    onMouseDown={(e) => handleResizeMouseDown(e, el, side)}
                    title="Redimensionar"
                  >
                    <div className="w-2 h-2 bg-white rounded-full" />
                  </div>
                  <div
                    className="absolute -bottom-3 -left-3 w-6 h-6 bg-amber-500 text-white flex items-center justify-center rounded-full cursor-pointer shadow-md z-[10000]"
                    onClick={(e) => { e.stopPropagation(); updateElement(side, el.id, { locked: true }); }}
                    title="Bloquear Elemento"
                  >
                    <Lock size={12} />
                  </div>
                </>
              )}
              {el.type === 'text' ? (
                <div
                  contentEditable={isEditing && isSelected}
                  suppressContentEditableWarning
                  onBlur={(e) => updateElement(side, el.id, { content: e.currentTarget.innerText })}
                  style={{
                    fontSize: `${el.fontSize}px`,
                    fontWeight: el.fontWeight,
                    color: el.color,
                    textAlign: el.textAlign,
                    fontFamily: el.fontFamily || 'sans-serif',
                    lineHeight: 'normal',
                    width: '100%',
                    height: 'auto',
                    whiteSpace: 'pre-wrap',
                    outline: 'none',
                    wordBreak: 'break-word'
                  }}
                  onMouseDown={(e) => {
                    if (isSelected) e.stopPropagation();
                  }}
                >
                  {el.content}
                </div>
              ) : el.type === 'image' ? (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    backgroundImage: `url("${el.imageUrl || 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='}")`,
                    backgroundSize: el.objectFit === 'fill' ? '100% 100%' : (el.objectFit || 'contain'),
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                    pointerEvents: 'none'
                  }}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex-1 w-full bg-[#fcf9f4] p-6 md:p-8 overflow-y-auto min-h-screen">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm">
          <div>
            <h1 className="text-xl font-semibold text-[#1c1c19]">
              Presentación y Publicidad
            </h1>
            <p className="text-[#72777f] text-xs mt-0.5">
              Diseño visual editable (arrastrar y soltar)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => startCreating('tarjeta')} className="bg-[#f6f3ee] hover:bg-[#ebe7df] border border-[#1c1c19]/12 rounded-lg px-3.5 py-2 text-xs font-medium text-[#1c1c19] transition-colors flex items-center gap-1.5">
              <Plus size={14} /> Tarjeta
            </button>
            <button onClick={() => startCreating('volante')} className="bg-[#f6f3ee] hover:bg-[#ebe7df] border border-[#1c1c19]/12 rounded-lg px-3.5 py-2 text-xs font-medium text-[#1c1c19] transition-colors flex items-center gap-1.5">
              <Plus size={14} /> Volante
            </button>
            <button onClick={() => startCreating('qr_poster')} className="bg-[#0f4369] hover:bg-[#0a314e] text-white rounded-lg px-3.5 py-2 text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm">
              <Plus size={14} /> Póster QR
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center text-xs font-medium py-12 animate-pulse text-[#72777f]">Cargando materiales...</div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {materials.map(item => {
              const Icon = TYPE_ICONS[item.type] || ImageIcon;
              const activeSide = activeSides[item.id] || 'A';
              const isEditing = editingId === item.id;
              const currentData = isEditing ? editingData.data : item.data;
              const currentTitle = isEditing ? editingData.title : item.title;

              const sideData = currentData.sides[activeSide];
              const selectedElement = isEditing && selectedElementId ? sideData.elements.find(el => el.id === selectedElementId) : null;

              return (
                <div key={item.id} className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm flex flex-col min-w-0 relative overflow-hidden">
                  {/* Header */}
                  <div className="px-5 py-4 border-b border-[#1c1c19]/12 flex justify-between items-center bg-[#f6f3ee]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white border border-[#1c1c19]/10 flex items-center justify-center text-[#0f4369] shadow-sm">
                        <Icon size={19} />
                      </div>
                      <div>
                        {isEditing ? (
                          <h3
                            className="font-semibold text-[#1c1c19] text-base leading-tight border-b border-[#0f4369] outline-none bg-transparent min-w-[200px]"
                            contentEditable
                            suppressContentEditableWarning
                            onBlur={(e) => updateEditingTitle(e.currentTarget.textContent)}
                          >
                            {currentTitle}
                          </h3>
                        ) : (
                          <h3 className="font-semibold text-[#1c1c19] text-base leading-tight truncate">{currentTitle}</h3>
                        )}
                        <span className="text-[11px] font-medium text-[#0f4369] bg-[#0f4369]/10 px-2 py-0.5 rounded-full inline-block mt-1">
                          {item.type}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col xl:flex-row">
                    {/* Canvas Area */}
                    <div className="flex-1 p-6 bg-[#f6f3ee]/60">
                      {/* Off-screen export nodes */}
                      <div style={{ position: 'absolute', top: '-9999px', left: '-9999px' }}>
                        <div id={`export-node-A-${item.id}`}>{renderSideContent(item.type, item.data, 'A', false)}</div>
                        <div id={`export-node-B-${item.id}`}>{renderSideContent(item.type, item.data, 'B', false)}</div>
                      </div>

                      {/* Formatos Select */}
                      {isEditing && (
                        <div className="max-w-sm mx-auto mb-4 flex items-center justify-between border border-[#1c1c19]/12 rounded-lg px-3 py-2 bg-white shadow-sm">
                          <label className="text-xs font-medium text-[#72777f]">Formato Predefinido</label>
                          <select
                            onChange={(e) => {
                              if (e.target.value) {
                                const [w, h] = e.target.value.split(',');
                                updateEditingDataRoot('width_cm', w);
                                updateEditingDataRoot('height_cm', h);
                                e.target.value = '';
                              }
                            }}
                            className="border border-[#1c1c19]/15 rounded-md px-2 py-1 text-xs bg-[#fcf9f4] text-[#1c1c19] outline-none"
                            defaultValue=""
                          >
                            <option value="" disabled>Elegir...</option>
                            <optgroup label="Tarjetas">
                              <option value="8.5,5.5">Estándar (8.5x5.5)</option>
                              <option value="8.9,5.1">USA (8.9x5.1)</option>
                            </optgroup>
                            <optgroup label="Volantes / Flyers">
                              <option value="14.8,21">A5 (14.8x21)</option>
                              <option value="10.5,14.8">A6 (10.5x14.8)</option>
                              <option value="9.9,21">DL (9.9x21)</option>
                            </optgroup>
                            <optgroup label="Pósters">
                              <option value="21,29.7">A4 (21x29.7)</option>
                              <option value="29.7,42">A3 (29.7x42)</option>
                            </optgroup>
                            <optgroup label="Digital">
                              <option value="10.8,10.8">Post IG (10.8x10.8)</option>
                              <option value="10.8,19.2">Story (10.8x19.2)</option>
                            </optgroup>
                          </select>
                        </div>
                      )}

                      {/* Toggle Tabs */}
                      <div className="flex w-full max-w-xs mx-auto mb-4 bg-white border border-[#1c1c19]/12 rounded-lg p-1 shadow-sm">
                        <button
                          onClick={() => toggleSide(item.id, 'A')}
                          className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all ${activeSide === 'A' ? 'bg-[#0f4369] text-white shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
                        >
                          Lado A
                        </button>
                        <button
                          onClick={() => toggleSide(item.id, 'B')}
                          className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all ${activeSide === 'B' ? 'bg-[#0f4369] text-white shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
                        >
                          Lado B
                        </button>
                      </div>

                      {/* Live Editable Canvas & Editor Panel */}
                      <div className="w-full flex flex-col md:flex-row justify-center items-start min-h-[400px] overflow-auto custom-scrollbar border border-dashed border-[#1c1c19]/20 rounded-xl bg-[#fcf9f4] p-4 md:p-8 gap-6 relative">
                        <CanvasZoomWrapper item={item} zooms={zooms} setZooms={setZooms}>
                          {renderSideContent(item.type, currentData, activeSide, isEditing)}
                        </CanvasZoomWrapper>

                        {/* Editor Panel */}
                        {isEditing && (
                          <div className="w-full md:w-72 bg-white flex flex-col shrink-0 border border-[#1c1c19]/12 rounded-xl shadow-md z-10 sticky top-4 overflow-hidden">
                            <div className="px-4 py-2.5 bg-[#0f4369] text-white font-medium text-xs flex items-center justify-between">
                              <span>Propiedades</span>
                              <Wrench size={14} />
                            </div>

                            <div className="p-4 overflow-y-auto max-h-[600px] custom-scrollbar space-y-5">
                              {/* Global Settings */}
                              <div className="space-y-2">
                                <h4 className="font-semibold text-[11px] uppercase tracking-wide border-b border-[#1c1c19]/10 pb-1 text-[#0f4369]">Tamaño del Documento</h4>
                                <div className="flex gap-2">
                                  <div className="flex-1">
                                    <label className="text-[11px] font-medium text-[#72777f] block mb-1">Ancho (cm)</label>
                                    <input type="text" value={currentData.width_cm || ''} onChange={e => updateEditingDataRoot('width_cm', e.target.value)} className="w-full border border-[#1c1c19]/15 rounded-lg px-2 py-1.5 font-mono text-xs outline-none focus:border-[#0f4369]" />
                                  </div>
                                  <div className="flex-1">
                                    <label className="text-[11px] font-medium text-[#72777f] block mb-1">Alto (cm)</label>
                                    <input type="text" value={currentData.height_cm || ''} onChange={e => updateEditingDataRoot('height_cm', e.target.value)} className="w-full border border-[#1c1c19]/15 rounded-lg px-2 py-1.5 font-mono text-xs outline-none focus:border-[#0f4369]" />
                                  </div>
                                </div>
                              </div>

                              {/* Layers List */}
                              <div className="space-y-2">
                                <div className="flex items-center gap-1.5 border-b border-[#1c1c19]/10 pb-1">
                                  <Layers size={13} className="text-[#0f4369]" />
                                  <h4 className="font-semibold text-[11px] uppercase tracking-wide text-[#0f4369]">Capas (Z-Index)</h4>
                                </div>
                                <div className="max-h-36 overflow-y-auto custom-scrollbar border border-[#1c1c19]/12 rounded-lg bg-[#fcf9f4]">
                                  {sideData.elements.slice().sort((a, b) => (b.zIndex || 10) - (a.zIndex || 10)).map(el => (
                                    <div
                                      key={el.id}
                                      onClick={() => setSelectedElementId(el.id)}
                                      className={`flex items-center justify-between px-2.5 py-1.5 border-b border-[#1c1c19]/8 last:border-b-0 text-[11px] cursor-pointer transition-colors ${selectedElementId === el.id ? 'bg-[#0f4369] text-white' : 'hover:bg-[#f6f3ee] text-[#1c1c19]'}`}
                                    >
                                      <span className="truncate flex-1 font-mono">{el.type === 'text' ? el.content.substring(0, 15) || 'Texto vacío' : 'Imagen'}</span>
                                      <span className="font-mono text-[11px] opacity-70 w-10 text-right mr-1.5">Z:{el.zIndex || 10}</span>
                                      <button
                                        onClick={(e) => { e.stopPropagation(); updateElement(activeSide, el.id, { locked: !el.locked }); }}
                                        className={`p-1 rounded hover:bg-black/10 ${el.locked ? 'text-red-400' : ''}`}
                                        title={el.locked ? "Desbloquear" : "Bloquear"}
                                      >
                                        {el.locked ? <Lock size={11} /> : <Unlock size={11} />}
                                      </button>
                                    </div>
                                  ))}
                                  {sideData.elements.length === 0 && (
                                    <div className="p-2.5 text-center text-[11px] text-[#72777f]">Sin elementos</div>
                                  )}
                                </div>
                              </div>

                              {/* Background Settings */}
                              <div className="space-y-2">
                                <h4 className="font-semibold text-[11px] uppercase tracking-wide border-b border-[#1c1c19]/10 pb-1 text-[#0f4369]">Fondo (Lado {activeSide})</h4>

                                <div className="flex items-center gap-2.5 mb-2">
                                  <div className="w-7 h-7 rounded-lg border border-[#1c1c19]/20 overflow-hidden shrink-0 relative">
                                    <input type="color" value={sideData.bg_color || '#ffffff'} onChange={e => updateSideData(activeSide, 'bg_color', e.target.value)} className="absolute -inset-4 w-16 h-16 cursor-pointer" />
                                  </div>
                                  <span className="font-mono text-xs text-[#72777f]">{sideData.bg_color || '#ffffff'}</span>
                                </div>

                                <div className="mt-2">
                                  <EvidenceUploader
                                    currentUrl={sideData.bg_image || ''}
                                    onUpload={(url) => updateSideData(activeSide, 'bg_image', url)}
                                    pathPrefix="marketing_bg"
                                    bucketName="images"
                                    label="Fondo de Tarjeta"
                                  />
                                </div>

                                {sideData.bg_image && (
                                  <div className="mt-2">
                                    <label className="text-[11px] font-medium text-[#72777f] block mb-1">Ajuste de Imagen</label>
                                    <select value={sideData.bg_size || 'cover'} onChange={e => updateSideData(activeSide, 'bg_size', e.target.value)} className="w-full border border-[#1c1c19]/15 rounded-lg p-1.5 text-xs bg-white outline-none focus:border-[#0f4369]">
                                      <option value="cover">Llenar (Cover)</option>
                                      <option value="contain">Ajustar (Contain)</option>
                                      <option value="auto">Original</option>
                                    </select>
                                  </div>
                                )}
                              </div>

                              {/* Element Settings */}
                              <div className="space-y-3">
                                <div className="flex items-center justify-between border-b border-[#1c1c19]/10 pb-1">
                                  <h4 className="font-semibold text-[11px] uppercase tracking-wide text-[#0f4369]">Elemento Seleccionado</h4>
                                  <div className="flex gap-1">
                                    <button onClick={() => addElement(activeSide, 'text')} className="bg-[#0f4369] text-white p-1.5 rounded-md hover:bg-[#0a314e] transition-colors" title="Agregar Texto">
                                      <Type size={12} />
                                    </button>
                                    <button onClick={() => addElement(activeSide, 'image')} className="bg-[#0f4369] text-white p-1.5 rounded-md hover:bg-[#0a314e] transition-colors" title="Agregar Imagen">
                                      <ImageIcon size={12} />
                                    </button>
                                  </div>
                                </div>

                                {!selectedElement ? (
                                  <p className="text-xs text-[#72777f] italic">Ningún elemento seleccionado. Haz clic en uno o agrega uno nuevo.</p>
                                ) : (
                                  <div className="space-y-3 bg-[#fcf9f4] p-3 rounded-xl border border-[#1c1c19]/12">
                                    {/* Action Buttons: Up, Down */}
                                    <div className="flex gap-2">
                                      <button
                                        onClick={() => updateElement(activeSide, selectedElement.id, { zIndex: (selectedElement.zIndex || 10) + 1 })}
                                        className="flex-1 flex items-center justify-center gap-1 border border-[#1c1c19]/15 rounded-lg py-1.5 text-[11px] font-medium bg-white hover:bg-[#f6f3ee] text-[#1c1c19] transition-colors"
                                        title="Traer Adelante"
                                      >
                                        <ArrowUp size={12} /> Adelante
                                      </button>
                                      <button
                                        onClick={() => updateElement(activeSide, selectedElement.id, { zIndex: Math.max(1, (selectedElement.zIndex || 10) - 1) })}
                                        className="flex-1 flex items-center justify-center gap-1 border border-[#1c1c19]/15 rounded-lg py-1.5 text-[11px] font-medium bg-white hover:bg-[#f6f3ee] text-[#1c1c19] transition-colors"
                                        title="Llevar Atrás"
                                      >
                                        <ArrowDown size={12} /> Atrás
                                      </button>
                                    </div>

                                    {/* Positioning */}
                                    <div className="flex gap-2">
                                      <div className="flex-1">
                                        <label className="text-[11px] font-medium text-[#72777f] block mb-1">X (px)</label>
                                        <input type="number" value={selectedElement.x || 0} onChange={e => updateElement(activeSide, selectedElement.id, { x: parseInt(e.target.value) })} className="w-full border border-[#1c1c19]/15 rounded-lg p-1.5 font-mono text-xs bg-white outline-none focus:border-[#0f4369]" />
                                      </div>
                                      <div className="flex-1">
                                        <label className="text-[11px] font-medium text-[#72777f] block mb-1">Y (px)</label>
                                        <input type="number" value={selectedElement.y || 0} onChange={e => updateElement(activeSide, selectedElement.id, { y: parseInt(e.target.value) })} className="w-full border border-[#1c1c19]/15 rounded-lg p-1.5 font-mono text-xs bg-white outline-none focus:border-[#0f4369]" />
                                      </div>
                                    </div>
                                    <div className="flex gap-2">
                                      <div className="flex-1">
                                        <label className="text-[11px] font-medium text-[#72777f] block mb-1">Ancho (px)</label>
                                        <input type="number" value={selectedElement.width || 0} onChange={e => updateElement(activeSide, selectedElement.id, { width: parseInt(e.target.value) })} className="w-full border border-[#1c1c19]/15 rounded-lg p-1.5 font-mono text-xs bg-white outline-none focus:border-[#0f4369]" />
                                      </div>
                                      <div className="flex-1">
                                        <label className="text-[11px] font-medium text-[#72777f] block mb-1">Alto (px)</label>
                                        <input type="number" value={selectedElement.height || 0} onChange={e => updateElement(activeSide, selectedElement.id, { height: parseInt(e.target.value) })} className="w-full border border-[#1c1c19]/15 rounded-lg p-1.5 font-mono text-xs bg-white outline-none focus:border-[#0f4369]" />
                                      </div>
                                    </div>

                                    {selectedElement.type === 'text' ? (
                                      <>
                                        <div>
                                          <label className="text-[11px] font-medium text-[#72777f] block mb-1">Fuente</label>
                                          <select value={selectedElement.fontFamily || 'sans-serif'} onChange={e => updateElement(activeSide, selectedElement.id, { fontFamily: e.target.value })} className="w-full border border-[#1c1c19]/15 rounded-lg p-1.5 text-xs bg-white outline-none focus:border-[#0f4369]">
                                            <option value="sans-serif">Sans-serif</option>
                                            <option value="serif">Serif</option>
                                            <option value="monospace">Monospace</option>
                                            <option value="Arial, sans-serif">Arial</option>
                                            <option value="'Times New Roman', serif">Times New Roman</option>
                                            <option value="'Courier New', monospace">Courier New</option>
                                            <option value="'Inter', sans-serif">Inter</option>
                                            <option value="'Roboto', sans-serif">Roboto</option>
                                            <option value="'Outfit', sans-serif">Outfit</option>
                                            <option value="'Comic Sans MS', cursive">Comic Sans</option>
                                          </select>
                                        </div>

                                        <div>
                                          <label className="text-[11px] font-medium text-[#72777f] block mb-1">Tamaño (px)</label>
                                          <input type="number" value={selectedElement.fontSize || 12} onChange={e => updateElement(activeSide, selectedElement.id, { fontSize: parseInt(e.target.value) })} className="w-full border border-[#1c1c19]/15 rounded-lg p-1.5 font-mono text-xs bg-white outline-none focus:border-[#0f4369]" />
                                        </div>

                                        <div>
                                          <label className="text-[11px] font-medium text-[#72777f] block mb-1">Grosor</label>
                                          <select value={selectedElement.fontWeight || 'normal'} onChange={e => updateElement(activeSide, selectedElement.id, { fontWeight: e.target.value })} className="w-full border border-[#1c1c19]/15 rounded-lg p-1.5 text-xs bg-white outline-none focus:border-[#0f4369]">
                                            <option value="300">Light (300)</option>
                                            <option value="400">Normal (400)</option>
                                            <option value="700">Bold (700)</option>
                                            <option value="900">Black (900)</option>
                                          </select>
                                        </div>

                                        <div>
                                          <label className="text-[11px] font-medium text-[#72777f] block mb-1">Alineación</label>
                                          <div className="flex border border-[#1c1c19]/15 rounded-lg overflow-hidden bg-white">
                                            {['left', 'center', 'right', 'justify'].map(align => (
                                              <button
                                                key={align}
                                                onClick={() => updateElement(activeSide, selectedElement.id, { textAlign: align })}
                                                className={`flex-1 py-1.5 flex justify-center border-r last:border-r-0 border-[#1c1c19]/10 transition-colors ${selectedElement.textAlign === align ? 'bg-[#0f4369] text-white' : 'text-[#72777f] hover:bg-[#f6f3ee]'}`}
                                              >
                                                {align === 'left' && <AlignLeft size={13} />}
                                                {align === 'center' && <AlignCenter size={13} />}
                                                {align === 'right' && <AlignRight size={13} />}
                                                {align === 'justify' && <AlignJustify size={13} />}
                                              </button>
                                            ))}
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-2.5">
                                          <div className="w-6 h-6 rounded-md border border-[#1c1c19]/20 relative overflow-hidden shrink-0">
                                            <input type="color" value={selectedElement.color || '#000000'} onChange={e => updateElement(activeSide, selectedElement.id, { color: e.target.value })} className="absolute -inset-4 w-12 h-12 cursor-pointer" />
                                          </div>
                                          <span className="text-xs font-medium text-[#1c1c19]">Color del texto</span>
                                        </div>
                                      </>
                                    ) : (
                                      <>
                                        <div className="mb-2">
                                          <EvidenceUploader
                                            currentUrl={selectedElement.imageUrl || ''}
                                            onUpload={(url) => updateElement(activeSide, selectedElement.id, { imageUrl: url })}
                                            pathPrefix="marketing_el"
                                            bucketName="images"
                                            label="Imagen del Elemento"
                                          />
                                        </div>
                                        <div>
                                          <label className="text-[11px] font-medium text-[#72777f] block mb-1">Ajuste de Imagen</label>
                                          <select value={selectedElement.objectFit || 'contain'} onChange={e => updateElement(activeSide, selectedElement.id, { objectFit: e.target.value })} className="w-full border border-[#1c1c19]/15 rounded-lg p-1.5 text-xs bg-white outline-none focus:border-[#0f4369]">
                                            <option value="cover">Llenar (Cover)</option>
                                            <option value="contain">Ajustar (Contain)</option>
                                            <option value="fill">Estirar (Fill)</option>
                                          </select>
                                        </div>
                                      </>
                                    )}

                                    <button
                                      onClick={() => removeElement(activeSide, selectedElement.id)}
                                      className="w-full mt-2 flex items-center justify-center gap-1.5 border border-red-200 rounded-lg text-red-600 bg-white py-1.5 text-xs font-medium hover:bg-red-50 transition-colors"
                                    >
                                      <Trash2 size={12} /> Eliminar elemento
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  {isEditing ? (
                    <div className="flex gap-2 justify-end px-5 py-3.5 border-t border-[#1c1c19]/12 bg-[#f6f3ee] items-center">
                      <button
                        onClick={() => setIsAiModalOpen(true)}
                        className="px-3.5 py-2 bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors mr-auto"
                        title="Generador IA"
                      >
                        <Zap size={14} className="fill-amber-400 text-amber-500" /> Asistente IA
                      </button>
                      <button
                        onClick={cancelEditing}
                        className="px-4 py-2 border border-[#1c1c19]/15 bg-white rounded-lg text-xs font-medium text-[#1c1c19] hover:bg-[#fcf9f4] transition-colors"
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={() => saveEditing(item)}
                        className="flex items-center gap-1.5 px-5 py-2 bg-[#0f4369] hover:bg-[#0a314e] text-white rounded-lg text-xs font-medium transition-colors shadow-sm"
                      >
                        <Save size={14} /> Guardar Diseño
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2 justify-end px-5 py-3.5 border-t border-[#1c1c19]/10 bg-white items-center">
                      <button
                        onClick={() => handleDownloadJPG(item.id, item.title)}
                        className="px-3 py-2 flex items-center gap-1.5 bg-[#f6f3ee] text-[#0f4369] border border-[#1c1c19]/12 rounded-lg text-xs font-medium hover:bg-[#ebe7df] transition-colors"
                        title="Descargar JPG (Ambos lados)"
                      >
                        <ImageIcon size={14} /> JPG
                      </button>
                      <button
                        onClick={() => handleDownloadPDF(item.id, item.title)}
                        className="px-3 py-2 flex items-center gap-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-medium hover:bg-red-100 transition-colors"
                        title="Descargar PDF (2 Páginas)"
                      >
                        <FileText size={14} /> PDF
                      </button>
                      <button
                        onClick={() => startEditing(item)}
                        className="px-4 py-2 ml-auto border border-[#1c1c19]/15 bg-white rounded-lg text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors flex items-center gap-1.5 text-xs font-medium"
                        title="Editar Diseño"
                      >
                        <Edit size={14} /> Editar
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-2 flex items-center justify-center border border-red-200 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {materials.length === 0 && !loading && (
              <div className="col-span-full text-center py-12 border border-dashed border-[#1c1c19]/20 rounded-xl bg-white">
                <p className="text-xs text-[#72777f]">No hay diseños creados. Crea uno nuevo arriba.</p>
              </div>
            )}
          </div>
        )}

        {/* AI Import Modal */}
        {!!editingId && editingData && (
          <AiMarketingFillModal
            isOpen={isAiModalOpen}
            onClose={() => setIsAiModalOpen(false)}
            materialType={materials.find(m => m.id === editingId)?.type || 'tarjeta'}
            materialTitle={editingData.title}
            currentData={editingData.data}
            onImport={(importedData) => {
              setEditingData(prev => ({
                ...prev,
                data: {
                  ...prev.data,
                  ...importedData
                }
              }));
            }}
          />
        )}
      </div>
    </div>
  );
}
