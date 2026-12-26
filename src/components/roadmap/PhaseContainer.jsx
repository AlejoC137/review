import React, { useState } from 'react';
import RoadmapNode from './RoadmapNode';
import { Layers, Plus, Save, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useRoadmapProgress } from '../../hooks/useRoadmapProgress';
import { BROLL_IMAGES } from '../../services/brollImages';

export default function PhaseContainer({ phase, index, isLast }) {
  const nodes = phase.nodes || [];
  const { isAdmin } = useAuth();
  const { createModule, reorderModules, moveModuleBetweenPhases } = useRoadmapProgress();
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSortOrder, setNewSortOrder] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [draggedNodeId, setDraggedNodeId] = useState(null);
  const [dragOverNodeId, setDragOverNodeId] = useState(null);

  const handleSaveNew = async () => {
    if (!newTitle) return;
    await createModule(phase.id, {
      title: newTitle,
      description: newDesc,
      sort_order: parseInt(newSortOrder, 10) || nodes.length + 1,
      image_url: selectedImage
    });
    setIsAdding(false);
    setNewTitle('');
    setNewDesc('');
    setNewSortOrder('');
    setSelectedImage(null);
  };

  const handleDragStart = (e, nodeId) => {
    if (!isAdmin) return;
    setDraggedNodeId(nodeId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('application/react-node-id', nodeId);
    e.dataTransfer.setData('application/react-phase-id', phase.id);
    setTimeout(() => {
      e.target.style.opacity = '0.4';
    }, 0);
  };

  const handleDragEnd = (e) => {
    e.target.style.opacity = '1';
    setDraggedNodeId(null);
    setDragOverNodeId(null);
  };

  const handleDragOver = (e, nodeId) => {
    e.preventDefault();
    if (!isAdmin || draggedNodeId === nodeId) return;
    setDragOverNodeId(nodeId);
  };

  const handleDrop = (e, targetNodeId) => {
    const sourceNodeId = e.dataTransfer.getData('application/react-node-id');
    const sourcePhaseId = e.dataTransfer.getData('application/react-phase-id');

    if (!isAdmin || sourceNodeId === targetNodeId) return;

    const targetIndex = nodes.findIndex(n => n.id === targetNodeId);

    if (sourcePhaseId === phase.id) {
      const oldIndex = nodes.findIndex(n => n.id === sourceNodeId);
      if (oldIndex !== -1 && targetIndex !== -1 && oldIndex !== targetIndex) {
        const reorderedNodes = Array.from(nodes);
        const [removed] = reorderedNodes.splice(oldIndex, 1);
        reorderedNodes.splice(targetIndex, 0, removed);

        const updatedNodes = reorderedNodes.map((n, idx) => ({
          ...n,
          sort_order: idx + 1
        }));

        reorderModules(phase.id, updatedNodes);
      }
    } else {
      moveModuleBetweenPhases(sourceNodeId, sourcePhaseId, phase.id, targetIndex);
    }

    setDraggedNodeId(null);
    setDragOverNodeId(null);
  };

  return (
    <div id={`phase-${index + 1}`} data-phase-id={phase.id} className="relative w-full z-10 flex flex-col mt-8 scroll-mt-20">
      {/* Timeline Connector for Phase Header */}
      <div className="absolute top-[46px] left-[33px] w-4 h-4 bg-white border border-[#0f4369] rounded-full -translate-y-1/2 z-20 hidden md:flex items-center justify-center">
        <span className="w-2 h-2 rounded-full bg-[#0f4369]" />
      </div>
      <div className="absolute top-[46px] left-[49px] w-[31px] h-px bg-[#1c1c19]/20 -translate-y-1/2 z-10 hidden md:block" />

      {/* Phase Header Card */}
      <div className="bg-white rounded-xl border border-[#1c1c19]/12 p-5 flex flex-col items-start relative z-20 shadow-sm mb-8 w-[calc(100%-24px)] md:w-[calc(100%-80px)] max-w-[440px] ml-6 md:ml-[80px] mt-2">
        <div className="inline-flex items-center gap-1.5 bg-[#0f4369]/10 text-[#0f4369] px-2.5 py-0.5 rounded-full text-[11px] font-semibold mb-2">
          <Layers size={12} />
          <span>Fase 0{index + 1}</span>
        </div>
        <h2 className="text-lg font-bold text-[#1c1c19] tracking-tight">{phase.title}</h2>
        <p className="text-xs text-[#72777f] mt-1.5 pt-2.5 border-t border-[#1c1c19]/8 w-full text-left leading-relaxed">
          {phase.description}
        </p>
      </div>

      {/* Nodes List */}
      <div className="w-full relative flex flex-col gap-4 mb-10">
        {nodes.map((node, i) => {
          const showStar = (i + 1) % 4 === 0;
          return (
            <div
              key={node.id}
              onDragOver={(e) => handleDragOver(e, node.id)}
              onDrop={(e) => handleDrop(e, node.id)}
              className="w-full flex items-stretch relative z-10 pl-12 md:pl-[80px] pr-4 md:pr-0 group transition-all"
            >
              {isAdmin && dragOverNodeId === node.id && (
                <div className="absolute -top-2 left-[40px] right-4 md:right-8 h-1 rounded-full bg-[#0f4369] z-50">
                  <span className="absolute right-0 -top-5 bg-[#0f4369] text-white text-[11px] font-medium px-2 py-0.5 rounded-md shadow-sm">
                    Soltar aquí
                  </span>
                </div>
              )}

              {/* Sort Order Badge / Drag Handle */}
              <div
                draggable={isAdmin}
                onDragStart={(e) => handleDragStart(e, node.id)}
                onDragEnd={handleDragEnd}
                className={`absolute left-4 md:left-[26px] top-1/2 -translate-y-1/2 w-8 h-9 rounded-lg border z-20 flex items-center justify-center transition-all shadow-sm
                  ${isAdmin ? 'cursor-grab active:cursor-grabbing hover:scale-105' : ''}
                  ${node.finished === 'locked'
                    ? 'bg-[#f6f3ee] border-[#1c1c19]/12 text-[#72777f]'
                    : node.finished === 'completed'
                      ? 'bg-[#16a34a] border-[#15803d] text-white'
                      : 'bg-[#0f4369] border-[#0f4369] text-white'}`}
              >
                <span className="font-semibold text-xs leading-none tabular-nums">
                  {node.sort_order || 0}
                </span>
              </div>

              {/* Horizontal line connecting dot to card */}
              <div className={`absolute left-12 md:left-[58px] top-1/2 -translate-y-1/2 h-px w-0 md:w-[22px] z-10 ${node.finished === 'locked' ? 'bg-[#1c1c19]/10' : 'bg-[#1c1c19]/25'}`} />

              <div className="w-full flex-1 md:pr-8">
                <RoadmapNode node={node} showStar={showStar} />
              </div>
            </div>
          );
        })}
      </div>

      {isAdmin && (
        <div className="w-full flex items-stretch relative z-10 pl-12 md:pl-[80px] pr-4 md:pr-0 mt-2 group">
          <div className="absolute left-6 md:left-[34px] top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-[#fcf9f4] border border-dashed border-[#0f4369]/50 rounded-full z-20" />
          <div className="absolute left-9 md:left-[48px] top-1/2 -translate-y-1/2 h-px w-3 md:w-[32px] z-10 bg-[#1c1c19]/15" />

          <div className="w-full flex-1 md:pr-8">
            {isAdding ? (
              <div className="bg-white rounded-xl border border-[#1c1c19]/12 p-5 flex flex-col gap-3.5 shadow-sm">
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="flex-1">
                    <label className="block text-[11px] font-medium text-[#72777f] mb-1">Título del módulo</label>
                    <input
                      type="text"
                      placeholder="Ej: Cimentaciones y estructuras"
                      value={newTitle}
                      onChange={e => setNewTitle(e.target.value)}
                      className="w-full bg-[#fcf9f4] rounded-lg border border-[#1c1c19]/15 px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                    />
                  </div>
                  <div className="w-full md:w-28">
                    <label className="block text-[11px] font-medium text-[#72777f] mb-1">Orden</label>
                    <input
                      type="number"
                      placeholder="0"
                      value={newSortOrder}
                      onChange={e => setNewSortOrder(e.target.value)}
                      className="w-full bg-[#fcf9f4] rounded-lg border border-[#1c1c19]/15 px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#72777f] mb-1">Descripción (opcional)</label>
                  <textarea
                    placeholder="Descripción breve del módulo..."
                    value={newDesc}
                    onChange={e => setNewDesc(e.target.value)}
                    className="w-full bg-[#fcf9f4] rounded-lg border border-[#1c1c19]/15 px-3 py-2 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f4369]/20"
                    rows={2}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-medium text-[#72777f]">Imagen de fondo</label>
                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={() => setSelectedImage(null)}
                      className={`w-16 h-10 rounded-lg border text-[11px] font-medium transition-all flex items-center justify-center ${!selectedImage ? 'border-[#0f4369] bg-[#0f4369]/10 text-[#0f4369]' : 'border-[#1c1c19]/12 bg-[#fcf9f4] text-[#72777f] hover:border-[#1c1c19]/30'}`}
                    >
                      Ninguna
                    </button>
                    {BROLL_IMAGES.map((img) => (
                      <button
                        key={img}
                        onClick={() => setSelectedImage(img)}
                        className={`w-16 h-10 rounded-lg border overflow-hidden relative transition-all ${selectedImage === img ? 'border-[#0f4369] ring-2 ring-[#0f4369]/25' : 'border-[#1c1c19]/12 hover:border-[#0f4369]/40'}`}
                      >
                        <img src={img} className="w-full h-full object-cover" alt="Broll" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 justify-end pt-1">
                  <button
                    onClick={() => setIsAdding(false)}
                    className="px-3.5 py-2 rounded-lg border border-[#1c1c19]/12 text-xs font-medium text-[#72777f] hover:text-[#1c1c19] hover:bg-[#f6f3ee] transition-colors inline-flex items-center gap-1"
                  >
                    <X size={14} /> Cancelar
                  </button>
                  <button
                    onClick={handleSaveNew}
                    className="inline-flex items-center gap-1.5 bg-[#0f4369] text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-[#0c3554] shadow-sm transition-colors"
                  >
                    <Save size={14} /> Agregar módulo
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => {
                  setIsAdding(true);
                  setNewSortOrder(nodes.length + 1);
                }}
                className="w-full bg-[#f6f3ee]/80 rounded-xl border border-dashed border-[#1c1c19]/20 p-4 flex items-center justify-center gap-2 text-[#72777f] hover:text-[#0f4369] hover:border-[#0f4369]/40 hover:bg-white transition-all text-xs font-medium"
              >
                <Plus size={15} /> Agregar nuevo módulo a {phase.title}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
