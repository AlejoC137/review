import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Ruler,
  Plus,
  Search,
  RefreshCw,
  Lock,
  ShieldCheck,
  Edit2,
  Trash2,
  Copy,
  Share2,
  Library,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  X,
  Save,
  Loader2,
  Tag,
  Globe,
  PauseCircle,
  PlayCircle,
  Code2,
  Activity
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMediaServer } from '../../context/MediaServerContext';
import { lifecycleService } from '../../services/lifecycleService';
import {
  modelingRulesService,
  RULE_TYPE_META,
  SEVERITY_META,
  LOCAL_PRESETS_FALLBACK,
  formatRuleSpecSummary
} from '../../services/modelingRulesService';

const DISCIPLINES = [
  'Arquitectura',
  'Interiorismo',
  'Envolvente',
  'Estructura',
  'Cimentación',
  'Espacial',
  'Sitio',
  'Plomería',
  'Eléctrica y Comunicación',
  'Seguridad y Control',
  'HVAC',
  'General'
];

const REVIT_CATEGORIES = [
  'OST_Walls',
  'OST_Floors',
  'OST_StructuralFraming',
  'OST_StructuralColumns',
  'OST_Doors',
  'OST_Windows',
  'OST_Ceilings',
  'OST_Roofs',
  'OST_Stairs',
  'OST_Ramps',
  'OST_Furniture',
  'OST_Casework',
  'OST_GenericModel',
  'OST_PipeCurves',
  'OST_DuctCurves',
  'OST_LightingFixtures',
  'OST_Rooms'
];

const LOD_LEVELS = [100, 200, 300, 350, 400];

const EMPTY_FORM = {
  id: null,
  code: '',
  name: '',
  description: '',
  discipline: 'Arquitectura',
  lod_element_id: '',
  lod_element_name: 'Muros',
  min_lod: 300,
  rule_type: 'geometry_constraint',
  severity: 'P1_WARNING',
  autofix_supported: true,
  enabled: true,
  is_shareable: false,
  scope: {
    categories: ['OST_Walls'],
    family_patterns: [],
    type_patterns: [],
    when_params: {}
  },
  spec: {
    kind: 'wall_vertical_constraint',
    base_mode: 'structural_level',
    base_offset_mm: 0,
    top_mode: 'unconnected_to_soffit',
    soffit_target_categories: ['OST_Floors', 'OST_StructuralFraming'],
    top_offset_mm: -200,
    allow_top_attach: false,
    soffit_clearance_mm: 0,
    tolerance_mm: 5
  }
};

