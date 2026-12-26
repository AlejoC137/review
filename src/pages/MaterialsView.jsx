import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Package, Search, DollarSign, Building2, Edit,
  Loader2, X, Save, AlertCircle, Plus, Filter, ChevronRight, ArrowUpDown,
  Ruler, Weight, Tag, Clock, Trash2, Camera, ExternalLink, Info, Database, Eye, Edit3, Settings, Check, Download,
  Sparkles, Copy, Globe, Lock, GripVertical, RotateCcw
} from 'lucide-react';
import { getMaterials, getMaterialCategories, updateMaterial, createMaterial, deleteMaterial, createMaterialsBatch, toggleGlobalMaterial } from '../services/materialsService';
import { useAuth } from '../context/AuthContext';

// --- CONSTANTS ---
const UNIT_LABELS = {
  'UND': 'UNIDAD',
  'M2': 'METROS CUADRADOS',
  'ML': 'METROS LINEALES',
  'M3': 'METROS CÚBICOS',
  'KG': 'KILOGRAMOS',
  'TON': 'TONELADAS',
  'GL': 'GALONES',
  'CJ': 'CAJAS',
  'BL': 'BULTOS',
  'PAQ': 'PAQUETES',
  'PLN': 'PLANCHAS',
  'RLL': 'ROLLOS'
};

const CONSTRUCTION_UNITS = Object.keys(UNIT_LABELS);

// --- UTILS ---
const formatCurrency = (val) => {
  if (!val || val === '---') return '---';
  const num = parseFloat(val.toString().replace(/[$,]/g, ''));
  if (isNaN(num)) return val;
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(num);
};

const isPriceField = (id) => ['precio_COP', 'precio_por_m2', 'precio_por_m_lineal'].includes(id);

const readStorageJSON = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeStorageJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
};

