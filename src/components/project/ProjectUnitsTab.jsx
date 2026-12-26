import React, { useState, useEffect } from 'react';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { Save, Edit2, Loader2, Info, LayoutGrid, TableProperties, X } from 'lucide-react';

const defaultUnits = {
  length_unit: 'Metros (m)',
  length_precision: 2,
  area_unit: 'Metros cuadrados (m2)',
  area_precision: 2,
  volume_unit: 'Metros cúbicos (m3)',
  volume_precision: 2,
  angle_unit: 'Grados (°)',
  angle_precision: 1,
  slope_unit: 'Porcentaje (%)',
  slope_precision: 1,
  mep_exceptions: true
};

export default function ProjectUnitsTab({ project }) {
  const { isAdmin, isBimManager } = useAuth();
  const canEdit = isAdmin || isBimManager;

  const [unitsInfo, setUnitsInfo] = useState(defaultUnits);
  const [originalUnits, setOriginalUnits] = useState(defaultUnits);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState('table');

  useEffect(() => {
    fetchUnits();
  }, [project?.id]);

  const fetchUnits = async () => {
    if (!project?.id) return;
    setLoading(true);
    const localKey = `project_units_${project.id}`;
    try {
      const { data, error } = await supabase
        .from('project_units')
        .select('*')
        .eq('project_id', project.id)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        const merged = { ...defaultUnits, ...data };
        setUnitsInfo(merged);
        setOriginalUnits(merged);
      } else {
        const local = localStorage.getItem(localKey);
        if (local) {
          const parsed = { ...defaultUnits, ...JSON.parse(local) };
          setUnitsInfo(parsed);
          setOriginalUnits(parsed);
        }
      }
    } catch (err) {
      console.warn("Using local fallback for units info:", err);
      const local = localStorage.getItem(localKey);
      if (local) {
        const parsed = { ...defaultUnits, ...JSON.parse(local) };
        setUnitsInfo(parsed);
        setOriginalUnits(parsed);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!project?.id) return;
    setLoading(true);
    const payload = {
      project_id: project.id,
      ...unitsInfo,
      updated_at: new Date().toISOString()
    };

    localStorage.setItem(`project_units_${project.id}`, JSON.stringify(payload));

    try {
      const { error } = await supabase
        .from('project_units')
        .upsert(payload, { onConflict: 'project_id' });

      if (error) throw error;
      setOriginalUnits(unitsInfo);
      setIsEditing(false);
    } catch (err) {
      console.error("Error saving units:", err);
      alert("Guardado temporalmente en la memoria del navegador (base de datos no configurada).");
      setOriginalUnits(unitsInfo);
      setIsEditing(false);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setUnitsInfo(originalUnits);
    setIsEditing(false);
  };

  const handleChange = (field, value) => {
    setUnitsInfo(prev => ({ ...prev, [field]: value }));
  };

  const parseUnit = (unitString) => {
    if (!unitString) return { name: '', symbol: '' };
    const match = unitString.match(/(.*?)\s*\((.*?)\)/);
    if (match) {
      return { name: match[1].trim(), symbol: match[2].trim() };
    }
    return { name: unitString, symbol: '' };
  };

  if (loading && !unitsInfo) {
    return (
      <div className="flex justify-center p-12 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm">
        <Loader2 className="animate-spin text-[#0f4369]" size={24} />
      </div>
    );
  }

  const dimensions = [
    { key: 'length', label: 'Longitud', unitKey: 'length_unit', precKey: 'length_precision' },
    { key: 'area', label: 'Área', unitKey: 'area_unit', precKey: 'area_precision' },
    { key: 'volume', label: 'Volumen', unitKey: 'volume_unit', precKey: 'volume_precision' },
    { key: 'angle', label: 'Ángulo', unitKey: 'angle_unit', precKey: 'angle_precision' },
    { key: 'slope', label: 'Pendiente', unitKey: 'slope_unit', precKey: 'slope_precision' },
  ];

  const inputClass =
    'w-full px-3 py-1.5 bg-white border border-[#1c1c19]/15 rounded-lg text-sm text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369] disabled:bg-transparent disabled:border-transparent disabled:px-0';

  return (
    <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#1c1c19]/10 pb-4 gap-4">
        <div>
          <h3 className="text-lg font-semibold text-[#1c1c19]">Unidades de Medida y Formatos</h3>
          <p className="text-xs text-[#72777f] mt-0.5">
            Configuración de precisiones y excepciones para el proyecto.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg p-1 gap-0.5">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'table' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
              title="Vista de Tabla"
            >
              <TableProperties size={16} />
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-md transition-colors ${viewMode === 'cards' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
              title="Vista de Tarjetas"
            >
              <LayoutGrid size={16} />
            </button>
          </div>

          {canEdit && (
            !isEditing ? (
              <button
                onClick={() => { setOriginalUnits(unitsInfo); setIsEditing(true); }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-medium hover:bg-[#f6f3ee] transition-colors"
              >
                <Edit2 size={13} /> Editar
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCancel}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-medium hover:bg-[#f6f3ee] transition-colors"
                >
                  <X size={13} /> Cancelar
                </button>
                <button
                  onClick={handleSave}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0f4369] text-white rounded-lg text-xs font-medium hover:bg-[#0b3350] shadow-sm transition-colors disabled:opacity-50"
                >
                  {loading ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />} Guardar
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {viewMode === 'table' ? (
        <div className="overflow-x-auto border border-[#1c1c19]/12 rounded-xl shadow-sm">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-[#f6f3ee] border-b border-[#1c1c19]/10">
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] w-1/4">Dimensión</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] w-1/3">Unidad</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] w-1/5 text-center">Símbolo</th>
                <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#72777f] text-center">Precisión</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1c1c19]/8">
              {dimensions.map((dim) => {
                const { name, symbol } = parseUnit(unitsInfo[dim.unitKey]);
                return (
                  <tr key={dim.key} className="bg-white hover:bg-[#fcf9f4] transition-colors">
                    <td className="px-4 py-3 text-sm font-semibold text-[#1c1c19]">{dim.label}</td>
                    <td className="px-4 py-2.5">
                      {isEditing ? (
                        <input
                          type="text"
                          value={unitsInfo[dim.unitKey]}
                          onChange={(e) => handleChange(dim.unitKey, e.target.value)}
                          className={inputClass}
                        />
                      ) : (
                        <span className="text-sm text-[#1c1c19]/85">{name || unitsInfo[dim.unitKey]}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      {!isEditing ? (
                        <span className="inline-block px-2.5 py-0.5 bg-[#f6f3ee] border border-[#1c1c19]/10 text-[#0f4369] text-xs font-mono font-semibold rounded-md">
                          {symbol || '—'}
                        </span>
                      ) : (
                        <span className="text-[11px] text-[#72777f] italic">Auto</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          max="5"
                          value={unitsInfo[dim.precKey]}
                          onChange={(e) => handleChange(dim.precKey, e.target.value === '' ? '' : e.target.value)}
                          className="w-20 px-2.5 py-1.5 mx-auto bg-white border border-[#1c1c19]/15 rounded-lg text-sm font-mono text-center focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369]"
                        />
                      ) : (
                        <span className="text-sm font-mono font-semibold text-[#1c1c19]">
                          {unitsInfo[dim.precKey] != null ? unitsInfo[dim.precKey] : '—'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dimensions.map((dim) => (
            <div key={dim.key} className="p-4 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-xl space-y-2.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#72777f] block">{dim.label}</label>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={unitsInfo[dim.unitKey]}
                  onChange={e => handleChange(dim.unitKey, e.target.value)}
                  disabled={!isEditing}
                  className={`${inputClass} flex-1 font-medium`}
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs text-[#72777f]">Prec:</span>
                  <input
                    type="number"
                    min="0" max="5"
                    value={unitsInfo[dim.precKey]}
                    onChange={e => handleChange(dim.precKey, e.target.value === '' ? '' : e.target.value)}
                    disabled={!isEditing}
                    className="w-16 px-2 py-1.5 bg-white border border-[#1c1c19]/15 rounded-lg text-sm font-mono font-semibold text-center disabled:bg-transparent disabled:border-transparent"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Excepciones MEP */}
      <div className="p-4 bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-xl flex items-center gap-3">
        <Info className="text-[#0f4369] shrink-0" size={16} />
        <label className="flex items-center gap-2.5 cursor-pointer w-fit">
          <input
            type="checkbox"
            checked={unitsInfo.mep_exceptions}
            onChange={e => handleChange('mep_exceptions', e.target.checked)}
            disabled={!isEditing}
            className="w-4 h-4 rounded accent-[#0f4369] cursor-pointer"
          />
          <span className="text-xs font-medium text-[#1c1c19]">Permitir excepciones puntuales MEP (sistema imperial comercial)</span>
        </label>
      </div>

      {/* Documentación normativa */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <div className="p-4 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-xl space-y-1.5">
          <h4 className="text-xs font-semibold text-[#0f4369]">Sistema de Unidades</h4>
          <p className="text-xs text-[#72777f] leading-relaxed">
            El proyecto se desarrolla en sistema MÉTRICO. Elementos comerciales como tuberías, ductos y perfiles metálicos pueden conservar su sección transversal en sistema imperial.
          </p>
        </div>
        <div className="p-4 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-xl space-y-1.5">
          <h4 className="text-xs font-semibold text-[#0f4369]">8.4 Documentación Planimétrica</h4>
          <p className="text-xs text-[#72777f] leading-relaxed">
            Toda planimetría se extrae directamente de los modelos BIM siguiendo la guía CPNAA y manteniendo impresión vectorial para visualización en ACC.
          </p>
        </div>
        <div className="p-4 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-xl space-y-1.5">
          <h4 className="text-xs font-semibold text-[#0f4369]">8.5 Extracción de Cantidades</h4>
          <p className="text-xs text-[#72777f] leading-relaxed">
            Deben generarse tablas de cantidades por disciplina verificables por presupuesto, codificadas mediante Keynote o parámetro acordado.
          </p>
        </div>
      </div>
    </div>
  );
}
