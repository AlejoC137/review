import React from 'react';
import { STATIC_ELEMENTS, formatPhase } from '../utils/preBepHelpers';

export const LodMatrixTable = ({
  lodTdi,
  specialties,
  visibleColumns,
  lodExpandedDisciplines,
  toggleLodDiscipline
}) => {
  const getPhaseColor = (discipline, lod) => {
    const disc = (discipline || '').toLowerCase();
    if (disc.includes('estruct')) return 'bg-sky-50 text-sky-800 border-sky-200';
    if (disc.includes('arquit')) return 'bg-amber-50 text-amber-800 border-amber-200';
    if (disc.includes('hidro') || disc.includes('plom') || disc.includes('sanit')) return 'bg-cyan-50 text-cyan-800 border-cyan-200';
    if (disc.includes('elec')) return 'bg-yellow-50 text-yellow-800 border-yellow-200';
    if (disc.includes('hvac') || disc.includes('clima') || disc.includes('mec')) return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    if (disc.includes('incend')) return 'bg-rose-50 text-rose-800 border-rose-200';
    return 'bg-[#f6f3ee] text-[#1c1c19] border-[#1c1c19]/15';
  };

  const parseNotes = (notesString, staticEl) => {
    let raw = (notesString || '').trim();
    const result = {
      formato: 'Nativo (.rvt / .ifc)',
      conceptual: '-',
      anteproyecto: '-',
      detallado: '-',
      documentacion: '-',
      general: '-'
    };

    if (staticEl) {
      result.formato = 'Nativo (.rvt / .ifc)';
      result.conceptual = 'LOD 100 / TDI 1';
      result.anteproyecto = 'LOD 200 / TDI 1';
      result.detallado = `${staticEl.lod} / ${staticEl.tdi}`;
      result.documentacion = `${staticEl.lod} / ${staticEl.tdi}`;
      result.general = 'Definición estándar de elementos constructivos para coordinación BIM.';
    }

    if (!raw) return result;

    if (raw.startsWith('{') && raw.endsWith('}')) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.formato) result.formato = parsed.formato;
        if (parsed.conceptual) result.conceptual = parsed.conceptual;
        if (parsed.anteproyecto) result.anteproyecto = parsed.anteproyecto;
        if (parsed.detallado) result.detallado = parsed.detallado;
        if (parsed.documentacion) result.documentacion = parsed.documentacion;
        if (parsed.general) result.general = parsed.general;
        return result;
      } catch (e) {}
    }

    const clean = raw.replace(/[{}"]/g, '');
    const pairs = clean.split(',').map(p => p.trim());
    pairs.forEach(pair => {
      const [k, v] = pair.split(':').map(s => s ? s.trim() : '');
      if (k && v) {
        const kl = k.toLowerCase();
        if (kl.includes('format')) result.formato = v;
        else if (kl.includes('concept')) result.conceptual = v;
        else if (kl.includes('ante') || kl.includes('esquema')) result.anteproyecto = v;
        else if (kl.includes('detall') || kl.includes('desarroll')) result.detallado = v;
        else if (kl.includes('doc') || kl.includes('const')) result.documentacion = v;
        else if (kl.includes('gen') || kl.includes('nota')) result.general = v;
      }
    });

    if (result.general === '-' && !raw.includes(':')) {
      result.general = raw;
    }

    return result;
  };

  const disciplines = lodTdi.length > 0
    ? [...new Set(lodTdi.map(item => item.disciplina || item.discipline || 'General'))]
    : (specialties && specialties.length > 0 ? specialties.map(s => s.nombre || s.name) : ['General']);

  return (
    <div className="border border-[#1c1c19]/12 rounded-xl overflow-hidden my-3 w-full text-left bg-white shadow-sm">
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse table-fixed">
          <thead>
            <tr className="bg-[#0f4369] text-white">
              {visibleColumns.includes('disciplina') && (
                <th className="px-2.5 py-2.5 border-r border-white/15 text-[11px] font-semibold uppercase tracking-wider w-[120px]">
                  Disciplina
                </th>
              )}
              {visibleColumns.includes('elemento') && (
                <th className="px-2.5 py-2.5 border-r border-white/15 text-[11px] font-semibold uppercase tracking-wider w-[180px]">
                  Elemento / Sistema
                </th>
              )}
              {visibleColumns.includes('tdi') && (
                <th className="px-2 py-2.5 border-r border-white/15 text-[11px] font-semibold uppercase tracking-wider text-center w-[72px]">
                  TDI
                </th>
              )}
              {visibleColumns.includes('lod') && (
                <th className="px-2 py-2.5 border-r border-white/15 text-[11px] font-semibold uppercase tracking-wider text-center w-[78px]">
                  LOD
                </th>
              )}
              {visibleColumns.includes('formato') && (
                <th className="px-2 py-2.5 border-r border-white/15 text-[11px] font-semibold uppercase tracking-wider text-center w-[95px]">
                  Formato
                </th>
              )}
              {visibleColumns.includes('fase_conceptual') && (
                <th className="px-2 py-2.5 border-r border-white/15 text-[11px] font-semibold uppercase tracking-wider text-center w-[92px] bg-[#0c3654]">
                  {formatPhase('diseno_conceptual')}
                </th>
              )}
              {visibleColumns.includes('fase_anteproyecto') && (
                <th className="px-2 py-2.5 border-r border-white/15 text-[11px] font-semibold uppercase tracking-wider text-center w-[92px] bg-[#0c3654]">
                  {formatPhase('anteproyecto')}
                </th>
              )}
              {visibleColumns.includes('fase_detallado') && (
                <th className="px-2 py-2.5 border-r border-white/15 text-[11px] font-semibold uppercase tracking-wider text-center w-[92px] bg-[#0c3654]">
                  {formatPhase('diseno_detallado')}
                </th>
              )}
              {visibleColumns.includes('fase_documentacion') && (
                <th className="px-2 py-2.5 border-r border-white/15 text-[11px] font-semibold uppercase tracking-wider text-center w-[92px] bg-[#0c3654]">
                  {formatPhase('documentacion')}
                </th>
              )}
              {visibleColumns.includes('notas') && (
                <th className="px-2.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider min-w-[140px]">
                  Notas / Requisitos
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1c1c19]/10">
            {disciplines.map((discipline, dIdx) => {
              const discItems = lodTdi.filter(item => (item.disciplina || item.discipline || 'General') === discipline);
              const itemsToRender = discItems.length > 0
                ? discItems
                : STATIC_ELEMENTS.filter(el => el.discipline.toLowerCase() === discipline.toLowerCase());

              const isExpanded = lodExpandedDisciplines[discipline] ?? true;
              const hasMultiple = itemsToRender.length > 3;

              return (
                <React.Fragment key={dIdx}>
                  <tr className="bg-[#f6f3ee] border-y border-[#1c1c19]/12">
                    <td colSpan={visibleColumns.length} className="px-3 py-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#0f4369] text-[11px] uppercase tracking-wider">
                          Disciplina: {discipline}
                        </span>
                        {hasMultiple && (
                          <button
                            type="button"
                            onClick={() => toggleLodDiscipline(discipline)}
                            className="no-print text-[11px] font-semibold text-[#0f4369] hover:bg-[#0f4369] hover:text-white px-2.5 py-0.5 bg-white border border-[#1c1c19]/12 rounded-md shadow-sm transition-colors"
                          >
                            {isExpanded ? 'Colapsar' : `Expandir (${itemsToRender.length})`}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>

                  {isExpanded && itemsToRender.map((row, rIdx) => {
                    const elName = row.elemento || row.element_name || row.nombre || row.name || row.element || 'Elemento General';
                    const tdiVal = row.tdi || row.tdi_level || row.nivel_tdi || 'TDI 2';
                    const lodVal = row.lod || row.lod_level || row.nivel_lod || 'LOD 300';
                    const staticEl = STATIC_ELEMENTS.find(el => el.discipline === discipline && el.element === elName);
                    const parsed = parseNotes(row.notas || row.notes || row.descripcion || '', staticEl);

                    return (
                      <tr key={row.id || rIdx} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-[#fcf9f4]'}>
                        {visibleColumns.includes('disciplina') && (
                          <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[11px] font-medium text-[#72777f]">
                            {discipline}
                          </td>
                        )}
                        {visibleColumns.includes('elemento') && (
                          <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[11px] font-semibold text-[#1c1c19]">
                            {elName}
                          </td>
                        )}
                        {visibleColumns.includes('tdi') && (
                          <td className="px-1.5 py-2 border-r border-[#1c1c19]/10 text-[11px] text-center font-semibold">
                            <span className="bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded-md border border-blue-200 font-mono text-[11px]">
                              {tdiVal}
                            </span>
                          </td>
                        )}
                        {visibleColumns.includes('lod') && (
                          <td className="px-1.5 py-2 border-r border-[#1c1c19]/10 text-[11px] text-center font-semibold">
                            <span className="bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded-md border border-indigo-200 font-mono text-[11px]">
                              {lodVal}
                            </span>
                          </td>
                        )}
                        {visibleColumns.includes('formato') && (
                          <td className="px-1.5 py-2 border-r border-[#1c1c19]/10 text-[11px] text-center text-[#72777f] font-mono">
                            {parsed.formato}
                          </td>
                        )}
                        {visibleColumns.includes('fase_conceptual') && (
                          <td className="px-1.5 py-2 border-r border-[#1c1c19]/10 text-[11px] text-center font-mono">
                            <span className={`px-1.5 py-0.5 rounded-md border text-[11px] inline-block ${getPhaseColor(discipline, parsed.conceptual)}`}>
                              {parsed.conceptual}
                            </span>
                          </td>
                        )}
                        {visibleColumns.includes('fase_anteproyecto') && (
                          <td className="px-1.5 py-2 border-r border-[#1c1c19]/10 text-[11px] text-center font-mono">
                            <span className={`px-1.5 py-0.5 rounded-md border text-[11px] inline-block ${getPhaseColor(discipline, parsed.anteproyecto)}`}>
                              {parsed.anteproyecto}
                            </span>
                          </td>
                        )}
                        {visibleColumns.includes('fase_detallado') && (
                          <td className="px-1.5 py-2 border-r border-[#1c1c19]/10 text-[11px] text-center font-mono font-semibold">
                            <span className={`px-1.5 py-0.5 rounded-md border text-[11px] inline-block ${getPhaseColor(discipline, parsed.detallado)}`}>
                              {parsed.detallado}
                            </span>
                          </td>
                        )}
                        {visibleColumns.includes('fase_documentacion') && (
                          <td className="px-1.5 py-2 border-r border-[#1c1c19]/10 text-[11px] text-center font-mono font-semibold">
                            <span className={`px-1.5 py-0.5 rounded-md border text-[11px] inline-block ${getPhaseColor(discipline, parsed.documentacion)}`}>
                              {parsed.documentacion}
                            </span>
                          </td>
                        )}
                        {visibleColumns.includes('notas') && (
                          <td className="px-2.5 py-2 text-[11px] text-[#72777f] leading-snug">
                            {parsed.general}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
export default LodMatrixTable;