function parseCsvList(str) {
  return String(str || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function ModelingRulesModule({ project }) {
  const projectId = project?.id || '';
  const projectName = project?.name || 'Proyecto activo';
  const { user, isAdmin } = useAuth();
  const { online: mediaOnline, source: mediaSource } = useMediaServer();

  const [rules, setRules] = useState([]);
  const [presets, setPresets] = useState(LOCAL_PRESETS_FALLBACK);
  const [audits, setAudits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [disciplineFilter, setDisciplineFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [ownershipFilter, setOwnershipFilter] = useState('all');

  // Editor modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);
  const [rawSpecText, setRawSpecText] = useState('');
  const [familyPatternsText, setFamilyPatternsText] = useState('');
  const [typePatternsText, setTypePatternsText] = useState('');

  // Lend modal (Admin)
  const [lendModalRule, setLendModalRule] = useState(null);
  const [allProjects, setAllProjects] = useState([]);
  const [selectedTargetProjectId, setSelectedTargetProjectId] = useState('');
  const [lending, setLending] = useState(false);

  // Admin Catalog drawer
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogRules, setCatalogRules] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [busyRuleId, setBusyRuleId] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3800);
  }, []);

  const loadRules = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    setError('');
    try {
      const [rulesRes, presetsRes, auditsRes] = await Promise.all([
        modelingRulesService.listRules(projectId, { include_borrowed: true }),
        modelingRulesService.getPresets(),
        modelingRulesService.getAudits(projectId).catch(() => ({ audits: [] }))
      ]);
      setRules(Array.isArray(rulesRes?.rules) ? rulesRes.rules : []);
      if (Array.isArray(presetsRes) && presetsRes.length > 0) {
        setPresets(presetsRes);
      }
      setAudits(Array.isArray(auditsRes?.audits) ? auditsRes.audits : []);
    } catch (err) {
      setError(err.message || 'No se pudo conectar con Local Server.');
      setRules([]);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadRules();
  }, [loadRules]);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const res = await modelingRulesService.getCatalog({ exclude_project_id: projectId });
      setCatalogRules(Array.isArray(res?.rules) ? res.rules : []);
    } catch (err) {
      showToast(err.message || 'Error al cargar catálogo de reglas', 'error');
      setCatalogRules([]);
    } finally {
      setCatalogLoading(false);
    }
  }, [projectId, showToast]);

  const openCatalog = () => {
    setCatalogOpen(true);
    loadCatalog();
  };

  const openLendModal = async (rule) => {
    setLendModalRule(rule);
    setSelectedTargetProjectId('');
    try {
      const projects = await lifecycleService.getProjects(user, isAdmin);
      setAllProjects((projects || []).filter((p) => p.id !== projectId));
    } catch {
      setAllProjects([]);
    }
  };

  const openCreateEditor = (preset = null) => {
    const base = preset
      ? {
          ...EMPTY_FORM,
          ...preset,
          id: null,
          scope: { ...EMPTY_FORM.scope, ...(preset.scope || {}) },
          spec: { ...(preset.spec || {}) }
        }
      : { ...EMPTY_FORM, id: null };
    setForm(base);
    setFamilyPatternsText((base.scope?.family_patterns || []).join(', '));
    setTypePatternsText((base.scope?.type_patterns || []).join(', '));
    setRawSpecText(JSON.stringify(base.spec || {}, null, 2));
    setShowRawJson(false);
    setEditorOpen(true);
  };

  const openEditEditor = (rule) => {
    if (rule.access_mode === 'borrowed' || rule.can_edit === false) {
      showToast('Esta regla es prestada (solo lectura). Clónala para editarla en este BEP.', 'error');
      return;
    }
    const next = {
      id: rule.id,
      code: rule.code || '',
      name: rule.name || '',
      description: rule.description || '',
      discipline: rule.discipline || 'Arquitectura',
      lod_element_id: rule.lod_element_id || '',
      lod_element_name: rule.lod_element_name || '',
      min_lod: rule.min_lod || 300,
      rule_type: rule.rule_type || 'geometry_constraint',
      severity: rule.severity || 'P1_WARNING',
      autofix_supported: Boolean(rule.autofix_supported),
      enabled: rule.enabled !== false,
      is_shareable: Boolean(rule.is_shareable),
      scope: {
        categories: rule.scope?.categories || [],
        family_patterns: rule.scope?.family_patterns || [],
        type_patterns: rule.scope?.type_patterns || [],
        when_params: rule.scope?.when_params || {}
      },
      spec: { ...(rule.spec || {}) }
    };
    setForm(next);
    setFamilyPatternsText((next.scope.family_patterns || []).join(', '));
    setTypePatternsText((next.scope.type_patterns || []).join(', '));
    setRawSpecText(JSON.stringify(next.spec || {}, null, 2));
    setShowRawJson(false);
    setEditorOpen(true);
  };

  const applyPresetToForm = (preset) => {
    const next = {
      ...form,
      code: form.id ? form.code : (preset.code || form.code),
      name: preset.name || form.name,
      description: preset.description || form.description,
      discipline: preset.discipline || form.discipline,
      lod_element_name: preset.lod_element_name || form.lod_element_name,
      min_lod: preset.min_lod || form.min_lod,
      rule_type: preset.rule_type || form.rule_type,
      severity: preset.severity || form.severity,
      autofix_supported: Boolean(preset.autofix_supported),
      scope: { ...EMPTY_FORM.scope, ...(preset.scope || {}) },
      spec: { ...(preset.spec || {}) }
    };
    setForm(next);
    setFamilyPatternsText((next.scope.family_patterns || []).join(', '));
    setTypePatternsText((next.scope.type_patterns || []).join(', '));
    setRawSpecText(JSON.stringify(next.spec, null, 2));
  };

  const updateSpec = (patch) => {
    setForm((prev) => {
      const nextSpec = { ...(prev.spec || {}), ...patch };
      setRawSpecText(JSON.stringify(nextSpec, null, 2));
      return { ...prev, spec: nextSpec };
    });
  };

  const toggleCategory = (cat) => {
    setForm((prev) => {
      const current = prev.scope?.categories || [];
      const exists = current.includes(cat);
      const nextCats = exists ? current.filter((c) => c !== cat) : [...current, cat];
      return { ...prev, scope: { ...prev.scope, categories: nextCats } };
    });
  };

  const handleSaveRule = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      showToast('El código y el nombre son obligatorios.', 'error');
      return;
    }

    let finalSpec = form.spec;
    if (showRawJson) {
      try {
        finalSpec = JSON.parse(rawSpecText);
      } catch (err) {
        showToast(`JSON de spec inválido: ${err.message}`, 'error');
        return;
      }
    }

    const payload = {
      project_id: projectId,
      owner_project_id: projectId,
      owner_project_name: projectName,
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description.trim(),
      discipline: form.discipline,
      lod_element_id: form.lod_element_id || null,
      lod_element_name: form.lod_element_name.trim(),
      min_lod: Number(form.min_lod) || 300,
      rule_type: form.rule_type,
      severity: form.severity,
      autofix_supported: Boolean(form.autofix_supported),
      enabled: Boolean(form.enabled),
      is_shareable: isAdmin ? Boolean(form.is_shareable) : false,
      scope: {
        ...form.scope,
        family_patterns: parseCsvList(familyPatternsText),
        type_patterns: parseCsvList(typePatternsText)
      },
      spec: finalSpec,
      updated_by: user?.mail || user?.name || 'review-web'
    };

    setSaving(true);
    try {
      if (form.id) {
        await modelingRulesService.updateRule(form.id, payload);
        showToast(`Regla ${payload.code} actualizada.`);
      } else {
        await modelingRulesService.createRule(payload);
        showToast(`Regla ${payload.code} creada en este BEP.`);
      }
      setEditorOpen(false);
      await loadRules();
    } catch (err) {
      showToast(err.message || 'Error al guardar la regla.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRule = async (rule) => {
    if (rule.access_mode === 'borrowed' || rule.can_edit === false) return;
    if (!window.confirm(`¿Eliminar la regla "${rule.code} — ${rule.name}" de este BEP?`)) return;
    setBusyRuleId(rule.id);
    try {
      await modelingRulesService.deleteRule(rule.id, projectId);
      showToast(`Regla ${rule.code} eliminada.`);
      await loadRules();
    } catch (err) {
      showToast(err.message || 'No se pudo eliminar la regla.', 'error');
    } finally {
      setBusyRuleId(null);
    }
  };

  const handleToggleShareable = async (rule) => {
    if (!isAdmin || rule.access_mode === 'borrowed') return;
    setBusyRuleId(rule.id);
    try {
      await modelingRulesService.updateRule(rule.id, {
        project_id: projectId,
        is_shareable: !rule.is_shareable,
        updated_by: user?.mail || 'admin'
      });
      showToast(
        !rule.is_shareable
          ? `Regla ${rule.code} marcada como compartible en el catálogo.`
          : `Regla ${rule.code} marcada como privada de este BEP.`
      );
      await loadRules();
    } catch (err) {
      showToast(err.message || 'Error actualizando visibilidad.', 'error');
    } finally {
      setBusyRuleId(null);
    }
  };

  const handleToggleEnabled = async (rule) => {
    setBusyRuleId(rule.id);
    try {
      if (rule.access_mode === 'borrowed') {
        await modelingRulesService.toggleLoan(rule.id, projectId, !(rule.loan_enabled !== false));
        showToast(
          rule.loan_enabled !== false
            ? `Préstamo de ${rule.code} pausado en este proyecto.`
            : `Préstamo de ${rule.code} reactivado.`
        );
      } else {
        await modelingRulesService.updateRule(rule.id, {
          project_id: projectId,
          enabled: !rule.enabled,
          updated_by: user?.mail || 'review-web'
        });
        showToast(rule.enabled ? `Regla ${rule.code} desactivada.` : `Regla ${rule.code} activada.`);
      }
      await loadRules();
    } catch (err) {
      showToast(err.message || 'Error cambiando estado de la regla.', 'error');
    } finally {
      setBusyRuleId(null);
    }
  };

  const handleCloneRule = async (rule) => {
    setBusyRuleId(rule.id);
    try {
      await modelingRulesService.cloneRule(rule.id, {
        target_project_id: projectId,
        target_project_name: projectName,
        replace_loan: true,
        updated_by: user?.mail || user?.name || 'review-web'
      });
      showToast(`Regla ${rule.code} clonada como copia editable en este BEP.`);
      await loadRules();
      if (catalogOpen) await loadCatalog();
    } catch (err) {
      showToast(err.message || 'Error al clonar la regla.', 'error');
    } finally {
      setBusyRuleId(null);
    }
  };

  const handleBorrowFromCatalog = async (rule) => {
    if (!isAdmin) return;
    setBusyRuleId(rule.id);
    try {
      await modelingRulesService.lendRule(rule.id, {
        target_project_id: projectId,
        granted_by: user?.mail || 'admin'
      });
      showToast(`Regla ${rule.code} prestada a este BEP (solo lectura).`);
      await loadRules();
    } catch (err) {
      showToast(err.message || 'Error al prestar la regla.', 'error');
    } finally {
      setBusyRuleId(null);
    }
  };

  const handleConfirmLend = async () => {
    if (!lendModalRule || !selectedTargetProjectId) return;
    setLending(true);
    try {
      await modelingRulesService.lendRule(lendModalRule.id, {
        target_project_id: selectedTargetProjectId,
        granted_by: user?.mail || 'admin'
      });
      const targetProj = allProjects.find((p) => p.id === selectedTargetProjectId);
      showToast(`Regla ${lendModalRule.code} prestada a "${targetProj?.name || selectedTargetProjectId}".`);
      setLendModalRule(null);
    } catch (err) {
      showToast(err.message || 'Error al prestar la regla.', 'error');
    } finally {
      setLending(false);
    }
  };

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rules.filter((r) => {
      if (disciplineFilter !== 'all' && r.discipline !== disciplineFilter) return false;
      if (typeFilter !== 'all' && r.rule_type !== typeFilter) return false;
      const isBorrowed = r.access_mode === 'borrowed' || r.can_edit === false;
      if (ownershipFilter === 'owned' && isBorrowed) return false;
      if (ownershipFilter === 'borrowed' && !isBorrowed) return false;
      if (!q) return true;
      return (
        (r.code || '').toLowerCase().includes(q) ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q) ||
        (r.lod_element_name || '').toLowerCase().includes(q) ||
        (r.discipline || '').toLowerCase().includes(q)
      );
    });
  }, [rules, search, disciplineFilter, typeFilter, ownershipFilter]);

  const stats = useMemo(() => {
    const owned = rules.filter((r) => r.access_mode !== 'borrowed' && r.can_edit !== false).length;
    const borrowed = rules.length - owned;
    const autofix = rules.filter((r) => r.autofix_supported).length;
    return { total: rules.length, owned, borrowed, autofix };
  }, [rules]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return catalogRules;
    return catalogRules.filter(
      (r) =>
        (r.code || '').toLowerCase().includes(q) ||
        (r.name || '').toLowerCase().includes(q) ||
        (r.discipline || '').toLowerCase().includes(q) ||
        (r.owner_project_name || '').toLowerCase().includes(q)
    );
  }, [catalogRules, catalogSearch]);

  const latestAudit = audits[0] || null;

  return (
    <div className="p-4 md:p-6 space-y-5 max-w-7xl mx-auto">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[300] px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-300 text-red-800'
              : 'bg-[#1c1c19] border-[#0f4369] text-white'
          }`}
        >
          {toast.type === 'error' ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} className="text-emerald-400" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header & Controls */}
      <div className="bg-white border border-[#1c1c19]/12 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-9 h-9 rounded-xl bg-[#0f4369] text-white flex items-center justify-center shadow-sm">
                <Ruler size={18} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#1c1c19] tracking-tight">
                  Reglas de Modelado (ModelingRules)
                </h2>
                <p className="text-xs text-[#72777f]">
                  Fuente única de verdad sincronizada con Protocolos, Matriz LOD/TDI y Revit PlugIn
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  mediaOnline
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${mediaOnline ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                Local Server: {mediaOnline ? (mediaSource === 'tunnel' ? 'Túnel' : 'Local') : 'Verificando'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadRules}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/12 text-xs font-medium text-[#1c1c19] hover:bg-[#e5e2dd] transition-colors"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              Recargar
            </button>
            <button
              type="button"
              onClick={openCatalog}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-[#0f4369]/30 text-xs font-semibold text-[#0f4369] hover:bg-[#0f4369]/5 transition-colors"
            >
              <Library size={14} />
              Catálogo Admin (Otros proyectos)
            </button>
            <button
              type="button"
              onClick={() => openCreateEditor(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-semibold hover:bg-[#0b3350] shadow-sm transition-colors"
            >
              <Plus size={14} />
              Nueva Regla
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-2 border-t border-[#1c1c19]/10">
          <div className="rounded-xl bg-[#fcf9f4] border border-[#1c1c19]/10 px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#72777f]">Total activas</div>
            <div className="text-xl font-bold font-mono text-[#1c1c19]">{stats.total}</div>
          </div>
          <div className="rounded-xl bg-[#fcf9f4] border border-[#1c1c19]/10 px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#0f4369]">Propias (Editables)</div>
            <div className="text-xl font-bold font-mono text-[#0f4369]">{stats.owned}</div>
          </div>
          <div className="rounded-xl bg-[#fcf9f4] border border-[#1c1c19]/10 px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">Prestadas (Lectura)</div>
            <div className="text-xl font-bold font-mono text-amber-700">{stats.borrowed}</div>
          </div>
          <div className="rounded-xl bg-[#fcf9f4] border border-[#1c1c19]/10 px-3.5 py-2.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">Auto-Fix Revit</div>
            <div className="text-xl font-bold font-mono text-emerald-700">{stats.autofix}</div>
          </div>
          <div className="rounded-xl bg-[#fcf9f4] border border-[#1c1c19]/10 px-3.5 py-2.5 col-span-2 md:col-span-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#72777f] flex items-center gap-1">
              <Activity size={11} /> Última auditoría
            </div>
            <div className="text-sm font-bold font-mono text-[#1c1c19] mt-0.5">
              {latestAudit ? `${Math.round(latestAudit.score ?? 0)}% (${latestAudit.violations_count ?? 0} inc.)` : 'Sin corridas'}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-2.5 text-[#72777f]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por código, nombre, elemento LOD..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs focus:bg-white focus:border-[#0f4369] outline-none"
            />
          </div>
          <select
            value={disciplineFilter}
            onChange={(e) => setDisciplineFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-medium text-[#1c1c19] outline-none focus:border-[#0f4369]"
          >
            <option value="all">Todas las disciplinas</option>
            {DISCIPLINES.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-medium text-[#1c1c19] outline-none focus:border-[#0f4369]"
          >
            <option value="all">Todos los tipos</option>
            {Object.entries(RULE_TYPE_META).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          <select
            value={ownershipFilter}
            onChange={(e) => setOwnershipFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-medium text-[#1c1c19] outline-none focus:border-[#0f4369]"
          >
            <option value="all">Propias + Prestadas</option>
            <option value="owned">Solo Propias (Editables)</option>
            <option value="borrowed">Solo Prestadas (Solo lectura)</option>
          </select>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 p-4 text-xs text-amber-900 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-600 shrink-0" />
            <span>
              <strong>Sin conexión con Local Server:</strong> {error}. Verifica que Local Server (puerto 4880 o túnel) esté en ejecución.
            </span>
          </div>
          <button
            type="button"
            onClick={loadRules}
            className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 font-semibold hover:bg-amber-100"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Rules List */}
      {loading ? (
        <div className="bg-white border border-[#1c1c19]/12 rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-xs text-[#72777f]">
          <Loader2 size={24} className="animate-spin text-[#0f4369]" />
          <span>Cargando reglas de modelado del proyecto...</span>
        </div>
      ) : filteredRules.length === 0 ? (
        <div className="bg-white border border-dashed border-[#1c1c19]/20 rounded-2xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#f6f3ee] text-[#0f4369] mx-auto flex items-center justify-center">
            <Ruler size={22} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#1c1c19]">No hay reglas de modelado para este filtro</h3>
            <p className="text-xs text-[#72777f] mt-1 max-w-md mx-auto">
              Crea una regla propia a partir de nuestros presets BIM o clona/presta reglas desde el Catálogo Admin de otros proyectos.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {presets.slice(0, 3).map((p, idx) => (
              <button
                key={p.key || idx}
                type="button"
                onClick={() => openCreateEditor(p)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/12 text-xs font-medium text-[#1c1c19] hover:border-[#0f4369] hover:text-[#0f4369]"
              >
                <Sparkles size={13} className="text-[#0f4369]" />
                {p.name}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredRules.map((rule) => {
            const isBorrowed = rule.access_mode === 'borrowed' || rule.can_edit === false;
            const isActive = isBorrowed ? rule.loan_enabled !== false : rule.enabled !== false;
            const typeMeta = RULE_TYPE_META[rule.rule_type] || RULE_TYPE_META.modeling_practice;
            const sev = SEVERITY_META[rule.severity] || SEVERITY_META.P1_WARNING;
            const specLines = formatRuleSpecSummary(rule);
            const isBusy = busyRuleId === rule.id;

            return (
              <div
                key={rule.id}
                className={`rounded-2xl border bg-white shadow-sm overflow-hidden transition-all ${
                  isBorrowed
                    ? 'border-amber-300/80'
                    : 'border-[#1c1c19]/12 hover:border-[#0f4369]/35'
                } ${!isActive ? 'opacity-65' : ''}`}
              >
                {/* Card Top Bar */}
                <div
                  className={`px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${
                    isBorrowed
                      ? 'bg-amber-50/70 border-amber-200/80'
                      : 'bg-[#f6f3ee] border-[#1c1c19]/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#0f4369] text-white font-mono text-xs font-bold">
                      {rule.code}
                    </span>
                    <h3 className="text-sm font-bold text-[#1c1c19]">{rule.name}</h3>
                    <span className="text-[11px] font-mono text-[#72777f]">v{rule.version || 1}</span>
                    {!isActive && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[10px] font-semibold">
                        Pausada
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {isBorrowed ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-100 border border-amber-300 text-amber-950 text-[11px] font-bold">
                        <Lock size={12} />
                        🔒 Prestada de {rule.owner_project_name || 'otro proyecto'} — Solo lectura
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0f4369]/10 border border-[#0f4369]/20 text-[#0f4369] text-[11px] font-semibold">
                        <ShieldCheck size={12} />
                        Propia del BEP
                      </span>
                    )}
                    <span className={`px-2 py-0.5 rounded-md border text-[10.5px] font-semibold ${typeMeta.color}`}>
                      {typeMeta.shortLabel}
                    </span>
                    <span className={`px-2 py-0.5 rounded-md border text-[10.5px] font-semibold ${sev.badgeClass}`}>
                      {sev.label}
                    </span>
                    {rule.autofix_supported && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-semibold">
                        <Sparkles size={11} /> Auto-Fix
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 space-y-4">
                  {rule.description && (
                    <p className="text-xs text-[#1c1c19]/85 leading-relaxed">{rule.description}</p>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Scope */}
                    <div className="rounded-xl bg-[#fcf9f4] border border-[#1c1c19]/10 p-3.5 space-y-2">
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#72777f]">
                        Disciplina, LOD y Alcance Revit
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        <span className="px-2 py-0.5 rounded-md bg-white border border-[#1c1c19]/12 font-semibold text-[#1c1c19]">
                          {rule.discipline || 'General'}
                        </span>
                        {rule.lod_element_name && (
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#1c1c19]/12 text-[#1c1c19]">
                            Elemento: {rule.lod_element_name}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-md bg-[#0f4369]/10 text-[#0f4369] font-mono font-bold">
                          LOD {rule.min_lod || 300}+
                        </span>
                      </div>
                      {rule.scope?.categories?.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {rule.scope.categories.map((cat) => (
                            <span
                              key={cat}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#1c1c19]/12 font-mono text-[10.5px] text-[#1c1c19]"
                            >
                              <Tag size={10} className="text-[#0f4369]" /> {cat}
                            </span>
                          ))}
                        </div>
                      )}
                      {rule.cloned_from_rule_id && (
                        <div className="text-[10.5px] text-[#72777f] pt-1">
                          Clonada de regla origen: <span className="font-mono">{rule.cloned_from_rule_id.slice(0, 8)}…</span>
                        </div>
                      )}
                    </div>

                    {/* Spec */}
                    <div className="rounded-xl bg-[#fcf9f4] border border-[#1c1c19]/10 p-3.5 space-y-1.5">
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#72777f]">
                        Especificación Ejecutable (Revit + BEP)
                      </div>
                      <ul className="space-y-1 text-xs text-[#1c1c19]">
                        {specLines.map((line, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-[#0f4369] font-bold">•</span>
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-3 border-t border-[#1c1c19]/10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleEnabled(rule)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/12 text-xs font-medium text-[#1c1c19] hover:bg-[#e5e2dd] disabled:opacity-50"
                      >
                        {isActive ? <PauseCircle size={13} /> : <PlayCircle size={13} />}
                        {isActive ? 'Pausar' : 'Activar'}
                      </button>

                      {!isBorrowed && isAdmin && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleShareable(rule)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                              rule.is_shareable
                                ? 'bg-sky-50 border-sky-300 text-sky-800 hover:bg-sky-100'
                                : 'bg-white border-[#1c1c19]/15 text-[#72777f] hover:text-[#1c1c19]'
                            }`}
                          >
                            <Globe size={13} />
                            {rule.is_shareable ? 'Compartible (Catálogo)' : 'Marcar compartible'}
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openLendModal(rule)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#0f4369]/30 text-xs font-semibold text-[#0f4369] hover:bg-[#0f4369]/5"
                          >
                            <Share2 size={13} />
                            Prestar a otro proyecto
                          </button>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isBorrowed ? (
                        <>
                          <button
                            type="button"
                            disabled
                            title="Solo editable en su BEP original"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-400 border border-slate-200 text-xs cursor-not-allowed"
                          >
                            <Edit2 size={12} /> Editar
                          </button>
                          <button
                            type="button"
                            disabled
                            title="Solo eliminable en su BEP original"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-400 border border-slate-200 text-xs cursor-not-allowed"
                          >
                            <Trash2 size={12} /> Eliminar
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCloneRule(rule)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0f4369] text-white text-xs font-semibold hover:bg-[#0b3350] shadow-sm disabled:opacity-50"
                          >
                            {isBusy ? <Loader2 size={13} className="animate-spin" /> : <Copy size={13} />}
                            Clonar para este BEP (Editable)
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditEditor(rule)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#1c1c19]/15 text-xs font-semibold text-[#1c1c19] hover:border-[#0f4369] hover:text-[#0f4369]"
                          >
                            <Edit2 size={13} /> Editar
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteRule(rule)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            <Trash2 size={13} /> Eliminar
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── STRUCTURED RULE EDITOR MODAL ─── */}
      {editorOpen && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center bg-[#1c1c19]/50 backdrop-blur-sm p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveRule}
            className="bg-white border border-[#1c1c19]/15 rounded-2xl shadow-2xl w-full max-w-3xl my-6 flex flex-col max-h-[90vh] overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#0f4369] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Ruler size={18} />
                <div>
                  <h3 className="text-sm font-bold">
                    {form.id ? `Editar regla ${form.code}` : 'Nueva Regla de Modelado BIM'}
                  </h3>
                  <p className="text-[11px] text-white/75">
                    Propietario: {projectName} · Sincronizada con Protocolos y Revit
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/15"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 bg-[#fcf9f4] flex-1">
              {/* Presets quick bar */}
              {!form.id && (
                <div className="bg-white rounded-xl border border-[#1c1c19]/12 p-3.5 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#0f4369] flex items-center gap-1.5">
                    <Sparkles size={13} /> Plantillas rápidas (Presets BIM)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {presets.map((p, idx) => (
                      <button
                        key={p.preset_id || p.key || idx}
                        type="button"
                        onClick={() => applyPresetToForm(p)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/12 text-[11px] font-medium text-[#1c1c19] hover:border-[#0f4369] hover:text-[#0f4369] transition-colors"
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Identity */}
              <div className="bg-white rounded-xl border border-[#1c1c19]/12 p-4 grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Código *</label>
                  <input
                    type="text"
                    required
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="MR-ARQ-WALL-01"
                    className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] font-mono text-xs font-semibold focus:bg-white focus:border-[#0f4369] outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Nombre de la regla *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Muro hasta cara inferior de losa sin Attach"
                    className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs focus:bg-white focus:border-[#0f4369] outline-none"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Descripción técnica</label>
                  <textarea
                    rows={2}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Explica el criterio BIM que se mostrará en Protocolos y Pre-BEP..."
                    className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs focus:bg-white focus:border-[#0f4369] outline-none"
                  />
                </div>
              </div>

              {/* Classification & LOD link */}
              <div className="bg-white rounded-xl border border-[#1c1c19]/12 p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Disciplina</label>
                  <select
                    value={form.discipline}
                    onChange={(e) => setForm({ ...form, discipline: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs outline-none focus:border-[#0f4369]"
                  >
                    {DISCIPLINES.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Elemento Matriz LOD</label>
                  <input
                    type="text"
                    value={form.lod_element_name}
                    onChange={(e) => setForm({ ...form, lod_element_name: e.target.value })}
                    placeholder="Ej: Muros, Particiones"
                    className="w-full px-2.5 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs outline-none focus:border-[#0f4369]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#72777f] mb-1">LOD mínimo</label>
                  <select
                    value={form.min_lod}
                    onChange={(e) => setForm({ ...form, min_lod: Number(e.target.value) })}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] font-mono text-xs outline-none focus:border-[#0f4369]"
                  >
                    {LOD_LEVELS.map((l) => (
                      <option key={l} value={l}>LOD {l}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Severidad</label>
                  <select
                    value={form.severity}
                    onChange={(e) => setForm({ ...form, severity: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs outline-none focus:border-[#0f4369]"
                  >
                    {Object.entries(SEVERITY_META).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Tipo de regla</label>
                  <select
                    value={form.rule_type}
                    onChange={(e) => setForm({ ...form, rule_type: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs outline-none focus:border-[#0f4369]"
                  >
                    {Object.entries(RULE_TYPE_META).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-4">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1c1c19] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.autofix_supported}
                      onChange={(e) => setForm({ ...form, autofix_supported: e.target.checked })}
                      className="rounded border-[#1c1c19]/30 text-[#0f4369]"
                    />
                    Soporta Auto-Fix
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1c1c19] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.enabled}
                      onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                      className="rounded border-[#1c1c19]/30 text-[#0f4369]"
                    />
                    Activa
                  </label>
                  {isAdmin && (
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0f4369] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.is_shareable}
                        onChange={(e) => setForm({ ...form, is_shareable: e.target.checked })}
                        className="rounded border-[#0f4369]/40 text-[#0f4369]"
                      />
                      Compartible (Admin)
                    </label>
                  )}
                </div>
              </div>

              {/* Scope */}
              <div className="bg-white rounded-xl border border-[#1c1c19]/12 p-4 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#72777f]">
                  Alcance en Revit (Categorías y Filtros)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {REVIT_CATEGORIES.map((cat) => {
                    const selected = (form.scope?.categories || []).includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategory(cat)}
                        className={`px-2 py-1 rounded-md font-mono text-[10.5px] border transition-colors ${
                          selected
                            ? 'bg-[#0f4369] text-white border-[#0f4369]'
                            : 'bg-[#fcf9f4] text-[#72777f] border-[#1c1c19]/12 hover:border-[#0f4369]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                      Filtros de Familia (coma)
                    </label>
                    <input
                      type="text"
                      value={familyPatternsText}
                      onChange={(e) => setFamilyPatternsText(e.target.value)}
                      placeholder="Ej: Basic Wall, Muro Interior"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs outline-none focus:border-[#0f4369]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                      Filtros de Tipo (coma)
                    </label>
                    <input
                      type="text"
                      value={typePatternsText}
                      onChange={(e) => setTypePatternsText(e.target.value)}
                      placeholder="Ej: INT_*, TAB_*"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs outline-none focus:border-[#0f4369]"
                    />
                  </div>
                </div>
              </div>

              {/* Structured Spec */}
              <div className="bg-white rounded-xl border border-[#1c1c19]/12 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#0f4369]">
                    Especificación Paramétrica ({RULE_TYPE_META[form.rule_type]?.label})
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRawJson((v) => !v)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#72777f] hover:text-[#0f4369]"
                  >
                    <Code2 size={13} /> {showRawJson ? 'Formulario estructurado' : 'Editar JSON'}
                  </button>
                </div>

                {showRawJson ? (
                  <textarea
                    rows={8}
                    value={rawSpecText}
                    onChange={(e) => setRawSpecText(e.target.value)}
                    className="w-full p-3 rounded-lg bg-[#1c1c19] text-emerald-300 font-mono text-xs outline-none"
                  />
                ) : form.rule_type === 'geometry_constraint' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Modo Base</label>
                      <select
                        value={form.spec?.base_mode || 'structural_level'}
                        onChange={(e) => updateSpec({ kind: 'wall_vertical_constraint', base_mode: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs"
                      >
                        <option value="structural_level">Nivel estructural</option>
                        <option value="level">Nivel arquitectónico</option>
                        <option value="finish_floor">Nivel piso acabado</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Base Offset (mm)</label>
                      <input
                        type="number"
                        value={form.spec?.base_offset_mm ?? 0}
                        onChange={(e) => updateSpec({ base_offset_mm: Number(e.target.value) })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Modo Tope (Top)</label>
                      <select
                        value={form.spec?.top_mode || 'unconnected_to_soffit'}
                        onChange={(e) => updateSpec({ kind: 'wall_vertical_constraint', top_mode: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs"
                      >
                        <option value="unconnected_to_soffit">Unconnected hasta cara inferior losa/viga</option>
                        <option value="up_to_next_level">Conectado a siguiente nivel + Offset</option>
                        <option value="unconnected_fixed">Altura desconectada fija</option>
                      </select>
                    </div>
                    {form.spec?.top_mode === 'up_to_next_level' ? (
                      <div>
                        <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Top Offset (mm)</label>
                        <input
                          type="number"
                          value={form.spec?.top_offset_mm ?? -200}
                          onChange={(e) => updateSpec({ top_offset_mm: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Holgura bajo losa (mm)</label>
                        <input
                          type="number"
                          value={form.spec?.soffit_clearance_mm ?? 0}
                          onChange={(e) => updateSpec({ soffit_clearance_mm: Number(e.target.value) })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Tolerancia (mm)</label>
                      <input
                        type="number"
                        value={form.spec?.tolerance_mm ?? 5}
                        onChange={(e) => updateSpec({ tolerance_mm: Number(e.target.value) })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                      />
                    </div>
                    <div className="flex items-end pb-1.5">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1c1c19] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.spec?.allow_top_attach === false}
                          onChange={(e) => updateSpec({ allow_top_attach: !e.target.checked })}
                        />
                        Prohibir Top Attach
                      </label>
                    </div>
                  </div>
                ) : form.rule_type === 'parameter_requirement' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Nombre del Parámetro Revit</label>
                      <input
                        type="text"
                        value={form.spec?.parameter_name || ''}
                        onChange={(e) => updateSpec({ kind: 'parameter_requirement', parameter_name: e.target.value })}
                        placeholder="Ej: Assembly Code, Comments, Mark"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Nivel</label>
                      <select
                        value={form.spec?.target_level || 'instance'}
                        onChange={(e) => updateSpec({ target_level: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs"
                      >
                        <option value="instance">Instancia</option>
                        <option value="type">Tipo</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Operador</label>
                      <select
                        value={form.spec?.operator || 'not_empty'}
                        onChange={(e) => updateSpec({ operator: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs"
                      >
                        <option value="not_empty">No vacío (obligatorio)</option>
                        <option value="equals">Igual a valor</option>
                        <option value="regex">Patrón Regex</option>
                        <option value="in_list">En lista permitida</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Valor esperado / Patrón</label>
                      <input
                        type="text"
                        value={form.spec?.expected_value || ''}
                        onChange={(e) => updateSpec({ expected_value: e.target.value })}
                        placeholder="Opcional según operador"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                      />
                    </div>
                  </div>
                ) : form.rule_type === 'family_standard' ? (
                  <div className="space-y-3">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1c1c19] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(form.spec?.forbid_in_place)}
                        onChange={(e) => updateSpec({ kind: 'family_standard', forbid_in_place: e.target.checked })}
                      />
                      Prohibir familias Model-In-Place
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Prefijos permitidos (coma)</label>
                        <input
                          type="text"
                          value={(form.spec?.allowed_prefixes || []).join(', ')}
                          onChange={(e) => updateSpec({ allowed_prefixes: parseCsvList(e.target.value) })}
                          placeholder="ARQ_, EST_, MEP_"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Patrones prohibidos (coma)</label>
                        <input
                          type="text"
                          value={(form.spec?.forbidden_patterns || []).join(', ')}
                          onChange={(e) => updateSpec({ forbidden_patterns: parseCsvList(e.target.value) })}
                          placeholder="Generic, Temp, Copy"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                        />
                      </div>
                    </div>
                  </div>
                ) : form.rule_type === 'element_relationship' ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                        Tipo de relación inter-elemento
                      </label>
                      <select
                        value={form.spec?.kind || 'opening_geometry_match'}
                        onChange={(e) => {
                          const nextKind = e.target.value;
                          if (nextKind === 'opening_geometry_match') {
                            updateSpec({
                              kind: 'opening_geometry_match',
                              source_categories: form.scope?.categories?.length ? form.scope.categories : ['OST_Stairs', 'OST_Ramps'],
                              target_categories: form.spec?.target_categories || ['OST_Floors', 'OST_Roofs'],
                              enclosure_categories: form.spec?.enclosure_categories || ['OST_Walls'],
                              check_level: form.spec?.check_level || 'top_level',
                              match_footprint_shape: form.spec?.match_footprint_shape ?? true,
                              max_corner_gap_mm: form.spec?.max_corner_gap_mm ?? 25,
                              min_headroom_mm: form.spec?.min_headroom_mm ?? 2100,
                              tolerance_mm: form.spec?.tolerance_mm ?? 15
                            });
                          } else {
                            updateSpec({
                              kind: 'host_and_level_relationship',
                              required_host_categories: form.spec?.required_host_categories || ['OST_Floors'],
                              required_host_type_patterns: form.spec?.required_host_type_patterns || ['*Acabado*', '*Piso*', '*Finish*'],
                              required_level_name_patterns: form.spec?.required_level_name_patterns || ['*Arq*', '*ARQ*', '*Acabado*'],
                              require_explicit_host: form.spec?.require_explicit_host ?? false,
                              allow_face_support_fallback: form.spec?.allow_face_support_fallback ?? true,
                              max_vertical_gap_mm: form.spec?.max_vertical_gap_mm ?? 5,
                              autofix_snap_to_host: form.spec?.autofix_snap_to_host ?? true
                            });
                          }
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-medium"
                      >
                        <option value="opening_geometry_match">Coincidencia de vano en losa superior (opening_geometry_match)</option>
                        <option value="host_and_level_relationship">Hospedaje en piso/elemento y nivel (host_and_level_relationship)</option>
                      </select>
                    </div>

                    {(form.spec?.kind || 'opening_geometry_match') === 'opening_geometry_match' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                            Categorías de losa/cubierta objetivo (coma)
                          </label>
                          <input
                            type="text"
                            value={(form.spec?.target_categories || ['OST_Floors', 'OST_Roofs']).join(', ')}
                            onChange={(e) => updateSpec({ target_categories: parseCsvList(e.target.value) })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                            Categorías de cerramiento (coma)
                          </label>
                          <input
                            type="text"
                            value={(form.spec?.enclosure_categories || ['OST_Walls']).join(', ')}
                            onChange={(e) => updateSpec({ enclosure_categories: parseCsvList(e.target.value) })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                            Nivel de verificación
                          </label>
                          <select
                            value={form.spec?.check_level || 'top_level'}
                            onChange={(e) => updateSpec({ check_level: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs"
                          >
                            <option value="top_level">Nivel de llegada (top_level)</option>
                            <option value="base_level">Nivel base (base_level)</option>
                            <option value="all_levels">Todos los niveles</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                            Hueco máx. en esquina (mm)
                          </label>
                          <input
                            type="number"
                            value={form.spec?.max_corner_gap_mm ?? 25}
                            onChange={(e) => updateSpec({ max_corner_gap_mm: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                            Altura libre mín. headroom (mm)
                          </label>
                          <input
                            type="number"
                            value={form.spec?.min_headroom_mm ?? 2100}
                            onChange={(e) => updateSpec({ min_headroom_mm: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                            Tolerancia (mm)
                          </label>
                          <input
                            type="number"
                            value={form.spec?.tolerance_mm ?? 15}
                            onChange={(e) => updateSpec({ tolerance_mm: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                          />
                        </div>
                        <div className="sm:col-span-2 md:col-span-3 pt-1">
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1c1c19] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={form.spec?.match_footprint_shape !== false}
                              onChange={(e) => updateSpec({ match_footprint_shape: e.target.checked })}
                            />
                            Exigir coincidencia de forma de huella (match_footprint_shape — detecta vano cuadrado en escalera curva)
                          </label>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                            Categorías de host requeridas (coma)
                          </label>
                          <input
                            type="text"
                            value={(form.spec?.required_host_categories || ['OST_Floors']).join(', ')}
                            onChange={(e) => updateSpec({ required_host_categories: parseCsvList(e.target.value) })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                            Brecha vertical máxima (mm)
                          </label>
                          <input
                            type="number"
                            value={form.spec?.max_vertical_gap_mm ?? 5}
                            onChange={(e) => updateSpec({ max_vertical_gap_mm: Number(e.target.value) })}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                            Patrones de tipo de host (coma)
                          </label>
                          <input
                            type="text"
                            value={(form.spec?.required_host_type_patterns || []).join(', ')}
                            onChange={(e) => updateSpec({ required_host_type_patterns: parseCsvList(e.target.value) })}
                            placeholder="*Acabado*, *Piso*, *Finish*"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#72777f] mb-1">
                            Patrones de nombre de nivel (coma)
                          </label>
                          <input
                            type="text"
                            value={(form.spec?.required_level_name_patterns || []).join(', ')}
                            onChange={(e) => updateSpec({ required_level_name_patterns: parseCsvList(e.target.value) })}
                            placeholder="*Arq*, *ARQ*, *Acabado*"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs font-mono"
                          />
                        </div>
                        <div className="sm:col-span-2 flex flex-wrap gap-4 pt-1">
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1c1c19] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(form.spec?.require_explicit_host)}
                              onChange={(e) => updateSpec({ require_explicit_host: e.target.checked })}
                            />
                            Exigir host explícito (FamilyInstance.Host)
                          </label>
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1c1c19] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={form.spec?.allow_face_support_fallback !== false}
                              onChange={(e) => updateSpec({ allow_face_support_fallback: e.target.checked })}
                            />
                            Permitir apoyo sobre cara superior (fallback)
                          </label>
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-emerald-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={form.spec?.autofix_snap_to_host !== false}
                              onChange={(e) => updateSpec({ autofix_snap_to_host: e.target.checked })}
                            />
                            Auto-Fix: Snap automático al host
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#72777f] mb-1">Práctica</label>
                      <select
                        value={form.spec?.practice_kind || 'room_bounding'}
                        onChange={(e) => updateSpec({ kind: 'modeling_practice', practice_kind: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs"
                      >
                        <option value="room_bounding">Room Bounding obligatorio</option>
                        <option value="join_geometry">Unión JoinGeometry</option>
                        <option value="general">Otra práctica BIM</option>
                      </select>
                    </div>
                    <div className="flex items-end pb-1.5">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1c1c19] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.spec?.require_room_bounding !== false}
                          onChange={(e) => updateSpec({ require_room_bounding: e.target.checked })}
                        />
                        Requerir Room Bounding = Sí
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-3.5 bg-[#f6f3ee] border-t border-[#1c1c19]/12 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 rounded-lg bg-white border border-[#1c1c19]/15 text-xs font-medium text-[#1c1c19] hover:bg-[#fcf9f4]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-semibold hover:bg-[#0b3350] shadow-sm disabled:opacity-50"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {form.id ? 'Guardar cambios' : 'Crear regla'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── ADMIN LEND MODAL ─── */}
      {lendModalRule && isAdmin && (
        <div className="fixed inset-0 z-[230] flex items-center justify-center bg-[#1c1c19]/50 backdrop-blur-sm p-4">
          <div className="bg-white border border-[#1c1c19]/15 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-[#f6f3ee] border-b border-[#1c1c19]/12 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 size={16} className="text-[#0f4369]" />
                <h3 className="text-sm font-bold text-[#1c1c19]">Prestar regla a otro proyecto</h3>
              </div>
              <button
                type="button"
                onClick={() => setLendModalRule(null)}
                className="p-1 rounded-lg text-[#72777f] hover:text-[#1c1c19]"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="rounded-xl bg-[#fcf9f4] border border-[#1c1c19]/10 p-3 text-xs">
                <div className="font-mono font-bold text-[#0f4369]">{lendModalRule.code}</div>
                <div className="font-semibold text-[#1c1c19] mt-0.5">{lendModalRule.name}</div>
                <p className="text-[11px] text-[#72777f] mt-1">
                  El proyecto destino verá esta regla en modo <strong>solo lectura</strong> (y podrá clonarla si desea una copia editable).
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#72777f] mb-1.5">
                  Proyecto destino
                </label>
                <select
                  value={selectedTargetProjectId}
                  onChange={(e) => setSelectedTargetProjectId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-white text-xs outline-none focus:border-[#0f4369]"
                >
                  <option value="">— Selecciona un proyecto —</option>
                  {allProjects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-[#f6f3ee] border-t border-[#1c1c19]/12 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLendModalRule(null)}
                className="px-4 py-2 rounded-lg bg-white border border-[#1c1c19]/15 text-xs font-medium"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!selectedTargetProjectId || lending}
                onClick={handleConfirmLend}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-semibold hover:bg-[#0b3350] disabled:opacity-50"
              >
                {lending ? <Loader2 size={13} className="animate-spin" /> : <Share2 size={13} />}
                Prestar (Solo lectura)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── ADMIN CATALOG DRAWER ─── */}
      {catalogOpen && (
        <div className="fixed inset-0 z-[225] flex justify-end bg-[#1c1c19]/45 backdrop-blur-sm">
          <div className="bg-[#fcf9f4] w-full max-w-xl h-full shadow-2xl border-l border-[#1c1c19]/15 flex flex-col">
            <div className="px-5 py-4 bg-[#0f4369] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Library size={18} />
                <div>
                  <h3 className="text-sm font-bold">Catálogo Admin (Reglas de otros proyectos)</h3>
                  <p className="text-[11px] text-white/75">
                    Presta en solo lectura (Admin) o clona una copia editable para {projectName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCatalogOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/15"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 border-b border-[#1c1c19]/10 bg-white">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-[#72777f]" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="Buscar por código, disciplina o proyecto origen..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-[#fcf9f4] text-xs outline-none focus:bg-white focus:border-[#0f4369]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {catalogLoading ? (
                <div className="p-8 text-center text-xs text-[#72777f] flex items-center justify-center gap-2">
                  <Loader2 size={16} className="animate-spin text-[#0f4369]" /> Cargando catálogo...
                </div>
              ) : filteredCatalog.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#72777f] bg-white rounded-xl border border-dashed border-[#1c1c19]/20">
                  No hay reglas compartibles en otros proyectos todavía.
                </div>
              ) : (
                filteredCatalog.map((rule) => {
                  const specLines = formatRuleSpecSummary(rule);
                  const isBusy = busyRuleId === rule.id;
                  return (
                    <div
                      key={rule.id}
                      className="bg-white rounded-xl border border-[#1c1c19]/12 p-4 shadow-sm space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-[#0f4369] text-white font-mono text-[10.5px] font-bold">
                              {rule.code}
                            </span>
                            <span className="text-xs font-bold text-[#1c1c19]">{rule.name}</span>
                          </div>
                          <div className="text-[11px] text-[#72777f] mt-1">
                            Origen: <strong className="text-[#1c1c19]">{rule.owner_project_name || 'Otro proyecto'}</strong> ·{' '}
                            {rule.discipline || 'General'} · LOD {rule.min_lod || 300}+
                          </div>
                        </div>
                      </div>

                      {specLines.length > 0 && (
                        <ul className="text-[11px] text-[#1c1c19]/85 bg-[#fcf9f4] rounded-lg p-2.5 border border-[#1c1c19]/8 space-y-0.5">
                          {specLines.slice(0, 3).map((l, i) => (
                            <li key={i}>• {l}</li>
                          ))}
                        </ul>
                      )}

                      <div className="flex flex-wrap justify-end gap-2 pt-1">
                        {isAdmin && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleBorrowFromCatalog(rule)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-100 disabled:opacity-50"
                          >
                            <Lock size={12} /> Prestar (Solo lectura)
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleCloneRule(rule)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f4369] text-white text-xs font-semibold hover:bg-[#0b3350] disabled:opacity-50"
                        >
                          <Copy size={12} /> Clonar para este BEP (Editable)
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
