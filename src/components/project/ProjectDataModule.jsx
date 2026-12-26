import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Info, Edit2, Save, X, Calendar, User, FileText,
  Layers, Users, Target, ClipboardList, Loader2, CheckCircle2, PlayCircle, AlertCircle,
  MapPin, LayoutGrid, CheckSquare, Plus, Trash2, Award, Cpu, Database, Monitor, Star, Download,
  GripVertical, ArrowUpRight, Sparkles
} from 'lucide-react';
import { lifecycleService } from '../../services/lifecycleService';
import { projectService } from '../../services/projectService';
import { areasService } from '../../services/areasService';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { projectExporterService } from '../../services/projectExporterService';
import LodTdiMatrix from './LodTdiMatrix';
import ProjectUnitsTab from './ProjectUnitsTab';
import ProjectObjectivesModule from './ProjectObjectivesModule';
import ProjectDeliveryScheduleTab from './ProjectDeliveryScheduleTab';
import SpecialtiesProjectTab from './SpecialtiesProjectTab';
import DeleteProjectModal from './DeleteProjectModal';

const defaultPebInfo = {
  client: 'Grupo Attia',
  code: 'CCWE-E2',
  location: 'Medellín, Antioquia',
  department: 'Antioquia',
  city: 'Medellín',
  scope: 'Desarrollo de diseños técnicos de la Etapa 2',
  typology: 'Uso Residencial',
  modules: ['Gimnasio', 'Zonas húmedas', 'Áreas sociales y de recreación'],
  lot_area: 5000.00,
  sales_area: 2500.00,
  built_area: 3500.00,
  circulation_area: 1000.00,
  additional_info: 'Proyecto piloto de resort turístico de lujo integrando técnicas tradicionales japonesas de madera con tecnología BIM moderna.',
  tdi_correlation: 'TDI_A (General Project Info)',
  oir_pir_compliance: 'Requisitos de Información Organizacional (OIR) y Requisitos de Información del Proyecto (PIR)',
  bim_uses: ['Coordinación 3D', 'Cuantificación 5D'],
  software_principal: 'Revit',
  version_software: '2025',
  uso_del_modelo: 'Coordinación 3D, Extracción de cantidades',
  entorno_comun_de_datos_cde: 'Autodesk Construction Cloud'
};

const emptyPebInfo = {
  client: '',
  code: '',
  location: '',
  department: '',
  city: '',
  scope: '',
  typology: '',
  modules: [],
  lot_area: 0,
  sales_area: 0,
  built_area: 0,
  circulation_area: 0,
  occupied_area: 0,
  additional_info: '',
  tdi_correlation: '',
  oir_pir_compliance: '',
  bim_uses: [],
  software_principal: '',
  version_software: '',
  uso_del_modelo: '',
  entorno_comun_de_datos_cde: ''
};

const DEFAULT_KPI_ORDER = [
  'subProjects',
  'staff',
  'requirements',
  'protocols',
  'contacts',
  'tasks'
];

const SW_ACCENTS = [
  { soft: 'bg-orange-50/70', badge: 'bg-orange-600', text: 'text-orange-700', ring: 'border-orange-200/80' },
  { soft: 'bg-sky-50/70', badge: 'bg-[#0f4369]', text: 'text-[#0f4369]', ring: 'border-sky-200/80' },
  { soft: 'bg-emerald-50/70', badge: 'bg-emerald-700', text: 'text-emerald-700', ring: 'border-emerald-200/80' },
  { soft: 'bg-amber-50/70', badge: 'bg-amber-600', text: 'text-amber-700', ring: 'border-amber-200/80' },
  { soft: 'bg-purple-50/70', badge: 'bg-purple-700', text: 'text-purple-700', ring: 'border-purple-200/80' },
  { soft: 'bg-cyan-50/70', badge: 'bg-cyan-700', text: 'text-cyan-700', ring: 'border-cyan-200/80' },
];

const reorderArray = (arr, fromIndex, toIndex) => {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= arr.length || toIndex >= arr.length) {
    return arr;
  }
  const next = [...arr];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
};

