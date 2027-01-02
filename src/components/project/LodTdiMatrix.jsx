import React, { useState, useEffect } from 'react';
import {
  HelpCircle, ChevronDown, RotateCcw,
  Search, ListFilter, AlertCircle, Loader2, CheckCircle2,
  Table as TableIcon, X, Plus, Edit2, Trash2, Save, Sparkles, Ruler
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { projectService } from '../../services/projectService';
import { componentsService } from '../../services/componentsService';
import { modelingRulesService } from '../../services/modelingRulesService';
import AiLodTdiFillModal from './AiLodTdiFillModal';
import ComponentPickerModal from '../common/ComponentPickerModal';

/* ─── Static data ──────────────────────────────────────────── */
const DISCIPLINE_ELEMENTS = [
  { discipline: 'Espacial', element: 'Ejes', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Espacial', element: 'Niveles', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Espacial', element: 'Zonas', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Espacial', element: 'Espacios, habitaciones', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Sitio', element: 'Topografía', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Sitio', element: 'Excavación', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Cimentación', element: 'Zapatas', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Cimentación', element: 'Muros de contención', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Cimentación', element: 'Pilotes', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Estructura', element: 'Losas', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Estructura', element: 'Vigas', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Estructura', element: 'Columnas', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Estructura', element: 'Muros', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Estructura', element: 'Escaleras', defLods: { esq: 200, ant: 300, proy: 350 } },
  { discipline: 'Envolvente', element: 'Cubierta', defLods: { esq: 300, ant: 300, proy: 350 } },
  { discipline: 'Envolvente', element: 'Ventanas', defLods: { esq: 300, ant: 300, proy: 350 } },
  { discipline: 'Envolvente', element: 'Puertas, aberturas', defLods: { esq: 300, ant: 300, proy: 350 } },
  { discipline: 'Interiorismo', element: 'Particiones', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Interiorismo', element: 'Puertas, aberturas', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Interiorismo', element: 'Falso techo', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Interiorismo', element: 'Pisos', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Interiorismo', element: 'Mobiliario', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Plomería', element: 'Tuberías', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Plomería', element: 'Accesorios', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Plomería', element: 'Equipos', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Plomería', element: 'Mobiliario', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Eléctrica y Comunicación', element: 'Tuberías', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Eléctrica y Comunicación', element: 'Accesorios', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Eléctrica y Comunicación', element: 'Cables', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Eléctrica y Comunicación', element: 'Luminarias', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Eléctrica y Comunicación', element: 'Equipos', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Seguridad y Control', element: 'Tuberías', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Seguridad y Control', element: 'Accesorios', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Seguridad y Control', element: 'Cables', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Seguridad y Control', element: 'Luminarias', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'Seguridad y Control', element: 'Equipos', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'HVAC', element: 'Tubería', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'HVAC', element: 'Accesorios', defLods: { esq: '', ant: 300, proy: 350 } },
  { discipline: 'HVAC', element: 'Equipos', defLods: { esq: '', ant: 300, proy: 350 } },
];

const LOD_OPTIONS = [
  { val: '', label: '-' },
  { val: 100, label: '100' },
  { val: 200, label: '200' },
  { val: 300, label: '300' },
  { val: 350, label: '350' },
  { val: 400, label: '400' },
];

const TDI_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O'];

const TDI_MAPPING = {
  100: ['A', 'B', 'C', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'N'],
  200: ['A', 'B', 'C', 'D', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'N'],
  300: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'],
  350: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'],
  400: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N']
};

/* ─── Componentes Hijos ────────────────────────── */

function PhaseGroup({ data, onChange, disciplineColor }) {
  return (
    <>
      <td className={`p-0 border-r border-[#1c1c19]/10 transition-colors w-[6%] ${disciplineColor}`}>
        <input
          type="text"
          value={data.aem || ''}
          onChange={e => onChange({ ...data, aem: e.target.value.toUpperCase() })}
          className="w-full h-full min-h-[34px] p-1.5 text-[11px] font-semibold border-none focus:ring-inset focus:ring-2 focus:ring-[#0f4369]/40 focus:outline-none bg-transparent text-[#1c1c19] text-center placeholder:text-[#1c1c19]/35"
          placeholder="AEM"
        />
      </td>
      <td className="p-0 border-r border-[#1c1c19]/15 bg-[#fcf9f4]/70 hover:bg-[#f6f3ee] transition-colors w-[6%]">
        <select
          value={data.lod}
          onChange={e => onChange({ ...data, lod: e.target.value === '' ? '' : parseInt(e.target.value, 10) })}
          className={`w-full h-full min-h-[34px] p-1.5 text-xs font-mono font-semibold border-none focus:ring-inset focus:ring-2 focus:ring-[#0f4369]/40 focus:outline-none cursor-pointer appearance-none text-center bg-transparent ${data.lod ? 'text-[#0f4369]' : 'text-[#72777f]/60'}`}
        >
          {LOD_OPTIONS.map(opt => (
            <option key={opt.val} value={opt.val}>{opt.label}</option>
          ))}
        </select>
      </td>
    </>
  );
}

function TdiReferenceModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#1c1c19]/40 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-xl w-full max-w-4xl my-8 flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#1c1c19]/10 bg-[#0f4369] text-white flex justify-between items-center">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <TableIcon size={16} /> Matriz Referencial TDI por Nivel LOD
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="p-6 overflow-x-auto bg-[#fcf9f4]">
          <div className="bg-white border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm">
            <table className="w-full text-center border-collapse">
              <thead>
                <tr className="bg-[#f6f3ee] border-b border-[#1c1c19]/10">
                  <th className="p-3 border-r border-[#1c1c19]/10 text-xs font-semibold text-[#1c1c19]">Nivel LOD</th>
                  {TDI_LETTERS.map(l => (
                    <th key={l} className="p-2.5 border-r border-[#1c1c19]/8 font-mono font-semibold text-xs text-[#72777f]">{l}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1c1c19]/8">
                {[100, 200, 300, 400].map(lod => {
                  const activeSet = TDI_MAPPING[lod] || [];
                  return (
                    <tr key={lod} className="hover:bg-[#fcf9f4]">
                      <td className="p-3 border-r border-[#1c1c19]/10 font-semibold text-sm text-[#0f4369]">LOD {lod}</td>
                      {TDI_LETTERS.map(l => {
                        const isActive = activeSet.includes(l);
                        return (
                          <td key={l} className="p-2.5 border-r border-[#1c1c19]/8">
                            {isActive ? (
                              <div className="w-3 h-3 rounded-full bg-red-500 mx-auto" title="Aplica"></div>
                            ) : (
                              <span className="text-[11px] text-[#72777f]/40 font-medium">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-[#72777f] leading-relaxed">
            El punto rojo indica que el requerimiento de información TDI es exigible para dicho nivel LOD según el estándar del proyecto. El TDI del nivel 350 es idéntico al 300.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─── Funciones Utilitarias ────────────────────────── */

const getPhaseColor = (discipline, lod) => {
  if (!lod) return 'bg-transparent';
  if (['Espacial', 'Sitio', 'Envolvente', 'Interiorismo'].includes(discipline)) {
    return 'bg-sky-100/80';
  }
  if (['Cimentación', 'Estructura'].includes(discipline)) {
    return 'bg-emerald-100/80';
  }
  if (['Plomería', 'Eléctrica y Comunicación', 'Seguridad y Control', 'HVAC'].includes(discipline)) {
    return 'bg-amber-100/80';
  }
  return 'bg-slate-200/70';
};

const parseNotes = (notesString, defaultLods) => {
  const def = {
    esquema: { aem: '', lod: defaultLods?.esq || '' },
    anteproyecto: { aem: '', lod: defaultLods?.ant || '' },
    finales: { aem: '', lod: defaultLods?.proy || '' },
    text: '',
    abbreviation: ''
  };

  if (!notesString) return def;

  let parsed = null;
  if (typeof notesString === 'object') {
    parsed = notesString;
  } else if (typeof notesString === 'string') {
    try {
      if (notesString.trim().startsWith('{')) {
        parsed = JSON.parse(notesString);
      }
    } catch (e) {}
  }

  if (parsed) {
    return {
      esquema: parsed.esquema || def.esquema,
      anteproyecto: parsed.anteproyecto || def.anteproyecto,
      finales: parsed.finales || def.finales,
      text: parsed.text || '',
      abbreviation: parsed.abbreviation || ''
    };
  }

  return { ...def, text: typeof notesString === 'string' ? notesString : '' };
};

const serializeNotes = (dataObj) => JSON.stringify(dataObj);

/* ─── Main Component ───────────────────────────────────────── */
export default function LodTdiMatrix({ projectId }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [modelingRules, setModelingRules] = useState([]);
  const [savingState, setSavingState] = useState('saved');
  const [matrixData, setMatrixData] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDiscipline, setSelectedDiscipline] = useState('all');
  const [showTdiModal, setShowTdiModal] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [projectElements, setProjectElements] = useState([]);
  const [isAdding, setIsAdding] = useState(false);
  const [showComponentPicker, setShowComponentPicker] = useState(false);
  const [form, setForm] = useState({ discipline: '', element: '', oldElement: null });
  const [catalogComponents, setCatalogComponents] = useState([]);
  const [specialtiesList, setSpecialtiesList] = useState([]);

  const disciplines = ['all', ...new Set(projectElements.map(e => e.discipline))];

  useEffect(() => {
    componentsService.getComponents().then(data => {
      const sorted = (data || []).sort((a, b) => a.subcomponente.localeCompare(b.subcomponente));
      setCatalogComponents(sorted);
    }).catch(console.error);
  }, []);

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    modelingRulesService
      .listRules(projectId, { include_borrowed: true })
      .then((res) => {
        if (active) setModelingRules(Array.isArray(res?.rules) ? res.rules : []);
      })
      .catch(() => {
        if (active) setModelingRules([]);
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  const getMatchingRules = (discipline, elementName) => {
    if (!modelingRules.length) return [];
    const norm = (s) =>
      String(s || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim();
    const dNorm = norm(discipline);
    const eNorm = norm(elementName);
    return modelingRules.filter((r) => {
      const rDisc = norm(r.discipline);
      const rEl = norm(r.lod_element_name);
      const discMatch = !rDisc || rDisc === dNorm || dNorm.includes(rDisc) || rDisc.includes(dNorm);
      const elMatch = rEl && (rEl === eNorm || eNorm.includes(rEl) || rEl.includes(eNorm));
      return discMatch && elMatch;
    });
  };

  useEffect(() => {
    const fetchMatrix = async () => {
      if (!projectId) return;
      setLoading(true);
      try {
        const specData = await projectService.getSpecialties(projectId);
        setSpecialtiesList(specData || []);
      } catch (e) {
        console.error('Error fetching specialties', e);
      }
      const localKey = `peb_lod_tdi_matrix_${projectId}`;
      const localSaved = localStorage.getItem(localKey);
      try {
        let data = await projectService.getLodTdiMatrix(projectId);
        if (!data || data.length === 0) {
          const payload = DISCIPLINE_ELEMENTS.map(el => ({
            discipline: el.discipline,
            element_name: el.element,
            lod: 0,
            tdi: [],
            notes: serializeNotes(parseNotes('', el.defLods))
          }));
          await projectService.saveLodTdiMatrixBatch(projectId, payload);
          data = await projectService.getLodTdiMatrix(projectId);
        }

        const map = {};
        const elementsList = [];
        data.forEach(item => {
          const staticEl = DISCIPLINE_ELEMENTS.find(de => de.discipline === item.discipline && de.element === item.element_name);
          elementsList.push({ discipline: item.discipline, element: item.element_name, isCustom: !staticEl });
          map[`${item.discipline}::${item.element_name}`] = {
            parsed: parseNotes(item.notes, staticEl?.defLods),
            rawLod: item.lod
          };
        });
        setProjectElements(elementsList);
        setMatrixData(map);
        setSavingState('saved');
      } catch (err) {
        console.warn('Matrix fetch fallback:', err.message);
        if (localSaved) {
          setMatrixData(JSON.parse(localSaved));
          setProjectElements(DISCIPLINE_ELEMENTS);
          setSavingState('local');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchMatrix();
  }, [projectId, reloadKey]);

  const handleUpdate = async (discipline, element, field, subfield, value) => {
    const itemKey = `${discipline}::${element}`;
    const staticEl = DISCIPLINE_ELEMENTS.find(de => de.discipline === discipline && de.element === element);
    const currentData = matrixData[itemKey] || { parsed: parseNotes('', staticEl?.defLods) };

    let updatedParsed = { ...currentData.parsed };
    if (field === 'text' || field === 'abbreviation') {
      updatedParsed[field] = value;
    } else if (subfield === null) {
      updatedParsed[field] = { ...(updatedParsed[field] || {}), ...value };
    } else {
      updatedParsed[field] = { ...(updatedParsed[field] || {}), [subfield]: value };
    }

    const maxLod = Math.max(
      updatedParsed.esquema?.lod || 0,
      updatedParsed.anteproyecto?.lod || 0,
      updatedParsed.finales?.lod || 0
    );
    const finalLod = maxLod === 0 ? 100 : maxLod;

    const nextMatrixData = {
      ...matrixData,
      [itemKey]: { parsed: updatedParsed, rawLod: finalLod }
    };

    setMatrixData(nextMatrixData);
    localStorage.setItem(`peb_lod_tdi_matrix_${projectId}`, JSON.stringify(nextMatrixData));
    setSavingState('saving');

    try {
      await projectService.saveLodTdiElement(
        projectId,
        discipline,
        element,
        finalLod,
        [],
        serializeNotes(updatedParsed)
      );
      setSavingState('saved');
    } catch (err) {
      console.warn('LOD save error:', err);
      setSavingState('local');
    }
  };

  const handleResetAll = () => {
    if (!window.confirm('¿Reiniciar toda la matriz LOD? Se perderán todos los datos ingresados.')) return;
    localStorage.removeItem(`peb_lod_tdi_matrix_${projectId}`);
    setMatrixData({});
    setSavingState('saved');
    alert('Matriz reiniciada. Recarga la página para restaurar los elementos por defecto.');
  };

  const handleSaveElement = async () => {
    if (!form.discipline.trim() || !form.element.trim()) return;
    try {
      setSavingState('saving');
      const itemKey = `${form.discipline}::${form.element}`;

      if (form.oldDiscipline && form.oldElement) {
        await projectService.updateLodTdiElementName(projectId, form.oldDiscipline, form.oldElement, form.discipline, form.element);
        setProjectElements(prev => prev.map(e =>
          (e.discipline === form.oldDiscipline && e.element === form.oldElement)
            ? { ...e, discipline: form.discipline, element: form.element }
            : e
        ));
        setMatrixData(prev => {
          const newData = { ...prev };
          const oldData = newData[`${form.oldDiscipline}::${form.oldElement}`];
          if (oldData) {
            newData[itemKey] = oldData;
            delete newData[`${form.oldDiscipline}::${form.oldElement}`];
          }
          return newData;
        });
      } else {
        await projectService.saveLodTdiElement(projectId, form.discipline, form.element, 100, [], serializeNotes(parseNotes('')));
        setProjectElements(prev => [...prev, { discipline: form.discipline, element: form.element, isCustom: true }]);
        setMatrixData(prev => ({ ...prev, [itemKey]: { parsed: parseNotes(''), rawLod: 100 } }));
      }
      setIsAdding(false);
      setForm({ discipline: '', element: '', oldDiscipline: '', oldElement: '' });
      setSavingState('saved');
    } catch (e) {
      console.error(e);
      alert('Error al guardar el elemento');
      setSavingState('local');
    }
  };

  const handleDeleteElement = async (discipline, element) => {
    if (!window.confirm(`¿Eliminar ${discipline} - ${element}?`)) return;
    try {
      setSavingState('saving');
      await projectService.deleteLodTdiElement(projectId, discipline, element);
      setProjectElements(prev => prev.filter(e => !(e.discipline === discipline && e.element === element)));
      setMatrixData(prev => {
        const newData = { ...prev };
        delete newData[`${discipline}::${element}`];
        return newData;
      });
      setSavingState('saved');
    } catch (e) {
      console.error(e);
      setSavingState('local');
    }
  };

  const startEditElement = (discipline, element) => {
    setForm({ discipline, element, oldDiscipline: discipline, oldElement: element });
    setIsAdding(true);
  };

  const filtered = projectElements.filter(item => {
    const s = searchTerm.toLowerCase();
    return (item.element.toLowerCase().includes(s) || item.discipline.toLowerCase().includes(s))
      && (selectedDiscipline === 'all' || item.discipline === selectedDiscipline);
  });

  return (
    <div className="space-y-5">
      {/* ── Control bar ── */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white border border-[#1c1c19]/12 rounded-xl p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#72777f]" />
            <input
              type="text"
              placeholder="Buscar elemento o disciplina..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369] bg-[#fcf9f4]"
            />
          </div>
          <div className="relative">
            <ListFilter className="absolute left-3 top-2.5 h-4 w-4 text-[#72777f]" />
            <select
              value={selectedDiscipline}
              onChange={e => setSelectedDiscipline(e.target.value)}
              className="pl-9 pr-8 py-2 border border-[#1c1c19]/15 rounded-lg text-xs font-medium text-[#1c1c19] focus:outline-none focus:border-[#0f4369] bg-[#fcf9f4] appearance-none cursor-pointer"
            >
              <option value="all">Todas las disciplinas</option>
              {disciplines.filter(d => d !== 'all').map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <ChevronDown className="absolute right-2.5 top-3 h-3.5 w-3.5 text-[#72777f] pointer-events-none" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowTdiModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-[#0f4369] border border-[#0f4369]/25 rounded-lg text-xs font-medium hover:bg-[#0f4369]/5 transition-colors"
          >
            <TableIcon size={14} /> Referencia TDI
          </button>

          <button
            onClick={() => setShowAiModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-medium hover:bg-[#e5e2dd] transition-colors"
            title="Importar con IA"
          >
            <Sparkles size={14} className="text-amber-600" /> IA
          </button>

          <button
            onClick={() => { setForm({ discipline: '', element: '', oldDiscipline: '', oldElement: '' }); setIsAdding(true); }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0f4369] text-white rounded-lg text-xs font-medium hover:bg-[#0b3350] shadow-sm transition-colors"
          >
            <Plus size={14} /> Nuevo elemento
          </button>

          <span className="h-5 w-px bg-[#1c1c19]/12 mx-0.5 hidden sm:inline-block" />

          {savingState === 'saving' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-800">
              <Loader2 className="animate-spin h-3.5 w-3.5" /> Guardando
            </span>
          )}
          {savingState === 'saved' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> Sincronizado
            </span>
          )}
          {savingState === 'local' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-[11px] font-medium text-sky-800">
              <AlertCircle className="h-3.5 w-3.5" /> Local
            </span>
          )}

          <button
            onClick={handleResetAll}
            className="inline-flex items-center gap-1 px-2.5 py-2 bg-white hover:bg-red-50 text-red-700 border border-red-200 rounded-lg text-xs font-medium transition-colors"
          >
            <RotateCcw size={13} /> Reiniciar
          </button>
        </div>
      </div>

      {/* ── Help hint & Legend ── */}
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="p-4 border border-[#1c1c19]/10 rounded-xl bg-[#f6f3ee] flex gap-2.5 items-start flex-1">
          <HelpCircle className="text-[#0f4369] shrink-0 mt-0.5" size={16} />
          <div className="text-xs text-[#1c1c19]/80 leading-relaxed">
            <strong className="text-[#1c1c19]">Guía:</strong> Define el Autor del Elemento del Modelo (AEM) y el Nivel de Desarrollo (LOD) para cada fase. El Tipo de Información (TDI) aplicable dependerá automáticamente del nivel LOD seleccionado.
          </div>
        </div>

        <div className="p-4 border border-[#1c1c19]/12 rounded-xl bg-white shadow-sm flex flex-col justify-center min-w-[260px]">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#72777f] mb-2">Asignación de disciplinas</div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-[#1c1c19]">
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-sky-100 border border-sky-300"></span> Arquitectura</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-emerald-100 border border-emerald-300"></span> Estructura</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-amber-100 border border-amber-300"></span> MEP</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-slate-200 border border-slate-300"></span> Otras</div>
          </div>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-[#f6f3ee] border-b border-[#1c1c19]/10">
                <th colSpan="2" className="p-2 border-r border-[#1c1c19]/10"></th>
                <th colSpan="6" className="p-2 text-center text-[11px] font-semibold tracking-wider text-[#0f4369] uppercase border-r border-[#1c1c19]/10">
                  Fases del Proyecto
                </th>
                <th colSpan="2" className="p-2"></th>
              </tr>
              <tr className="bg-[#1c1c19] text-white text-[11px] font-semibold uppercase tracking-wider">
                <th className="p-3 w-[20%] border-r border-white/10 align-bottom" rowSpan="2">Elemento del modelo</th>
                <th className="p-3 w-[8%] border-r border-white/10 align-bottom text-center" rowSpan="2">Código</th>
                <th className="p-2 border-r border-white/10 text-center border-b border-white/15" colSpan="2">Esquema Básico</th>
                <th className="p-2 border-r border-white/10 text-center border-b border-white/15" colSpan="2">Anteproyecto</th>
                <th className="p-2 border-r border-white/10 text-center border-b border-white/15" colSpan="2">Proy / Finales</th>
                <th className="p-3 w-[15%] border-r border-white/10 align-bottom" rowSpan="2">Notas</th>
                <th className="p-3 w-[6%] text-center align-bottom" rowSpan="2">Acc.</th>
              </tr>
              <tr className="bg-[#2c2c29] text-white/85 font-mono text-[11px] uppercase">
                <th className="p-1.5 w-[6%] border-r border-white/10 text-center">AEM</th>
                <th className="p-1.5 w-[6%] border-r border-white/15 text-center">LOD</th>
                <th className="p-1.5 w-[6%] border-r border-white/10 text-center">AEM</th>
                <th className="p-1.5 w-[6%] border-r border-white/15 text-center">LOD</th>
                <th className="p-1.5 w-[6%] border-r border-white/10 text-center">AEM</th>
                <th className="p-1.5 w-[6%] border-r border-white/15 text-center">LOD</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1c1c19]/8">
              {loading ? (
                <tr><td colSpan="10" className="p-12 text-center">
                  <Loader2 className="animate-spin mx-auto text-[#0f4369]" size={28} />
                </td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan="10" className="p-8 text-center text-sm text-[#72777f]">
                  No se encontraron elementos con los filtros actuales.
                </td></tr>
              ) : (
                (() => {
                  const grouped = {};
                  filtered.forEach(item => {
                    if (!grouped[item.discipline]) grouped[item.discipline] = [];
                    grouped[item.discipline].push(item);
                  });

                  return Object.keys(grouped).map(discipline => (
                    <React.Fragment key={discipline}>
                      <tr className="bg-[#f6f3ee] border-y border-[#1c1c19]/12">
                        <td colSpan="10" className="py-2 pl-4 text-xs font-semibold uppercase tracking-wider text-[#0f4369]">
                          {discipline}
                        </td>
                      </tr>
                      {grouped[discipline].map((item, index) => {
                        const key = `${item.discipline}::${item.element}`;
                        const cfg = matrixData[key]?.parsed || parseNotes('', item.defLods);
                        const rowRules = getMatchingRules(item.discipline, item.element);

                        return (
                          <tr key={index} className="hover:bg-[#fcf9f4] transition-colors bg-white">
                            <td className="px-3 py-2 border-r border-[#1c1c19]/10 text-xs font-medium text-[#1c1c19]">
                              <div className="flex items-center justify-between gap-2">
                                <span>{item.element}</span>
                                {rowRules.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/project/${projectId}?tab=modeling_rules`)}
                                    title={rowRules.map((r) => `${r.code}: ${r.name}`).join('\n')}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#0f4369]/10 border border-[#0f4369]/20 text-[#0f4369] hover:bg-[#0f4369] hover:text-white text-[10px] font-mono font-bold transition-colors shrink-0"
                                  >
                                    <Ruler size={10} />
                                    {rowRules.length}
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="p-1.5 border-r border-[#1c1c19]/10">
                              <input
                                type="text"
                                value={cfg.abbreviation}
                                onChange={e => handleUpdate(item.discipline, item.element, 'abbreviation', null, e.target.value.toUpperCase())}
                                placeholder="MUR"
                                maxLength={6}
                                className="w-full text-center px-1.5 py-1 bg-transparent border border-[#1c1c19]/12 rounded-md hover:border-[#1c1c19]/30 focus:border-[#0f4369] focus:bg-white text-[11px] font-mono font-semibold text-[#1c1c19] placeholder:text-[#72777f]/50 focus:outline-none transition-colors"
                              />
                            </td>
                            <PhaseGroup
                              data={cfg.esquema}
                              onChange={(d) => handleUpdate(item.discipline, item.element, 'esquema', null, d)}
                              disciplineColor={getPhaseColor(item.discipline, cfg.esquema.lod)}
                            />
                            <PhaseGroup
                              data={cfg.anteproyecto}
                              onChange={(d) => handleUpdate(item.discipline, item.element, 'anteproyecto', null, d)}
                              disciplineColor={getPhaseColor(item.discipline, cfg.anteproyecto.lod)}
                            />
                            <PhaseGroup
                              data={cfg.finales}
                              onChange={(d) => handleUpdate(item.discipline, item.element, 'finales', null, d)}
                              disciplineColor={getPhaseColor(item.discipline, cfg.finales.lod)}
                            />
                            <td className="p-1.5 border-r border-[#1c1c19]/10">
                              <input
                                type="text"
                                value={cfg.text}
                                onChange={e => handleUpdate(item.discipline, item.element, 'text', null, e.target.value)}
                                placeholder="Notas..."
                                className="w-full px-2 py-1 bg-transparent border border-[#1c1c19]/12 rounded-md hover:border-[#1c1c19]/30 focus:border-[#0f4369] focus:bg-white text-xs text-[#1c1c19] placeholder:text-[#72777f]/50 focus:outline-none transition-colors"
                              />
                            </td>
                            <td className="p-1 text-center align-middle">
                              <div className="flex items-center justify-center gap-1">
                                <button onClick={() => startEditElement(item.discipline, item.element)} className="text-[#0f4369] hover:bg-[#0f4369]/10 p-1.5 rounded-lg transition-colors" title="Editar"><Edit2 size={13} /></button>
                                <button onClick={() => handleDeleteElement(item.discipline, item.element)} className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors" title="Eliminar"><Trash2 size={13} /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ));
                })()
              )}
            </tbody>
          </table>
        </div>
        <div className="bg-[#f6f3ee] border-t border-[#1c1c19]/10 px-4 py-2.5 text-xs text-[#72777f] flex flex-wrap justify-between items-center font-mono">
          <span>Base estándar: {DISCIPLINE_ELEMENTS.length}</span>
          <span>Mostrando: {filtered.length}</span>
        </div>
      </div>

      <TdiReferenceModal isOpen={showTdiModal} onClose={() => setShowTdiModal(false)} />

      <AiLodTdiFillModal
        isOpen={showAiModal}
        onClose={() => setShowAiModal(false)}
        projectId={projectId}
        onComplete={() => setReloadKey(prev => prev + 1)}
      />

      {isAdding && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#1c1c19]/40 backdrop-blur-sm p-4">
          <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-xl w-full max-w-md flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1c1c19]/10 flex justify-between items-center bg-[#f6f3ee]">
              <h3 className="text-sm font-semibold text-[#1c1c19]">{form.oldElement ? 'Editar elemento' : 'Nuevo elemento'}</h3>
              <button onClick={() => setIsAdding(false)} className="p-1 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white transition-colors"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-xs font-medium text-[#72777f] block mb-1.5">Disciplina</label>
                <select
                  value={form.discipline}
                  onChange={e => setForm({ ...form, discipline: e.target.value })}
                  className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-sm text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369] bg-white"
                >
                  <option value="">Seleccione una disciplina...</option>
                  {specialtiesList.map(s => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                  {[...new Set(projectElements.map(e => e.discipline))].filter(d => !specialtiesList.find(s => s.name === d)).map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[#72777f] block mb-1.5">Elemento</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.element}
                    onChange={e => setForm({ ...form, element: e.target.value })}
                    className="flex-1 px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-sm text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369] bg-white"
                    placeholder="Ej. Muros o busque en catálogo..."
                  />
                  <button
                    onClick={() => setShowComponentPicker(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/15 hover:bg-[#e5e2dd] transition-colors text-xs font-medium shrink-0"
                    title="Abrir Catálogo"
                  >
                    <Search size={14} /> Catálogo
                  </button>
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-[#1c1c19]/10 bg-[#f6f3ee] flex justify-end gap-2">
              <button onClick={() => setIsAdding(false)} className="px-4 py-2 border border-[#1c1c19]/15 bg-white rounded-lg text-xs font-medium text-[#1c1c19] hover:bg-[#fcf9f4] transition-colors">Cancelar</button>
              <button onClick={handleSaveElement} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0f4369] text-white rounded-lg text-xs font-medium hover:bg-[#0b3350] shadow-sm transition-colors"><Save size={14} /> Guardar</button>
            </div>
          </div>
        </div>
      )}

      <ComponentPickerModal
        isOpen={showComponentPicker}
        onClose={() => setShowComponentPicker(false)}
        allComponents={catalogComponents}
        onSelect={(c) => {
          setForm({ ...form, element: c.subcomponente });
        }}
        isBimManager={true}
        onCreateComponent={async (name, category, descripcion, es_principal) => {
          if (!name.trim()) return;
          try {
            const newComp = await componentsService.createComponent({
              subcomponente: name.trim(),
              categoria_revit: category || 'NUEVO_SUBCOMPONENTE',
              descripcion: descripcion || '',
              es_principal: es_principal || false
            });
            if (newComp) {
              setCatalogComponents(prev => [...prev, newComp]);
            }
          } catch (error) {
            console.error('Error creating component:', error);
          }
        }}
      />
    </div>
  );
}
