import React, { useState, useEffect } from 'react';
import {
  Target, Layers, Plus, Trash2, Edit2, Save, X, Loader2, ShieldAlert,
  Table, LayoutGrid
} from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';

// Seed Data
const seedObjectives = [
  { prioridad: 1, descripcion: 'Incrementar eficacia en el diseño', usos_potenciales: 'Desarrollo de diseños y Generación de Documentación.' },
  { prioridad: 1, descripcion: 'Revisar el progreso del diseño', usos_potenciales: 'Revisión de diseños y Coordinación 3D' },
  { prioridad: 1, descripcion: 'Evaluación de las cantidades asociadas a cambios en diseño y sus efectos en la cadena de valor', usos_potenciales: 'Cuantificación de Cantidades de obra 5D' },
  { prioridad: 1, descripcion: 'Optimización del proceso constructivo y manejo de Obra', usos_potenciales: 'Generación de documentación.' }
];

const seedBimUses = [
  { valor: 'ALTO', uso: 'Desarrollo de diseños (3D)', descripcion: 'Creación de los modelos BIM de las distintas disciplinas del proyecto para incorporar la información a una base de datos inteligente de la cual se pueden extraer diferentes tipos de data.' },
  { valor: 'MEDIO', uso: 'Documentación para la construcción', descripcion: 'A partir de los modelos BIM en el desarrollo de diseños, se genera la información planimétrica necesaria para la construcción, de tal manera que sea coherente entre la documentación y las revisiones.' },
  { valor: 'ALTO', uso: 'Coordinación 3D', descripcion: 'Proceso de planificación entre las distintas disciplinas previo y durante las fases de diseño para evitar posibles interferencias. Comprende la detección de interferencias entre varios modelos.' },
  { valor: 'MEDIO', uso: 'Cuantificación de Cantidades de obra 5D', descripcion: 'Proceso de utilización de la información de uno o más modelos BIM para extraer cantidades de componentes y materiales del proyecto' }
];

