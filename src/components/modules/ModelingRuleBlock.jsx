import React, { useEffect, useState, useMemo } from 'react';
import {
  Ruler,
  Lock,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  Loader2,
  RefreshCw,
  Layers,
  Tag,
  ArrowLeftRight
} from 'lucide-react';
import {
  modelingRulesService,
  RULE_TYPE_META,
  SEVERITY_META,
  formatRuleSpecSummary
} from '../../services/modelingRulesService';

export function parseModelingRuleBlockConfig(raw) {
  if (!raw) {
    return {
      mode: 'single',
      rule_id: '',
      discipline: '',
      min_lod: '',
      category: '',
      display: 'card',
      title: ''
    };
  }
  if (typeof raw === 'object') {
    return {
      mode: raw.mode || (raw.rule_id ? 'single' : 'group'),
      rule_id: raw.rule_id || '',
      discipline: raw.discipline || '',
      min_lod: raw.min_lod || '',
      category: raw.category || '',
      display: raw.display || 'card',
      title: raw.title || ''
    };
  }
  try {
    const parsed = JSON.parse(raw);
    return parseModelingRuleBlockConfig(parsed);
  } catch {
    return {
      mode: 'single',
      rule_id: '',
      discipline: '',
      min_lod: '',
      category: '',
      display: 'card',
      title: ''
    };
  }
}

