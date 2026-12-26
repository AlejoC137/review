import React from 'react';

export const TdiReferenceMatrix = () => {
  const tdiDefinitions = [
    { tdi: 'TDI 1', nivel: 'Básico', geom: 'LOD 100 - 200', desc: 'Información general de identificación, categoría y dimensiones aproximadas. Parámetros básicos de tipo.' },
    { tdi: 'TDI 2', nivel: 'Estándar', geom: 'LOD 300', desc: 'Definición de materiales, propiedades térmicas/acústicas generales, especificación técnica base y códigos de clasificación (Uniclass/Omniclass).' },
    { tdi: 'TDI 3', nivel: 'Avanzado', geom: 'LOD 350 - 400', desc: 'Datos del fabricante, modelo comercial, garantías, costos unitarios, secuencias de montaje y tolerancias de instalación.' },
    { tdi: 'TDI 4', nivel: 'As-Built / FM', geom: 'LOD 500', desc: 'Información para operación y mantenimiento (COBie), números de serie, fechas de instalación, manuales de mantenimiento y enlaces a fichas técnicas.' }
  ];

  return (
    <div className="bg-white border border-[#1c1c19]/12 rounded-xl overflow-hidden shadow-sm my-3 w-full text-left">
      <div className="bg-[#0f4369] text-white text-[10.5px] font-semibold uppercase tracking-wider px-3 py-2">
        DEFINICIÓN DE NIVELES TDI (TAMAÑO DE DETALLE DE INFORMACIÓN)
      </div>
      <div className="w-full overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#f6f3ee] text-[#1c1c19] border-b border-[#1c1c19]/12">
              <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider w-20">NIVEL TDI</th>
              <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider w-24">DENOMINACIÓN</th>
              <th className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold uppercase tracking-wider w-28">GEOMETRÍA TÍPICA</th>
              <th className="px-2.5 py-2 text-[10.5px] font-semibold uppercase tracking-wider">REQUISITOS DE INFORMACIÓN NO GEOMÉTRICA (DATOS)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1c1c19]/10">
            {tdiDefinitions.map((item, idx) => (
              <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#fcf9f4]/70'}>
                <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-bold text-[#0f4369] font-mono">{item.tdi}</td>
                <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-semibold text-[#1c1c19]">{item.nivel}</td>
                <td className="px-2.5 py-2 border-r border-[#1c1c19]/10 text-[10.5px] font-mono text-[#72777f]">{item.geom}</td>
                <td className="px-2.5 py-2 text-[10.5px] text-[#1c1c19]/85 leading-relaxed">{item.desc}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
export default TdiReferenceMatrix;