export default function ProjectObjectivesModule({ project }) {
  const { isAdmin, isBimManager } = useAuth();
  const canEdit = isAdmin || isBimManager;

  const [viewMode, setViewMode] = useState('table');
  const [loading, setLoading] = useState(true);
  const [isFallbackActive, setIsFallbackActive] = useState(false);

  const [objectives, setObjectives] = useState([]);
  const [bimUses, setBimUses] = useState([]);

  const [editingObjId, setEditingObjId] = useState(null);
  const [objForm, setObjForm] = useState({ id: null, prioridad: 1, descripcion: '', usos_potenciales: '' });

  const [editingUseId, setEditingUseId] = useState(null);
  const [useForm, setUseForm] = useState({ id: null, valor: 'ALTO', uso: '', descripcion: '' });

  useEffect(() => {
    if (project?.id) {
      fetchData();
    }
  }, [project?.id]);

  const fetchData = async () => {
    setLoading(true);
    const objLocalKey = `project_objectives_${project.id}`;
    const usesLocalKey = `project_bim_uses_${project.id}`;

    try {
      const [objRes, usesRes] = await Promise.all([
        supabase.from('project_objectives').select('*').eq('project_id', project.id).order('prioridad', { ascending: true }),
        supabase.from('project_bim_uses').select('*').eq('project_id', project.id).order('created_at', { ascending: true })
      ]);

      if (objRes.error || usesRes.error) {
        throw new Error("Tables might not exist yet.");
      }

      let loadedObjs = objRes.data;
      let loadedUses = usesRes.data;

      if (loadedObjs.length === 0) {
        loadedObjs = seedObjectives.map((o, i) => ({ id: `seed-obj-${i}`, project_id: project.id, ...o }));
      }
      if (loadedUses.length === 0) {
        loadedUses = seedBimUses.map((u, i) => ({ id: `seed-use-${i}`, project_id: project.id, ...u }));
      }

      setObjectives(loadedObjs);
      setBimUses(loadedUses);
      setIsFallbackActive(false);
    } catch (err) {
      console.warn("Using local fallback for objectives & BIM uses:", err);
      setIsFallbackActive(true);

      const localObjs = localStorage.getItem(objLocalKey);
      const localUses = localStorage.getItem(usesLocalKey);

      if (localObjs) {
        setObjectives(JSON.parse(localObjs));
      } else {
        const seeded = seedObjectives.map((o, i) => ({ id: `local-obj-${Date.now()}-${i}`, project_id: project.id, ...o }));
        setObjectives(seeded);
        localStorage.setItem(objLocalKey, JSON.stringify(seeded));
      }

      if (localUses) {
        setBimUses(JSON.parse(localUses));
      } else {
        const seeded = seedBimUses.map((u, i) => ({ id: `local-use-${Date.now()}-${i}`, project_id: project.id, ...u }));
        setBimUses(seeded);
        localStorage.setItem(usesLocalKey, JSON.stringify(seeded));
      }
    } finally {
      setLoading(false);
    }
  };

  // --- OBJECTIVES CRUD ---
  const saveObjective = async () => {
    if (!objForm.descripcion.trim() || !objForm.usos_potenciales.trim()) {
      alert("Descripción y Usos Potenciales son requeridos.");
      return;
    }
    setLoading(true);
    const isNew = editingObjId === 'new';
    const newId = isNew ? crypto.randomUUID() : editingObjId;

    const entry = {
      id: newId,
      project_id: project.id,
      prioridad: parseInt(objForm.prioridad) || 1,
      descripcion: objForm.descripcion,
      usos_potenciales: objForm.usos_potenciales
    };

    const updated = isNew ? [...objectives, entry] : objectives.map(o => o.id === editingObjId ? entry : o);
    updated.sort((a, b) => a.prioridad - b.prioridad);

    setObjectives(updated);
    setEditingObjId(null);

    if (isFallbackActive) {
      localStorage.setItem(`project_objectives_${project.id}`, JSON.stringify(updated));
    } else {
      try {
        await supabase.from('project_objectives').upsert({ ...entry, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      } catch (e) {
        console.warn("Upsert failed, falling back to local.");
      }
    }
    setLoading(false);
  };

  const deleteObjective = async (id) => {
    if (!window.confirm("¿Eliminar este objetivo?")) return;
    const updated = objectives.filter(o => o.id !== id);
    setObjectives(updated);

    if (isFallbackActive) {
      localStorage.setItem(`project_objectives_${project.id}`, JSON.stringify(updated));
    } else {
      await supabase.from('project_objectives').delete().eq('id', id);
    }
  };

  // --- BIM USES CRUD ---
  const saveUse = async () => {
    if (!useForm.uso.trim() || !useForm.descripcion.trim()) {
      alert("Uso y Descripción son requeridos.");
      return;
    }
    setLoading(true);
    const isNew = editingUseId === 'new';
    const newId = isNew ? crypto.randomUUID() : editingUseId;

    const entry = {
      id: newId,
      project_id: project.id,
      valor: useForm.valor,
      uso: useForm.uso,
      descripcion: useForm.descripcion
    };

    const updated = isNew ? [...bimUses, entry] : bimUses.map(u => u.id === editingUseId ? entry : u);

    setBimUses(updated);
    setEditingUseId(null);

    if (isFallbackActive) {
      localStorage.setItem(`project_bim_uses_${project.id}`, JSON.stringify(updated));
    } else {
      try {
        await supabase.from('project_bim_uses').upsert({ ...entry, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      } catch (e) {
        console.warn("Upsert failed, falling back to local.");
      }
    }
    setLoading(false);
  };

  const deleteUse = async (id) => {
    if (!window.confirm("¿Eliminar este uso BIM?")) return;
    const updated = bimUses.filter(u => u.id !== id);
    setBimUses(updated);

    if (isFallbackActive) {
      localStorage.setItem(`project_bim_uses_${project.id}`, JSON.stringify(updated));
    } else {
      await supabase.from('project_bim_uses').delete().eq('id', id);
    }
  };

  const valorBadgeClass = (valor) => {
    if (valor === 'ALTO') return 'bg-[#0f4369] text-white';
    if (valor === 'MEDIO') return 'bg-amber-50 text-amber-800 border border-amber-200';
    return 'bg-[#f6f3ee] text-[#72777f] border border-[#1c1c19]/12';
  };

  const cellInput =
    'w-full px-2.5 py-1.5 bg-white border border-[#1c1c19]/15 rounded-lg text-xs text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]';

  const renderObjTable = () => (
    <div className="border border-[#1c1c19]/12 rounded-xl bg-white shadow-sm overflow-hidden mb-8">
      <div className="bg-[#f6f3ee] border-b border-[#1c1c19]/10 px-5 py-3.5 flex justify-between items-center">
        <h4 className="text-sm font-semibold text-[#1c1c19]">Definición de Objetivos del Proyecto</h4>
        {canEdit && (
          <button
            onClick={() => { setObjForm({ id: null, prioridad: 1, descripcion: '', usos_potenciales: '' }); setEditingObjId('new'); }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0b3350] transition-colors shadow-sm"
            title="Añadir Objetivo"
          >
            <Plus size={14} /> Añadir objetivo
          </button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1c1c19]/10 bg-[#fcf9f4]">
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] text-center w-28">Prioridad (1–3)</th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f]">Descripción del objetivo</th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f]">Usos BIM potenciales</th>
              {canEdit && <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] w-24 text-center">Acción</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1c1c19]/8">
            {objectives.length === 0 ? (
              <tr><td colSpan={canEdit ? 4 : 3} className="p-6 text-center text-xs text-[#72777f]">No hay objetivos registrados.</td></tr>
            ) : objectives.map((obj) => (
              editingObjId === obj.id ? (
                <tr key={obj.id} className="bg-[#fcf9f4]">
                  <td className="p-2.5 text-center align-top">
                    <input type="number" min="1" max="3" value={objForm.prioridad} onChange={e => setObjForm({ ...objForm, prioridad: e.target.value })} className={`${cellInput} text-center font-semibold`} />
                  </td>
                  <td className="p-2.5 align-top">
                    <textarea value={objForm.descripcion} onChange={e => setObjForm({ ...objForm, descripcion: e.target.value })} className={`${cellInput} resize-none`} rows={2} />
                  </td>
                  <td className="p-2.5 align-top">
                    <textarea value={objForm.usos_potenciales} onChange={e => setObjForm({ ...objForm, usos_potenciales: e.target.value })} className={`${cellInput} resize-none`} rows={2} />
                  </td>
                  <td className="p-2.5 align-top">
                    <div className="flex gap-1.5 justify-center">
                      <button onClick={saveObjective} className="p-1.5 bg-[#0f4369] text-white rounded-lg hover:bg-[#0b3350]"><Save size={13} /></button>
                      <button onClick={() => setEditingObjId(null)} className="p-1.5 bg-white border border-[#1c1c19]/15 rounded-lg hover:bg-[#f6f3ee]"><X size={13} /></button>
                    </div>
                  </td>
                </tr>
              ) : (
                <tr key={obj.id} className="hover:bg-[#fcf9f4] transition-colors group">
                  <td className="px-4 py-3 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#f6f3ee] border border-[#1c1c19]/12 text-xs font-bold text-[#0f4369]">
                      {obj.prioridad}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-[#1c1c19] whitespace-pre-wrap">{obj.descripcion}</td>
                  <td className="px-4 py-3 text-xs text-[#72777f] whitespace-pre-wrap">{obj.usos_potenciales}</td>
                  {canEdit && (
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5 justify-center opacity-70 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => { setObjForm(obj); setEditingObjId(obj.id); }} className="p-1.5 rounded-lg text-[#0f4369] hover:bg-[#0f4369]/10 transition-colors" title="Editar"><Edit2 size={13} /></button>
                        <button onClick={() => deleteObjective(obj.id)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors" title="Eliminar"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              )
            ))}
            {editingObjId === 'new' && (
              <tr className="bg-[#fcf9f4]">
                <td className="p-2.5 text-center align-top">
                  <input type="number" min="1" max="3" value={objForm.prioridad} onChange={e => setObjForm({ ...objForm, prioridad: e.target.value })} className={`${cellInput} text-center font-semibold`} />
                </td>
                <td className="p-2.5 align-top">
                  <textarea value={objForm.descripcion} onChange={e => setObjForm({ ...objForm, descripcion: e.target.value })} className={`${cellInput} resize-none`} rows={2} placeholder="Descripción..." />
                </td>
                <td className="p-2.5 align-top">
                  <textarea value={objForm.usos_potenciales} onChange={e => setObjForm({ ...objForm, usos_potenciales: e.target.value })} className={`${cellInput} resize-none`} rows={2} placeholder="Usos potenciales..." />
                </td>
                <td className="p-2.5 align-top">
                  <div className="flex gap-1.5 justify-center">
                    <button onClick={saveObjective} className="p-1.5 bg-[#0f4369] text-white rounded-lg hover:bg-[#0b3350]"><Save size={13} /></button>
                    <button onClick={() => setEditingObjId(null)} className="p-1.5 bg-white border border-[#1c1c19]/15 rounded-lg hover:bg-[#f6f3ee]"><X size={13} /></button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderUsesTable = () => (
    <div className="border border-[#1c1c19]/12 rounded-xl bg-white shadow-sm overflow-hidden mb-8">
      <div className="bg-[#f6f3ee] border-b border-[#1c1c19]/10 px-5 py-3.5 flex justify-between items-center">
        <h4 className="text-sm font-semibold text-[#1c1c19]">Usos BIM</h4>
        {canEdit && (
          <button
            onClick={() => { setUseForm({ id: null, valor: 'ALTO', uso: '', descripcion: '' }); setEditingUseId('new'); }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0b3350] transition-colors shadow-sm"
            title="Añadir Uso BIM"
          >
            <Plus size={14} /> Añadir uso
          </button>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1c1c19]/10 bg-[#fcf9f4]">
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] text-center w-28">Valor</th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] w-1/4">Uso</th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f]">Descripción</th>
              {canEdit && <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] w-24 text-center">Acción</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1c1c19]/8">
            {bimUses.length === 0 ? (
              <tr><td colSpan={canEdit ? 4 : 3} className="p-6 text-center text-xs text-[#72777f]">No hay usos BIM registrados.</td></tr>
            ) : bimUses.map((u) => (
              editingUseId === u.id ? (
                <tr key={u.id} className="bg-[#fcf9f4]">
                  <td className="p-2.5 text-center align-top">
                    <select value={useForm.valor} onChange={e => setUseForm({ ...useForm, valor: e.target.value })} className={cellInput}>
                      <option value="ALTO">ALTO</option>
                      <option value="MEDIO">MEDIO</option>
                      <option value="BAJO">BAJO</option>
                    </select>
                  </td>
                  <td className="p-2.5 align-top">
                    <textarea value={useForm.uso} onChange={e => setUseForm({ ...useForm, uso: e.target.value })} className={`${cellInput} resize-none`} rows={3} />
                  </td>
                  <td className="p-2.5 align-top">
                    <textarea value={useForm.descripcion} onChange={e => setUseForm({ ...useForm, descripcion: e.target.value })} className={`${cellInput} resize-none`} rows={3} />
                  </td>
                  <td className="p-2.5 align-top">
                    <div className="flex gap-1.5 justify-center">
                      <button onClick={saveUse} className="p-1.5 bg-[#0f4369] text-white rounded-lg hover:bg-[#0b3350]"><Save size={13} /></button>
                      <button onClick={() => setEditingUseId(null)} className="p-1.5 bg-white border border-[#1c1c19]/15 rounded-lg hover:bg-[#f6f3ee]"><X size={13} /></button>
                    </div>
                  </td>
                </tr>
              ) : (
                <tr key={u.id} className="hover:bg-[#fcf9f4] transition-colors group">
                  <td className="px-4 py-3 text-center">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${valorBadgeClass(u.valor)}`}>
                      {u.valor}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-[#1c1c19] whitespace-pre-wrap">{u.uso}</td>
                  <td className="px-4 py-3 text-xs text-[#72777f] leading-relaxed whitespace-pre-wrap">{u.descripcion}</td>
                  {canEdit && (
                    <td className="px-4 py-3">
                      <div className="flex gap-1.5 justify-center opacity-70 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => { setUseForm(u); setEditingUseId(u.id); }} className="p-1.5 rounded-lg text-[#0f4369] hover:bg-[#0f4369]/10 transition-colors" title="Editar"><Edit2 size={13} /></button>
                        <button onClick={() => deleteUse(u.id)} className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition-colors" title="Eliminar"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  )}
                </tr>
              )
            ))}
            {editingUseId === 'new' && (
              <tr className="bg-[#fcf9f4]">
                <td className="p-2.5 text-center align-top">
                  <select value={useForm.valor} onChange={e => setUseForm({ ...useForm, valor: e.target.value })} className={cellInput}>
                    <option value="ALTO">ALTO</option>
                    <option value="MEDIO">MEDIO</option>
                    <option value="BAJO">BAJO</option>
                  </select>
                </td>
                <td className="p-2.5 align-top">
                  <textarea value={useForm.uso} onChange={e => setUseForm({ ...useForm, uso: e.target.value })} className={`${cellInput} resize-none`} rows={3} placeholder="Nombre del uso..." />
                </td>
                <td className="p-2.5 align-top">
                  <textarea value={useForm.descripcion} onChange={e => setUseForm({ ...useForm, descripcion: e.target.value })} className={`${cellInput} resize-none`} rows={3} placeholder="Descripción..." />
                </td>
                <td className="p-2.5 align-top">
                  <div className="flex gap-1.5 justify-center">
                    <button onClick={saveUse} className="p-1.5 bg-[#0f4369] text-white rounded-lg hover:bg-[#0b3350]"><Save size={13} /></button>
                    <button onClick={() => setEditingUseId(null)} className="p-1.5 bg-white border border-[#1c1c19]/15 rounded-lg hover:bg-[#f6f3ee]"><X size={13} /></button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderCards = () => (
    <div className="space-y-10">
      <div>
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
            <Target size={18} />
          </div>
          <h3 className="text-lg font-semibold text-[#1c1c19]">Objetivos del Proyecto</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {objectives.map((obj) => (
            <div key={obj.id} className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow relative">
              <div className="absolute top-4 right-4 w-7 h-7 rounded-full bg-[#f6f3ee] border border-[#1c1c19]/12 flex items-center justify-center text-xs font-bold text-[#0f4369]">
                {obj.prioridad}
              </div>
              <h4 className="text-sm font-semibold text-[#1c1c19] pr-9 leading-snug mb-3">{obj.descripcion}</h4>
              <div className="text-[11px] font-medium text-[#72777f] flex items-center gap-1 mb-1">
                <Layers size={12} className="text-[#0f4369]" /> Usos potenciales
              </div>
              <p className="text-xs text-[#1c1c19]/80 leading-relaxed">{obj.usos_potenciales}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-[#1c1c19]/10 pt-8">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
            <Layers size={18} />
          </div>
          <h3 className="text-lg font-semibold text-[#1c1c19]">Usos BIM Definidos</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {bimUses.map((u) => (
            <div key={u.id} className="bg-white border border-[#1c1c19]/12 rounded-xl flex flex-col shadow-sm hover:shadow-md transition-shadow overflow-hidden">
              <div className="px-4 py-3 border-b border-[#1c1c19]/10 bg-[#f6f3ee]/70 flex items-center justify-between">
                <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${valorBadgeClass(u.valor)}`}>
                  Valor: {u.valor}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col gap-2">
                <h4 className="text-sm font-semibold text-[#1c1c19] leading-snug">{u.uso}</h4>
                <p className="text-xs text-[#72777f] leading-relaxed">{u.descripcion}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Persistent Top Bar for View Toggle */}
      <div className="bg-white border border-[#1c1c19]/12 rounded-xl px-5 py-3.5 shadow-sm flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
            <Target size={16} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#1c1c19] leading-tight">Objetivos y Usos BIM</h3>
            <p className="text-xs text-[#72777f]">Alineación entre metas del proyecto y usos del modelo.</p>
          </div>
        </div>
        <div className="flex gap-1 bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg p-1">
          <button
            onClick={() => setViewMode('cards')}
            className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-medium transition-colors ${
              viewMode === 'cards' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'
            }`}
            title="Vista de Tarjetas"
          >
            <LayoutGrid size={14} /> Tarjetas
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-medium transition-colors ${
              viewMode === 'table' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'
            }`}
            title="Ver Tablas Editables"
          >
            <Table size={14} /> Tablas
          </button>
        </div>
      </div>

      {isFallbackActive && (
        <div className="px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl flex gap-2.5 items-start text-amber-900">
          <ShieldAlert size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-semibold block mb-0.5">Modo local (SQL pendiente)</span>
            Los cambios se guardan localmente en el navegador. Ejecuta{' '}
            <code className="bg-amber-100 px-1.5 py-0.5 rounded font-mono text-[11px]">supabase_project_objectives.sql</code>{' '}
            para persistir en la nube.
          </div>
        </div>
      )}

      {loading && objectives.length === 0 ? (
        <div className="flex items-center justify-center p-12 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm">
          <Loader2 className="animate-spin text-[#0f4369]" size={28} />
        </div>
      ) : viewMode === 'table' ? (
        <div>
          {renderObjTable()}
          {renderUsesTable()}
        </div>
      ) : (
        renderCards()
      )}
    </div>
  );
}