export default function ModelingRuleBlock({ config, projectId = '' }) {
  const cfg = useMemo(() => parseModelingRuleBlockConfig(config), [config]);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      const effectiveProjectId = projectId || cfg.project_id || '';
      if (cfg.mode === 'single' && !cfg.rule_id) {
        if (active) {
          setRules([]);
          setLoading(false);
          setError('');
        }
        return;
      }

      setLoading(true);
      setError('');
      try {
        const payload = {
          project_id: effectiveProjectId || undefined,
          include_borrowed: true
        };
        if (cfg.mode === 'single' && cfg.rule_id) {
          payload.rule_ids = [cfg.rule_id];
        } else {
          if (cfg.discipline) payload.discipline = cfg.discipline;
          if (cfg.min_lod) payload.min_lod = Number(cfg.min_lod);
          if (cfg.category) payload.category = cfg.category;
        }

        const res = await modelingRulesService.resolveRules(payload);
        if (active) {
          const list = Array.isArray(res?.rules) ? res.rules : [];
          setRules(list);
        }
      } catch (err) {
        // Fallback to listRules if /resolve fails or project_id is needed
        if (effectiveProjectId) {
          try {
            const listRes = await modelingRulesService.listRules(effectiveProjectId, {
              discipline: cfg.mode === 'group' ? cfg.discipline : '',
              min_lod: cfg.mode === 'group' ? cfg.min_lod : '',
              category: cfg.mode === 'group' ? cfg.category : '',
              include_borrowed: true
            });
            let list = Array.isArray(listRes?.rules) ? listRes.rules : [];
            if (cfg.mode === 'single' && cfg.rule_id) {
              list = list.filter((r) => r.id === cfg.rule_id);
            }
            if (active) {
              setRules(list);
              setError('');
            }
          } catch (err2) {
            if (active) {
              setError(err2.message || err.message || 'No se pudo conectar con Local Server.');
              setRules([]);
            }
          }
        } else if (active) {
          setError(err.message || 'No se pudo conectar con Local Server.');
          setRules([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [cfg.mode, cfg.rule_id, cfg.discipline, cfg.min_lod, cfg.category, projectId, reloadTick]);

  if (loading) {
    return (
      <div className="rounded-xl border border-[#0f4369]/20 bg-[#fcf9f4] px-4 py-4 flex items-center gap-2.5 text-xs text-[#72777f]">
        <Loader2 size={14} className="animate-spin text-[#0f4369]" />
        <span>Cargando regla viva de modelado desde Local Server...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-3.5 flex items-center justify-between gap-3 text-xs text-amber-900">
        <div className="flex items-center gap-2">
          <AlertTriangle size={15} className="shrink-0 text-amber-600" />
          <span>
            <strong>Regla viva sin conexión:</strong> {error}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setReloadTick((n) => n + 1)}
          className="no-print inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-amber-300 text-amber-800 hover:bg-amber-100 text-[11px] font-medium"
        >
          <RefreshCw size={11} /> Reintentar
        </button>
      </div>
    );
  }

  if (rules.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#1c1c19]/20 bg-[#fcf9f4] px-4 py-4 text-xs text-[#72777f] flex items-center gap-2">
        <Ruler size={14} className="text-[#0f4369]" />
        <span>
          {cfg.mode === 'single' && !cfg.rule_id
            ? 'Bloque de regla de modelado sin regla seleccionada.'
            : 'No se encontraron reglas activas que coincidan con este bloque vivo.'}
        </span>
      </div>
    );
  }

  const renderOwnershipBadge = (rule) => {
    const isBorrowed = rule.access_mode === 'borrowed' || rule.can_edit === false;
    if (isBorrowed) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-300 text-amber-900 text-[10px] font-semibold">
          <Lock size={10} />
          Prestada de {rule.owner_project_name || 'otro BEP'} — Solo lectura
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0f4369]/10 border border-[#0f4369]/20 text-[#0f4369] text-[10px] font-semibold">
        <ShieldCheck size={10} />
        Propia del BEP
      </span>
    );
  };

  // TABLE MODE
  if (cfg.display === 'table') {
    return (
      <div className="rounded-xl border border-[#1c1c19]/15 bg-white overflow-hidden shadow-sm my-2">
        <div className="px-4 py-2.5 bg-[#f6f3ee] border-b border-[#1c1c19]/12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Ruler size={14} className="text-[#0f4369]" />
            <span className="text-xs font-bold text-[#1c1c19] uppercase tracking-wider">
              {cfg.title || 'Reglas de Modelado BIM (Fuente Viva)'}
            </span>
          </div>
          <span className="text-[10px] font-mono text-[#72777f]">
            {rules.length} {rules.length === 1 ? 'regla' : 'reglas'}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#1c1c19] text-white text-[10px] uppercase tracking-wider">
                <th className="px-3 py-2 border-r border-white/10">Código</th>
                <th className="px-3 py-2 border-r border-white/10">Regla / Elemento</th>
                <th className="px-3 py-2 border-r border-white/10">Disciplina · LOD</th>
                <th className="px-3 py-2 border-r border-white/10">Especificación Técnica</th>
                <th className="px-3 py-2">Estado / Origen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1c1c19]/10">
              {rules.map((rule) => {
                const specLines = formatRuleSpecSummary(rule);
                const sev = SEVERITY_META[rule.severity] || SEVERITY_META.P1_WARNING;
                return (
                  <tr key={rule.id} className="hover:bg-[#fcf9f4]">
                    <td className="px-3 py-2.5 border-r border-[#1c1c19]/10 font-mono font-bold text-[#0f4369] whitespace-nowrap align-top">
                      <div>{rule.code}</div>
                      <div className="text-[10px] font-normal text-[#72777f]">v{rule.version || 1}</div>
                    </td>
                    <td className="px-3 py-2.5 border-r border-[#1c1c19]/10 align-top">
                      <div className="font-semibold text-[#1c1c19]">{rule.name}</div>
                      {rule.description && (
                        <p className="text-[11px] text-[#72777f] mt-0.5 leading-snug">{rule.description}</p>
                      )}
                      {rule.scope?.categories?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {rule.scope.categories.map((cat) => (
                            <span
                              key={cat}
                              className="px-1.5 py-0.5 rounded bg-[#f6f3ee] border border-[#1c1c19]/10 font-mono text-[10px] text-[#1c1c19]"
                            >
                              {cat}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 border-r border-[#1c1c19]/10 whitespace-nowrap align-top">
                      <div className="font-medium text-[#1c1c19]">{rule.discipline || 'General'}</div>
                      {rule.lod_element_name && (
                        <div className="text-[11px] text-[#72777f]">{rule.lod_element_name}</div>
                      )}
                      <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-[#0f4369]/10 text-[#0f4369] font-mono text-[10px] font-bold">
                        LOD {rule.min_lod || 300}+
                      </span>
                    </td>
                    <td className="px-3 py-2.5 border-r border-[#1c1c19]/10 align-top">
                      <ul className="space-y-0.5 text-[11px] text-[#1c1c19]">
                        {specLines.map((line, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="text-[#0f4369] font-bold">•</span>
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="px-3 py-2.5 align-top space-y-1.5">
                      <div>{renderOwnershipBadge(rule)}</div>
                      <div>
                        <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-semibold ${sev.badgeClass}`}>
                          {sev.label}
                        </span>
                      </div>
                      {rule.autofix_supported && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-semibold">
                          <Sparkles size={10} /> Auto-Fix Revit
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // COMPACT MODE
  if (cfg.display === 'compact') {
    return (
      <div className="rounded-xl border border-[#1c1c19]/12 bg-[#fcf9f4] p-3.5 space-y-2 my-2">
        {cfg.title && (
          <div className="text-xs font-bold text-[#0f4369] uppercase tracking-wider flex items-center gap-1.5 pb-1 border-b border-[#1c1c19]/10">
            <Ruler size={13} /> {cfg.title}
          </div>
        )}
        {rules.map((rule) => {
          const specLines = formatRuleSpecSummary(rule);
          const sev = SEVERITY_META[rule.severity] || SEVERITY_META.P1_WARNING;
          return (
            <div
              key={rule.id}
              className="bg-white rounded-lg border border-[#1c1c19]/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="font-mono font-bold text-[#0f4369] shrink-0">{rule.code}</span>
                <span className="font-semibold text-[#1c1c19] truncate">{rule.name}</span>
                <span className="text-[11px] text-[#72777f] truncate hidden sm:inline">
                  — {specLines[0] || rule.description}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="px-1.5 py-0.5 rounded bg-[#f6f3ee] font-mono text-[10px] font-semibold text-[#0f4369]">
                  LOD {rule.min_lod || 300}+
                </span>
                <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${sev.badgeClass}`}>
                  {rule.severity || 'P1'}
                </span>
                {renderOwnershipBadge(rule)}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // CARD MODE (default)
  return (
    <div className="space-y-3 my-2">
      {cfg.title && (
        <div className="text-xs font-bold text-[#0f4369] uppercase tracking-wider flex items-center gap-1.5">
          <Ruler size={14} /> {cfg.title}
        </div>
      )}
      {rules.map((rule) => {
        const typeMeta = RULE_TYPE_META[rule.rule_type] || RULE_TYPE_META.modeling_practice;
        const sev = SEVERITY_META[rule.severity] || SEVERITY_META.P1_WARNING;
        const specLines = formatRuleSpecSummary(rule);
        const categories = rule.scope?.categories || [];
        const familyPatterns = rule.scope?.family_patterns || [];
        const typePatterns = rule.scope?.type_patterns || [];

        return (
          <div
            key={rule.id}
            className="rounded-xl border border-[#1c1c19]/15 bg-white shadow-sm overflow-hidden avoid-break"
          >
            {/* Header strip */}
            <div className="px-4 py-3 bg-[#f6f3ee] border-b border-[#1c1c19]/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="px-2 py-0.5 rounded-md bg-[#0f4369] text-white font-mono text-[11px] font-bold">
                  {rule.code}
                </span>
                <h4 className="text-sm font-bold text-[#1c1c19]">{rule.name}</h4>
                <span className="text-[10px] font-mono text-[#72777f]">v{rule.version || 1}</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {renderOwnershipBadge(rule)}
                <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${typeMeta.color}`}>
                  {typeMeta.shortLabel}
                </span>
                <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${sev.badgeClass}`}>
                  {sev.label}
                </span>
                {rule.autofix_supported && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-semibold">
                    <Sparkles size={10} /> Auto-Fix
                  </span>
                )}
              </div>
            </div>

            {/* Body */}
            <div className="p-4 space-y-3">
              {rule.description && (
                <p className="text-xs text-[#1c1c19]/85 leading-relaxed">{rule.description}</p>
              )}

              {rule.rule_type === 'element_relationship' && rule.spec && (
                <div className="rounded-lg bg-indigo-50/70 border border-indigo-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-indigo-200 font-mono text-[10.5px] font-bold text-indigo-900">
                      {(rule.spec.source_categories || rule.scope?.categories || ['Origen']).join(', ')}
                    </span>
                    <ArrowLeftRight size={14} className="text-indigo-600 shrink-0" />
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-indigo-200 font-mono text-[10.5px] font-bold text-indigo-900">
                      {(
                        rule.spec.target_categories ||
                        rule.spec.required_host_categories ||
                        ['Destino / Host']
                      ).join(', ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap font-mono text-[10.5px] text-indigo-900">
                    {rule.spec.kind === 'opening_geometry_match' ? (
                      <>
                        <span className="px-1.5 py-0.5 rounded bg-white/80 border border-indigo-200">
                          Hueco máx: {rule.spec.max_corner_gap_mm ?? 25} mm
                        </span>
                        {rule.spec.min_headroom_mm && (
                          <span className="px-1.5 py-0.5 rounded bg-white/80 border border-indigo-200">
                            Headroom ≥ {rule.spec.min_headroom_mm} mm
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded bg-white/80 border border-indigo-200">
                        Brecha vertical ≤ {rule.spec.max_vertical_gap_mm ?? 5} mm
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Metadata & Scope */}
                <div className="rounded-lg bg-[#fcf9f4] border border-[#1c1c19]/10 p-3 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#72777f] flex items-center gap-1.5">
                    <Layers size={12} className="text-[#0f4369]" /> Alcance y Vínculo LOD
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-white border border-[#1c1c19]/12 font-semibold text-[#1c1c19]">
                      {rule.discipline || 'General'}
                    </span>
                    {rule.lod_element_name && (
                      <span className="px-2 py-0.5 rounded bg-white border border-[#1c1c19]/12 text-[#1c1c19]">
                        Elemento: {rule.lod_element_name}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-[#0f4369]/10 text-[#0f4369] font-mono font-bold">
                      LOD {rule.min_lod || 300}+
                    </span>
                  </div>
                  {categories.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {categories.map((cat) => (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-[#1c1c19]/12 font-mono text-[10px] text-[#1c1c19]"
                        >
                          <Tag size={9} className="text-[#0f4369]" /> {cat}
                        </span>
                      ))}
                    </div>
                  )}
                  {(familyPatterns.length > 0 || typePatterns.length > 0) && (
                    <div className="text-[11px] text-[#72777f]">
                      {familyPatterns.length > 0 && (
                        <div>Familias: <span className="font-mono text-[#1c1c19]">{familyPatterns.join(', ')}</span></div>
                      )}
                      {typePatterns.length > 0 && (
                        <div>Tipos: <span className="font-mono text-[#1c1c19]">{typePatterns.join(', ')}</span></div>
                      )}
                    </div>
                  )}
                </div>

                {/* Technical Spec */}
                <div className="rounded-lg bg-[#fcf9f4] border border-[#1c1c19]/10 p-3 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#72777f] flex items-center gap-1.5">
                    <Ruler size={12} className="text-[#0f4369]" /> Especificación Paramétrica
                  </div>
                  {specLines.length > 0 ? (
                    <ul className="space-y-1 text-xs text-[#1c1c19]">
                      {specLines.map((line, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-[#0f4369] font-bold">•</span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11px] text-[#72777f] italic">Sin parámetros adicionales definidos.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
