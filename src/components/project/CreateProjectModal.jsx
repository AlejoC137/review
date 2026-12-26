import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, FolderPlus, Briefcase, Calendar, User, Loader2, FileText, Info, Upload, Download, CheckCircle2 } from 'lucide-react';
import { lifecycleService } from '../../services/lifecycleService';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { JSON_TEMPLATES, getJsonTemplateById } from '../../data/templates';
import { projectExporterService } from '../../services/projectExporterService';

export default function CreateProjectModal({ isOpen, onClose, onProjectCreated }) {
  const { user, isAdmin } = useAuth();
  const { t } = useTranslation();
  const fileInputRef = useRef(null);

  const [projectName, setProjectName] = useState('');
  const [responsibleParty, setResponsibleParty] = useState('');
  const [description, setDescription] = useState('');
  const [lifecycles, setLifecycles] = useState(JSON_TEMPLATES);
  const [selectedLifecycleId, setSelectedLifecycleId] = useState(JSON_TEMPLATES[0].id);
  const [loadingLifecycles, setLoadingLifecycles] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const loadAllTemplates = () => {
    const savedCustom = JSON.parse(localStorage.getItem('custom_json_templates') || '[]');
    return [
      ...JSON_TEMPLATES,
      ...savedCustom
    ];
  };

  useEffect(() => {
    if (!isOpen) return;

    setProjectName('');
    setDescription('');
    setErrorMsg(null);
    setSuccessMsg(null);
    setResponsibleParty(user?.name || user?.mail || 'Equipo BIM');

    const allTemplates = loadAllTemplates();
    setLifecycles(allTemplates);
    setSelectedLifecycleId(allTemplates[0]?.id || JSON_TEMPLATES[0].id);
    setLoadingLifecycles(false);
  }, [isOpen, user]);

  // Handle uploading custom JSON file
  const handleFileUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const jsonContent = JSON.parse(e.target?.result);
        if (!jsonContent || typeof jsonContent !== 'object') {
          throw new Error('El archivo no contiene una plantilla JSON válida.');
        }

        const templateName = jsonContent.name || file.name.replace('.json', '');
        const isValidUUID = (str) => typeof str === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
        const newTemplate = {
          id: (jsonContent.id && isValidUUID(jsonContent.id)) ? jsonContent.id : crypto.randomUUID(),
          name: `[JSON CUSTOM] ${templateName.toUpperCase()}`,
          category: jsonContent.category || 'Personalizada (JSON)',
          description: jsonContent.description || `Plantilla cargada desde el archivo ${file.name}`,
          is_blank: Boolean(jsonContent.is_blank),
          stages: Array.isArray(jsonContent.stages) ? jsonContent.stages : [],
          peb_info: jsonContent.peb_info || {}
        };

        const existingCustom = JSON.parse(localStorage.getItem('custom_json_templates') || '[]');
        const updatedCustom = [...existingCustom.filter(t => t.id !== newTemplate.id), newTemplate];
        localStorage.setItem('custom_json_templates', JSON.stringify(updatedCustom));

        setLifecycles(prev => [...prev.filter(t => t.id !== newTemplate.id), newTemplate]);
        setSelectedLifecycleId(newTemplate.id);
        setSuccessMsg(`Plantilla "${templateName}" cargada exitosamente desde JSON.`);
        setErrorMsg(null);
      } catch (err) {
        console.error("Error al procesar archivo JSON:", err);
        setErrorMsg(`Error al procesar el JSON: ${err.message}`);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Download sample JSON template
  const handleDownloadSampleJson = () => {
    const sampleData = {
      name: "Mi Plantilla BIM Personalizada",
      category: "Infraestructura / Personalizado",
      description: "Plantilla personalizada de ciclo de vida en formato JSON.",
      stages: [
        { name: "Fase 1: Diagnóstico y Alcance", order_index: 1, estimated_days: 15 },
        { name: "Fase 2: Coordinación BIM 3D", order_index: 2, estimated_days: 45 },
        { name: "Fase 3: Entrega Final & As-Built", order_index: 3, estimated_days: 30 }
      ],
      peb_info: {
        client: "Cliente Personalizado",
        code: "CUSTOM-2026",
        location: "Medellín, Colombia",
        department: "Antioquia",
        city: "Medellín",
        scope: "Alcance definido mediante archivo JSON",
        typology: "Uso Mixto",
        modules: ["Arquitectura", "Estructuras", "Hidrosanitario"],
        lot_area: 2500,
        sales_area: 1200,
        built_area: 2000,
        circulation_area: 300,
        occupied_area: 800,
        additional_info: "Cargado automáticamente mediante plantilla JSON importada.",
        software_principal: "Revit",
        version_software: "2025",
        uso_del_modelo: "Coordinación y Extracción de Cantidades",
        entorno_comun_de_datos_cde: "Autodesk Construction Cloud"
      }
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(sampleData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "plantilla_ejemplo_bim.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!projectName.trim()) {
      setErrorMsg('El nombre del proyecto es obligatorio.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const activeLifecycleId = selectedLifecycleId || JSON_TEMPLATES[0].id;
      const selectedTemplate = lifecycles.find(t => t.id === activeLifecycleId) || getJsonTemplateById(activeLifecycleId);

      const newProject = await lifecycleService.createProject({
        name: projectName.trim(),
        description: description.trim() || (selectedTemplate?.is_blank ? "" : selectedTemplate?.description) || undefined,
        lifecycle_id: activeLifecycleId,
        status: 'active',
        responsible_party: responsibleParty.trim() || 'Equipo BIM',
        id_user: user?.id || localStorage.getItem('custom_user_id')
      });

      if (newProject?.id && selectedTemplate) {
        await projectExporterService.importProjectFromJson(newProject.id, selectedTemplate);
      }

      if (onProjectCreated) {
        await onProjectCreated(newProject);
      }
      onClose();
    } catch (err) {
      console.error("Error al crear proyecto:", err);
      setErrorMsg(err.message || 'Ocurrió un error al crear el proyecto. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const modalContent = (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-[#1c1c19]/45 backdrop-blur-sm p-4 transition-opacity animate-fadeIn">
      <div
        className="bg-white border border-[#1c1c19]/12 rounded-2xl w-full max-w-lg shadow-2xl relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex justify-between items-center border-b border-[#1c1c19]/12 bg-[#0f4369] text-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/15 text-white rounded-xl flex items-center justify-center">
              <FolderPlus size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight leading-tight">
                Crear Nuevo Proyecto
              </h2>
              <span className="text-xs text-white/75">
                Configuración inicial
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="hover:bg-white/15 p-2 rounded-lg transition-colors text-white/80 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Hidden File Input for Custom JSON Upload */}
        <input
          type="file"
          ref={fileInputRef}
          accept=".json"
          onChange={handleFileUpload}
          className="hidden"
        />

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 bg-[#fcf9f4]">
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 rounded-lg text-red-700 px-4 py-3 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 px-4 py-3 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Nombre del Proyecto */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1c1c19] flex items-center gap-1.5">
              <Briefcase size={14} className="text-[#0f4369]" />
              Nombre del Proyecto <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Ej: Hotel Click Clack Torre B"
              className="w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#1c1c19] placeholder:text-[#72777f]/70 focus:outline-none focus:ring-2 focus:ring-[#0f4369]/15 focus:border-[#0f4369] transition-all"
            />
          </div>

          {/* Plantilla / Ciclo de Vida */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <label className="text-xs font-semibold text-[#1c1c19] flex items-center gap-1.5">
                <Calendar size={14} className="text-[#0f4369]" />
                Plantilla de Ciclo de Vida
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0f4369] text-white rounded-md text-[11px] font-semibold hover:bg-[#0c3654] transition-all shadow-sm cursor-pointer"
                  title="Cargar plantilla desde archivo JSON en tu equipo"
                >
                  <Upload size={12} />
                  <span>Cargar JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSampleJson}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white text-[#1c1c19] border border-[#1c1c19]/12 rounded-md text-[11px] font-semibold hover:bg-[#f6f3ee] transition-all cursor-pointer"
                  title="Descargar archivo JSON de plantilla de ejemplo"
                >
                  <Download size={12} />
                  <span>Ejemplo JSON</span>
                </button>
              </div>
            </div>
            {loadingLifecycles ? (
              <div className="flex items-center gap-2 py-2.5 px-3.5 bg-white border border-[#1c1c19]/12 rounded-lg text-xs text-[#72777f]">
                <Loader2 size={14} className="animate-spin text-[#0f4369]" />
                Cargando plantillas...
              </div>
            ) : (
              <>
                <select
                  value={selectedLifecycleId}
                  onChange={(e) => setSelectedLifecycleId(e.target.value)}
                  className="w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-[#0f4369]/15 focus:border-[#0f4369] transition-all cursor-pointer"
                >
                  {lifecycles.map((lc) => (
                    <option key={lc.id} value={lc.id}>
                      {lc.name ? lc.name : `Plantilla ${lc.id.split('-')[0]}`}
                    </option>
                  ))}
                </select>
                {(() => {
                  const currentTmpl = lifecycles.find(t => t.id === selectedLifecycleId) || getJsonTemplateById(selectedLifecycleId);
                  if (!currentTmpl || !currentTmpl.description) return null;
                  return (
                    <div className="mt-2 p-3 bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-lg flex items-start gap-2">
                      <Info size={14} className="text-[#0f4369] shrink-0 mt-0.5" />
                      <p className="text-xs text-[#72777f] leading-relaxed">
                        {currentTmpl.description}
                      </p>
                    </div>
                  );
                })()}
              </>
            )}
          </div>

          {/* Responsable del Proyecto */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1c1c19] flex items-center gap-1.5">
              <User size={14} className="text-[#0f4369]" />
              Responsable / Equipo
            </label>
            <input
              type="text"
              value={responsibleParty}
              onChange={(e) => setResponsibleParty(e.target.value)}
              placeholder="Ej: Arq. Alejandro / Equipo BIM"
              className="w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#1c1c19] placeholder:text-[#72777f]/70 focus:outline-none focus:ring-2 focus:ring-[#0f4369]/15 focus:border-[#0f4369] transition-all"
            />
          </div>

          {/* Descripción */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1c1c19] flex items-center gap-1.5">
              <FileText size={14} className="text-[#0f4369]" />
              Descripción (Opcional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Breve descripción del alcance, uso u objetivos..."
              className="w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm text-[#1c1c19] placeholder:text-[#72777f]/70 focus:outline-none focus:ring-2 focus:ring-[#0f4369]/15 focus:border-[#0f4369] transition-all resize-none"
            />
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#1c1c19]/12">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 bg-white text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg text-xs font-semibold hover:bg-[#f6f3ee] transition-all disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-[#0f4369] text-white rounded-lg text-xs font-semibold hover:bg-[#0c3654] shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Creando...</span>
                </>
              ) : (
                <>
                  <Plus size={15} />
                  <span>Crear Proyecto</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
