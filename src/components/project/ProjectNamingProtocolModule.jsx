import React, { useState, useEffect } from 'react';
import {
  FileText, Layers, Database, ChevronDown, Loader2, Info, BookOpen, Fingerprint, Copy, CheckCircle2, AlertTriangle, ShieldCheck
} from 'lucide-react';
import { projectService } from '../../services/projectService';
import { supabase } from '../../services/supabaseClient';
import { levelsService } from '../../services/levelsService';
import { spacesService } from '../../services/spacesService';

export default function ProjectNamingProtocolModule({ project }) {
  const [specialties, setSpecialties] = useState([]);
  const [matrixElements, setMatrixElements] = useState([]);
  const [pebInfo, setPebInfo] = useState(null);
  const [levels, setLevels] = useState([]);
  const [spacesData, setSpacesData] = useState([]);
  const [subProjects, setSubProjects] = useState([]);
  const [allMatrixElements, setAllMatrixElements] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // States for Archivo Central
  const [zona, setZona] = useState('ZZ');
  const [nivel, setNivel] = useState('ZZ');
  const [tipo, setTipo] = useState('M3');
  const [disciplinaSec, setDisciplinaSec] = useState('A');
  const [numero, setNumero] = useState('0001');
  const [copiedCentral, setCopiedCentral] = useState(false);

  // States for Familias
  const [descripcion, setDescripcion] = useState('NombreDescriptivo');
  const [variante, setVariante] = useState('50x50cm');
  const [copiedFamilia, setCopiedFamilia] = useState(false);

  // State for the dictionary list copy button
  const [copiedRow, setCopiedRow] = useState(null);

  const projectCode = pebInfo?.code || 'CCWE';
  const originCode = projectCode.length >= 3 ? projectCode.substring(0, 3).toUpperCase() : 'CLK';

  const copyToClipboard = (text, type) => {
    navigator.clipboard.writeText(text);
    if (type === 'central') {
      setCopiedCentral(true);
      setTimeout(() => setCopiedCentral(false), 2000);
    } else if (type === 'familia') {
      setCopiedFamilia(true);
      setTimeout(() => setCopiedFamilia(false), 2000);
    } else if (type.startsWith('row-')) {
      setCopiedRow(type);
      setTimeout(() => setCopiedRow(null), 2000);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!project?.id) return;
      setLoading(true);
      try {
        let specs = [];
        let matrixData = [];
        let pebResData = null;

        try {
          const [specsRes, matrixRes, pebRes, levelsRes, spacesRes, subProjectsRes] = await Promise.all([
            projectService.getSpecialties(project.id),
            projectService.getLodTdiMatrix(project.id),
            supabase.from('project_general_info').select('code').eq('project_id', project.id).maybeSingle(),
            levelsService.getLevels(project.id).catch(() => []),
            spacesService.getProjectSpaces(project.id).catch(() => []),
            projectService.getSpaces(project.id).catch(() => [])
          ]);
          specs = specsRes || [];
          matrixData = matrixRes || [];
          pebResData = pebRes.data;
          setLevels(levelsRes || []);
          setSpacesData(spacesRes || []);
          setSubProjects(subProjectsRes || []);
          if (levelsRes && levelsRes.length > 0) {
            setNivel(levelsRes[0].nombre);
          }
        } catch (e) {
          console.warn('DB fetch failed, falling back to local storage', e);
        }

        if (!pebResData) {
          const localPeb = localStorage.getItem(`peb_info_${project.id}`);
          if (localPeb) pebResData = JSON.parse(localPeb);
        }
        if (matrixData.length === 0) {
          const localMatrix = localStorage.getItem(`peb_lod_tdi_matrix_${project.id}`);
          if (localMatrix) {
            const parsedLocal = JSON.parse(localMatrix);
            matrixData = Object.entries(parsedLocal).map(([key, val]) => {
              const [disc, elem] = key.split('::');
              return {
                discipline: disc,
                element_name: elem,
                notes: JSON.stringify(val.parsed)
              };
            });
          }
        }

        if (pebResData) {
          setPebInfo(pebResData);
        }

        setSpecialties(specs);
        setAllMatrixElements(matrixData);

        const uniqueDisciplines = Array.from(new Set(matrixData.map(m => m.discipline).filter(Boolean)));

        if (specs && specs.length > 0) setSelectedSpecialty(specs[0].abbreviation || 'ARQ');
        if (uniqueDisciplines.length > 0) setSelectedCategory(uniqueDisciplines[0]);
      } catch (err) {
        console.error("Error fetching nomenclature data:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [project?.id]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#fcf9f4] h-full">
        <Loader2 size={32} className="animate-spin text-[#0f4369]" />
      </div>
    );
  }

  const activeSpecialty = specialties.find(s => s.abbreviation === selectedSpecialty) || { abbreviation: 'ARQ', name: 'Arquitectura' };

  const getCategoryAbbrev = (cat) => {
    if (!cat) return 'YYY';
    return cat.substring(0, 3).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  };
  const categoryAbbrev = getCategoryAbbrev(selectedCategory);

  const getSpecialtyAbbrevForDiscipline = (discipline) => {
    const exact = specialties.find(s =>
      s.name.toLowerCase() === discipline.toLowerCase() ||
      (s.abbreviation && s.abbreviation.toLowerCase() === discipline.toLowerCase())
    );
    if (exact) return exact.abbreviation;

    const mapping = {
      'espacial': ['arquitectura', 'arq'],
      'sitio': ['arquitectura', 'arq', 'topografía', 'top'],
      'cimentación': ['estructura', 'est'],
      'estructura': ['estructura', 'est'],
      'envolvente': ['arquitectura', 'arq'],
      'interiorismo': ['arquitectura', 'arq', 'interiores'],
      'plomería': ['hidrosanitario', 'hid', 'plomería', 'plo'],
      'eléctrica y comunicación': ['eléctrico', 'ele', 'eléctrica', 'comunicaciones', 'com'],
      'seguridad y control': ['seguridad', 'seg', 'red contra incendio', 'rci', 'eléctrico'],
      'hvac': ['hvac', 'aire acondicionado', 'mecánico', 'mec']
    };

    const aliases = mapping[discipline.toLowerCase()];
    if (aliases) {
      const aliasMatch = specialties.find(s =>
        aliases.includes(s.name.toLowerCase()) ||
        (s.abbreviation && aliases.includes(s.abbreviation.toLowerCase()))
      );
      if (aliasMatch) return aliasMatch.abbreviation;
    }

    return 'XXX';
  };

  // ISO 19650 / Forma Data Management sanitizer & validator
  const sanitizeToken = (val) =>
    String(val || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9_-]/g, '')
      .trim();

  const validateIsoCode = (code) => {
    const warnings = [];
    if (/\s/.test(code)) warnings.push('Contiene espacios (prohibido en ISO 19650).');
    if (/[^A-Za-z0-9_-]/.test(code)) warnings.push('Contiene tildes o caracteres especiales (usa solo A-Z, 0-9, - y _).');
    if (/(_rev|rev[-_ ]?\d|\b20\d{2}[-_]?\d{2})/i.test(code)) {
      warnings.push('No incluyas códigos de revisión ni fechas en el nombre: Autodesk Forma/Docs versiona automáticamente al mantener el nombre estable.');
    }
    return { valid: warnings.length === 0, warnings };
  };

  const centralCode = `${projectCode}-${activeSpecialty.abbreviation || 'XXX'}-${zona || 'ZZ'}-${nivel || 'ZZ'}-${tipo || 'M3'}-${disciplinaSec || 'A'}-${numero || '0001'}`;
  const familiaCode = `${originCode}_${activeSpecialty.abbreviation || 'XXX'}_${categoryAbbrev}_${descripcion || 'Desc'}_${variante || 'Var'}`;
  const centralValidation = validateIsoCode(centralCode);
  const familiaValidation = validateIsoCode(familiaCode);

  return (
    <div className="flex flex-col h-full bg-[#fcf9f4] overflow-y-auto p-5 md:p-8">
      <div className="max-w-5xl mx-auto w-full space-y-6">

        {/* Header */}
        <div className="flex items-center gap-4 bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm">
          <div className="w-12 h-12 bg-[#0f4369] text-white rounded-xl flex items-center justify-center shrink-0 shadow-sm">
            <BookOpen size={24} />
          </div>
          <div>
            <span className="text-[11px] font-semibold text-[#0f4369] uppercase tracking-wider block">
              Estándar BIM · {projectCode}
            </span>
            <h1 className="text-xl md:text-2xl font-bold text-[#1c1c19] tracking-tight leading-tight mt-0.5">
              Protocolo de Nomenclatura
            </h1>
            <p className="text-xs text-[#72777f] mt-1">
              Lineamientos técnicos obligatorios para la asignación de nombres generados dinámicamente.
            </p>
          </div>
        </div>

        {/* 1. Nomenclatura General de Archivos */}
        <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 border-b border-[#1c1c19]/12 pb-3.5">
            <FileText size={18} className="text-[#0f4369]" />
            <h2 className="text-base font-bold text-[#1c1c19] tracking-tight">
              1. Nomenclatura General de Archivos
            </h2>
          </div>

          <div className="p-4 border border-dashed border-[#1c1c19]/20 rounded-xl bg-[#fcf9f4]">
            <p className="text-xs font-semibold text-[#72777f] mb-3">Estructura Base (ISO 19650):</p>
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono font-semibold text-[#0f4369]">
              <span className="bg-[#0f4369]/10 px-2 py-1 rounded-md border border-[#0f4369]/20 text-[#0f4369]">[PROYECTO]</span> -
              <span className="bg-[#0f4369]/10 px-2 py-1 rounded-md border border-[#0f4369]/20 text-[#0f4369]">[ORIGINADOR/DISCIPLINA]</span> -
              <span className="bg-white px-2 py-1 rounded-md border border-[#1c1c19]/12 text-[#72777f]">[VOLUMEN/ZONA]</span> -
              <span className="bg-white px-2 py-1 rounded-md border border-[#1c1c19]/12 text-[#72777f]">[NIVEL]</span> -
              <span className="bg-white px-2 py-1 rounded-md border border-[#1c1c19]/12 text-[#72777f]">[TIPO]</span> -
              <span className="bg-white px-2 py-1 rounded-md border border-[#1c1c19]/12 text-[#72777f]">[DISCIPLINA_SECUNDARIA]</span> -
              <span className="bg-white px-2 py-1 rounded-md border border-[#1c1c19]/12 text-[#72777f]">[NÚMERO]</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#72777f] block">
                  Selecciona Disciplina (Originador)
                </label>
                <div className="relative">
                  <select
                    value={selectedSpecialty}
                    onChange={e => setSelectedSpecialty(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#1c1c19]/15 rounded-lg text-sm font-medium bg-[#fcf9f4] text-[#1c1c19] focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 outline-none appearance-none cursor-pointer pr-9"
                  >
                    {specialties.length === 0 && <option value="">Sin especialidades registradas</option>}
                    {specialties.map(s => (
                      <option key={s.id} value={s.abbreviation}>{s.name} ({s.abbreviation || 'N/A'})</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#72777f] pointer-events-none" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#72777f] block">Zona / Espacio</label>
                  {(spacesData && spacesData.filter(s => s.tipo !== 'COMPONENTE').length > 0) || (subProjects && subProjects.length > 0) ? (
                    <div className="relative">
                      <select
                        value={zona}
                        onChange={e => {
                          const newZona = e.target.value;
                          setZona(newZona.toUpperCase());

                          if (spacesData) {
                            const selectedSpace = spacesData.find(s => s.nombre === newZona);
                            if (selectedSpace && selectedSpace.level_id) {
                              const matchedLevel = levels.find(l => l.id === selectedSpace.level_id);
                              if (matchedLevel) {
                                setNivel(matchedLevel.nombre.toUpperCase());
                              }
                            }
                          }
                        }}
                        className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] text-xs font-semibold focus:bg-white focus:border-[#0f4369] outline-none appearance-none pr-8"
                      >
                        <option value="ZZ">ZZ (General)</option>
                        {subProjects && subProjects.length > 0 && (
                          <optgroup label="Sub Unidades">
                            {subProjects.map(sp => (
                              <option key={`sp-${sp.id}`} value={sp.name}>{sp.name}</option>
                            ))}
                          </optgroup>
                        )}
                        {spacesData && spacesData.filter(s => s.tipo !== 'COMPONENTE').length > 0 && (
                          <optgroup label="Espacios">
                            {spacesData.filter(s => s.tipo !== 'COMPONENTE').map(s => (
                              <option key={`s-${s.id}`} value={s.nombre}>{s.nombre}</option>
                            ))}
                          </optgroup>
                        )}
                      </select>
                      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none text-[#72777f]" />
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={zona}
                      onChange={e => setZona(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] text-xs font-semibold uppercase focus:bg-white focus:border-[#0f4369] outline-none"
                      placeholder="ZZ"
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#72777f] block">Nivel</label>
                  {levels && levels.length > 0 ? (
                    <div className="relative">
                      <select
                        value={nivel}
                        onChange={e => setNivel(e.target.value.toUpperCase())}
                        className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] text-xs font-semibold focus:bg-white focus:border-[#0f4369] outline-none appearance-none pr-8"
                      >
                        <option value="ZZ">ZZ (Múltiples / General)</option>
                        {levels.filter(l => !l.parent_id).map(l => (
                          <option key={l.id} value={l.nombre}>{l.nombre}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none text-[#72777f]" />
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={nivel}
                      onChange={e => setNivel(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] text-xs font-semibold uppercase focus:bg-white focus:border-[#0f4369] outline-none"
                      placeholder="ZZ"
                    />
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#72777f] block">Tipo</label>
                  <input
                    type="text"
                    value={tipo}
                    onChange={e => setTipo(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] text-xs font-semibold uppercase focus:bg-white focus:border-[#0f4369] outline-none"
                    placeholder="M3"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#72777f] block">Disciplina Sec. (Rol)</label>
                  <input
                    type="text"
                    value={disciplinaSec}
                    onChange={e => setDisciplinaSec(sanitizeToken(e.target.value).toUpperCase())}
                    className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] text-xs font-semibold uppercase focus:bg-white focus:border-[#0f4369] outline-none"
                    placeholder="A"
                    maxLength={4}
                  />
                </div>

                <div className="space-y-1.5 col-span-2">
                  <label className="text-xs font-semibold text-[#72777f] block">Número Consecutivo</label>
                  <input
                    type="text"
                    value={numero}
                    onChange={e => setNumero(sanitizeToken(e.target.value).toUpperCase())}
                    className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] text-xs font-semibold uppercase focus:bg-white focus:border-[#0f4369] outline-none"
                    placeholder="0001"
                  />
                </div>
              </div>
            </div>

            <div className="bg-[#f6f3ee] p-5 border border-[#1c1c19]/12 rounded-xl flex flex-col justify-center">
              <div className="flex items-center justify-between mb-2.5 gap-2">
                <p className="text-xs font-semibold text-[#72777f]">
                  Generador de Código (Archivo Central):
                </p>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${centralValidation.valid ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                  {centralValidation.valid ? <><ShieldCheck size={12} /> ISO 19650 OK</> : <><AlertTriangle size={12} /> Revisar</>}
                </span>
              </div>
              <div className="bg-white border border-[#1c1c19]/12 rounded-lg p-4 text-sm md:text-base font-mono font-bold text-center overflow-x-auto whitespace-nowrap text-[#0f4369] shadow-sm">
                {centralCode}
              </div>
              {!centralValidation.valid && (
                <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 space-y-1">
                  {centralValidation.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <AlertTriangle size={12} className="shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setZona(sanitizeToken(zona) || 'ZZ');
                      setNivel(sanitizeToken(nivel) || 'ZZ');
                      setTipo(sanitizeToken(tipo) || 'M3');
                      setNumero(sanitizeToken(numero) || '0001');
                    }}
                    className="mt-1 text-[#0f4369] font-semibold hover:underline"
                  >
                    Limpiar caracteres no válidos automáticamente
                  </button>
                </div>
              )}
              <button
                onClick={() => copyToClipboard(centralCode, 'central')}
                className={`mt-4 w-full py-2.5 rounded-lg flex items-center justify-center gap-2 text-xs font-semibold transition-all shadow-sm ${
                  copiedCentral
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#0f4369] text-white hover:bg-[#0c3654]'
                }`}
              >
                {copiedCentral ? <><CheckCircle2 size={15} /> Copiado</> : <><Copy size={15} /> Copiar Código</>}
              </button>
            </div>
          </div>
        </div>

        {/* 2. Nomenclatura de Familias y Componentes */}
        <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 border-b border-[#1c1c19]/12 pb-3.5">
            <Layers size={18} className="text-[#0f4369]" />
            <h2 className="text-base font-bold text-[#1c1c19] tracking-tight">
              2. Nomenclatura de Familias y Componentes BIM
            </h2>
          </div>

          <div className="p-4 border border-dashed border-[#1c1c19]/20 rounded-xl bg-[#fcf9f4]">
            <p className="text-xs font-semibold text-[#72777f] mb-3">Estructura Paramétrica:</p>
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono font-semibold text-[#0f4369]">
              <span className="bg-[#0f4369]/10 px-2 py-1 rounded-md border border-[#0f4369]/20 text-[#0f4369]">[ORIGEN]</span> _
              <span className="bg-[#0f4369]/10 px-2 py-1 rounded-md border border-[#0f4369]/20 text-[#0f4369]">[DISCIPLINA]</span> _
              <span className="bg-[#0f4369]/10 px-2 py-1 rounded-md border border-[#0f4369]/20 text-[#0f4369]">[CATEGORÍA]</span> _
              <span className="bg-white px-2 py-1 rounded-md border border-[#1c1c19]/12 text-[#72777f]">[DESCRIPCIÓN]</span> _
              <span className="bg-white px-2 py-1 rounded-md border border-[#1c1c19]/12 text-[#72777f]">[VARIANTE TÉCNICA]</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#72777f] block">Disciplina</label>
                  <div className="px-3 py-2 border border-[#1c1c19]/12 rounded-lg bg-[#f6f3ee] text-xs font-semibold text-[#72777f] cursor-not-allowed h-[38px] flex items-center overflow-hidden whitespace-nowrap">
                    {activeSpecialty.abbreviation || 'N/A'}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#72777f] block">Categoría (Matriz LOD)</label>
                  <div className="relative">
                    <select
                      value={selectedCategory}
                      onChange={e => setSelectedCategory(e.target.value)}
                      className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs font-semibold bg-[#fcf9f4] focus:bg-white focus:border-[#0f4369] outline-none appearance-none cursor-pointer h-[38px] pr-8"
                    >
                      {Array.from(new Set(allMatrixElements.map(m => m.discipline).filter(Boolean))).map((disc, i) => (
                        <option key={i} value={disc}>{disc}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#72777f] pointer-events-none" />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#72777f] block">Descripción / Componente</label>
                {allMatrixElements && allMatrixElements.filter(m => m.discipline === selectedCategory).length > 0 ? (
                  <div className="relative">
                    <select
                      value={descripcion}
                      onChange={e => setDescripcion(e.target.value)}
                      className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg text-xs font-semibold bg-[#fcf9f4] focus:bg-white focus:border-[#0f4369] outline-none appearance-none pr-8"
                    >
                      <option value="NombreDescriptivo">Nombre descriptivo (Libre)</option>
                      {allMatrixElements.filter(m => m.discipline === selectedCategory).map((m, idx) => (
                        <option key={`m-${idx}`} value={m.element_name}>{m.element_name}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none text-[#72777f]" />
                  </div>
                ) : (
                  <input
                    type="text"
                    value={descripcion}
                    onChange={e => setDescripcion(e.target.value)}
                    className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] text-xs font-semibold focus:bg-white focus:border-[#0f4369] outline-none"
                    placeholder="NombreDescriptivo"
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#72777f] block">Variante Técnica</label>
                <input
                  type="text"
                  value={variante}
                  onChange={e => setVariante(e.target.value)}
                  className="w-full px-3 py-2 border border-[#1c1c19]/15 rounded-lg bg-[#fcf9f4] text-xs font-semibold focus:bg-white focus:border-[#0f4369] outline-none"
                  placeholder="50x50cm"
                />
              </div>
            </div>

            <div className="bg-[#f6f3ee] p-5 border border-[#1c1c19]/12 rounded-xl flex flex-col justify-center">
              <div className="flex items-center justify-between mb-2.5 gap-2">
                <p className="text-xs font-semibold text-[#72777f]">
                  Generador de Código (Familia .RFA):
                </p>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${familiaValidation.valid ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                  {familiaValidation.valid ? <><ShieldCheck size={12} /> ISO 19650 OK</> : <><AlertTriangle size={12} /> Revisar</>}
                </span>
              </div>
              <div className="bg-white border border-[#1c1c19]/12 rounded-lg p-4 text-sm md:text-base font-mono font-bold text-center overflow-x-auto whitespace-nowrap text-[#0f4369] shadow-sm">
                {familiaCode}
              </div>
              {!familiaValidation.valid && (
                <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 space-y-1">
                  {familiaValidation.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <AlertTriangle size={12} className="shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setDescripcion(sanitizeToken(descripcion) || 'Desc');
                      setVariante(sanitizeToken(variante) || 'Var');
                    }}
                    className="mt-1 text-[#0f4369] font-semibold hover:underline"
                  >
                    Limpiar caracteres no válidos automáticamente
                  </button>
                </div>
              )}

              <button
                onClick={() => copyToClipboard(familiaCode, 'familia')}
                className={`mt-4 w-full py-2.5 rounded-lg flex items-center justify-center gap-2 text-xs font-semibold transition-all shadow-sm ${
                  copiedFamilia
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#0f4369] text-white hover:bg-[#0c3654]'
                }`}
              >
                {copiedFamilia ? <><CheckCircle2 size={15} /> Copiado</> : <><Copy size={15} /> Copiar Código</>}
              </button>

              <div className="mt-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-[#72777f]">
                  <Fingerprint size={13} className="text-[#0f4369]" />
                  <span>Origen:</span>
                  <span className="font-mono font-semibold text-[#1c1c19] bg-white px-1.5 py-0.5 rounded border border-[#1c1c19]/12">{originCode}</span>
                  <span>(Auto-generado)</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#72777f]">
                  <Database size={13} className="text-[#0f4369]" />
                  <span>Categoría:</span>
                  <span className="font-mono font-semibold text-[#1c1c19] bg-white px-1.5 py-0.5 rounded border border-[#1c1c19]/12">{categoryAbbrev}</span>
                  <span className="truncate">({selectedCategory || 'N/A'})</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Diccionario de Nomenclatura */}
        <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#1c1c19]/12 pb-3.5">
            <Database size={18} className="text-[#0f4369]" />
            <h2 className="text-base font-bold text-[#1c1c19] tracking-tight">
              3. Diccionario de Nomenclatura (Matriz LOD)
            </h2>
          </div>
          <p className="text-xs text-[#72777f]">
            Lista autogenerada de todos los elementos registrados en la Matriz LOD. Utiliza la Disciplina, Descripción y Variante Técnica ingresadas en la sección anterior.
          </p>

          <div className="overflow-x-auto border border-[#1c1c19]/12 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f6f3ee] border-b border-[#1c1c19]/12 text-[11px] font-semibold uppercase tracking-wider text-[#72777f]">
                  <th className="px-4 py-3">Disciplina</th>
                  <th className="px-4 py-3">Elemento</th>
                  <th className="px-4 py-3">Abrev.</th>
                  <th className="px-4 py-3">Código Generado (.RFA)</th>
                  <th className="px-4 py-3 w-[72px] text-center">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1c1c19]/10">
                {allMatrixElements.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-xs text-[#72777f] bg-[#fcf9f4]">
                      No hay elementos en la matriz LOD.
                    </td>
                  </tr>
                )}
                {allMatrixElements.map((m, idx) => {
                  const specAbbrev = getSpecialtyAbbrevForDiscipline(m.discipline);
                  const mCategoryAbbrev = getCategoryAbbrev(m.discipline);
                  const mCode = `${originCode}_${specAbbrev}_${mCategoryAbbrev}_${m.element_name}_${variante || 'Var'}`;
                  return (
                    <tr key={idx} className="hover:bg-[#fcf9f4] transition-colors">
                      <td className="px-4 py-3 text-xs font-medium text-[#72777f]">{m.discipline}</td>
                      <td className="px-4 py-3 text-xs font-bold text-[#0f4369]">{m.element_name}</td>
                      <td className="px-4 py-3 text-xs font-mono font-semibold text-[#1c1c19] bg-[#fcf9f4]">{mCategoryAbbrev}</td>
                      <td className="px-4 py-3 text-xs font-mono font-semibold text-[#1c1c19] whitespace-nowrap">{mCode}</td>
                      <td className="px-3 py-2 text-center align-middle">
                        <button
                          onClick={() => copyToClipboard(mCode, `row-${idx}`)}
                          className={`p-2 rounded-lg transition-colors ${
                            copiedRow === `row-${idx}`
                              ? 'bg-emerald-50 text-emerald-600'
                              : 'bg-[#f6f3ee] text-[#1c1c19] hover:bg-[#0f4369] hover:text-white'
                          }`}
                          title="Copiar Código"
                        >
                          {copiedRow === `row-${idx}` ? <CheckCircle2 size={15} /> : <Copy size={15} />}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-[#0f4369]/5 border border-[#0f4369]/20 rounded-xl p-4 flex gap-3 items-start">
          <Info size={18} className="text-[#0f4369] shrink-0 mt-0.5" />
          <p className="text-xs text-[#0f4369] leading-relaxed">
            Este protocolo es dinámico. Si modificas el Código del Proyecto en "Información General", los diminutivos en "Catálogo de Especialidades", o los códigos en la "Matriz LOD y TDI", los ejemplos mostrados aquí se actualizarán automáticamente.
          </p>
        </div>

      </div>
    </div>
  );
}
