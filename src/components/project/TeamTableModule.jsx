import React, { useState, useEffect } from 'react';
import { Loader2, Edit2, Save, X } from 'lucide-react';
import { projectService } from '../../services/projectService';
import { useAuth } from '../../context/AuthContext';

const defaultText = `El equipo a cargo de la estructuración del Proyecto CLICK CLACK WELLNEST EDITION ETAPA II, Está compuesto por un equipo de Gerencia, un equipo de proyecto para la modelación de las diferentes disciplinas y un equipo de Coordinación BIM.

Para la elaboración del proyecto en la metodología BIM, existirán a su vez equipos de trabajo compuestos por diferentes perfiles los cuales desarrollarán las especialidades declaradas en este documento: Arquitectura, interiorismo, Estructura, Hidrosanitario, Eléctrico (Incluye voz, datos, cctv, telecomunicaciones) Red Contra Incendio (Incluye Detección), Aire Acondicionado, Presupuesto, Programación, Interventoría y Constructora.`;

export default function TeamTableModule({ project }) {
  const [bepRoles, setBepRoles] = useState([]);
  const [staff, setStaff] = useState([]);
  const [directoryContacts, setDirectoryContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const { isAdmin, isBimManager } = useAuth();
  const canEdit = isAdmin || isBimManager;
  
  const [isEditingText, setIsEditingText] = useState(false);
  const [descriptionText, setDescriptionText] = useState(defaultText);

  useEffect(() => {
    if (project?.id) {
      const saved = localStorage.getItem(`team_table_text_${project.id}`);
      if (saved) {
        setDescriptionText(saved);
      } else {
        setDescriptionText(defaultText);
      }
    }
  }, [project?.id]);

  const handleSaveText = () => {
    if (project?.id) {
      localStorage.setItem(`team_table_text_${project.id}`, descriptionText);
    }
    setIsEditingText(false);
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [staffData, rolesData, directoryData] = await Promise.all([
          projectService.getStaff(),
          projectService.getBepTeam(project?.id),
          projectService.getDirectoryContacts(project?.id)
        ]);
        
        let finalRoles = rolesData || [];
        let finalStaff = staffData || [];
        let finalDirectory = directoryData || [];

        setStaff(finalStaff);
        setBepRoles(finalRoles);
        setDirectoryContacts(finalDirectory);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    if (project?.id) {
      loadData();
    }
  }, [project?.id]);

  const getStaffDetail = (id) => staff.find(s => s.id === id);

  if (loading) return <div className="flex-1 flex justify-center items-center bg-[#f6f3ee]"><Loader2 className="animate-spin text-[#0f4369]" size={40} /></div>;

  const bimTeamRows = [];

  bepRoles.forEach(role => {
    const isOther = /geren|direc|interventor|constructor/i.test(role.role_name);
    if (isOther) return; // Skip these, they used to go to the second table

    if (!role.staff_ids || role.staff_ids.length === 0) {
      bimTeamRows.push({
        id: `${role.id}-empty`,
        cargo: role.role_name,
        compania: role.organization,
        contacto: '',
        correo: '',
        celular: ''
      });
    } else {
      role.staff_ids.forEach((staffId, index) => {
        const s = getStaffDetail(staffId);
        if (s) {
          bimTeamRows.push({
            id: `${role.id}-${s.id}`,
            cargo: index === 0 ? role.role_name : '',
            compania: s.compania || (index === 0 ? role.organization : ''),
            contacto: s.name || s.nombre || '',
            correo: s.email || '',
            celular: s.phone || ''
          });
        }
      });
    }
  });

  return (
    <div className="h-full bg-[#fcf9f4] overflow-y-auto flex flex-col p-8 relative">
      <div className="flex justify-between items-end mb-5 z-10">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#1c1c19] uppercase">2. Especialistas del Proyecto</h2>
        </div>
      </div>

      <div className="mb-6 z-10 relative">
        {canEdit && !isEditingText && (
          <button
            onClick={() => setIsEditingText(true)}
            className="absolute right-3 top-3 p-1.5 border border-[#1c1c19]/15 rounded-lg text-[#1c1c19] bg-white hover:bg-[#f6f3ee] transition-all shadow-sm z-20"
            title="Editar Descripción"
          >
            <Edit2 size={14} />
          </button>
        )}

        {isEditingText ? (
          <div className="space-y-3 border border-[#1c1c19]/12 rounded-xl bg-white p-4 shadow-sm">
            <textarea
              value={descriptionText}
              onChange={(e) => setDescriptionText(e.target.value)}
              className="w-full min-h-[160px] p-3 border border-[#1c1c19]/15 rounded-lg text-xs font-medium text-[#1c1c19] focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 resize-y bg-[#fcf9f4]"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  const saved = localStorage.getItem(`team_table_text_${project?.id}`);
                  setDescriptionText(saved || defaultText);
                  setIsEditingText(false);
                }}
                className="px-4 py-2 border border-[#1c1c19]/15 rounded-lg bg-white text-[#1c1c19] text-[11px] font-semibold uppercase tracking-wider hover:bg-[#f6f3ee] transition-all flex items-center gap-1.5"
              >
                <X size={12} /> Cancelar
              </button>
              <button
                onClick={handleSaveText}
                className="px-4 py-2 bg-[#0f4369] text-white rounded-lg text-[11px] font-semibold uppercase tracking-wider hover:bg-[#0a2e49] transition-all flex items-center gap-1.5 shadow-sm"
              >
                <Save size={12} /> Guardar
              </button>
            </div>
          </div>
        ) : (
          <div className="text-xs text-[#1c1c19]/80 space-y-2 leading-relaxed bg-white p-4 pr-12 rounded-xl border border-[#1c1c19]/12 border-l-4 border-l-[#0f4369] shadow-sm">
            {descriptionText.split('\n').map((para, idx) => (
              para.trim() ? <p key={idx}>{para}</p> : null
            ))}
          </div>
        )}
      </div>

      <div className="mb-8 z-10 flex flex-col">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#72777f] mb-2.5 px-1">2.1. Datos generales Equipo BIM</h3>
        <div className="border border-[#1c1c19]/12 rounded-xl overflow-hidden bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-[#f6f3ee] border-b border-[#1c1c19]/12">
                  <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#1c1c19] border-r border-[#1c1c19]/10">Cargo</th>
                  <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#1c1c19] border-r border-[#1c1c19]/10">Compañía</th>
                  <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#1c1c19] border-r border-[#1c1c19]/10">Nombre de Contacto</th>
                  <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#1c1c19] border-r border-[#1c1c19]/10">Correo</th>
                  <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#1c1c19]">Celular</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1c1c19]/10">
                {bimTeamRows.length === 0 ? (
                  <tr><td colSpan="5" className="p-5 text-center text-xs text-[#72777f] italic">No hay equipo registrado</td></tr>
                ) : bimTeamRows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#fcf9f4] transition-colors">
                    <td className="px-3.5 py-2.5 text-xs font-semibold text-[#1c1c19] border-r border-[#1c1c19]/10">{row.cargo}</td>
                    <td className="px-3.5 py-2.5 text-xs font-medium text-[#72777f] border-r border-[#1c1c19]/10">{row.compania}</td>
                    <td className="px-3.5 py-2.5 text-xs font-medium text-[#1c1c19] border-r border-[#1c1c19]/10">{row.contacto}</td>
                    <td className="px-3.5 py-2.5 text-xs font-mono text-[#0f4369] border-r border-[#1c1c19]/10">
                      {row.correo ? <a href={`mailto:${row.correo}`} className="hover:underline">{row.correo}</a> : ''}
                    </td>
                    <td className="px-3.5 py-2.5 text-xs font-mono text-[#72777f]">{row.celular}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="mt-2 text-center">
          <span className="text-[11px] font-mono italic text-[#72777f]">Tabla 2 Integrantes equipo BIM</span>
        </div>
      </div>

      <div className="mb-8 z-10 flex flex-col">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#72777f] mb-2.5 px-1">2.2. Datos generales otros miembros del proyecto</h3>
        <div className="border border-[#1c1c19]/12 rounded-xl overflow-hidden bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-[#f6f3ee] border-b border-[#1c1c19]/12">
                  <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#1c1c19] border-r border-[#1c1c19]/10">Rol</th>
                  <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#1c1c19] border-r border-[#1c1c19]/10">Compañía</th>
                  <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#1c1c19] border-r border-[#1c1c19]/10">Nombre de Contacto</th>
                  <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#1c1c19] border-r border-[#1c1c19]/10">Correo</th>
                  <th className="px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#1c1c19]">Celular</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1c1c19]/10">
                {directoryContacts.length === 0 ? (
                  <tr><td colSpan="5" className="p-5 text-center text-xs text-[#72777f] italic">No hay otros miembros registrados en el directorio externo</td></tr>
                ) : directoryContacts.map((contact) => (
                  <tr key={contact.id} className="hover:bg-[#fcf9f4] transition-colors">
                    <td className="px-3.5 py-2.5 text-xs font-semibold text-[#1c1c19] border-r border-[#1c1c19]/10">{contact.role}</td>
                    <td className="px-3.5 py-2.5 text-xs font-medium text-[#72777f] border-r border-[#1c1c19]/10">{contact.enterprise}</td>
                    <td className="px-3.5 py-2.5 text-xs font-medium text-[#1c1c19] border-r border-[#1c1c19]/10">{contact.name}</td>
                    <td className="px-3.5 py-2.5 text-xs font-mono text-[#0f4369] border-r border-[#1c1c19]/10">
                      {contact.email ? <a href={`mailto:${contact.email}`} className="hover:underline">{contact.email}</a> : ''}
                    </td>
                    <td className="px-3.5 py-2.5 text-xs font-mono text-[#72777f]">{contact.phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="mt-2 text-center">
          <span className="text-[11px] font-mono italic text-[#72777f]">Tabla 3 Integrantes generales del equipo</span>
        </div>
      </div>

    </div>
  );
}
