import React, { useState } from 'react';
import { X, Sparkles, Check, Copy, AlertCircle, Loader2, Save } from 'lucide-react';
import { projectService } from '../../services/projectService';

export default function AiLodTdiFillModal({ isOpen, onClose, projectId, onComplete }) {
  const [jsonInput, setJsonInput] = useState('');
  const [error, setError] = useState(null);
  const [isPopulating, setIsPopulating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  if (!isOpen) return null;

  const promptTemplate = `Genera un JSON con los elementos de la matriz LOD y TDI para este proyecto.
El JSON debe ser un arreglo de objetos, donde cada objeto represente un elemento con el siguiente formato estricto:

[
  {
    "discipline": "Estructura",
    "element": "Columnas",
    "abbreviation": "CLM",
    "esquema": { "aem": "ARQ", "lod": 200 },
    "anteproyecto": { "aem": "ARQ", "lod": 300 },
    "finales": { "aem": "EST", "lod": 350 },
    "notes": "Notas adicionales del elemento"
  }
]

Devuelve SOLO un bloque de código JSON válido, sin explicaciones ni texto adicional.`;

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(promptTemplate).then(() => {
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
        throw new Error("El JSON debe ser un arreglo (array) de objetos.");
      }

      if (parsed.length === 0) {
        throw new Error("El arreglo JSON está vacío.");
      }

      const first = parsed[0];
      if (!first.discipline || !first.element) {
        throw new Error("Cada objeto debe contener al menos 'discipline' y 'element'.");
      }

      setPreviewData(parsed);
    } catch (err) {
      setError("Error al parsear JSON. Asegúrate de copiar solo el formato JSON válido. Detalles: " + err.message);
    }
  };

  const handleSave = async () => {
    if (!previewData || previewData.length === 0) return;
    setIsPopulating(true);
    setError(null);
    try {
      const elementsToSave = previewData.map(item => {
        const notesObj = {
          esquema: item.esquema || { aem: '', lod: '' },
          anteproyecto: item.anteproyecto || { aem: '', lod: '' },
          finales: item.finales || { aem: '', lod: '' },
          text: item.notes || '',
          abbreviation: item.abbreviation || ''
        };

        const maxLod = Math.max(
          parseInt(notesObj.esquema.lod) || 0,
          parseInt(notesObj.anteproyecto.lod) || 0,
          parseInt(notesObj.finales.lod) || 0
        );

        return {
          discipline: item.discipline,
          element_name: item.element,
          lod: maxLod === 0 ? 100 : maxLod,
          tdi: [],
          notes: JSON.stringify(notesObj)
        };
      });

      await projectService.saveLodTdiMatrixBatch(projectId, elementsToSave);

      if (onComplete) {
        await onComplete();
      }
      onClose();
    } catch (err) {
      console.error(err);
      setError("Error al guardar en base de datos: " + err.message);
    } finally {
      setIsPopulating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#1c1c19]/45 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-xl w-full max-w-4xl my-8 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#1c1c19]/10 bg-[#0f4369] text-white flex justify-between items-center flex-none">
          <div className="flex items-center gap-3">
            <Sparkles size={20} className="text-amber-300" />
            <h3 className="text-base font-semibold">Co-piloto IA: Importar Matriz LOD / TDI</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-6 bg-[#fcf9f4]">
          {/* Step 1 */}
          <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2.5 border-b border-[#1c1c19]/10 pb-2.5">
              <span className="bg-[#0f4369] text-white font-semibold text-[11px] px-2.5 py-0.5 rounded-full">Paso 1</span>
              <h4 className="text-sm font-semibold text-[#1c1c19]">Copiar prompt base</h4>
            </div>
            <p className="text-xs text-[#72777f]">
              Copia este prompt y úsalo en tu IA para generar los elementos con el formato correcto.
            </p>
            <div className="relative">
              <textarea
                readOnly
                value={promptTemplate}
                className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg p-4 text-[11px] font-mono text-[#1c1c19] focus:outline-none min-h-[150px] max-h-[250px] custom-scrollbar"
              />
              <button
                onClick={handleCopyPrompt}
                className={`absolute right-3 bottom-3 px-3.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm ${
                  copied ? 'bg-emerald-600 text-white' : 'bg-[#1c1c19] text-white hover:bg-[#0f4369]'
                }`}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? 'Copiado' : 'Copiar prompt'}
              </button>
            </div>
          </div>

          {/* Step 2 */}
          <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#1c1c19]/10 pb-2.5">
              <span className="bg-[#0f4369] text-white font-semibold text-[11px] px-2.5 py-0.5 rounded-full">Paso 2</span>
              <h4 className="text-sm font-semibold text-[#1c1c19]">Pegar JSON generado</h4>
            </div>
            <p className="text-xs text-[#72777f]">Pega aquí la respuesta en formato JSON de la IA.</p>
            <textarea
              value={jsonInput}
              onChange={(e) => {
                setJsonInput(e.target.value);
                setError(null);
                setPreviewData(null);
              }}
              placeholder="Pega el JSON aquí..."
              className={`w-full bg-white border rounded-lg p-4 text-xs font-mono focus:outline-none min-h-[180px] max-h-[360px] custom-scrollbar transition-colors ${
                error ? 'border-red-400 focus:border-red-500' : 'border-[#1c1c19]/15 focus:border-[#0f4369]'
              }`}
            />

            {error && (
              <div className="flex items-center gap-2 text-red-700 bg-red-50 p-3 rounded-lg border border-red-200 text-xs font-medium">
                <AlertCircle size={15} className="shrink-0" />
                {error}
              </div>
            )}

            <button
              onClick={handleValidate}
              disabled={!jsonInput.trim()}
              className="w-full flex justify-center items-center gap-2 py-2.5 bg-[#f6f3ee] border border-[#1c1c19]/15 rounded-lg text-[#1c1c19] font-semibold text-xs hover:bg-[#e5e2dd] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Validar JSON
            </button>
          </div>

          {/* Step 3 */}
          {previewData && (
            <div className="bg-white border border-emerald-200 rounded-xl p-5 shadow-sm space-y-4 animate-in fade-in slide-in-from-bottom-4">
              <div className="flex items-center gap-2.5 border-b border-emerald-100 pb-2.5">
                <span className="bg-emerald-600 text-white font-semibold text-[11px] px-2.5 py-0.5 rounded-full">Paso 3</span>
                <h4 className="text-sm font-semibold text-[#1c1c19]">Confirmar importación</h4>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                <p className="text-xs font-semibold text-emerald-800 mb-1">JSON validado correctamente</p>
                <p className="text-xs text-emerald-700">Se detectaron <strong>{previewData.length}</strong> elementos para importar.</p>
                <ul className="list-disc pl-4 mt-2 text-xs text-emerald-700 font-mono space-y-0.5">
                  {previewData.slice(0, 3).map((item, idx) => (
                    <li key={idx}>{item.discipline} — {item.element}</li>
                  ))}
                  {previewData.length > 3 && <li>... y {previewData.length - 3} más</li>}
                </ul>
              </div>

              <button
                onClick={handleSave}
                disabled={isPopulating}
                className="w-full flex justify-center items-center gap-2 py-3 bg-[#0f4369] text-white rounded-lg text-xs font-semibold shadow-sm hover:bg-[#0b3350] transition-colors disabled:opacity-50"
              >
                {isPopulating ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Guardando matriz...
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    Importar elementos
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
