import React, { useRef } from 'react';
import { Save, CheckCircle2, CloudOff } from 'lucide-react';

export const PreBEPPageSlicer = ({
  pageHeights,
  setPageHeights,
  contentHeightMm,
  configSaveStatus,
  addPage,
  deletePage,
  resetPages,
  handlePageHeightChange,
  renderedDocument
}) => {
  const isDragging = useRef(false);
  const dragIdx = useRef(null);
  const startY = useRef(0);
  const startH = useRef(0);

  const startDrag = (e, idx) => {
    e.preventDefault();
    isDragging.current = true;
    dragIdx.current = idx;
    startY.current = e.clientY;
    startH.current = pageHeights[idx];

    const onMouseMove = (moveEvent) => {
      if (!isDragging.current) return;
      const deltaPx = moveEvent.clientY - startY.current;
      // 1px ≈ 0.264583 mm (en 96 DPI: 1in = 25.4mm, 96px = 25.4mm → 1px = 25.4/96 mm)
      const deltaMm = deltaPx * (25.4 / 96);
      const newHeight = Math.max(50, Math.round((startH.current + deltaMm) * 10) / 10);

      setPageHeights(prev => {
        const next = [...prev];
        next[dragIdx.current] = newHeight;
        return next;
      });
    };

    const onMouseUp = () => {
      isDragging.current = false;
      dragIdx.current = null;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  // Calcular offsets acumulados de contenido visible
  const offsets = [];
  let currentOffset = 0;
  for (let i = 0; i < pageHeights.length; i++) {
    offsets.push(currentOffset);
    currentOffset += pageHeights[i];
  }

  return (
    <div className="flex-1 overflow-y-auto w-full py-10 px-4 flex flex-col items-center print:p-0 print:block print:overflow-visible prebep-pages-scroll scroll-smooth bg-[#f6f3ee]">

      {/* PANEL DE CONTROL DE ENCUADRE (PÁGINAS) */}
      <div className="no-print bg-white border border-[#1c1c19]/12 rounded-xl px-5 py-4 mb-6 shadow-sm w-[215.9mm] flex flex-wrap justify-between items-center gap-4">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold text-[#0f4369]">
              Control de Encuadre / Páginas
            </span>
            {configSaveStatus === 'saving' && (
              <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md font-medium animate-pulse">
                <Save size={11} className="animate-spin" /> Guardando...
              </span>
            )}
            {configSaveStatus === 'saved' && (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-medium">
                <CheckCircle2 size={11} /> Guardado
              </span>
            )}
            {configSaveStatus === 'error' && (
              <span className="inline-flex items-center gap-1 text-[11px] text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-md font-medium">
                <CloudOff size={11} /> Error al guardar
              </span>
            )}
          </div>
          <span className="text-[11px] text-[#72777f]">
            {pageHeights.length} página{pageHeights.length !== 1 ? 's' : ''} · Guardado automático en la nube. Para imprimir: márgenes en "Ninguno" y sin cabeceras/pies.
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={addPage}
            className="px-3 py-1.5 bg-[#0f4369] text-white rounded-lg text-xs font-semibold hover:bg-[#0c3654] transition-colors shadow-sm"
          >
            + Agregar Página
          </button>
          <button
            onClick={() => deletePage(pageHeights.length - 1)}
            className="px-3 py-1.5 bg-white text-red-600 border border-red-200 rounded-lg text-xs font-semibold hover:bg-red-50 transition-colors disabled:opacity-40"
            disabled={pageHeights.length <= 1}
          >
            - Eliminar Última
          </button>
          <button
            onClick={resetPages}
            className="px-3 py-1.5 bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg text-xs font-semibold hover:bg-[#ebe6de] transition-colors"
          >
            Restablecer
          </button>
        </div>
      </div>

      {/* VISTA NATIVA SOLO PARA IMPRESIÓN */}
      <div className="hidden print:block w-[215.9mm] mx-auto bg-white" style={{ paddingLeft: '20mm', paddingRight: '20mm', boxSizing: 'border-box' }}>
        {renderedDocument}
      </div>

      {/* RENDERIZADO DE LAS PÁGINAS COMO VIEWPORTS (Solo Pantalla) */}
      <div className="print:hidden w-full flex flex-col items-center gap-6">
        {pageHeights.map((height, idx) => {
          const offsetY = offsets[idx];
          const isLast = idx === pageHeights.length - 1;
          const isEmpty = contentHeightMm > 0 && offsetY >= contentHeightMm + 20;

          return (
            <div
              key={idx}
              id={`page-${idx}`}
              className={`flex flex-col items-center page-container no-break ${isLast ? 'last-page' : 'normal-page'} ${isEmpty ? 'empty-page' : ''}`}
              style={isEmpty ? { opacity: 0.45 } : undefined}
            >
              {isEmpty && (
                <div className="no-print bg-red-600 text-white text-[11px] font-semibold px-3 py-1 rounded-lg mb-2 shadow-sm">
                  Página vacía · No se incluirá en la impresión
                </div>
              )}

              {/* Contenedor Físico de Página (Dimensiones Carta) */}
              <div
                className="page-wrapper relative bg-white overflow-hidden shadow-md rounded-sm border border-[#1c1c19]/10"
                style={{
                  width: '215.9mm',
                  height: `${height}mm`,
                  '--page-print-height': `${height}mm`,
                  boxSizing: 'border-box'
                }}
              >
                {/* Contenedor de clip interno */}
                <div
                  className="absolute left-0 right-0 page-clip-inner"
                  style={{
                    top: `-${offsetY}mm`,
                    paddingLeft: '20mm',
                    paddingRight: '20mm',
                    boxSizing: 'border-box',
                    width: '100%'
                  }}
                >
                  {renderedDocument}
                </div>

                {/* Numeración de página n/n */}
                <div className="absolute bottom-[10mm] right-[20mm] text-[11px] font-medium text-[#72777f] font-mono">
                  Página {idx + 1} / {pageHeights.length}
                </div>
              </div>

              {/* BARRA DE CORTE INTERACTIVA / ARRASTRE */}
              <div className="no-print w-[215.9mm] flex items-center justify-between py-2 px-3 bg-[#1c1c19] text-white text-[11px] rounded-b-lg mt-1 shadow-sm">
                <span className="font-semibold text-[#fcf9f4]">
                  Página {idx + 1} · Alto: {height} mm
                </span>

                <div
                  onMouseDown={(e) => startDrag(e, idx)}
                  className="flex-1 mx-4 flex items-center justify-center cursor-row-resize group/drag py-1 relative"
                  title="Arrastra para ajustar el alto de corte de esta página"
                >
                  <div className="w-full h-[3px] bg-white/25 group-hover/drag:bg-sky-400 transition-colors rounded-full"></div>
                  <span className="absolute bg-[#0f4369] text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-md opacity-0 group-hover/drag:opacity-100 transition-opacity pointer-events-none shadow-sm">
                    Arrastrar para ajustar
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => handlePageHeightChange(idx, e.target.value)}
                    step="5"
                    min="50"
                    max="600"
                    className="w-16 bg-white text-[#1c1c19] px-2 py-0.5 rounded-md text-[11px] font-semibold text-center outline-none"
                  />
                  <span className="text-[11px] text-white/60">mm</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
export default PreBEPPageSlicer;
