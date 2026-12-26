import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Plus, ArrowRight, ArrowUp, ChevronLeft, User, Calendar, Save, Edit2, ChevronRight, Trash2, Loader2 } from 'lucide-react';
import LifecycleItem from './LifecycleItem';
import { lifecycleService } from '../../services/lifecycleService';

function ProjectLifecycleChart() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [stages, setStages] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [totalRows, setTotalRows] = useState(8);
  const [isResizingHeight, setIsResizingHeight] = useState(false);

  const [project, setProject] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editedProject, setEditedProject] = useState({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const projects = await lifecycleService.getProjects();
        const currentProject = projects.find(p => p.id === projectId);
        if (!currentProject) {
          navigate(-1);
          return;
        }
        setProject(currentProject);
        const initialRows = currentProject.lifecycles?.total_rows || 8;
        setTotalRows(initialRows);

        setEditedProject({
          name: currentProject.name,
          responsible_party: currentProject.responsible_party || '',
          start_date: currentProject.start_date || '',
          end_date: currentProject.end_date || ''
        });

        const [stagesData, activitiesData] = await Promise.all([
          lifecycleService.getStages(currentProject.lifecycle_id),
          lifecycleService.getActivities(projectId)
        ]);
        setStages(stagesData);
        setActivities(activitiesData);
      } catch (err) {
        console.error("Error al cargar datos:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [projectId, navigate]);

  const handleSaveProjectMetadata = async () => {
    setIsSaving(true);
    try {
      const updated = await lifecycleService.updateProject(projectId, editedProject);
      setProject(updated);
      setEditMode(false);
    } catch {
      alert("Error al guardar cambios");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateStage = async () => {
    const name = window.prompt("Nombre de la nueva etapa:", "Nueva Etapa");
    if (!name) return;
    try {
      const newStage = await lifecycleService.createStage({
        lifecycle_id: project.lifecycle_id,
        name,
        order_index: stages.length,
        estimated_days: 14
      });
      setStages([...stages, newStage]);
    } catch (err) {
      console.error("Error al crear etapa:", err);
    }
  };

  const handleUpdateStage = async (id, updates) => {
    try {
      const updated = await lifecycleService.updateStage(id, updates);
      setStages(stages.map(s => s.id === id ? updated : s));
    } catch (err) {
      console.error("Error al actualizar etapa:", err);
    }
  };

  const handleDeleteStage = async (stageToDelete, idx) => {
    if (!window.confirm(`¿Seguro que quieres eliminar "${stageToDelete.name}"? Las actividades se ajustarán.`)) return;
    try {
      await lifecycleService.deleteStage(stageToDelete.id);

      const updatedActivities = activities.map(a => {
        let newStart = a.start_stage_index;
        let newEnd = a.end_stage_index;

        if (a.start_stage_index === idx && a.end_stage_index === idx) {
          return { ...a, _toDelete: true };
        }

        if (a.start_stage_index > idx) newStart--;
        if (a.end_stage_index >= idx) newEnd--;
        if (newEnd < newStart) newEnd = newStart;

        return { ...a, start_stage_index: newStart, end_stage_index: newEnd };
      });

      const toDeleteIds = updatedActivities.filter(a => a._toDelete).map(a => a.id);
      await Promise.all(toDeleteIds.map(id => lifecycleService.deleteActivity(id)));

      const finalActivities = updatedActivities.filter(a => !a._toDelete);
      await lifecycleService.updateActivitiesBatch(finalActivities);

      const remainingStages = stages.filter(s => s.id !== stageToDelete.id)
        .map((s, i) => ({ ...s, order_index: i }));

      setStages(remainingStages);
      setActivities(finalActivities);
    } catch (err) {
      console.error("Error al eliminar etapa:", err);
    }
  };

  const handleMoveStage = async (idx, direction) => {
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= stages.length) return;

    try {
      const newStages = [...stages];
      const [movedStage] = newStages.splice(idx, 1);
      newStages.splice(newIdx, 0, movedStage);

      const finalStages = newStages.map((s, i) => ({ ...s, order_index: i }));

      const updatedActivities = activities.map(a => {
        const swapStage = (val) => {
          if (val === idx) return newIdx;
          if (val === newIdx) return idx;
          return val;
        };
        return { ...a, start_stage_index: swapStage(a.start_stage_index), end_stage_index: swapStage(a.end_stage_index) };
      });

      setStages(finalStages);
      setActivities(updatedActivities);

      await Promise.all([
        lifecycleService.updateActivitiesBatch(updatedActivities),
        ...finalStages.map(s => lifecycleService.updateStage(s.id, { order_index: s.order_index }))
      ]);
    } catch (err) {
      console.error("Error al mover etapa:", err);
    }
  };

  const handleDeleteActivity = async (id) => {
    if (!window.confirm("¿Seguro que quieres eliminar esta actividad?")) return;
    try {
      await lifecycleService.deleteActivity(id);
      setActivities(activities.filter(a => a.id !== id));
    } catch (err) {
      console.error("Error al eliminar actividad:", err);
    }
  };

  const handleUpdateActivity = async (id, updates) => {
    try {
      const updated = await lifecycleService.updateActivity(id, updates);
      setActivities(activities.map(a => a.id === id ? updated : a));
    } catch (err) {
      console.error("Error al actualizar actividad:", err);
    }
  };

  const handleTotalRowsChange = async (newVal) => {
    const val = parseInt(newVal, 10);
    setTotalRows(val);
    try {
      await lifecycleService.updateLifecycle(project.lifecycle_id, { total_rows: val });
    } catch (err) {
      console.error("Error al guardar número de filas:", err);
    }
  };

  const handleResizeHeightDown = (e) => {
    e.stopPropagation();
    setIsResizingHeight(true);

    const startY = e.clientY;
    const initialRows = totalRows;
    const rowHeight = 55;
    let finalRows = initialRows;

    const onMouseMove = (moveEvent) => {
      const deltaY = moveEvent.clientY - startY;
      const extraRows = Math.round(deltaY / rowHeight);
      const nextRows = Math.max(4, Math.min(24, initialRows + extraRows));
      finalRows = nextRows;
      setTotalRows(nextRows);
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      setIsResizingHeight(false);
      handleTotalRowsChange(finalRows);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const handleAddActivity = async (stageIndex = 0) => {
    const name = window.prompt("Nombre de la nueva actividad:");
    if (!name) return;
    try {
      const newActivity = await lifecycleService.createActivity({
        project_id: projectId,
        lifecycle_id: project.lifecycle_id,
        name,
        start_stage_index: stageIndex,
        end_stage_index: stageIndex,
        specificity_level: 1
      });
      setActivities([...activities, newActivity]);
    } catch (err) {
      console.error("Error al crear actividad:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fcf9f4] flex flex-col items-center justify-center gap-2 text-[#72777f]">
        <Loader2 size={24} className="animate-spin text-[#0f4369]" />
        <span className="text-xs font-medium">Cargando ciclo de vida...</span>
      </div>
    );
  }

  return (
    <div className="relative bg-[#fcf9f4] flex flex-col text-[#1c1c19] min-h-screen">
      {/* Header */}
      <header className="relative z-40 bg-white border-b border-[#1c1c19]/12 px-6 py-4 shadow-sm">
        <div className="max-w-[1800px] mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-lg bg-[#f6f3ee] border border-[#1c1c19]/12 text-[#1c1c19] hover:bg-[#eae5dc] transition-colors"
              title="Volver"
            >
              <ChevronLeft size={20} />
            </button>
            <div className="flex flex-col gap-1">
              {editMode ? (
                <input
                  className="text-2xl font-bold tracking-tight bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg px-3 py-1 focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                  value={editedProject.name}
                  onChange={e => setEditedProject({ ...editedProject, name: e.target.value })}
                />
              ) : (
                <h1 className="text-2xl font-bold tracking-tight text-[#1c1c19]">{project?.name}</h1>
              )}
              <span className="font-mono text-[11px] font-medium text-[#72777f] bg-[#f6f3ee] px-2 py-0.5 rounded-md w-fit">
                ID: {project?.id}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 bg-[#f6f3ee] rounded-xl border border-[#1c1c19]/12 px-5 py-3">
            <div className="flex flex-col gap-0.5 pr-5 border-r border-[#1c1c19]/10">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#0f4369]">
                <User size={12} /> Responsables
              </div>
              {editMode ? (
                <input
                  className="text-xs bg-white border border-[#1c1c19]/15 rounded-md px-2 py-1"
                  value={editedProject.responsible_party}
                  onChange={e => setEditedProject({ ...editedProject, responsible_party: e.target.value })}
                />
              ) : (
                <div className="text-xs font-medium text-[#1c1c19] truncate max-w-[200px]">
                  {project?.responsible_party || 'Sin asignar'}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-0.5 pr-5 border-r border-[#1c1c19]/10">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#0f4369]">
                <Calendar size={12} /> Inicio
              </div>
              {editMode ? (
                <input
                  type="date"
                  className="text-xs bg-white border border-[#1c1c19]/15 rounded-md px-2 py-1"
                  value={editedProject.start_date}
                  onChange={e => setEditedProject({ ...editedProject, start_date: e.target.value })}
                />
              ) : (
                <div className="text-xs font-medium text-[#1c1c19]">{project?.start_date || '—'}</div>
              )}
            </div>
            <div className="flex flex-col gap-0.5 pr-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#0f4369]">
                <Calendar size={12} /> Final
              </div>
              {editMode ? (
                <input
                  type="date"
                  className="text-xs bg-white border border-[#1c1c19]/15 rounded-md px-2 py-1"
                  value={editedProject.end_date}
                  onChange={e => setEditedProject({ ...editedProject, end_date: e.target.value })}
                />
              ) : (
                <div className="text-xs font-medium text-[#1c1c19]">{project?.end_date || '—'}</div>
              )}
            </div>
            <button
              onClick={editMode ? handleSaveProjectMetadata : () => setEditMode(true)}
              className="ml-auto p-2.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0c3554] shadow-sm transition-all"
              title={editMode ? 'Guardar' : 'Editar'}
            >
              {isSaving ? <Loader2 size={16} className="animate-spin" /> : editMode ? <Save size={16} /> : <Edit2 size={16} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Chart Grid */}
      <main className="flex-1 relative p-8 lg:p-10 overflow-x-auto overflow-y-visible" style={{ minWidth: '1200px' }}>
        <div className="absolute left-3 top-0 bottom-0 flex flex-col justify-between py-24 z-10 pointer-events-none opacity-40">
          <ArrowUp size={16} className="text-[#72777f]" />
          <div className="[writing-mode:vertical-lr] rotate-180 text-[11px] font-medium text-[#72777f] tracking-widest">
            Especificidad LOD
          </div>
        </div>

        <div
          className="relative rounded-2xl border border-[#1c1c19]/12 bg-white shadow-sm transition-all"
          style={{ width: 'max-content', minWidth: '100%', height: `${totalRows * 55 + 100}px` }}
        >
          {/* Background grid */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${stages.length}, 250px)`,
              gridTemplateRows: `repeat(${totalRows * 2}, 1fr)`,
              padding: '24px',
              columnGap: '16px',
              rowGap: '0'
            }}
          >
            {stages.map((_, i) => (
              <div key={`v-${i}`} className="border-r border-[#1c1c19]/10 h-full" style={{ gridRow: `1 / span ${totalRows * 2}` }} />
            ))}
            {Array.from({ length: totalRows }).map((_, i) => (
              <div key={`h-${i}`} className="border-b border-[#1c1c19]/8 w-full" style={{ gridRow: (i + 1) * 2 }} />
            ))}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: 'radial-gradient(circle, rgba(15,67,105,0.45) 1px, transparent 1px)',
                backgroundSize: '24px 27.5px',
                backgroundPosition: '0 13.75px'
              }}
            />
          </div>

          <div
            className="relative h-full w-full"
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${stages.length}, 250px)`,
              gridTemplateRows: `repeat(${totalRows * 2}, 1fr)`,
              padding: '24px',
              columnGap: '16px',
              rowGap: '0'
            }}
          >
            {/* Add stage floating button */}
            <button
              onClick={handleCreateStage}
              className="absolute -right-4 top-8 flex items-center justify-center w-8 h-8 rounded-full border border-dashed border-[#0f4369]/40 hover:border-[#0f4369] hover:bg-[#0f4369] hover:text-white cursor-pointer transition-all text-[#0f4369] shadow-sm z-50 bg-white"
              title="Añadir nueva etapa"
            >
              <Plus size={15} />
            </button>

            {stages.map((stage, idx) => (
              <div key={stage.id} style={{ gridColumn: idx + 1, gridRow: 1 }} className="group relative flex flex-col items-stretch justify-start">
                <div className="relative z-10 bg-white rounded-xl border border-[#1c1c19]/15 px-4 py-3 shadow-sm mb-2">
                  <div className="absolute -top-3 -right-2 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity bg-white rounded-lg border border-[#1c1c19]/12 p-0.5 shadow-sm">
                    <button onClick={(e) => { e.stopPropagation(); handleMoveStage(idx, -1); }} disabled={idx === 0} className="p-1 hover:bg-[#f6f3ee] rounded disabled:opacity-25">
                      <ChevronLeft size={12} />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); handleMoveStage(idx, 1); }} disabled={idx === stages.length - 1} className="p-1 hover:bg-[#f6f3ee] rounded disabled:opacity-25">
                      <ChevronRight size={12} />
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); handleDeleteStage(stage, idx); }} className="p-1 text-[#dc2626] hover:bg-[#fee2e2] rounded">
                      <Trash2 size={12} />
                    </button>
                  </div>

                  <h2
                    onClick={() => {
                      const newName = window.prompt("Nombre de etapa:", stage.name);
                      if (newName) handleUpdateStage(stage.id, { name: newName });
                    }}
                    className="text-sm font-semibold text-[#1c1c19] cursor-pointer hover:text-[#0f4369] truncate"
                  >
                    {stage.name}
                  </h2>
                </div>

                <button
                  onClick={() => handleAddActivity(idx)}
                  className="flex items-center justify-center gap-1.5 bg-[#0f4369] text-white py-1.5 rounded-lg hover:bg-[#0c3554] transition-all text-[11px] font-medium shadow-sm"
                >
                  <Plus size={12} />
                  <span>Añadir</span>
                </button>
              </div>
            ))}

            {activities.map(activity => (
              <LifecycleItem
                key={activity.id}
                activity={activity}
                stagesCount={stages.length}
                totalRows={totalRows}
                onUpdate={handleUpdateActivity}
                onDelete={handleDeleteActivity}
              />
            ))}

            {/* Bottom Resizer */}
            <div
              onMouseDown={handleResizeHeightDown}
              className="absolute bottom-0 left-0 right-0 h-5 cursor-ns-resize group/resizer flex items-center justify-center -mb-2.5 z-[60]"
            >
              <div className="w-24 h-1 bg-[#1c1c19]/15 group-hover/resizer:bg-[#0f4369] transition-all rounded-full" />
              {isResizingHeight && (
                <div className="absolute top-7 bg-[#0f4369] text-white px-3 py-1 rounded-lg text-[11px] font-medium shadow-md">
                  Filas: {totalRows}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-between items-center px-2 text-[11px] font-medium text-[#72777f]">
          <span>Etapas de la línea de tiempo</span>
          <ArrowRight size={15} />
        </div>
      </main>
    </div>
  );
}

export default ProjectLifecycleChart;
