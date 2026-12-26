import React, { useState, useEffect } from 'react';
import { X, Sparkles, Copy, Check, Save } from 'lucide-react';

export default function AiMarketingFillModal({ isOpen, onClose, materialType, materialTitle, currentData, onImport }) {
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [previewData, setPreviewData] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setGeneratedPrompt(buildAiPrompt());
      setJsonInput('');
      setPreviewData(null);
      setError(null);
    }
  }, [isOpen, materialType, materialTitle]);

  const buildAiPrompt = () => {
    return `Actúa como un diseñador experto y genera la estructura JSON para un material de marketing de tipo "${materialType}" titulado "${materialTitle}".

### FORMATO REQUERIDO:
Debes devolver estrictamente un objeto JSON con esta estructura exacta, no añadas comillas de markdown (\`\`\`) ni texto introductorio:

{
  "width_cm": "8.5",
  "height_cm": "5.5",
  "sides": {
    "A": {
      "bg_color": "#ffffff",
      "bg_image": "",
      "bg_size": "cover",
      "elements": [
        {
          "id": "texto_1",
          "type": "text",
          "content": "TITULO PRINCIPAL",
          "x": 20,
          "y": 30,
          "width": 200,
          "height": 40,
          "fontSize": 24,
          "fontWeight": "900",
          "color": "#1c1c19",
          "textAlign": "left",
          "fontFamily": "sans-serif"
        }
      ]
    },
    "B": {
      "bg_color": "#0f4369",
      "bg_image": "",
      "bg_size": "cover",
      "elements": []
    }
  }
}

### INSTRUCCIONES:
1. Adapta el "width_cm" y "height_cm" a medidas estándar apropiadas para el formato (${materialType}).
2. El lado A suele ser la cara principal (título, eslogan, logo/nombre).
3. El lado B suele ser la información de contacto o detalles.
4. Distribuye correctamente las coordenadas (x, y) asumiendo una resolución aproximada de 40 píxeles por centímetro.
5. Utiliza tipografías con pesos "300", "400", "700" o "900".
6. Utiliza códigos hexadecimales (ej. #0f4369) para "bg_color" y "color".
7. Inventa textos atractivos de ejemplo basados en el título "${materialTitle}".`;
  };

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(generatedPrompt).then(() => {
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

      if (!parsed.sides || !parsed.sides.A || !parsed.width_cm) {
        throw new Error("El JSON debe contener la estructura correcta con 'width_cm', 'height_cm' y 'sides'.");
      }

      const generateId = () => Math.random().toString(36).substr(2, 9);
      if (parsed.sides.A.elements) parsed.sides.A.elements.forEach(el => el.id = generateId());
      if (parsed.sides.B && parsed.sides.B.elements) parsed.sides.B.elements.forEach(el => el.id = generateId());

      setPreviewData(parsed);
    } catch (err) {
      setError("Error al parsear JSON. Asegúrate de copiar solo el formato JSON válido. Detalles: " + err.message);
    }
  };

  const handleApply = () => {
    if (previewData && onImport) {
      onImport(previewData);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#1c1c19]/45 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-xl w-full max-w-4xl my-8 flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#1c1c19]/10 bg-[#0f4369] text-white flex justify-between items-center flex-none">
          <div className="flex items-center gap-3">
            <Sparkles size={20} className="text-amber-300" />
            <div>
              <h3 className="text-base font-semibold">Co-piloto IA: Generar diseño</h3>
              <p className="text-xs text-white/75 font-mono">
                {materialTitle} ({materialType})
              </p>
            </div>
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
              <h4 className="text-sm font-semibold text-[#1c1c19]">Copiar prompt de generación</h4>
            </div>
            <div className="relative">
              <textarea
                readOnly
                value={generatedPrompt}
                className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg p-4 text-[11px] font-mono text-[#1c1c19] focus:outline-none min-h-[160px] max-h-[250px] custom-scrollbar"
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
              <h4 className="text-sm font-semibold text-[#1c1c19]">Pegar y validar formato JSON</h4>
            </div>

            <textarea
              value={jsonInput}
              onChange={e => { setJsonInput(e.target.value); setPreviewData(null); setError(null); }}
              placeholder="{ ... }"
              className="w-full bg-[#1c1c19] text-emerald-300 font-mono border border-[#1c1c19]/20 rounded-lg p-4 text-xs focus:outline-none min-h-[150px] custom-scrollbar"
            />

            {error && (
              <div className="p-3 bg-red-50 text-red-700 text-xs font-medium rounded-lg border border-red-200">
                {error}
              </div>
            )}

            {!previewData ? (
              <button
                onClick={handleValidate}
                disabled={!jsonInput.trim()}
                className="w-full py-2.5 bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#e5e2dd] disabled:opacity-50 transition-colors"
              >
                <Check size={15} /> Validar JSON
              </button>
            ) : (
              <div className="bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-semibold text-[#0f4369]">Vista previa del diseño</h5>
                  <span className="text-[11px] font-mono bg-white px-2.5 py-0.5 rounded-full border border-[#1c1c19]/10 text-[#1c1c19]">
                    {previewData.width_cm}cm × {previewData.height_cm}cm
                  </span>
                </div>

                <div className="text-xs text-[#0f4369] bg-sky-50 border border-sky-200 rounded-lg p-3 font-medium">
                  Se detectaron {(previewData.sides.A?.elements?.length || 0) + (previewData.sides.B?.elements?.length || 0)} elementos en el diseño.
                </div>

                <button
                  onClick={handleApply}
                  className="w-full py-3 bg-[#0f4369] text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#0b3350] transition-colors shadow-sm"
                >
                  <Save size={15} /> Aplicar diseño al canvas
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