const readStoredOrder = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export default function ProjectDataModule({ project, onTabChange }) {
  const navigate = useNavigate();
  const { isAdmin, isBimManager } = useAuth();
  const canEdit = isAdmin || isBimManager;
  const [searchParams, setSearchParams] = useSearchParams();
  const [projectData, setProjectData] = useState(project || {});
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [subTab, setSubTab] = useState(searchParams.get('subtab') || 'resumen');

  // LocalStorage-persisted drag-and-drop ordering states (zero DB changes)
  const [kpiOrder, setKpiOrder] = useState(DEFAULT_KPI_ORDER);
  const [draggingKpi, setDraggingKpi] = useState(null);
  const [dragOverKpi, setDragOverKpi] = useState(null);

  const [softwareOrder, setSoftwareOrder] = useState([]);
  const [draggingSwId, setDraggingSwId] = useState(null);
  const [dragOverSwId, setDragOverSwId] = useState(null);

  const [draggingModuleIdx, setDraggingModuleIdx] = useState(null);
  const [draggingBimUseIdx, setDraggingBimUseIdx] = useState(null);

  useEffect(() => {
    if (project) {
      setProjectData(project);
    }
  }, [project]);

  useEffect(() => {
    const pid = project?.id || 'default';
    const savedKpi = readStoredOrder(`review_kpi_order_${pid}`);
    if (savedKpi) {
      const merged = [
        ...savedKpi.filter(id => DEFAULT_KPI_ORDER.includes(id)),
        ...DEFAULT_KPI_ORDER.filter(id => !savedKpi.includes(id))
      ];
      setKpiOrder(merged);
    } else {
      setKpiOrder(DEFAULT_KPI_ORDER);
    }

    const savedSwOrder = readStoredOrder(`review_sw_order_${pid}`);
    setSoftwareOrder(savedSwOrder || []);
  }, [project?.id]);

  useEffect(() => {
    const currentSubTab = searchParams.get('subtab');
    if (currentSubTab) {
      setSubTab(currentSubTab);
    }
  }, [searchParams]);

  const handleSubTabChange = (newSubTab) => {
    setSubTab(newSubTab);
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('subtab', newSubTab);
      return next;
    });
  };

  const [areasTotals, setAreasTotals] = useState({ covered: 0, uncovered: 0, gross: 0 });

  useEffect(() => {
    if (project?.id) {
      areasService.getAreas(project.id).then(data => {
        // Calcular totales usando el contexto "constructiva" por defecto
        const constructiva = data.filter(a => a.context_type === 'constructiva');
        const totals = constructiva.reduce((acc, a) => {
          const covered = parseFloat(a.built_area) || 0;
          const uncovered = parseFloat(a.uncovered_area) || 0;
          acc.covered += covered;
          acc.uncovered += uncovered;
          acc.gross += (covered + uncovered);
          return acc;
        }, { covered: 0, uncovered: 0, gross: 0 });
        setAreasTotals(totals);
      }).catch(console.error);
    }
  }, [project?.id]);

  // Multi-Software List States
  const [softwareList, setSoftwareList] = useState([]);
  const [loadingSoftware, setLoadingSoftware] = useState(false);
  const [editingSoftwareId, setEditingSoftwareId] = useState(null); // null = not editing, 'new' = adding new
  const [softwareForm, setSoftwareForm] = useState({
    id: null,
    software_principal: '',
    version_software: '',
    uso_del_modelo: '',
    entorno_comun_de_datos_cde: '',
    formatos: '',
    politica_version: '',
    es_software_primario: false
  });

  const defaultSoftwareList = [
    {
      id: 'default-1',
      software_principal: 'Revit',
      version_software: '2025',
      uso_del_modelo: 'Modelado BIM — Arquitectura, Estructura, Instalaciones, Protección contra incendios y Seguridad',
      entorno_comun_de_datos_cde: 'Autodesk Construction Cloud (ACC)',
      formatos: '.RVT',
      politica_version: 'Versión previa a la actualmente vigente. El equipo técnico define el periodo anual de actualización.',
      es_software_primario: true,
      orden: 0
    },
    {
      id: 'default-2',
      software_principal: 'Navisworks Manage',
      version_software: '2025',
      uso_del_modelo: 'Coordinación 3D y Detección de interferencias (Clash Detection) — Equipo BIM y Coordinación Técnica',
      entorno_comun_de_datos_cde: 'Autodesk Construction Cloud (ACC)',
      formatos: '.NWC / .NWF / .NWD',
      politica_version: 'Versión previa a la actualmente vigente.',
      es_software_primario: false,
      orden: 1
    }
  ];

  // PEB General Info States
  const [pebInfo, setPebInfo] = useState(null);
  const [isEditingPeb, setIsEditingPeb] = useState(false);
  const [pebForm, setPebForm] = useState({
    client: '',
    code: '',
    location: '',
    department: '',
    city: '',
    scope: '',
    typology: '',
    modules: [],
    lot_area: 0,
    circulation_area: 0,
    occupied_area_plataforma: 0,
    occupied_area_torre: 0,
    ic_norma: 0,
    io_norma_plataforma: 0,
    io_norma_torre: 0,
    additional_info: '',
    tdi_correlation: '',
    oir_pir_compliance: '',
    bim_uses: []
  });

  // Array inputs temp state
  const [newModule, setNewModule] = useState('');
  const [newBimUse, setNewBimUse] = useState('');

  // Stats states
  const [stats, setStats] = useState({
    subProjects: 0,
    staff: 0,
    requirements: 0,
    protocols: 0,
    contacts: 0,
    tasks: 0
  });
  const [loadingStats, setLoadingStats] = useState(false);

  // Edit form state for general projects
  const [form, setForm] = useState({
    name: '',
    description: '',
    finished: 'active',
    responsible_party: '',
    start_date: '',
    end_date: ''
  });

  const fetchFreshData = async () => {
    if (!project?.id) return;
    setLoading(true);
    try {
      if (project.id === 'kengo-kuma') {
        setProjectData({
          id: 'kengo-kuma',
          name: 'KENGO KUMA RESORT',
          description: 'Proyecto piloto de resort turístico de lujo integrando técnicas tradicionales japonesas de madera con tecnología BIM moderna.',
          finished: 'active',
          responsible_party: 'Kengo Kuma Associates / Arq. Alejandro',
          start_date: '2026-01-10',
          end_date: '2027-12-15'
        });
        setLoading(false);
        return;
      }

      const projects = await lifecycleService.getProjects();
      const found = projects.find(p => p.id === project.id);
      if (found) {
        setProjectData(found);
      }
    } catch (err) {
      console.error("Error fetching project data:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!project?.id) return;
    setLoadingStats(true);
    try {
      const [sp, staff, reqs, prot, cont, tasks] = await Promise.all([
        projectService.getSpaces(project.id).catch(() => []),
        projectService.getStaff(project.id).catch(() => []),
        projectService.getInformationRequirements(project.id).catch(() => []),
        projectService.getProtocols(project.id).catch(() => []),
        projectService.getDirectoryContacts(project.id).catch(() => []),
        projectService.getTasks(project.id).catch(() => [])
      ]);

      // Exclude reference requirements (project_id IS NULL) and Plantillas
      const projectReqs = (reqs || []).filter(r => r.project_id !== null && r.category !== 'Plantillas');

      setStats({
        subProjects: sp?.length || 0,
        staff: staff?.length || 0,
        requirements: projectReqs.length,
        protocols: prot?.length || 0,
        contacts: cont?.length || 0,
        tasks: tasks?.length || 0
      });
    } catch (err) {
      console.error("Error loading stats:", err);
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchPebInfo = async () => {
    if (!project?.id) return;
    const localKey = `peb_info_${project.id}`;
    const localSaved = localStorage.getItem(localKey);

    try {
      const { data, error } = await supabase
        .from('project_general_info')
        .select('*')
        .eq('project_id', project.id)
        .maybeSingle();

      if (error) throw error;
      const isDemoProject = project?.id === 'kengo-kuma' || project?.name?.toLowerCase().includes('demo');
      const fallbackInfo = isDemoProject ? defaultPebInfo : emptyPebInfo;

      if (data) {
        let dept = data.department;
        let cityVal = data.city;
        if (!dept && !cityVal && data.location && data.location.includes(',')) {
          const parts = data.location.split(',');
          cityVal = parts[0]?.trim() || '';
          dept = parts[1]?.trim() || '';
        }
        setPebInfo({
          ...fallbackInfo,
          ...data,
          department: dept || data.department || '',
          city: cityVal || data.city || ''
        });
      } else if (localSaved) {
        setPebInfo(JSON.parse(localSaved));
      } else {
        setPebInfo({
          project_id: project.id,
          ...fallbackInfo
        });
      }
    } catch (err) {
      console.warn("Using local fallback for PEB info:", err);
      const isDemoProject = project?.id === 'kengo-kuma' || project?.name?.toLowerCase().includes('demo');
      const fallbackInfo = isDemoProject ? defaultPebInfo : emptyPebInfo;
      if (localSaved) {
        setPebInfo(JSON.parse(localSaved));
      } else {
        setPebInfo({
          project_id: project.id,
          ...fallbackInfo
        });
      }
    }
  };

  useEffect(() => {
    fetchFreshData();
    fetchStats();
    fetchPebInfo();
    fetchSoftwareList();
  }, [project?.id]);

  const startEdit = () => {
    setForm({
      name: projectData.name || '',
      description: projectData.description || '',
      finished: projectData.finished || 'active',
      responsible_party: projectData.responsible_party || '',
      start_date: projectData.start_date || '',
      end_date: projectData.end_date || ''
    });
    setIsEditing(true);
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      if (projectData.id === 'kengo-kuma') {
        setProjectData({
          ...projectData,
          ...form
        });
        setIsEditing(false);
        alert("Datos de demostración actualizados localmente.");
        return;
      }

      const updated = await lifecycleService.updateProject(projectData.id, form);
      setProjectData({
        ...projectData,
        ...updated
      });
      setIsEditing(false);
      window.dispatchEvent(new CustomEvent('projectUpdated', { detail: updated }));
    } catch (err) {
      console.error("Error updating project:", err);
      alert("Error al actualizar los datos del proyecto.");
    } finally {
      setLoading(false);
    }
  };

  // ======================================================
  // MULTI-SOFTWARE CRUD FUNCTIONS
  // ======================================================

  const SOFT_LOCAL_KEY = () => `project_software_${project?.id}`;

  const fetchSoftwareList = async () => {
    if (!project?.id) return;
    setLoadingSoftware(true);
    const localKey = SOFT_LOCAL_KEY();
    try {
      const { data, error } = await supabase
        .from('project_software')
        .select('*')
        .eq('project_id', project.id)
        .order('orden', { ascending: true });

      if (error) throw error;
      if (data && data.length > 0) {
        setSoftwareList(data);
        localStorage.setItem(localKey, JSON.stringify(data));
      } else {
        const local = localStorage.getItem(localKey);
        setSoftwareList(local ? JSON.parse(local) : defaultSoftwareList);
      }
    } catch (err) {
      console.warn('fetchSoftwareList fallback:', err);
      const local = localStorage.getItem(localKey);
      setSoftwareList(local ? JSON.parse(local) : defaultSoftwareList);
    } finally {
      setLoadingSoftware(false);
    }
  };

  const orderedSoftwareList = useMemo(() => {
    if (!softwareOrder.length) return softwareList;
    const rank = new Map(softwareOrder.map((id, i) => [id, i]));
    return [...softwareList].sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id) : 9999;
      const rb = rank.has(b.id) ? rank.get(b.id) : 9999;
      return ra - rb;
    });
  }, [softwareList, softwareOrder]);

  const openAddSoftware = () => {
    setSoftwareForm({
      id: null,
      software_principal: '',
      version_software: '',
      uso_del_modelo: '',
      entorno_comun_de_datos_cde: '',
      formatos: '',
      politica_version: '',
      es_software_primario: false
    });
    setEditingSoftwareId('new');
    setTimeout(() => {
      const el = document.getElementById('software-form-container');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const openEditSoftware = (sw) => {
    setSoftwareForm({
      id: sw.id || null,
      software_principal: sw.software_principal || '',
      version_software: sw.version_software || '',
      uso_del_modelo: sw.uso_del_modelo || '',
      entorno_comun_de_datos_cde: sw.entorno_comun_de_datos_cde || '',
      formatos: sw.formatos || '',
      politica_version: sw.politica_version || '',
      es_software_primario: !!sw.es_software_primario,
      orden: sw.orden ?? 0
    });
    setEditingSoftwareId(sw.id);
    setTimeout(() => {
      const el = document.getElementById('software-form-container');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const cancelSoftwareEdit = () => {
    setEditingSoftwareId(null);
  };

  const handleSaveSoftwareEntry = async () => {
    if (!softwareForm.software_principal.trim()) {
      alert('El campo "Software Principal" es obligatorio.');
      return;
    }
    setLoadingSoftware(true);
    const localKey = SOFT_LOCAL_KEY();
    const isNew = editingSoftwareId === 'new';
    const newId = isNew ? crypto.randomUUID() : editingSoftwareId;
    const entry = {
      ...softwareForm,
      id: newId,
      project_id: project.id,
      orden: isNew ? softwareList.length : (softwareForm.orden ?? softwareList.findIndex(s => s.id === editingSoftwareId))
    };

    let updatedList;
    if (isNew) {
      updatedList = [...softwareList, entry];
    } else {
      updatedList = softwareList.map(s => s.id === editingSoftwareId ? entry : s);
    }

    setSoftwareList(updatedList);
    localStorage.setItem(localKey, JSON.stringify(updatedList));
    setEditingSoftwareId(null);

    try {
      const { error } = await supabase
        .from('project_software')
        .upsert({ ...entry }, { onConflict: 'id' })
        .select();
      if (error) throw error;
    } catch (err) {
      console.warn('Software save fallback (localStorage):', err);
    } finally {
      setLoadingSoftware(false);
    }
  };

  const handleDeleteSoftware = async (id) => {
    if (!window.confirm('¿Eliminar este software de la lista?')) return;
    const localKey = SOFT_LOCAL_KEY();
    const updatedList = softwareList.filter(s => s.id !== id);
    setSoftwareList(updatedList);
    localStorage.setItem(localKey, JSON.stringify(updatedList));
    try {
      await supabase.from('project_software').delete().eq('id', id);
    } catch (err) {
      console.warn('Delete software fallback:', err);
    }
  };

  const handleMarkPrimary = async (id) => {
    const localKey = SOFT_LOCAL_KEY();
    const updatedList = softwareList.map(s => ({ ...s, es_software_primario: s.id === id }));
    setSoftwareList(updatedList);
    localStorage.setItem(localKey, JSON.stringify(updatedList));
    try {
      await supabase.from('project_software').update({ es_software_primario: false }).eq('project_id', project.id);
      await supabase.from('project_software').update({ es_software_primario: true }).eq('id', id);
    } catch (err) {
      console.warn('Mark primary fallback:', err);
    }
  };

  // Drag-and-drop handlers for Software cards (localStorage only)
  const handleSwDrop = (targetId) => {
    if (!draggingSwId || draggingSwId === targetId) {
      setDraggingSwId(null);
      setDragOverSwId(null);
      return;
    }
    const ids = orderedSoftwareList.map(s => s.id);
    const fromIdx = ids.indexOf(draggingSwId);
    const toIdx = ids.indexOf(targetId);
    const nextIds = reorderArray(ids, fromIdx, toIdx);
    setSoftwareOrder(nextIds);
    try {
      localStorage.setItem(`review_sw_order_${project?.id || 'default'}`, JSON.stringify(nextIds));
    } catch {
      // Ignore storage quota issues
    }
    setDraggingSwId(null);
    setDragOverSwId(null);
  };

  // Drag-and-drop handlers for KPI summary cards (localStorage only)
  const handleKpiDrop = (targetId) => {
    if (!draggingKpi || draggingKpi === targetId) {
      setDraggingKpi(null);
      setDragOverKpi(null);
      return;
    }
    const fromIdx = kpiOrder.indexOf(draggingKpi);
    const toIdx = kpiOrder.indexOf(targetId);
    const next = reorderArray(kpiOrder, fromIdx, toIdx);
    setKpiOrder(next);
    try {
      localStorage.setItem(`review_kpi_order_${project?.id || 'default'}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
    setDraggingKpi(null);
    setDragOverKpi(null);
  };

  // ======================================================
  // PEB GENERAL INFO HANDLERS
  // ======================================================

  const startEditPeb = () => {
    let dept = pebInfo.department || '';
    let cityVal = pebInfo.city || '';
    if (!dept && !cityVal && pebInfo.location && pebInfo.location.includes(',')) {
      const parts = pebInfo.location.split(',');
      cityVal = parts[0]?.trim() || '';
      dept = parts[1]?.trim() || '';
    }

    setPebForm({
      client: pebInfo.client || '',
      code: pebInfo.code || '',
      location: pebInfo.location || '',
      department: dept || 'Antioquia',
      city: cityVal || 'Medellín',
      scope: pebInfo.scope || '',
      typology: pebInfo.typology || '',
      modules: pebInfo.modules || [],
      lot_area: pebInfo.lot_area || 0,
      circulation_area: pebInfo.circulation_area || 0,
      occupied_area_plataforma: pebInfo.occupied_area_plataforma !== undefined ? pebInfo.occupied_area_plataforma : (pebInfo.occupied_area || 0),
      occupied_area_torre: pebInfo.occupied_area_torre || 0,
      ic_norma: pebInfo.ic_norma || 0,
      io_norma_plataforma: pebInfo.io_norma_plataforma !== undefined ? pebInfo.io_norma_plataforma : (pebInfo.io_norma || 0),
      io_norma_torre: pebInfo.io_norma_torre || 0,
      additional_info: pebInfo.additional_info || '',
      tdi_correlation: pebInfo.tdi_correlation || '',
      oir_pir_compliance: pebInfo.oir_pir_compliance || '',
      bim_uses: pebInfo.bim_uses || []
    });
    setIsEditingPeb(true);
  };

  const handleSavePeb = async () => {
    const locationCombined = `${pebForm.city}, ${pebForm.department}`;
    const payload = {
      project_id: project.id,
      ...pebForm,
      location: locationCombined,
      updated_at: new Date().toISOString()
    };

    localStorage.setItem(`peb_info_${project.id}`, JSON.stringify(payload));

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('project_general_info')
        .upsert(payload, { onConflict: 'project_id' })
        .select()
        .single();

      if (error) {
        console.warn("Supabase upsert failed, saving to localStorage as fallback:", error.message);
        setPebInfo(payload);
        alert("Los datos se guardaron en la memoria local del navegador (la tabla de Supabase aún no se ha creado o no hay permisos).");
      } else {
        let dept = data.department;
        let cityVal = data.city;
        if (!dept && !cityVal && data.location && data.location.includes(',')) {
          const parts = data.location.split(',');
          cityVal = parts[0]?.trim() || '';
          dept = parts[1]?.trim() || '';
        }
        setPebInfo({
          ...data,
          department: dept || 'Antioquia',
          city: cityVal || 'Medellín',
          additional_info: data.additional_info || ''
        });
        alert("Información General del PEB actualizada exitosamente.");
      }
      setIsEditingPeb(false);
    } catch (err) {
      console.error("Error saving PEB info:", err);
      setPebInfo(payload);
      alert("Guardado temporalmente en la memoria del navegador.");
      setIsEditingPeb(false);
    } finally {
      setLoading(false);
    }
  };

  const handleAddModule = () => {
    if (!newModule.trim()) return;
    setPebForm(prev => ({
      ...prev,
      modules: [...prev.modules, newModule.trim()]
    }));
    setNewModule('');
  };

  const handleRemoveModule = (index) => {
    setPebForm(prev => ({
      ...prev,
      modules: prev.modules.filter((_, i) => i !== index)
    }));
  };

  const handleAddBimUse = () => {
    if (!newBimUse.trim()) return;
    setPebForm(prev => ({
      ...prev,
      bim_uses: [...prev.bim_uses, newBimUse.trim()]
    }));
    setNewBimUse('');
  };

  const handleRemoveBimUse = (index) => {
    setPebForm(prev => ({
      ...prev,
      bim_uses: prev.bim_uses.filter((_, i) => i !== index)
    }));
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium">
            <CheckCircle2 size={13} /> Completado
          </span>
        );
      case 'paused':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium">
            <AlertCircle size={13} /> Pausado
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0f4369]/10 text-[#0f4369] border border-[#0f4369]/20 text-xs font-medium">
            <PlayCircle size={13} /> Activo
          </span>
        );
    }
  };

  const kpiCardsMap = {
    subProjects: { label: 'Sub Proyectos', value: stats.subProjects, icon: Layers, tab: 'proyecto' },
    staff: { label: 'Integrantes', value: stats.staff, icon: Users, tab: 'equipo' },
    requirements: { label: 'Requisitos', value: stats.requirements, icon: ClipboardList, tab: 'requisitos' },
    protocols: { label: 'Protocolos', value: stats.protocols, icon: FileText, tab: 'protocolos' },
    contacts: { label: 'Directorio', value: stats.contacts, icon: Target, tab: 'directorio' },
    tasks: { label: 'Tareas Totales', value: stats.tasks, icon: Calendar, tab: 'mes' },
  };

  const renderNormaBadge = (calc, norma, suffix = '') => {
    if (!norma) return null;
    const diff = norma - calc;
    const ok = calc <= norma;
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${
          ok
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-red-50 text-red-700 border border-red-200'
        }`}
      >
        {ok ? `Cumple (${diff.toFixed(2)}${suffix})` : `Excede (+${Math.abs(diff).toFixed(2)}${suffix})`}
      </span>
    );
  };

  const inputClass =
    'w-full px-3 py-2 bg-white border border-[#1c1c19]/15 rounded-lg text-sm text-[#1c1c19] placeholder:text-[#72777f]/70 focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20 focus:border-[#0f4369] transition-colors';
  const labelClass = 'text-xs font-medium text-[#72777f] block mb-1.5';

  return (
    <div className="flex-1 flex flex-col min-h-full bg-[#fcf9f4] relative">
      {/* Subtle blueprint grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.025]"
        style={{
          backgroundImage: 'radial-gradient(circle at center, rgba(28, 28, 25, 0.8) 1px, transparent 1px)',
          backgroundSize: '24px 24px'
        }}
      />

      {/* Content */}
      <div className="flex-1 p-5 md:p-7 space-y-6 relative z-10 max-w-7xl w-full mx-auto">
        {loading && (
          <div className="fixed inset-0 bg-[#fcf9f4]/60 backdrop-blur-[1px] flex items-center justify-center z-50">
            <div className="bg-white border border-[#1c1c19]/12 rounded-xl px-5 py-4 shadow-md flex items-center gap-3">
              <Loader2 className="animate-spin text-[#0f4369]" size={20} />
              <span className="text-sm font-medium text-[#1c1c19]">Actualizando datos...</span>
            </div>
          </div>
        )}

        {subTab === 'resumen' ? (
          /* ========================================================================= */
          /* PESTAÑA 1: RESUMEN OPERATIVO */
          /* ========================================================================= */
          isEditing ? (
            <div className="max-w-3xl bg-white border border-[#1c1c19]/12 rounded-xl p-6 md:p-7 shadow-sm space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-3 border-b border-[#1c1c19]/10 pb-4">
                <div>
                  <h3 className="text-lg font-semibold text-[#1c1c19]">Modificar información general</h3>
                  <p className="text-xs text-[#72777f] mt-0.5">Actualiza los metadatos principales del proyecto.</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsEditing(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-white text-sm font-medium text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors"
                  >
                    <X size={15} /> Cancelar
                  </button>
                  <button
                    onClick={handleSave}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f4369] text-white text-sm font-medium hover:bg-[#0b3350] shadow-sm transition-colors"
                  >
                    <Save size={15} /> Guardar cambios
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <label className={labelClass}>Nombre del Proyecto</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    className={`${inputClass} font-medium`}
                  />
                </div>

                <div>
                  <label className={labelClass}>Responsable(s)</label>
                  <input
                    type="text"
                    value={form.responsible_party}
                    onChange={e => setForm({ ...form, responsible_party: e.target.value })}
                    placeholder="Ej. Ing. Juan Pérez / Arq. María García"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Estado</label>
                  <select
                    value={form.finished}
                    onChange={e => setForm({ ...form, finished: e.target.value })}
                    className={inputClass}
                  >
                    <option value="active">Activo</option>
                    <option value="completed">Completado</option>
                    <option value="paused">Pausado</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Fecha de Inicio</label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={e => setForm({ ...form, start_date: e.target.value })}
                    className={`${inputClass} font-mono text-xs`}
                  />
                </div>

                <div>
                  <label className={labelClass}>Fecha de Finalización</label>
                  <input
                    type="date"
                    value={form.end_date}
                    onChange={e => setForm({ ...form, end_date: e.target.value })}
                    className={`${inputClass} font-mono text-xs`}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={labelClass}>Descripción / Brief</label>
                  <textarea
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                    rows={4}
                    className={`${inputClass} resize-none`}
                    placeholder="Describa el alcance general del proyecto..."
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Tarjeta Principal de Información */}
              <div className="lg:col-span-2 space-y-5">
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 md:p-7 shadow-sm relative overflow-hidden">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1c1c19]/10 pb-5 mb-6">
                    <div className="space-y-1 min-w-0">
                      <span className="text-[11px] font-medium text-[#72777f] uppercase tracking-wider">Proyecto activo</span>
                      <h3 className="text-2xl font-bold tracking-tight text-[#1c1c19] leading-snug">
                        {projectData?.name || 'Proyecto'}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      {getStatusBadge(projectData?.finished)}
                      {canEdit && (
                        <button
                          onClick={startEdit}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-[#1c1c19] border border-[#1c1c19]/15 text-xs font-medium hover:bg-[#f6f3ee] transition-colors"
                        >
                          <Edit2 size={13} /> Editar
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <div className="p-4 bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-xl">
                      <div className="text-[11px] font-medium text-[#72777f] mb-1 flex items-center gap-1.5">
                        <User size={13} className="text-[#0f4369]" /> Responsable del proyecto
                      </div>
                      <div className="text-sm font-semibold text-[#1c1c19]">
                        {projectData.responsible_party || 'Sin asignar'}
                      </div>
                    </div>

                    <div className="p-4 bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-xl">
                      <div className="text-[11px] font-medium text-[#72777f] mb-1 flex items-center gap-1.5">
                        <Calendar size={13} className="text-[#0f4369]" /> Fechas clave
                      </div>
                      <div className="text-sm font-semibold text-[#1c1c19] flex items-center gap-2 font-mono">
                        <span>{projectData.start_date ? new Date(projectData.start_date).toLocaleDateString() : 'Sin inicio'}</span>
                        <span className="text-[#72777f]/50">→</span>
                        <span>{projectData.end_date ? new Date(projectData.end_date).toLocaleDateString() : 'Sin fin'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-[#72777f] uppercase tracking-wider">Descripción del proyecto</h4>
                    <p className="text-sm text-[#1c1c19]/85 leading-relaxed bg-[#fcf9f4] p-4 rounded-xl border border-[#1c1c19]/10">
                      {projectData.description || 'No hay una descripción registrada para este proyecto. Presione el botón "Editar" para agregar información detallada sobre el alcance, objetivos y brief.'}
                    </p>
                  </div>
                </div>

                {/* Template Lifecycle Details */}
                {projectData?.lifecycles && (
                  <div className="bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-medium text-[#72777f] mb-1">
                        <Layers size={14} className="text-[#0f4369]" /> Ciclo de vida vinculado
                      </div>
                      <h4 className="text-base font-semibold text-[#1c1c19]">{projectData.lifecycles?.name}</h4>
                      {projectData.lifecycles?.description && (
                        <p className="text-xs text-[#72777f] mt-1">{projectData.lifecycles.description}</p>
                      )}
                    </div>
                    <button
                      onClick={() => navigate(`/planner?projectId=${projectData.id}`)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0b3350] transition-colors shrink-0 shadow-sm"
                    >
                      Ver Gantt <ArrowUpRight size={14} />
                    </button>
                  </div>
                )}

                {/* Quick Access to Especialidades */}
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl px-5 py-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
                      <Sparkles size={15} />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#1c1c19]">Especialidades del proyecto</div>
                      <div className="text-xs text-[#72777f]">Gestiona las disciplinas técnicas asignadas a este proyecto.</div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleSubTabChange('especialidades')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#1c1c19]/15 text-xs font-medium text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors"
                  >
                    Abrir especialidades <ArrowUpRight size={13} />
                  </button>
                </div>
              </div>

              {/* Panel de Estadísticas y Módulos del Proyecto (Drag-and-Drop Reorderable) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#72777f]">
                    Resumen de contenido
                  </h3>
                  <span className="text-[11px] text-[#72777f] flex items-center gap-1">
                    <GripVertical size={12} /> Arrastra para ordenar
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {kpiOrder.map((kpiKey) => {
                    const card = kpiCardsMap[kpiKey];
                    if (!card) return null;
                    const Icon = card.icon;
                    const isOver = dragOverKpi === kpiKey && draggingKpi !== kpiKey;
                    const isDragging = draggingKpi === kpiKey;
                    return (
                      <div
                        key={kpiKey}
                        draggable
                        onDragStart={() => setDraggingKpi(kpiKey)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dragOverKpi !== kpiKey) setDragOverKpi(kpiKey);
                        }}
                        onDragLeave={() => setDragOverKpi(null)}
                        onDrop={() => handleKpiDrop(kpiKey)}
                        onDragEnd={() => {
                          setDraggingKpi(null);
                          setDragOverKpi(null);
                        }}
                        className={`group relative bg-white border rounded-xl p-4 transition-all cursor-grab active:cursor-grabbing ${
                          isOver
                            ? 'border-[#0f4369] ring-2 ring-[#0f4369]/20 scale-[1.01]'
                            : 'border-[#1c1c19]/12 hover:border-[#0f4369]/35 hover:shadow-md shadow-sm'
                        } ${isDragging ? 'opacity-50' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={() => onTabChange(card.tab)}
                          className="w-full text-left"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="w-8 h-8 rounded-lg bg-[#0f4369]/8 text-[#0f4369] flex items-center justify-center">
                              <Icon size={16} />
                            </div>
                            <GripVertical
                              size={14}
                              className="text-[#72777f]/40 group-hover:text-[#72777f] transition-colors"
                            />
                          </div>
                          <span className="text-[11px] font-medium text-[#72777f] block">{card.label}</span>
                          <span className="text-2xl font-bold text-[#1c1c19] tabular-nums leading-tight">
                            {loadingStats ? '—' : card.value}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="p-4 rounded-xl border border-[#1c1c19]/10 bg-[#f6f3ee]">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1c1c19] mb-1">
                    <Info size={13} className="text-[#0f4369]" /> Integración BIM Core
                  </div>
                  <p className="text-xs text-[#72777f] leading-relaxed">
                    Esta vista concentra las propiedades operativas del proyecto. Los cambios en el nombre se reflejan automáticamente en todo el espacio de trabajo.
                  </p>
                </div>
              </div>
            </div>
          )
        ) : subTab === 'peb_info' ? (
          /* ========================================================================= */
          /* PESTAÑA 2: INFORMACIÓN GENERAL PEB */
          /* ========================================================================= */
          isEditingPeb ? (
            <div className="max-w-5xl bg-white border border-[#1c1c19]/12 rounded-xl p-6 md:p-7 shadow-sm space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-3 border-b border-[#1c1c19]/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center">
                    <Award size={17} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-[#1c1c19]">Editar Ficha de Información PEB</h3>
                    <p className="text-xs text-[#72777f]">Ajusta los parámetros generales, áreas y estrategia BIM.</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsEditingPeb(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1c1c19]/15 bg-white text-sm font-medium text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors"
                  >
                    <X size={15} /> Cancelar
                  </button>
                  <button
                    onClick={handleSavePeb}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f4369] text-white text-sm font-medium hover:bg-[#0b3350] shadow-sm transition-colors"
                  >
                    <Save size={15} /> Guardar ficha
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* 1. GENERAL */}
                <div className="p-5 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-xl space-y-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0f4369] border-b border-[#1c1c19]/10 pb-2">1. General</h4>
                  <div>
                    <label className={labelClass}>Cliente</label>
                    <input
                      type="text"
                      value={pebForm.client}
                      onChange={e => setPebForm({ ...pebForm, client: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Nombre del Proyecto (solo lectura)</label>
                    <input
                      type="text"
                      value={projectData.name}
                      disabled
                      className={`${inputClass} bg-[#f6f3ee] text-[#72777f] cursor-not-allowed`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Código de Proyecto</label>
                    <input
                      type="text"
                      value={pebForm.code}
                      onChange={e => setPebForm({ ...pebForm, code: e.target.value })}
                      className={`${inputClass} font-mono text-xs`}
                    />
                  </div>
                </div>

                {/* 2. UBICACIÓN */}
                <div className="p-5 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-xl space-y-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0f4369] border-b border-[#1c1c19]/10 pb-2">2. Ubicación</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>Departamento</label>
                      <input
                        type="text"
                        value={pebForm.department}
                        onChange={e => setPebForm({ ...pebForm, department: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Ciudad / Municipio</label>
                      <input
                        type="text"
                        value={pebForm.city}
                        onChange={e => setPebForm({ ...pebForm, city: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Alcance del Proyecto</label>
                    <textarea
                      value={pebForm.scope}
                      onChange={e => setPebForm({ ...pebForm, scope: e.target.value })}
                      rows={3}
                      className={`${inputClass} resize-none`}
                    />
                  </div>
                </div>

                {/* 3. DESCRIPCIÓN DEL PROYECTO */}
                <div className="p-5 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-xl space-y-4 md:col-span-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0f4369] border-b border-[#1c1c19]/10 pb-2">3. Descripción del proyecto</h4>
                  <div>
                    <label className={labelClass}>Tipología de Uso</label>
                    <input
                      type="text"
                      value={pebForm.typology}
                      onChange={e => setPebForm({ ...pebForm, typology: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-[#72777f]">Módulos Arquitectónicos</label>
                      <span className="text-[11px] text-[#72777f]">Arrastra para reordenar</span>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {pebForm.modules.map((m, i) => (
                        <span
                          key={`${m}-${i}`}
                          draggable
                          onDragStart={() => setDraggingModuleIdx(i)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (draggingModuleIdx !== null && draggingModuleIdx !== i) {
                              setPebForm(prev => ({ ...prev, modules: reorderArray(prev.modules, draggingModuleIdx, i) }));
                            }
                            setDraggingModuleIdx(null);
                          }}
                          onDragEnd={() => setDraggingModuleIdx(null)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#1c1c19]/15 text-xs font-medium text-[#1c1c19] cursor-grab active:cursor-grabbing shadow-sm"
                        >
                          <GripVertical size={12} className="text-[#72777f]/60" />
                          {m}
                          <button type="button" onClick={() => handleRemoveModule(i)} className="text-[#72777f] hover:text-red-600 ml-0.5 transition-colors">
                            <X size={13} />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Ej. Gimnasio"
                        value={newModule}
                        onChange={e => setNewModule(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddModule(); } }}
                        className={`flex-1 ${inputClass}`}
                      />
                      <button
                        type="button"
                        onClick={handleAddModule}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1c1c19] text-white text-xs font-medium hover:bg-[#0f4369] transition-colors shrink-0"
                      >
                        <Plus size={14} /> Agregar
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Información Adicional</label>
                    <textarea
                      value={pebForm.additional_info}
                      onChange={e => setPebForm({ ...pebForm, additional_info: e.target.value })}
                      rows={3}
                      className={`${inputClass} resize-none`}
                      placeholder="Información adicional sobre el activo, su ciclo de vida o especificaciones..."
                    />
                  </div>
                </div>

                {/* 4. ÁREAS DEL PROYECTO */}
                <div className="p-5 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-xl space-y-4 md:col-span-2">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#1c1c19]/10 pb-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0f4369]">4. Áreas del proyecto</h4>
                    <button
                      onClick={() => navigate(`/areas?projectId=${project?.id || 'kengo-kuma'}`)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0b3350] transition-colors"
                    >
                      <LayoutGrid size={13} /> Abrir Gestor de Áreas
                    </button>
                  </div>

                  <div className="bg-[#f6f3ee] border border-[#1c1c19]/10 rounded-lg p-3 text-xs text-[#72777f]">
                    El Área Cubierta y Descubierta se calculan automáticamente desde el Gestor de Áreas (modelo Constructiva).
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className={labelClass}>Área del lote (m²)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={pebForm.lot_area}
                        onChange={e => setPebForm({ ...pebForm, lot_area: e.target.value === '' ? '' : e.target.value })}
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#0f4369] block mb-1.5">Área Total Cubierta (m²)</label>
                      <input
                        type="text"
                        disabled
                        value={areasTotals.covered.toLocaleString()}
                        className={`${inputClass} bg-white/60 text-[#0f4369] font-mono font-semibold cursor-not-allowed`}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-red-700 block mb-1.5">Área Total Descubierta (m²)</label>
                      <input
                        type="text"
                        disabled
                        value={areasTotals.uncovered.toLocaleString()}
                        className={`${inputClass} bg-white/60 text-red-700 font-mono font-semibold cursor-not-allowed`}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Área Total Bruta (m²)</label>
                      <input
                        type="text"
                        disabled
                        value={areasTotals.gross.toLocaleString()}
                        className={`${inputClass} bg-white/60 text-[#1c1c19] font-mono cursor-not-allowed`}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Área Ocupada Plataforma (m²)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={pebForm.occupied_area_plataforma}
                        onChange={e => setPebForm({ ...pebForm, occupied_area_plataforma: e.target.value === '' ? '' : e.target.value })}
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Área Ocupada Torre (m²)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={pebForm.occupied_area_torre}
                        onChange={e => setPebForm({ ...pebForm, occupied_area_torre: e.target.value === '' ? '' : e.target.value })}
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                  </div>

                  {/* Índices Calculados */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                    <div className="bg-white p-4 border border-[#1c1c19]/10 rounded-xl space-y-2.5 shadow-sm">
                      <h5 className="text-xs font-semibold text-[#0f4369] border-b border-[#1c1c19]/10 pb-1.5">Índice de Construcción (IC)</h5>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-[#72777f]">Proyectado</span>
                        <span className="font-mono font-semibold text-[#1c1c19]">
                          {parseFloat(pebForm.lot_area) > 0 ? (areasTotals.covered / parseFloat(pebForm.lot_area)).toFixed(2) : '0.00'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2 text-xs">
                        <span className="text-[#72777f]">Norma</span>
                        <input
                          type="number" step="0.01"
                          value={pebForm.ic_norma}
                          onChange={e => setPebForm({ ...pebForm, ic_norma: e.target.value === '' ? '' : e.target.value })}
                          className="w-20 px-2 py-1 border border-[#1c1c19]/15 rounded-lg text-xs font-mono text-right focus:outline-none focus:border-[#0f4369]"
                        />
                      </div>
                    </div>

                    <div className="bg-white p-4 border border-[#1c1c19]/10 rounded-xl space-y-2.5 shadow-sm">
                      <h5 className="text-xs font-semibold text-[#0f4369] border-b border-[#1c1c19]/10 pb-1.5">IO Plataforma</h5>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-[#72777f]">Proyectado</span>
                        <span className="font-mono font-semibold text-[#1c1c19]">
                          {parseFloat(pebForm.lot_area) > 0 ? ((parseFloat(pebForm.occupied_area_plataforma) / parseFloat(pebForm.lot_area)) * 100).toFixed(2) + '%' : '0.00%'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2 text-xs">
                        <span className="text-[#72777f]">Norma %</span>
                        <input
                          type="number" step="0.01"
                          value={pebForm.io_norma_plataforma}
                          onChange={e => setPebForm({ ...pebForm, io_norma_plataforma: e.target.value === '' ? '' : e.target.value })}
                          className="w-20 px-2 py-1 border border-[#1c1c19]/15 rounded-lg text-xs font-mono text-right focus:outline-none focus:border-[#0f4369]"
                        />
                      </div>
                    </div>

                    <div className="bg-white p-4 border border-[#1c1c19]/10 rounded-xl space-y-2.5 shadow-sm">
                      <h5 className="text-xs font-semibold text-[#0f4369] border-b border-[#1c1c19]/10 pb-1.5">IO Torre</h5>
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-[#72777f]">Proyectado</span>
                        <span className="font-mono font-semibold text-[#1c1c19]">
                          {parseFloat(pebForm.lot_area) > 0 ? ((parseFloat(pebForm.occupied_area_torre) / parseFloat(pebForm.lot_area)) * 100).toFixed(2) + '%' : '0.00%'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2 text-xs">
                        <span className="text-[#72777f]">Norma %</span>
                        <input
                          type="number" step="0.01"
                          value={pebForm.io_norma_torre}
                          onChange={e => setPebForm({ ...pebForm, io_norma_torre: e.target.value === '' ? '' : e.target.value })}
                          className="w-20 px-2 py-1 border border-[#1c1c19]/15 rounded-lg text-xs font-mono text-right focus:outline-none focus:border-[#0f4369]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5. Estrategia BIM */}
                <div className="p-5 bg-[#fcf9f4] border border-[#1c1c19]/10 rounded-xl space-y-4 md:col-span-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0f4369] border-b border-[#1c1c19]/10 pb-2">5. Estrategia y requisitos BIM</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Correlación con Parámetro / Entregable</label>
                      <input
                        type="text"
                        value={pebForm.tdi_correlation}
                        onChange={e => setPebForm({ ...pebForm, tdi_correlation: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Alineación de Requisitos del Cliente</label>
                      <input
                        type="text"
                        value={pebForm.oir_pir_compliance}
                        onChange={e => setPebForm({ ...pebForm, oir_pir_compliance: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-medium text-[#72777f]">Usos BIM Soportados</label>
                      <span className="text-[11px] text-[#72777f]">Arrastra para reordenar</span>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {pebForm.bim_uses.map((use, i) => (
                        <span
                          key={`${use}-${i}`}
                          draggable
                          onDragStart={() => setDraggingBimUseIdx(i)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (draggingBimUseIdx !== null && draggingBimUseIdx !== i) {
                              setPebForm(prev => ({ ...prev, bim_uses: reorderArray(prev.bim_uses, draggingBimUseIdx, i) }));
                            }
                            setDraggingBimUseIdx(null);
                          }}
                          onDragEnd={() => setDraggingBimUseIdx(null)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0f4369]/8 border border-[#0f4369]/20 text-xs font-medium text-[#0f4369] cursor-grab active:cursor-grabbing"
                        >
                          <GripVertical size={12} className="text-[#0f4369]/50" />
                          {use}
                          <button type="button" onClick={() => handleRemoveBimUse(i)} className="text-[#0f4369]/70 hover:text-red-600 ml-0.5 transition-colors">
                            <X size={13} />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Ej. Coordinación 3D"
                        value={newBimUse}
                        onChange={e => setNewBimUse(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddBimUse(); } }}
                        className={`flex-1 ${inputClass}`}
                      />
                      <button
                        type="button"
                        onClick={handleAddBimUse}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1c1c19] text-white text-xs font-medium hover:bg-[#0f4369] transition-colors shrink-0"
                      >
                        <Plus size={14} /> Agregar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : pebInfo ? (
            <div className="space-y-6">
              {/* Header & Actions */}
              <div className="flex flex-wrap justify-between items-center gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
                    <Award size={17} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-[#1c1c19]">Ficha de Información General (PEB)</h3>
                    <p className="text-xs text-[#72777f]">Datos base, ubicación, áreas e índices normativos del proyecto.</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => navigate('/fromPlugIn')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white text-[#0f4369] border border-[#0f4369]/25 text-xs font-medium hover:bg-[#0f4369]/5 transition-colors"
                    title="Ver recepciones desde el plugin Revit y sincronizar datos"
                  >
                    <Database size={14} /> Plugin Revit
                  </button>
                  {canEdit && (
                    <button
                      onClick={startEditPeb}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white text-[#1c1c19] border border-[#1c1c19]/15 text-xs font-medium hover:bg-[#f6f3ee] transition-colors"
                    >
                      <Edit2 size={14} /> Editar ficha
                    </button>
                  )}
                  {isAdmin && (
                    <>
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={async () => {
                          try {
                            setIsExporting(true);
                            await projectExporterService.exportProjectToJson(projectData.id, projectData.name);
                          } catch (e) {
                            alert("Error al exportar plantilla: " + e.message);
                          } finally {
                            setIsExporting(false);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0b3350] shadow-sm transition-colors disabled:opacity-50"
                        title="Descargar Plantilla JSON del Proyecto (Solo Admin)"
                      >
                        {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                        Exportar JSON
                      </button>
                      <button
                        onClick={() => setIsDeleteModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white text-red-700 border border-red-200 text-xs font-medium hover:bg-red-50 transition-colors"
                      >
                        <Trash2 size={14} /> Eliminar
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Grid 4 Categorías de Información */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Categoría 1: GENERAL */}
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-2.5 border-b border-[#1c1c19]/10 pb-3">
                    <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 flex items-center justify-center">
                      <LayoutGrid size={16} className="text-[#0f4369]" />
                    </div>
                    <h4 className="text-sm font-semibold text-[#1c1c19]">1. General</h4>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <span className="text-[11px] font-medium text-[#72777f] block">Cliente</span>
                      <span className="text-sm font-semibold text-[#1c1c19]">{pebInfo.client || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[11px] font-medium text-[#72777f] block">Nombre del Proyecto</span>
                      <span className="text-sm font-semibold text-[#1c1c19]">{projectData.name}</span>
                    </div>
                    <div>
                      <span className="text-[11px] font-medium text-[#72777f] block mb-0.5">Código del Proyecto</span>
                      <span className="inline-block text-xs font-semibold font-mono bg-[#f6f3ee] px-2.5 py-1 rounded-md border border-[#1c1c19]/10 text-[#1c1c19]">
                        {pebInfo.code || '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Categoría 2: UBICACIÓN */}
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-2.5 border-b border-[#1c1c19]/10 pb-3">
                    <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 flex items-center justify-center">
                      <MapPin size={16} className="text-[#0f4369]" />
                    </div>
                    <h4 className="text-sm font-semibold text-[#1c1c19]">2. Ubicación</h4>
                  </div>
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-[11px] font-medium text-[#72777f] block">Departamento</span>
                        <span className="text-sm font-semibold text-[#1c1c19]">
                          {pebInfo.department || (pebInfo.location && pebInfo.location.includes(',') ? pebInfo.location.split(',')[1].trim() : 'Antioquia')}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] font-medium text-[#72777f] block">Ciudad / Municipio</span>
                        <span className="text-sm font-semibold text-[#1c1c19]">
                          {pebInfo.city || (pebInfo.location && pebInfo.location.includes(',') ? pebInfo.location.split(',')[0].trim() : 'Medellín')}
                        </span>
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] font-medium text-[#72777f] block">Alcance del Proyecto</span>
                      <span className="text-sm text-[#1c1c19]/90 leading-relaxed block">{pebInfo.scope || '—'}</span>
                    </div>
                  </div>
                </div>

                {/* Categoría 3: DESCRIPCIÓN DEL PROYECTO */}
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-2.5 border-b border-[#1c1c19]/10 pb-3">
                    <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 flex items-center justify-center">
                      <Users size={16} className="text-[#0f4369]" />
                    </div>
                    <h4 className="text-sm font-semibold text-[#1c1c19]">3. Descripción</h4>
                  </div>
                  <div className="space-y-3.5">
                    <div>
                      <span className="text-[11px] font-medium text-[#72777f] block">Tipología</span>
                      <span className="text-sm font-semibold text-[#1c1c19]">{pebInfo.typology || '—'}</span>
                    </div>
                    <div>
                      <span className="text-[11px] font-medium text-[#72777f] block mb-1.5">Módulos Arquitectónicos</span>
                      <div className="flex flex-wrap gap-1.5">
                        {pebInfo.modules && pebInfo.modules.length > 0 ? pebInfo.modules.map((m, idx) => (
                          <span key={idx} className="px-2.5 py-1 rounded-md bg-[#f6f3ee] border border-[#1c1c19]/10 text-xs font-medium text-[#1c1c19]">
                            {m}
                          </span>
                        )) : <span className="text-xs text-[#72777f]">Sin módulos registrados</span>}
                      </div>
                    </div>
                    {pebInfo.additional_info && (
                      <div>
                        <span className="text-[11px] font-medium text-[#72777f] block mb-0.5">Información Adicional</span>
                        <p className="text-xs text-[#72777f] leading-relaxed">{pebInfo.additional_info}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Categoría 4: ÁREAS DEL PROYECTO */}
                <div className="bg-white border border-[#1c1c19]/12 rounded-xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-[#1c1c19]/10 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 flex items-center justify-center">
                        <Layers size={16} className="text-[#0f4369]" />
                      </div>
                      <h4 className="text-sm font-semibold text-[#1c1c19]">4. Áreas del proyecto</h4>
                    </div>
                    <button
                      onClick={() => navigate(`/areas?projectId=${project?.id || 'kengo-kuma'}`)}
                      className="text-xs font-medium text-[#0f4369] hover:underline inline-flex items-center gap-1"
                    >
                      Gestor <ArrowUpRight size={12} />
                    </button>
                  </div>
                  <div className="space-y-2 text-sm">
                    {[
                      { label: 'Área del lote', value: parseFloat(pebInfo.lot_area || 0) },
                      { label: 'Área ventas', value: parseFloat(pebInfo.sales_area || 0) },
                      { label: 'Área construida', value: parseFloat(pebInfo.built_area || 0) },
                      { label: 'Circulaciones', value: parseFloat(pebInfo.circulation_area || 0) },
                      { label: 'Ocupación plataforma', value: parseFloat(pebInfo.occupied_area_plataforma !== undefined ? pebInfo.occupied_area_plataforma : (pebInfo.occupied_area || 0)) },
                      { label: 'Ocupación torre', value: parseFloat(pebInfo.occupied_area_torre || 0) },
                    ].map(row => (
                      <div key={row.label} className="flex justify-between items-center py-0.5">
                        <span className="text-xs text-[#72777f]">{row.label}</span>
                        <span className="font-mono text-xs font-semibold text-[#1c1c19] tabular-nums">{row.value.toLocaleString()} m²</span>
                      </div>
                    ))}
                    <div className="border-t border-[#1c1c19]/10 pt-2 flex justify-between items-center">
                      <span className="text-xs font-semibold text-[#1c1c19]">Total referencial</span>
                      <span className="font-mono text-sm font-bold text-[#0f4369] tabular-nums">
                        {(parseFloat(pebInfo.sales_area || 0) + parseFloat(pebInfo.built_area || 0) + parseFloat(pebInfo.circulation_area || 0)).toLocaleString()} m²
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Índices Normativos */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(() => {
                  const lot = parseFloat(pebInfo.lot_area || 0);
                  const icCalc = lot > 0 ? parseFloat(pebInfo.built_area || 0) / lot : 0;
                  const icNorma = parseFloat(pebInfo.ic_norma || 0);
                  const occPlat = parseFloat(pebInfo.occupied_area_plataforma !== undefined ? pebInfo.occupied_area_plataforma : (pebInfo.occupied_area || 0));
                  const ioPlatCalc = lot > 0 ? (occPlat / lot) * 100 : 0;
                  const ioPlatNorma = parseFloat(pebInfo.io_norma_plataforma !== undefined ? pebInfo.io_norma_plataforma : (pebInfo.io_norma || 0));
                  const ioTorreCalc = lot > 0 ? (parseFloat(pebInfo.occupied_area_torre || 0) / lot) * 100 : 0;
                  const ioTorreNorma = parseFloat(pebInfo.io_norma_torre || 0);

                  const indices = [
                    { title: 'Índice de Construcción (IC)', norma: icNorma, calc: icCalc, suffix: '' },
                    { title: 'IO Plataforma', norma: ioPlatNorma, calc: ioPlatCalc, suffix: '%' },
                    { title: 'IO Torre', norma: ioTorreNorma, calc: ioTorreCalc, suffix: '%' },
                  ];

                  return indices.map((item) => (
                    <div key={item.title} className="bg-white border border-[#1c1c19]/12 rounded-xl p-5 shadow-sm space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h5 className="text-xs font-semibold text-[#0f4369]">{item.title}</h5>
                        {renderNormaBadge(item.calc, item.norma, item.suffix)}
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="bg-[#f6f3ee] rounded-lg px-3 py-2">
                          <span className="text-[11px] text-[#72777f] block">Norma</span>
                          <span className="text-sm font-mono font-semibold text-[#1c1c19]">{item.norma.toFixed(2)}{item.suffix}</span>
                        </div>
                        <div className="bg-[#0f4369]/6 rounded-lg px-3 py-2">
                          <span className="text-[11px] text-[#0f4369]/80 block">Diseño</span>
                          <span className="text-sm font-mono font-bold text-[#0f4369]">{item.calc.toFixed(2)}{item.suffix}</span>
                        </div>
                      </div>
                    </div>
                  ));
                })()}
              </div>

              {/* El Contexto Mayor dentro del PEB */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#72777f]">
                  Contexto dentro del Plan de Ejecución BIM (PEB)
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-5 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#0f4369] text-white text-[11px] font-semibold font-mono">TDI_A</span>
                      <h5 className="font-semibold text-sm text-[#1c1c19]">Correlación TDI_A</h5>
                    </div>
                    <p className="text-xs text-[#72777f] leading-relaxed">
                      Aplicación práctica de la ficha <strong className="text-[#0f4369]">{pebInfo.tdi_correlation || 'TDI_A'}</strong>. Estos parámetros básicos deben incorporarse desde LOD 100/200 y mantenerse en las fases posteriores.
                    </p>
                  </div>

                  <div className="p-5 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#493f36] text-white text-[11px] font-semibold font-mono">REQ</span>
                      <h5 className="font-semibold text-sm text-[#1c1c19]">Alineación OIR / PIR</h5>
                    </div>
                    <p className="text-xs text-[#72777f] leading-relaxed">
                      Garantiza el cumplimiento formal de los requisitos unificados del cliente, abarcando tanto <strong className="text-[#0f4369]">OIR</strong> como <strong className="text-[#0f4369]">PIR</strong> para guiar la entrega digital.
                    </p>
                  </div>

                  <div className="p-5 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[11px] font-semibold font-mono">BIM</span>
                      <h5 className="font-semibold text-sm text-[#1c1c19]">Usos BIM</h5>
                    </div>
                    <p className="text-xs text-[#72777f] leading-relaxed">
                      Define los límites operacionales del modelado 3D para facilitar la extracción ordenada en:
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {pebInfo.bim_uses && pebInfo.bim_uses.map((use, idx) => (
                        <span key={idx} className="px-2.5 py-0.5 rounded-md bg-[#f6f3ee] border border-[#1c1c19]/10 text-[11px] font-medium text-[#0f4369]">
                          {use}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center p-12 bg-white border border-[#1c1c19]/12 rounded-xl">
              <Loader2 className="animate-spin text-[#0f4369] mx-auto mb-3" size={28} />
              <span className="text-xs text-[#72777f] font-medium">Cargando información del PEB...</span>
            </div>
          )
        ) : subTab === 'software' ? (
          /* ========================================================================= */
          /* PESTAÑA 3: SOFTWARE Y PLATAFORMAS — MULTI-ENTRADA */
          /* ========================================================================= */
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-wrap justify-between items-center gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#0f4369]/10 text-[#0f4369] flex items-center justify-center shrink-0">
                  <Cpu size={17} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#1c1c19]">Software y Plataformas</h3>
                  <p className="text-xs text-[#72777f]">
                    {softwareList.length} {softwareList.length === 1 ? 'herramienta configurada' : 'herramientas configuradas'} · Arrastra las tarjetas para ordenar
                  </p>
                </div>
              </div>
              {canEdit && (
                <button
                  onClick={openAddSoftware}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0b3350] shadow-sm transition-colors"
                >
                  <Plus size={14} /> Agregar software
                </button>
              )}
            </div>

            {/* Inline Add/Edit Form */}
            {editingSoftwareId !== null && (
              <div id="software-form-container" className="bg-white border border-[#0f4369]/30 rounded-xl p-6 shadow-md space-y-5">
                <div className="flex justify-between items-center border-b border-[#1c1c19]/10 pb-3">
                  <h4 className="text-base font-semibold text-[#1c1c19] flex items-center gap-2">
                    <Cpu size={16} className="text-[#0f4369]" />
                    {editingSoftwareId === 'new' ? 'Nuevo software' : 'Editar software'}
                  </h4>
                  <button onClick={cancelSoftwareEdit} className="p-1.5 rounded-lg border border-[#1c1c19]/15 bg-white hover:bg-[#f6f3ee] transition-colors">
                    <X size={15} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Software Principal *</label>
                    <input
                      type="text"
                      value={softwareForm.software_principal}
                      onChange={e => setSoftwareForm({ ...softwareForm, software_principal: e.target.value })}
                      placeholder="Ej. Revit, Navisworks, AutoCAD..."
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Versión</label>
                    <input
                      type="text"
                      value={softwareForm.version_software}
                      onChange={e => setSoftwareForm({ ...softwareForm, version_software: e.target.value })}
                      placeholder="Ej. 2025, 2024.1..."
                      className={`${inputClass} font-mono text-xs`}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Uso del Modelo</label>
                    <input
                      type="text"
                      value={softwareForm.uso_del_modelo}
                      onChange={e => setSoftwareForm({ ...softwareForm, uso_del_modelo: e.target.value })}
                      placeholder="Ej. Coordinación 3D, Clash Detection..."
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Entorno Común de Datos (CDE)</label>
                    <input
                      type="text"
                      value={softwareForm.entorno_comun_de_datos_cde}
                      onChange={e => setSoftwareForm({ ...softwareForm, entorno_comun_de_datos_cde: e.target.value })}
                      placeholder="Ej. Autodesk Construction Cloud, BIM 360..."
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Formatos de Archivo</label>
                    <input
                      type="text"
                      value={softwareForm.formatos}
                      onChange={e => setSoftwareForm({ ...softwareForm, formatos: e.target.value })}
                      placeholder="Ej. .RVT, .NWC, .NWF..."
                      className={`${inputClass} font-mono text-xs`}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClass}>Política de Versión</label>
                    <input
                      type="text"
                      value={softwareForm.politica_version}
                      onChange={e => setSoftwareForm({ ...softwareForm, politica_version: e.target.value })}
                      placeholder="Ej. Versión previa a la actualmente vigente..."
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1c1c19]/10">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={softwareForm.es_software_primario}
                      onChange={e => setSoftwareForm({ ...softwareForm, es_software_primario: e.target.checked })}
                      className="w-4 h-4 rounded accent-[#0f4369]"
                    />
                    <span className="text-xs font-medium text-[#1c1c19]">Marcar como software principal del proyecto</span>
                  </label>
                  <button
                    onClick={handleSaveSoftwareEntry}
                    disabled={loadingSoftware}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#0f4369] text-white text-xs font-medium hover:bg-[#0b3350] shadow-sm transition-colors disabled:opacity-50"
                  >
                    {loadingSoftware ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    {editingSoftwareId === 'new' ? 'Agregar' : 'Guardar'}
                  </button>
                </div>
              </div>
            )}

            {/* Software Cards List */}
            {loadingSoftware && softwareList.length === 0 ? (
              <div className="text-center p-12 bg-white border border-[#1c1c19]/12 rounded-xl">
                <Loader2 className="animate-spin text-[#0f4369] mx-auto mb-3" size={28} />
                <span className="text-xs font-medium text-[#72777f]">Cargando lista de software...</span>
              </div>
            ) : softwareList.length === 0 ? (
              <div className="text-center p-12 border border-dashed border-[#1c1c19]/20 rounded-xl bg-white">
                <Cpu size={32} className="mx-auto mb-3 text-[#72777f]/40" />
                <p className="font-semibold text-sm text-[#1c1c19]">No hay software registrado</p>
                <p className="text-xs text-[#72777f] mt-1">Haz clic en "Agregar software" para comenzar.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {orderedSoftwareList.map((sw, idx) => {
                  const accent = SW_ACCENTS[idx % SW_ACCENTS.length];
                  const isOver = dragOverSwId === sw.id && draggingSwId !== sw.id;
                  const isDragging = draggingSwId === sw.id;
                  return (
                    <div
                      key={sw.id}
                      draggable
                      onDragStart={() => setDraggingSwId(sw.id)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverSwId !== sw.id) setDragOverSwId(sw.id);
                      }}
                      onDragLeave={() => setDragOverSwId(null)}
                      onDrop={() => handleSwDrop(sw.id)}
                      onDragEnd={() => {
                        setDraggingSwId(null);
                        setDragOverSwId(null);
                      }}
                      className={`group rounded-xl border bg-white p-5 relative transition-all cursor-grab active:cursor-grabbing ${
                        isOver
                          ? 'border-[#0f4369] ring-2 ring-[#0f4369]/20 shadow-md'
                          : 'border-[#1c1c19]/12 shadow-sm hover:shadow-md hover:border-[#0f4369]/30'
                      } ${isDragging ? 'opacity-50' : ''}`}
                    >
                      {/* Header row */}
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className={`w-10 h-10 rounded-xl ${accent.badge} flex items-center justify-center shrink-0 shadow-sm`}>
                            <Monitor size={18} className="text-white" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-base font-semibold text-[#1c1c19] leading-tight truncate">{sw.software_principal}</h4>
                              {sw.es_software_primario && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-medium">
                                  <Star size={10} fill="currentColor" /> Principal
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-mono text-[#72777f]">v{sw.version_software || '—'}</span>
                          </div>
                        </div>
                        <GripVertical size={15} className="text-[#72777f]/40 group-hover:text-[#72777f] shrink-0 mt-1 transition-colors" />
                      </div>

                      {/* Fields */}
                      <div className="space-y-2.5 text-xs">
                        <div className="flex gap-2.5">
                          <Layers size={14} className={`shrink-0 mt-0.5 ${accent.text}`} />
                          <div>
                            <span className="text-[11px] font-medium text-[#72777f] block">Uso del modelo</span>
                            <span className="text-[#1c1c19] leading-snug">{sw.uso_del_modelo || '—'}</span>
                          </div>
                        </div>
                        <div className="flex gap-2.5">
                          <Database size={14} className={`shrink-0 mt-0.5 ${accent.text}`} />
                          <div>
                            <span className="text-[11px] font-medium text-[#72777f] block">CDE</span>
                            <span className="text-[#1c1c19]">{sw.entorno_comun_de_datos_cde || '—'}</span>
                          </div>
                        </div>
                        {sw.formatos && (
                          <div className="flex gap-2.5">
                            <FileText size={14} className={`shrink-0 mt-0.5 ${accent.text}`} />
                            <div>
                              <span className="text-[11px] font-medium text-[#72777f] block">Formatos</span>
                              <span className="font-mono font-semibold text-[#1c1c19]">{sw.formatos}</span>
                            </div>
                          </div>
                        )}
                        {sw.politica_version && (
                          <div className={`mt-2 p-2.5 rounded-lg border ${accent.ring} ${accent.soft}`}>
                            <span className="text-[11px] font-medium text-[#72777f] block mb-0.5">Política de versión</span>
                            <span className="text-xs text-[#1c1c19]/85 leading-relaxed">{sw.politica_version}</span>
                          </div>
                        )}
                      </div>

                      {/* Action buttons — only for Admin / BIM Manager */}
                      {canEdit && (
                        <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-[#1c1c19]/10">
                          <button
                            onClick={() => openEditSoftware(sw)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#1c1c19]/15 text-xs font-medium text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors"
                          >
                            <Edit2 size={12} /> Editar
                          </button>
                          {!sw.es_software_primario && (
                            <button
                              onClick={() => handleMarkPrimary(sw.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800 hover:bg-amber-100 transition-colors"
                            >
                              <Star size={12} /> Principal
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteSoftware(sw.id)}
                            className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={12} /> Eliminar
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Procesos de Integración BIM */}
            <div className="border border-[#1c1c19]/12 rounded-xl bg-white shadow-sm overflow-hidden">
              <div className="bg-[#f6f3ee] border-b border-[#1c1c19]/10 px-5 py-3.5 flex items-center gap-2.5">
                <Layers size={16} className="text-[#0f4369]" />
                <span className="text-sm font-semibold text-[#1c1c19]">Procesos de Integración BIM e Infraestructura</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#1c1c19]/10">
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#0f4369] flex items-center justify-center shrink-0">
                      <Database size={14} className="text-white" />
                    </div>
                    <span className="text-xs font-semibold text-[#1c1c19]">CDE — Autodesk Construction Cloud</span>
                  </div>
                  <p className="text-xs text-[#72777f] leading-relaxed">
                    La infraestructura central es <strong className="text-[#0f4369]">Autodesk Construction Cloud (ACC)</strong>, plataforma unificada para el intercambio de información entre disciplinas.
                  </p>
                  <div className="px-3 py-2 rounded-lg bg-[#0f4369]/6 border border-[#0f4369]/15 text-[11px] font-mono text-[#0f4369] font-medium">
                    ACC → Collaborate Pro → .RVT → Coordinación
                  </div>
                </div>

                <div className="p-5 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-orange-600 flex items-center justify-center shrink-0">
                      <Target size={14} className="text-white" />
                    </div>
                    <span className="text-xs font-semibold text-[#1c1c19]">Flujo de Clash Detection</span>
                  </div>
                  <p className="text-xs text-[#72777f] leading-relaxed">
                    Los modelos Revit se suben a ACC y se revisan con <strong className="text-orange-700">Collaborate Pro</strong> y Navisworks para notificar interferencias.
                  </p>
                  <ol className="space-y-1 text-xs text-[#1c1c19]/85 list-decimal pl-4">
                    <li>Carga de modelos .RVT → ACC</li>
                    <li>Generación de archivos .NWC en nube</li>
                    <li>Revisión en Navisworks (.NWF / .NWD)</li>
                    <li>Notificación de interferencias a diseñadores</li>
                  </ol>
                </div>

                <div className="p-5 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-emerald-700 flex items-center justify-center shrink-0">
                      <CheckSquare size={14} className="text-white" />
                    </div>
                    <span className="text-xs font-semibold text-[#1c1c19]">Coordinación de Coordenadas</span>
                  </div>
                  <p className="text-xs text-[#72777f] leading-relaxed">
                    Procedimiento obligatorio en Revit para garantizar referencia espacial unificada en todas las disciplinas.
                  </p>
                  <ol className="space-y-1 text-xs text-[#1c1c19]/85 list-decimal pl-4">
                    <li>Insertar modelo Arquitectónico como vínculo</li>
                    <li>Método: <span className="font-mono text-emerald-700 font-medium">Origin to Origin</span></li>
                    <li>Bloquear posición del vínculo</li>
                    <li>Ejecutar <span className="font-mono text-emerald-700 font-medium">Acquire Coordinates</span></li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Info footer */}
            <div className="p-4 rounded-xl border border-[#1c1c19]/10 bg-[#f6f3ee] flex items-start gap-2.5">
              <Info size={15} className="text-[#0f4369] shrink-0 mt-0.5" />
              <p className="text-xs text-[#72777f] leading-relaxed">
                Define todos los softwares autorizados para el proyecto y marca uno como <strong className="text-[#0f4369]">Principal</strong>. Los datos se sincronizan con Supabase (<code className="font-mono text-[11px] bg-white px-1.5 py-0.5 rounded border border-[#1c1c19]/10">project_software</code>) con respaldo local automático.
              </p>
            </div>
          </div>
        ) : subTab === 'lod_tdi' ? (
          <LodTdiMatrix projectId={project.id} />
        ) : subTab === 'unidades' ? (
          <ProjectUnitsTab project={projectData} />
        ) : subTab === 'objetivos' ? (
          <ProjectObjectivesModule project={projectData} />
        ) : subTab === 'cronograma' ? (
          <ProjectDeliveryScheduleTab project={projectData} />
        ) : subTab === 'especialidades' ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => handleSubTabChange('resumen')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#72777f] hover:text-[#0f4369] transition-colors"
            >
              ← Volver a Resumen
            </button>
            <SpecialtiesProjectTab project={projectData} />
          </div>
        ) : null}
      </div>

      <DeleteProjectModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        project={projectData}
        onProjectDeleted={() => navigate('/projects')}
      />
    </div>
  );
}