// --- SUB-COMPONENT: EDIT/CREATE MODAL ---
const MaterialModal = ({ material, isOpen, onClose, onSave }) => {
  const { isBimManager, isAdmin } = useAuth();
  const canImport = isBimManager || isAdmin;

  const [loading, setLoading] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    Nombre: '', categoria: '', tipo: '', unidad: 'UND', stock: '', proveedor: '',
    precio_COP: '', precio_por_m2: '', precio_por_m_lineal: '',
    alto_mm: '', ancho_mm: '', espesor_mm: '', largo_m: '', area_mm2: '',
    peso_kg_m: '', acabado: '', grado: '',
    uso_recomendado: '', observaciones_tecnicas: '', notas: '',
    foto_url: ''
  });

  useEffect(() => {
    if (material && isOpen) {
      setFormData({
        Nombre: material.Nombre || '',
        categoria: material.categoria || '',
        tipo: material.tipo || '',
        unidad: material.unidad || 'UND',
        stock: material.stock || '',
        proveedor: material.proveedor || '',
        precio_COP: material.precio_COP || '',
        precio_por_m2: material.precio_por_m2 || '',
        precio_por_m_lineal: material.precio_por_m_lineal || '',
        alto_mm: material.alto_mm || '',
        ancho_mm: material.ancho_mm || '',
        espesor_mm: material.espesor_mm || '',
        largo_m: material.largo_m || '',
        area_mm2: material.area_mm2 || '',
        peso_kg_m: material.peso_kg_m || '',
        acabado: material.acabado || '',
        grado: material.grado || '',
        uso_recomendado: material.uso_recomendado || '',
        observaciones_tecnicas: material.observaciones_tecnicas || '',
        notas: material.notas || '',
        foto_url: material.foto_url || ''
      });
    } else if (isOpen) {
      setFormData({
        Nombre: '', categoria: '', tipo: '', unidad: 'UND', stock: '0', proveedor: '',
        precio_COP: '', precio_por_m2: '', precio_por_m_lineal: '',
        alto_mm: '', ancho_mm: '', espesor_mm: '', largo_m: '', area_mm2: '',
        peso_kg_m: '', acabado: '', grado: '',
        uso_recomendado: '', observaciones_tecnicas: '', notas: '',
        foto_url: ''
      });
    }
  }, [material, isOpen]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setLoading(true);
    try {
      if (material) await updateMaterial(material.id, formData);
      else await createMaterial(formData);
      onSave();
      onClose();
    } catch (err) {
      alert("Error en la operación.");
    } finally {
      setLoading(false);
    }
  };

  const handleAiFill = (data) => {
    if (data && data.length > 0) {
      const item = data[0];
      setFormData({
        Nombre: item.Nombre || '',
        categoria: item.categoria || '',
        tipo: item.tipo || '',
        unidad: item.unidad || 'UND',
        stock: item.stock !== undefined && item.stock !== null ? item.stock.toString() : '0',
        proveedor: item.proveedor || '',
        precio_COP: item.precio_COP !== undefined && item.precio_COP !== null ? item.precio_COP.toString() : '',
        precio_por_m2: item.precio_por_m2 !== undefined && item.precio_por_m2 !== null ? item.precio_por_m2.toString() : '',
        precio_por_m_lineal: item.precio_por_m_lineal !== undefined && item.precio_por_m_lineal !== null ? item.precio_por_m_lineal.toString() : '',
        alto_mm: item.alto_mm !== undefined && item.alto_mm !== null ? item.alto_mm.toString() : '',
        ancho_mm: item.ancho_mm !== undefined && item.ancho_mm !== null ? item.ancho_mm.toString() : '',
        espesor_mm: item.espesor_mm !== undefined && item.espesor_mm !== null ? item.espesor_mm.toString() : '',
        largo_m: item.largo_m !== undefined && item.largo_m !== null ? item.largo_m.toString() : '',
        area_mm2: item.area_mm2 !== undefined && item.area_mm2 !== null ? item.area_mm2.toString() : '',
        peso_kg_m: item.peso_kg_m !== undefined && item.peso_kg_m !== null ? item.peso_kg_m.toString() : '',
        acabado: item.acabado || '',
        grado: item.grado || '',
        uso_recomendado: item.uso_recomendado || '',
        observaciones_tecnicas: item.observaciones_tecnicas || '',
        notas: item.notas || '',
        foto_url: item.foto_url || ''
      });
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#1c1c19]/50 backdrop-blur-sm">
      <div className="bg-white border border-[#1c1c19]/12 rounded-xl w-full max-w-4xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        <div className="flex justify-between items-center px-6 py-4 border-b border-[#1c1c19]/12 bg-[#f6f3ee]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#0f4369] text-white flex items-center justify-center">
              <Package size={18} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#1c1c19] leading-tight">
                {material ? 'Editar Material' : 'Nuevo Material'}
              </h3>
              <p className="text-xs text-[#72777f]">Especificaciones técnicas y costos</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canImport && (
              <button
                onClick={() => setIsAiModalOpen(true)}
                className="px-3 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-white hover:bg-[#fcf9f4] text-[#0f4369] text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                title="Autocompletar con IA"
              >
                <Sparkles size={14} className="text-amber-500" />
                Autocompletar IA
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-[#1c1c19]/5 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="p-6 overflow-y-auto custom-scrollbar bg-[#fcf9f4]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.keys(formData).map(key => (
              <div key={key} className={['Nombre', 'proveedor', 'uso_recomendado', 'observaciones_tecnicas', 'notas', 'foto_url'].includes(key) ? "sm:col-span-2 lg:col-span-4" : "col-span-1"}>
                <label className="block text-[11px] font-medium text-[#72777f] uppercase tracking-wide mb-1">
                  {key.replace(/_/g, ' ')}
                </label>
                {key === 'unidad' ? (
                  <select
                    value={formData[key]}
                    onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                    className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] outline-none bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                  >
                    {CONSTRUCTION_UNITS.map(u => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={formData[key]}
                    onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                    className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] outline-none bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="px-6 py-4 border-t border-[#1c1c19]/12 bg-[#f6f3ee] flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#1c1c19]/15 bg-white text-xs font-medium text-[#1c1c19] hover:bg-[#fcf9f4] transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="px-5 py-2 rounded-lg bg-[#0f4369] hover:bg-[#0a314e] text-white text-xs font-medium flex items-center gap-2 shadow-sm transition-colors disabled:opacity-60"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Guardar
          </button>
        </div>
      </div>
      <AiMaterialImportModal isOpen={isAiModalOpen} onClose={() => setIsAiModalOpen(false)} onImport={handleAiFill} singleMode={true} />
    </div>
  );
};

// --- SUB-COMPONENT: KEYNOTES CONFIG MODAL ---
const KeynotesModal = ({ isOpen, onClose, materials }) => {
  const [keyField, setKeyField] = useState('auto');
  const [textField, setTextField] = useState('Nombre');
  const [treeLayers, setTreeLayers] = useState([]);
  const [selectedFields, setSelectedFields] = useState(new Set(['categoria', 'tipo', 'acabado', 'uso_recomendado', 'dimensiones']));

  if (!isOpen) return null;

  const fieldsForCondensation = [
    { id: 'categoria', label: 'Categoría' },
    { id: 'tipo', label: 'Tipo' },
    { id: 'acabado', label: 'Acabado' },
    { id: 'uso_recomendado', label: 'Uso recomendado' },
    { id: 'grado', label: 'Grado' },
    { id: 'proveedor', label: 'Proveedor' },
    { id: 'dimensiones', label: 'Dimensiones inteligentes' }
  ];

  const toggleField = (id) => {
    const newSet = new Set(selectedFields);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setSelectedFields(newSet);
  };

  const handleExport = () => {
    let output = "";

    // Árbol Dinámico
    const treeNodes = new Map();
    const childrenCount = new Map();

    const getNodeCode = (pathArray) => {
      const pathKey = JSON.stringify(pathArray);
      if (!treeNodes.has(pathKey)) {
        let pCode = '';
        let parentPathKey = 'root';

        if (pathArray.length > 1) {
          const parentPath = pathArray.slice(0, -1);
          pCode = getNodeCode(parentPath);
          parentPathKey = JSON.stringify(parentPath);
        }

        const count = (childrenCount.get(parentPathKey) || 0) + 1;
        childrenCount.set(parentPathKey, count);

        const suffix = count.toString().padStart(2, '0');
        const code = pCode ? `${pCode}.${suffix}` : suffix;

        treeNodes.set(pathKey, {
          code,
          text: pathArray[pathArray.length - 1],
          parentCode: pCode
        });
      }
      return treeNodes.get(pathKey).code;
    };

    if (treeLayers.length > 0) {
      materials.forEach(m => {
        let currentPath = [];
        for (let layer of treeLayers) {
          const val = m[layer];
          if (!val) break;
          currentPath.push(val.toString());
          getNodeCode([...currentPath]);
        }
      });
    }

    treeNodes.forEach(node => {
      output += `${node.code}\t${node.text}\t${node.parentCode}\r\n`;
    });

    const materialCount = new Map();

    materials.forEach((m, index) => {
      let text = '';
      if (textField === 'CONDENSE') {
        let parts = [m.Nombre || 'Sin Nombre'];

        if (selectedFields.has('categoria') && m.categoria) parts.push(m.categoria);
        if (selectedFields.has('tipo') && m.tipo) parts.push(m.tipo);
        if (selectedFields.has('acabado') && m.acabado) parts.push(m.acabado);
        if (selectedFields.has('uso_recomendado') && m.uso_recomendado) parts.push(m.uso_recomendado);
        if (selectedFields.has('grado') && m.grado) parts.push(m.grado);
        if (selectedFields.has('proveedor') && m.proveedor) parts.push(m.proveedor);

        if (selectedFields.has('dimensiones')) {
          const dimProps = [m.largo_m, m.ancho_mm, m.espesor_mm || m.alto_mm].filter(Boolean);
          if (dimProps.length > 0) {
            parts.push(`${dimProps.join('x')}mm`);
          }
        }
        text = parts.join(' | ');
      } else {
        text = m[textField] || 'Sin Descripción';
      }

      let parentCode = '';
      if (treeLayers.length > 0) {
        let currentPath = [];
        for (let layer of treeLayers) {
          const val = m[layer];
          if (!val) break;
          currentPath.push(val.toString());
        }
        if (currentPath.length > 0) {
          const pathKey = JSON.stringify(currentPath);
          if (treeNodes.has(pathKey)) {
            parentCode = treeNodes.get(pathKey).code;
          }
        }
      }

      let key = '';
      if (keyField === 'auto') {
        if (parentCode) {
          const count = (materialCount.get(parentCode) || 0) + 1;
          materialCount.set(parentCode, count);
          key = `${parentCode}.${count.toString().padStart(2, '0')}`;
        } else {
          key = `MAT-${(index + 1).toString().padStart(4, '0')}`;
        }
      } else {
        key = m[keyField] || `MAT-${(index + 1).toString().padStart(4, '0')}`;
      }

      output += `${key}\t${text}\t${parentCode}\r\n`;
    });

    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Revit_Keynotes_2025.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onClose();
  };

  const fields = [
    { id: 'Nombre', label: 'NOMBRE' },
    { id: 'categoria', label: 'CATEGORÍA' },
    { id: 'tipo', label: 'TIPO' },
    { id: 'unidad', label: 'UNIDAD' },
    { id: 'alto_mm', label: 'ALTO' },
    { id: 'ancho_mm', label: 'ANCHO' },
    { id: 'largo_m', label: 'LARGO' },
    { id: 'area_mm2', label: 'AREA MM' },
    { id: 'espesor_mm', label: 'ESP' },
    { id: 'acabado', label: 'ACABADO' },
    { id: 'precio_COP', label: '$ COP' },
    { id: 'precio_por_m2', label: '$ M2' },
    { id: 'precio_por_m_lineal', label: '$ ML' },
    { id: 'peso_kg_m', label: 'KG M' },
    { id: 'grado', label: 'GRADO' },
    { id: 'uso_recomendado', label: 'USO RECOMENDADO' },
    { id: 'proveedor', label: 'PROVEEDOR' },
    { id: 'stock', label: 'STOCK' },
    { id: 'id', label: 'ID (UUID)' }
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#1c1c19]/50 backdrop-blur-sm">
      <div className="bg-white border border-[#1c1c19]/12 rounded-xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden">
        <div className="flex justify-between items-center px-6 py-4 border-b border-[#1c1c19]/12 bg-[#f6f3ee]">
          <div>
            <h3 className="text-base font-semibold text-[#1c1c19]">Exportar Keynotes Revit</h3>
            <p className="text-xs text-[#72777f]">Genera archivo .txt compatible con Revit</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-[#1c1c19]/5 transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar">
          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium uppercase tracking-wide text-[#72777f]">1. Clave Principal (Key Value)</label>
            <select
              value={keyField}
              onChange={e => setKeyField(e.target.value)}
              className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] outline-none bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
            >
              <option value="auto">Autogenerar Secuencial (MAT-0001)</option>
              {fields.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium uppercase tracking-wide text-[#72777f]">2. Texto Descriptivo (Keynote Text)</label>
            <select
              value={textField}
              onChange={e => setTextField(e.target.value)}
              className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] outline-none bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15"
            >
              <option value="CONDENSE">Condensar Múltiples Datos (Avanzado)</option>
              {fields.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </div>

          {textField === 'CONDENSE' && (
            <div className="p-4 bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-xl space-y-2.5">
              <label className="block text-[11px] font-medium text-[#1c1c19]">Datos a concatenar:</label>
              <div className="grid grid-cols-2 gap-2.5">
                {fieldsForCondensation.map(f => (
                  <label key={f.id} className="flex items-center gap-2 cursor-pointer">
                    <div className={`w-4 h-4 rounded flex-none border flex items-center justify-center transition-colors ${selectedFields.has(f.id) ? 'bg-[#0f4369] border-[#0f4369]' : 'bg-white border-[#1c1c19]/25'}`}>
                      {selectedFields.has(f.id) && <Check size={10} className="text-white" />}
                    </div>
                    <input type="checkbox" className="hidden" checked={selectedFields.has(f.id)} onChange={() => toggleField(f.id)} />
                    <span className="text-xs text-[#1c1c19] truncate">{f.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3 border-t border-[#1c1c19]/12 pt-4">
            <label className="block text-[11px] font-medium uppercase tracking-wide text-[#72777f]">3. Jerarquía de Carpetas en Revit</label>

            <div className="space-y-2">
              {treeLayers.map((layer, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="bg-[#f6f3ee] border border-[#1c1c19]/12 text-[#1c1c19] text-[11px] font-medium px-2.5 py-2 rounded-lg flex-none">
                    Nivel {index + 1}
                  </div>
                  <select
                    value={layer}
                    onChange={e => {
                      const newLayers = [...treeLayers];
                      newLayers[index] = e.target.value;
                      setTreeLayers(newLayers);
                    }}
                    className="flex-1 px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] outline-none bg-white focus:border-[#0f4369]"
                  >
                    {fields.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
                  </select>
                  <button
                    onClick={() => setTreeLayers(treeLayers.filter((_, i) => i !== index))}
                    className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors flex-none"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={() => setTreeLayers([...treeLayers, fields[1].id])}
              className="w-full py-2.5 rounded-lg border border-dashed border-[#1c1c19]/25 text-[#1c1c19] text-xs font-medium hover:bg-[#f6f3ee] hover:border-[#0f4369]/40 transition-colors flex items-center justify-center gap-2"
            >
              <Plus size={14} /> Añadir nivel jerárquico
            </button>
          </div>
        </div>
        <div className="px-6 py-4 border-t border-[#1c1c19]/12 bg-[#f6f3ee] flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-[#1c1c19]/15 bg-white text-xs font-medium text-[#1c1c19] hover:bg-[#fcf9f4] transition-colors">
            Cancelar
          </button>
          <button onClick={handleExport} className="px-5 py-2 rounded-lg bg-[#0f4369] hover:bg-[#0a314e] text-white text-xs font-medium flex items-center gap-2 shadow-sm transition-colors">
            <Download size={14} /> Descargar .txt
          </button>
        </div>
      </div>
    </div>
  );
};

// --- SUB-COMPONENT: AI MATERIAL IMPORT MODAL ---
function AiMaterialImportModal({ isOpen, onClose, onImport, singleMode = false }) {
  const [jsonInput, setJsonInput] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  if (!isOpen) return null;

  const handleCopyPrompt = () => {
    const masterPrompt = singleMode
      ? `Actúa como un experto en presupuestos y bases de datos de materiales de construcción. Genera un ÚNICO material de construcción estándar y realista.

ESTRUCTURA DEL OBJETO JSON (debes retornar un Arreglo con este único objeto y usar estos nombres de campos exactos):
- Nombre: (String, requerido) Nombre del material.
- categoria: (String) Categoría general (ej. "MAMPUESTERÍA", "PISOS Y ENCHAPES", "CEMENTOS Y AGREGADOS").
- tipo: (String) Tipo específico del material.
- unidad: (String) Unidad de medida, DEBE ser una de: "UND", "M2", "ML", "M3", "KG", "TON", "GL", "CJ", "BL", "PAQ", "PLN", "RLL".
- stock: (Number) Cantidad en stock.
- proveedor: (String) Nombre del proveedor recomendado.
- precio_COP: (Number) Precio unitario estimado en pesos colombianos (COP).
- precio_por_m2: (Number) Precio estimado por metro cuadrado (si aplica).
- precio_por_m_lineal: (Number) Precio estimado por metro lineal (si aplica).
- alto_mm: (Number) Alto en milímetros (si aplica).
- ancho_mm: (Number) Ancho en milímetros (si aplica).
- espesor_mm: (Number) Espesor en milímetros (si aplica).
- largo_m: (Number) Largo en metros (si aplica).
- area_mm2: (Number) Área en milímetros cuadrados (si aplica).
- peso_kg_m: (Number) Peso en kg/m (si aplica).
- acabado: (String) Acabado superficial (ej. "MATE", "PULIDO", "RÚSTICO").
- grado: (String) Grado o calidad (ej. "Grado A", "Grado 50").
- uso_recomendado: (String) Uso recomendado en obra.
- observaciones_tecnicas: (String) Especificaciones o detalles técnicos.
- notas: (String) Notas adicionales.
- foto_url: (String) URL de imagen ficticia u opcional.

REGLAS CRÍTICAS:
1. El output debe ser ÚNICAMENTE el JSON Array con 1 objeto adentro, sin texto adicional ni bloques de markdown (como \`\`\`json). Ejemplo: [{"Nombre":"Bloque de concreto","categoria":"MAMPUESTERÍA","unidad":"UND","stock":500,"precio_COP":2500}]`
      : `Actúa como un experto en presupuestos y bases de datos de materiales de construcción. Genera un conjunto variado y realista de materiales de construcción estándar (genera al menos 15 materiales diferentes que cubran categorías como agregados, mampostería, acabados, aceros, etc.).

ESTRUCTURA DE CADA OBJETO JSON (debes usar estos nombres de campos exactos):
- Nombre: (String, requerido) Nombre del material.
- categoria: (String) Categoría general (ej. "MAMPUESTERÍA", "PISOS Y ENCHAPES", "CEMENTOS Y AGREGADOS").
- tipo: (String) Tipo específico del material.
- unidad: (String) Unidad de medida, DEBE ser una de: "UND", "M2", "ML", "M3", "KG", "TON", "GL", "CJ", "BL", "PAQ", "PLN", "RLL".
- stock: (Number) Cantidad en stock.
- proveedor: (String) Nombre del proveedor recomendado.
- precio_COP: (Number) Precio unitario estimado en pesos colombianos (COP).
- precio_por_m2: (Number) Precio estimado por metro cuadrado (si aplica).
- precio_por_m_lineal: (Number) Precio estimado por metro lineal (si aplica).
- alto_mm: (Number) Alto en milímetros (si aplica).
- ancho_mm: (Number) Ancho en milímetros (si aplica).
- espesor_mm: (Number) Espesor en milímetros (si aplica).
- largo_m: (Number) Largo en metros (si aplica).
- area_mm2: (Number) Área en milímetros cuadrados (si aplica).
- peso_kg_m: (Number) Peso en kg/m (si aplica).
- acabado: (String) Acabado superficial (ej. "MATE", "PULIDO", "RÚSTICO").
- grado: (String) Grado o calidad (ej. "Grado A", "Grado 50").
- uso_recomendado: (String) Uso recomendado en obra.
- observaciones_tecnicas: (String) Especificaciones o detalles técnicos.
- notas: (String) Notas adicionales.
- foto_url: (String) URL de imagen ficticia u opcional.

REGLAS CRÍTICAS:
1. El output debe ser ÚNICAMENTE el JSON Array, sin texto adicional ni bloques de markdown (como \`\`\`json). Ejemplo: [{"Nombre":"Bloque de concreto","categoria":"MAMPUESTERÍA","unidad":"UND","stock":500,"precio_COP":2500}]`;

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

      if (!Array.isArray(parsed)) {
        throw new Error("El JSON debe ser un Arreglo (Array) de objetos.");
      }

      parsed.forEach((item, index) => {
        if (!item.Nombre) {
          throw new Error(`El elemento en el índice ${index} no contiene el campo 'Nombre'.`);
        }
      });

      setPreviewData(parsed);
    } catch (err) {
      setError("Error al parsear JSON. Detalles: " + err.message);
    }
  };

  const handleCreate = async () => {
    setIsImporting(true);
    try {
      await onImport(previewData);
      onClose();
    } catch (err) {
      setError("Error al importar: " + err.message);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-[#1c1c19]/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-2xl w-full max-w-3xl my-8 flex flex-col max-h-[90vh] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#1c1c19]/12 bg-[#0f4369] text-white flex justify-between items-center flex-none">
          <div className="flex items-center gap-3">
            <Sparkles size={20} className="text-amber-300" />
            <div>
              <h3 className="text-base font-semibold leading-tight">
                {singleMode ? 'Asistente de Material IA' : 'Importador de Materiales IA'}
              </h3>
              <p className="text-xs text-white/75">Genera y valida materiales en formato JSON</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-6 bg-[#fcf9f4]">
          <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 space-y-3 shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="bg-[#0f4369]/10 text-[#0f4369] font-semibold text-xs px-2.5 py-0.5 rounded-md">Paso 1</span>
              <h4 className="text-sm font-semibold text-[#1c1c19]">Copiar Prompt de Estructura</h4>
            </div>

            <button
              onClick={handleCopyPrompt}
              className={`w-full py-2.5 rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors ${copied ? 'bg-emerald-600 text-white' : 'bg-[#1c1c19] text-white hover:bg-[#0f4369]'}`}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              {copied ? 'Prompt copiado al portapapeles' : 'Copiar prompt de estructura para IA'}
            </button>
          </div>

          <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="bg-[#0f4369]/10 text-[#0f4369] font-semibold text-xs px-2.5 py-0.5 rounded-md">Paso 2</span>
              <h4 className="text-sm font-semibold text-[#1c1c19]">Pegar y Validar Resultado</h4>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#72777f]">Pega el JSON generado por la IA aquí:</label>
              <textarea
                value={jsonInput}
                onChange={e => { setJsonInput(e.target.value); setPreviewData(null); setError(null); }}
                placeholder="[ { ... } ]"
                className="w-full bg-[#1c1c19] text-emerald-300 font-mono rounded-lg border border-[#1c1c19]/20 p-4 text-xs focus:outline-none focus:ring-2 focus:ring-[#0f4369]/30 min-h-[150px] custom-scrollbar"
              />
            </div>

            {error && <div className="p-3 bg-red-50 text-red-700 text-xs font-medium rounded-lg border border-red-200">{error}</div>}

            {!previewData ? (
              <button
                onClick={handleValidate}
                disabled={!jsonInput.trim()}
                className="w-full py-2.5 bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-medium flex items-center justify-center gap-2 hover:bg-[#ebe7df] disabled:opacity-50 transition-colors"
              >
                <Check size={15} /> Validar JSON
              </button>
            ) : (
              <div className="bg-[#fcf9f4] border border-[#1c1c19]/12 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0f4369] bg-[#0f4369]/10 px-2.5 py-1 rounded-md">
                    Vista previa ({previewData.length} {singleMode ? 'material' : 'materiales'})
                  </span>
                </div>

                <div className="max-h-60 overflow-y-auto border border-[#1c1c19]/12 rounded-lg bg-white">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#f6f3ee] text-[#72777f] border-b border-[#1c1c19]/12">
                        <th className="p-2.5 font-medium">Nombre</th>
                        <th className="p-2.5 font-medium">Categoría</th>
                        <th className="p-2.5 font-medium">Unidad</th>
                        <th className="p-2.5 font-medium text-right">Precio</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.map((m, i) => (
                        <tr key={i} className="border-b border-[#1c1c19]/8 last:border-b-0">
                          <td className="p-2.5 font-medium text-[#1c1c19]">{m.Nombre}</td>
                          <td className="p-2.5 text-[#72777f]">{m.categoria || '---'}</td>
                          <td className="p-2.5 font-mono text-[#72777f]">{m.unidad || 'UND'}</td>
                          <td className="p-2.5 text-right font-medium text-[#0f4369]">{m.precio_COP ? `$${Number(m.precio_COP).toLocaleString('es-CO')}` : '---'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button
                  onClick={handleCreate}
                  disabled={isImporting}
                  className="w-full py-2.5 bg-[#0f4369] hover:bg-[#0a314e] text-white rounded-lg text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shadow-sm"
                >
                  {isImporting ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  {isImporting ? 'Procesando...' : singleMode ? 'Confirmar y llenar formulario' : 'Confirmar e importar materiales'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// --- MAIN VIEW ---
const MaterialsView = () => {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('projectId');
  const { isBimManager, isAdmin } = useAuth();
  const canImport = isBimManager || isAdmin;

  const orderStorageKey = `review_materials_order_${projectId || 'GLOBAL'}`;
  const catOverrideStorageKey = `review_materials_cat_override_${projectId || 'GLOBAL'}`;

  const [materials, setMaterials] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditMode, setIsEditMode] = useState(false);
  const [localMaterials, setLocalMaterials] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [sortConfig, setSortConfig] = useState(() => {
    const saved = readStorageJSON(`review_materials_order_${projectId || 'GLOBAL'}`, []);
    return saved.length > 0 ? { key: 'custom', direction: 'asc' } : { key: 'Nombre', direction: 'desc' };
  });
  const [showColSettings, setShowColSettings] = useState(false);
  const [isKeynotesModalOpen, setIsKeynotesModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const [isAiImportModalOpen, setIsAiImportModalOpen] = useState(false);
  const [togglingGlobalId, setTogglingGlobalId] = useState(null);

  // Local DnD state (persisted in localStorage, zero Supabase schema changes)
  const [customOrder, setCustomOrder] = useState(() => readStorageJSON(orderStorageKey, []));
  const [categoryOverrides, setCategoryOverrides] = useState(() => readStorageJSON(catOverrideStorageKey, {}));
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverRowId, setDragOverRowId] = useState(null);
  const [dragOverCat, setDragOverCat] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    const savedOrder = readStorageJSON(orderStorageKey, []);
    const savedOverrides = readStorageJSON(catOverrideStorageKey, {});
    setCustomOrder(savedOrder);
    setCategoryOverrides(savedOverrides);
    if (savedOrder.length > 0) {
      setSortConfig({ key: 'custom', direction: 'asc' });
    }
  }, [orderStorageKey, catOverrideStorageKey]);

  // Vista admin global: sin projectId
  const isGlobalAdminView = !projectId;

  const allColumns = [
    { id: 'Nombre', label: 'Nombre' },
    { id: 'categoria', label: 'Categoría' },
    { id: 'tipo', label: 'Tipo' },
    { id: 'unidad', label: 'Unidad' },
    { id: 'alto_mm', label: 'Alto' },
    { id: 'ancho_mm', label: 'Ancho' },
    { id: 'largo_m', label: 'Largo' },
    { id: 'area_mm2', label: 'Área mm²' },
    { id: 'espesor_mm', label: 'Esp.' },
    { id: 'acabado', label: 'Acabado' },
    { id: 'precio_COP', label: '$ COP' },
    { id: 'precio_por_m2', label: '$ m²' },
    { id: 'precio_por_m_lineal', label: '$ ML' },
    { id: 'peso_kg_m', label: 'kg/m' },
    { id: 'grado', label: 'Grado' },
    { id: 'uso_recomendado', label: 'Uso' },
    { id: 'proveedor', label: 'Proveedor' },
    { id: 'stock', label: 'Stock' },
  ];

  const [visibleColumns, setVisibleColumns] = useState(new Set(allColumns.map(c => c.id)));

  useEffect(() => { loadData(); }, [projectId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [m, c] = await Promise.all([getMaterials(projectId), getMaterialCategories()]);
      setMaterials(m || []);
      setLocalMaterials(m || []);
      setCategories(c || []);
      setSelectedIds(new Set());
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const getMatKey = (m) => m.id || m.Nombre;
  const getEffectiveCategory = (m) => {
    const key = getMatKey(m);
    return Object.prototype.hasOwnProperty.call(categoryOverrides, key) ? categoryOverrides[key] : m.categoria;
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc';
    setSortConfig({ key, direction });
  };

  const toggleColumn = (id) => {
    const newSet = new Set(visibleColumns);
    if (newSet.has(id)) newSet.delete(id);
    else newSet.add(id);
    setVisibleColumns(newSet);
  };

  const handleInputChange = (id, field, value) => {
    setLocalMaterials(prev => prev.map(m => getMatKey(m) === id ? { ...m, [field]: value } : m));
  };

  const handleSaveChanges = async () => {
    setIsSaving(true);
    try {
      const changed = localMaterials.filter(local => {
        const original = materials.find(m => getMatKey(m) === getMatKey(local));
        return JSON.stringify(local) !== JSON.stringify(original);
      });
      await Promise.all(changed.map(m => updateMaterial(getMatKey(m), m)));
      setMaterials([...localMaterials]);
      setIsEditMode(false);
      showToast('Cambios guardados correctamente');
    } catch (err) { alert("Error al guardar."); }
    finally { setIsSaving(false); }
  };

  const dataToProcess = isEditMode ? localMaterials : materials;

  const processedMaterials = dataToProcess
    .filter(m => {
      const s = searchTerm.toLowerCase();
      return (m.Nombre || '').toLowerCase().includes(s) || (m.proveedor || '').toLowerCase().includes(s);
    })
    .filter(m => selectedCategory === 'all' || getEffectiveCategory(m) === selectedCategory)
    .sort((a, b) => {
      if (sortConfig.key === 'custom' && customOrder.length > 0) {
        const idxA = customOrder.indexOf(getMatKey(a));
        const idxB = customOrder.indexOf(getMatKey(b));
        if (idxA === -1 && idxB === -1) return 0;
        if (idxA === -1) return 1;
        if (idxB === -1) return -1;
        return idxA - idxB;
      }
      const valA = (a[sortConfig.key] || '').toString().toLowerCase();
      const valB = (b[sortConfig.key] || '').toString().toLowerCase();
      const numA = parseFloat(valA.replace(/[$,]/g, ''));
      const numB = parseFloat(valB.replace(/[$,]/g, ''));
      if (!isNaN(numA) && !isNaN(numB)) return sortConfig.direction === 'asc' ? numA - numB : numB - numA;
      if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

  // HTML5 Drag & Drop handlers
  const handleDragStart = (e, id) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(id));
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverRowId(null);
    setDragOverCat(null);
  };

  const handleRowDrop = (e, targetId) => {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData('text/plain');
    setDragOverRowId(null);
    setDraggedId(null);
    if (!sourceId || sourceId === targetId) return;

    const currentIds = processedMaterials.map(getMatKey);
    const allIds = dataToProcess.map(getMatKey);
    const mergedOrder = [
      ...customOrder.filter(id => allIds.includes(id)),
      ...allIds.filter(id => !customOrder.includes(id))
    ];

    const fromIdx = mergedOrder.indexOf(sourceId);
    const toIdx = mergedOrder.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    // Only reorder within valid items
    const nextOrder = [...mergedOrder];
    const [moved] = nextOrder.splice(fromIdx, 1);
    nextOrder.splice(toIdx, 0, moved);

    // Ensure consistency with visible view
    if (currentIds.includes(sourceId) && currentIds.includes(targetId)) {
      setCustomOrder(nextOrder);
      writeStorageJSON(orderStorageKey, nextOrder);
      setSortConfig({ key: 'custom', direction: 'asc' });
      showToast('Orden visual guardado localmente');
    }
  };

  const handleCategoryDrop = (e, cat) => {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData('text/plain');
    setDragOverCat(null);
    setDraggedId(null);
    if (!sourceId || cat === 'all') return;

    const nextOverrides = { ...categoryOverrides, [sourceId]: cat };
    setCategoryOverrides(nextOverrides);
    writeStorageJSON(catOverrideStorageKey, nextOverrides);
    showToast(`Agrupado en "${cat}" (vista local)`);
  };

  const handleResetLocalLayout = () => {
    setCustomOrder([]);
    setCategoryOverrides({});
    try {
      localStorage.removeItem(orderStorageKey);
      localStorage.removeItem(catOverrideStorageKey);
    } catch {
      // ignore
    }
    setSortConfig({ key: 'Nombre', direction: 'asc' });
    showToast('Orden y agrupaciones locales restablecidos');
  };

  const hasLocalCustomizations = customOrder.length > 0 || Object.keys(categoryOverrides).length > 0;

  const toggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllToggle = () => {
    const allProcessedIds = processedMaterials.map(getMatKey);
    const areAllSelected = allProcessedIds.length > 0 && allProcessedIds.every(id => selectedIds.has(id));

    setSelectedIds(prev => {
      const next = new Set(prev);
      if (areAllSelected) {
        allProcessedIds.forEach(id => next.delete(id));
      } else {
        allProcessedIds.forEach(id => next.add(id));
      }
      return next;
    });
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;

    const selectedMats = materials.filter(m => selectedIds.has(getMatKey(m)));
    const hasGlobal = selectedMats.some(m => m.globalMaterial);
    if (hasGlobal && !isAdmin) {
      alert("No puedes eliminar materiales globales. Solo el administrador puede hacerlo.");
      return;
    }

    const key = window.prompt("Ingrese la clave de BIM Manager para confirmar la eliminación:");
    if (key !== "123123") {
      alert("Clave incorrecta. No tiene permisos para eliminar materiales.");
      return;
    }

    if (window.confirm(`¿Estás seguro de que deseas eliminar ${selectedIds.size} material(es)?`)) {
      setIsDeleting(true);
      try {
        await Promise.all(Array.from(selectedIds).map(id => deleteMaterial(id)));
        setSelectedIds(new Set());
        await loadData();
        showToast('Materiales eliminados correctamente');
      } catch (err) {
        alert("Error al eliminar los materiales.");
        console.error(err);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleToggleGlobal = async (material) => {
    if (!isAdmin) return;
    setTogglingGlobalId(material.id);
    try {
      const updated = await toggleGlobalMaterial(material.id, material.globalMaterial);
      setMaterials(prev => prev.map(m => m.id === updated.id ? { ...m, globalMaterial: updated.globalMaterial } : m));
      setLocalMaterials(prev => prev.map(m => m.id === updated.id ? { ...m, globalMaterial: updated.globalMaterial } : m));
      showToast(updated.globalMaterial ? 'Material marcado como global' : 'Material convertido a local');
    } catch (err) {
      alert('Error al cambiar estado global del material.');
    } finally {
      setTogglingGlobalId(null);
    }
  };

  const handleAiImport = async (data) => {
    if (!data || !Array.isArray(data)) return;
    try {
      await createMaterialsBatch(data);
      showToast('Materiales importados con éxito');
      await loadData();
    } catch (err) {
      alert("Error al importar los materiales.");
      console.error(err);
      throw err;
    }
  };

  const Th = ({ label, field, align = 'left' }) => (
    <th
      onClick={() => field && handleSort(field)}
      className={`px-3 py-2.5 text-${align} text-[11px] font-semibold uppercase tracking-wide border-b border-r border-[#1c1c19]/10 bg-[#f6f3ee] text-[#1c1c19]/80 whitespace-nowrap sticky top-0 z-20 ${field ? 'cursor-pointer hover:bg-[#ebe7df] hover:text-[#0f4369] transition-colors' : ''}`}
    >
      <div className={`flex items-center gap-1.5 ${align === 'right' ? 'justify-end' : align === 'center' ? 'justify-center' : ''}`}>
        {label}
        {field && <ArrowUpDown size={11} className={sortConfig.key === field ? 'text-[#0f4369]' : 'opacity-35'} />}
      </div>
    </th>
  );

  return (
    <div className="h-full flex flex-col bg-[#fcf9f4] overflow-hidden relative">
      {/* Inline Toast Feedback */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[200] bg-[#1c1c19] text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2 border border-white/10 animate-in fade-in slide-in-from-bottom-2">
          <Check size={14} className="text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="px-5 py-4 border-b border-[#1c1c19]/12 bg-white flex flex-wrap items-center justify-between gap-4 shadow-sm z-30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0f4369] text-white flex items-center justify-center shadow-sm">
            <Package size={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#1c1c19] leading-tight">Base de Datos de Materiales</h2>
            <p className="text-xs text-[#72777f]">
              {processedMaterials.length} de {materials.length} materiales • Arrastra filas para reordenar o soltar en categorías
            </p>
          </div>
          <div className="relative ml-2">
            <button
              onClick={() => setShowColSettings(!showColSettings)}
              className="p-2 rounded-lg border border-[#1c1c19]/12 bg-[#fcf9f4] hover:bg-[#f6f3ee] text-[#1c1c19] transition-colors"
              title="Columnas visibles"
            >
              <Settings size={15} />
            </button>
            {showColSettings && (
              <div className="absolute top-full left-0 mt-2 z-[60] bg-white border border-[#1c1c19]/12 rounded-xl shadow-xl w-56 max-h-96 overflow-y-auto p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#72777f] mb-2 border-b border-[#1c1c19]/10 pb-1.5">
                  Columnas visibles
                </div>
                <div className="space-y-0.5">
                  {allColumns.map(col => (
                    <label key={col.id} className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-[#f6f3ee] cursor-pointer">
                      <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${visibleColumns.has(col.id) ? 'bg-[#0f4369] border-[#0f4369]' : 'bg-white border-[#1c1c19]/25'}`}>
                        {visibleColumns.has(col.id) && <Check size={10} className="text-white" />}
                      </div>
                      <input type="checkbox" className="hidden" checked={visibleColumns.has(col.id)} onChange={() => toggleColumn(col.id)} />
                      <span className="text-xs text-[#1c1c19]">{col.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {selectedIds.size > 0 && (
            <button
              onClick={handleDeleteSelected}
              disabled={isDeleting}
              className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm"
            >
              {isDeleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
              Eliminar ({selectedIds.size})
            </button>
          )}
          <button
            onClick={() => { if (isEditMode) handleSaveChanges(); else setIsEditMode(true); }}
            disabled={isSaving}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 shadow-sm ${isEditMode ? 'bg-red-600 text-white border-red-600 hover:bg-red-700' : 'bg-white text-[#1c1c19] border-[#1c1c19]/15 hover:bg-[#f6f3ee]'}`}
          >
            {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Edit3 size={13} />}
            {isEditMode ? 'Guardar cambios' : 'Editar tabla'}
          </button>
          {isEditMode && (
            <button
              onClick={() => { setIsEditMode(false); setLocalMaterials([...materials]); }}
              className="px-3.5 py-2 rounded-lg border border-[#1c1c19]/15 text-xs font-medium bg-[#f6f3ee] hover:bg-[#ebe7df] text-[#1c1c19]"
            >
              Cancelar
            </button>
          )}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
            <input
              type="text"
              placeholder="Buscar material o proveedor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] bg-[#fcf9f4] outline-none w-56 focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
            />
          </div>
          {canImport && (
            <button
              onClick={() => setIsAiImportModalOpen(true)}
              className="px-3.5 py-2 rounded-lg bg-[#f6f3ee] hover:bg-[#ebe7df] text-[#0f4369] text-xs font-medium border border-[#0f4369]/20 transition-colors flex items-center gap-1.5"
            >
              <Sparkles size={13} className="text-amber-500" /> Importar IA
            </button>
          )}
          <button
            onClick={() => setIsKeynotesModalOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#f6f3ee] text-[#1c1c19] text-xs font-medium border border-[#1c1c19]/15 transition-colors flex items-center gap-1.5"
          >
            <Download size={13} /> Keynotes
          </button>
          <button
            onClick={() => { setSelectedMaterial(null); setIsModalOpen(true); }}
            className="px-4 py-2 rounded-lg bg-[#0f4369] hover:bg-[#0a314e] text-white text-xs font-medium shadow-sm transition-colors flex items-center gap-1.5"
          >
            <Plus size={14} /> Nuevo material
          </button>
        </div>
      </div>

      {/* Category Filter Pills (also DnD Drop Targets) */}
      <div className="px-5 py-2.5 bg-[#f6f3ee] border-b border-[#1c1c19]/10 flex items-center gap-2 overflow-x-auto custom-scrollbar">
        <span className="text-[11px] font-medium text-[#72777f] flex items-center gap-1 mr-1 shrink-0">
          <Filter size={12} /> Categorías:
        </span>
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all shrink-0 ${selectedCategory === 'all' ? 'bg-[#0f4369] text-white shadow-sm' : 'bg-white text-[#1c1c19] border border-[#1c1c19]/12 hover:border-[#0f4369]/40'}`}
        >
          Todas ({materials.length})
        </button>
        {categories.map(c => {
          const isDropTarget = dragOverCat === c;
          return (
            <button
              key={c}
              onClick={() => setSelectedCategory(c)}
              onDragOver={(e) => { e.preventDefault(); setDragOverCat(c); }}
              onDragLeave={() => setDragOverCat(null)}
              onDrop={(e) => handleCategoryDrop(e, c)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-all shrink-0 ${isDropTarget ? 'bg-[#0f4369]/15 text-[#0f4369] ring-2 ring-[#0f4369] scale-105' : selectedCategory === c ? 'bg-[#0f4369] text-white shadow-sm' : 'bg-white text-[#1c1c19] border border-[#1c1c19]/12 hover:border-[#0f4369]/40'}`}
              title="Haz clic para filtrar o suelta un material aquí para agruparlo localmente"
            >
              {c}
            </button>
          );
        })}
        {hasLocalCustomizations && (
          <button
            onClick={handleResetLocalLayout}
            className="ml-auto px-2.5 py-1 rounded-full text-[11px] font-medium text-[#72777f] hover:text-[#1c1c19] bg-white border border-[#1c1c19]/12 hover:bg-[#fcf9f4] flex items-center gap-1 shrink-0 transition-colors"
            title="Restablecer orden y agrupaciones guardadas localmente"
          >
            <RotateCcw size={11} /> Restablecer vista
          </button>
        )}
      </div>

      {/* Table Area */}
      <div className="flex-1 p-4 overflow-hidden">
        <div className="h-full bg-white rounded-xl border border-[#1c1c19]/12 shadow-sm overflow-auto custom-scrollbar">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-[#72777f]">
              <Loader2 size={28} className="animate-spin text-[#0f4369]" />
              <span className="text-xs font-medium">Cargando catálogo de materiales...</span>
            </div>
          ) : processedMaterials.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-2 text-[#72777f] p-8">
              <Package size={32} className="opacity-30" />
              <p className="text-sm font-medium text-[#1c1c19]">No se encontraron materiales</p>
              <p className="text-xs">Ajusta tu búsqueda o agrega un nuevo material.</p>
            </div>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="px-2 py-2.5 border-b border-r border-[#1c1c19]/10 bg-[#f6f3ee] w-8 sticky top-0 z-20" />
                  <th className="px-2 py-2.5 border-b border-r border-[#1c1c19]/10 bg-[#f6f3ee] w-10 text-center sticky top-0 z-20">
                    <div className="flex items-center justify-center">
                      <input
                        type="checkbox"
                        checked={processedMaterials.length > 0 && processedMaterials.every(m => selectedIds.has(getMatKey(m)))}
                        onChange={handleSelectAllToggle}
                        className="w-3.5 h-3.5 cursor-pointer accent-[#0f4369] rounded"
                      />
                    </div>
                  </th>
                  {isGlobalAdminView && isAdmin && (
                    <th className="px-3 py-2.5 border-b border-r border-[#1c1c19]/10 bg-[#0f4369]/8 text-[#0f4369] w-20 text-center sticky top-0 z-20">
                      <div className="flex items-center justify-center gap-1">
                        <Globe size={12} />
                        <span className="text-[11px] font-semibold uppercase tracking-wide">Global</span>
                      </div>
                    </th>
                  )}
                  {allColumns.filter(c => visibleColumns.has(c.id)).map(col => (
                    <Th key={col.id} label={col.label} field={col.id} align={isPriceField(col.id) ? 'right' : 'left'} />
                  ))}
                  {!isEditMode && <Th label="Editar" align="center" />}
                </tr>
              </thead>
              <tbody>
                {processedMaterials.map((m) => {
                  const rowKey = getMatKey(m);
                  const isGlobal = !!m.globalMaterial;
                  const canEditRow = isAdmin || (!isGlobal && (isBimManager || true));
                  const isToggling = togglingGlobalId === m.id;
                  const isDragged = draggedId === rowKey;
                  const isDragOver = dragOverRowId === rowKey && draggedId !== rowKey;
                  const effectiveCat = getEffectiveCategory(m);
                  const hasCatOverride = Object.prototype.hasOwnProperty.call(categoryOverrides, rowKey);

                  return (
                    <tr
                      key={rowKey}
                      draggable={!isEditMode}
                      onDragStart={(e) => handleDragStart(e, rowKey)}
                      onDragEnd={handleDragEnd}
                      onDragOver={(e) => { if (!isEditMode) { e.preventDefault(); setDragOverRowId(rowKey); } }}
                      onDragLeave={() => setDragOverRowId(null)}
                      onDrop={(e) => !isEditMode && handleRowDrop(e, rowKey)}
                      className={`group transition-colors border-b border-[#1c1c19]/8 ${isDragged ? 'opacity-40 bg-[#f6f3ee]' : isGlobal ? 'bg-[#0f4369]/[0.03] hover:bg-[#0f4369]/[0.07]' : 'bg-white hover:bg-[#fcf9f4]'} ${isDragOver ? 'shadow-[inset_0_2px_0_0_#0f4369]' : ''}`}
                    >
                      <td className="px-1.5 py-2 text-center border-r border-[#1c1c19]/6 w-8">
                        {!isEditMode && (
                          <div className="flex items-center justify-center text-[#72777f]/50 group-hover:text-[#0f4369] cursor-grab active:cursor-grabbing" title="Arrastrar para reordenar o soltar en una categoría">
                            <GripVertical size={14} />
                          </div>
                        )}
                      </td>
                      <td className="px-2 py-2 text-center border-r border-[#1c1c19]/6 w-10">
                        <div className="flex items-center justify-center">
                          {(!isGlobal || isAdmin) && (
                            <input
                              type="checkbox"
                              checked={selectedIds.has(rowKey)}
                              onChange={() => toggleSelect(rowKey)}
                              className="w-3.5 h-3.5 cursor-pointer accent-[#0f4369] rounded"
                            />
                          )}
                        </div>
                      </td>
                      {isGlobalAdminView && isAdmin && (
                        <td className="px-2 py-2 text-center border-r border-[#1c1c19]/6">
                          <div className="flex items-center justify-center">
                            {isToggling ? (
                              <Loader2 size={14} className="animate-spin text-[#0f4369]" />
                            ) : (
                              <button
                                onClick={() => handleToggleGlobal(m)}
                                title={isGlobal ? 'Desactivar material global' : 'Activar como material global'}
                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 transition-colors duration-200 ease-in-out focus:outline-none ${isGlobal ? 'bg-[#0f4369] border-[#0f4369]' : 'bg-gray-200 border-gray-200'}`}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition duration-200 ease-in-out ${isGlobal ? 'translate-x-4' : 'translate-x-0'}`}
                                />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                      {allColumns.filter(c => visibleColumns.has(c.id)).map(col => (
                        <td
                          key={col.id}
                          className={`px-3 py-2 border-r border-[#1c1c19]/6 ${isEditMode && canEditRow ? 'bg-[#fcf9f4]' : ''}`}
                        >
                          {isEditMode && canEditRow ? (
                            col.id === 'unidad' ? (
                              <select
                                value={m[col.id] || 'UND'}
                                onChange={(e) => handleInputChange(rowKey, col.id, e.target.value)}
                                className="w-full bg-white px-2 py-1 text-xs rounded border border-[#1c1c19]/20 outline-none focus:border-[#0f4369]"
                              >
                                {CONSTRUCTION_UNITS.map(u => <option key={u} value={u}>{UNIT_LABELS[u]}</option>)}
                              </select>
                            ) : (
                              <input
                                type="text"
                                value={m[col.id] || ''}
                                onChange={(e) => handleInputChange(rowKey, col.id, e.target.value)}
                                className="w-full bg-white px-2 py-1 text-xs rounded border border-transparent hover:border-[#1c1c19]/15 outline-none focus:border-[#0f4369]"
                              />
                            )
                          ) : (
                            <span
                              title={col.id === 'unidad' ? UNIT_LABELS[m[col.id]] : undefined}
                              className={`flex items-center gap-1.5 text-xs ${col.id === 'Nombre' ? 'font-semibold text-[#1c1c19]' : 'text-[#1c1c19]/85'} ${isPriceField(col.id) ? 'justify-end text-[#0f4369] font-medium tabular-nums' : ''} whitespace-nowrap`}
                            >
                              {isPriceField(col.id)
                                ? formatCurrency(m[col.id])
                                : col.id === 'categoria'
                                  ? (
                                    <span className={`inline-flex items-center gap-1 ${hasCatOverride ? 'px-2 py-0.5 rounded-full bg-[#0f4369]/10 text-[#0f4369] text-[11px] font-medium' : ''}`}>
                                      {effectiveCat || '---'}
                                    </span>
                                  )
                                  : (m[col.id] || '---')}
                              {col.id === 'Nombre' && isGlobal && (
                                <span className="inline-flex items-center gap-1 ml-1 px-2 py-0.5 bg-[#0f4369]/10 text-[#0f4369] text-[11px] font-medium rounded-full shrink-0">
                                  <Globe size={10} /> Global
                                </span>
                              )}
                            </span>
                          )}
                        </td>
                      ))}
                      {!isEditMode && (
                        <td className="px-2 py-2 text-center">
                          {canEditRow ? (
                            <button
                              onClick={() => { setSelectedMaterial(m); setIsModalOpen(true); }}
                              className="p-1.5 rounded-lg text-[#72777f] hover:text-[#0f4369] hover:bg-[#0f4369]/10 transition-colors"
                              title="Editar material"
                            >
                              <Edit size={14} />
                            </button>
                          ) : (
                            <span title="Material global: solo editable por admin" className="inline-flex p-1.5 text-[#0f4369] opacity-40">
                              <Lock size={14} />
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <MaterialModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} material={selectedMaterial} onSave={() => loadData()} />
      <KeynotesModal isOpen={isKeynotesModalOpen} onClose={() => setIsKeynotesModalOpen(false)} materials={processedMaterials} />
      <AiMaterialImportModal isOpen={isAiImportModalOpen} onClose={() => setIsAiImportModalOpen(false)} onImport={handleAiImport} />
    </div>
  );
};

export default MaterialsView;
