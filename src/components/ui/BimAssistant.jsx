import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { X, Info, Zap, ChevronRight, Search, Briefcase, Lock as LockIcon, Printer } from 'lucide-react';
import { bimKnowledgeBase } from '../../config/bimKnowledgeBase';
import { useAuth } from '../../context/AuthContext';

export default function BimAssistant() {
  const { user, isBimManager, setBimManager } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('glossary'); // 'insights', 'glossary', 'project'
  const [searchQuery, setSearchQuery] = useState('');
  const [passkey, setPasskey] = useState('');
  const [glossary, setGlossary] = useState([]);
  const location = useLocation();

  useEffect(() => {
    if (isOpen && activeTab === 'glossary') {
      const saved = localStorage.getItem('bim_dictionary_terms');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setGlossary(parsed);
            return;
          }
        } catch (e) {
          console.error("Local storage parse error:", e);
        }
      }
      setGlossary(bimKnowledgeBase.terms);
    }
  }, [isOpen, activeTab]);

  if (!user) return null;

  const currentPhase = location.hash ? location.hash.substring(1) : 'phase-01';
  const phaseInsight = bimKnowledgeBase.phases[currentPhase] || bimKnowledgeBase.phases['phase-01'];

  const filteredGlossary = glossary.filter(item =>
    item.term.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.definition.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div id="bim-assistant" className="fixed bottom-6 right-6 z-[100] flex flex-col items-end print:hidden">
      {/* Assistant Panel */}
      {isOpen ? (
        <div className="w-80 bg-white border border-[#1c1c19]/12 rounded-2xl shadow-2xl flex flex-col overflow-hidden assistant-panel">
          {/* Header */}
          <div className="bg-[#0f4369] px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-2 text-white">
              <Zap size={15} className="text-amber-300" />
              <span className="text-xs font-semibold tracking-wide">Asistente BIM</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => window.print()}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                title="Imprimir / Guardar como PDF"
              >
                <Printer size={14} />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                title="Cerrar"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex bg-[#f6f3ee] p-1 border-b border-[#1c1c19]/10 gap-1">
            <button
              onClick={() => setActiveTab('insights')}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-medium transition-all ${activeTab === 'insights' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
            >
              Insights
            </button>
            <button
              onClick={() => setActiveTab('glossary')}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-medium transition-all ${activeTab === 'glossary' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'}`}
            >
              Glosario
            </button>
            <button
              onClick={() => isBimManager && setActiveTab('project')}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-medium transition-all ${activeTab === 'project' ? 'bg-white text-[#0f4369] shadow-sm' : 'text-[#72777f] hover:text-[#1c1c19]'} ${!isBimManager ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <div className="flex items-center justify-center gap-1">
                {!isBimManager && <LockIcon size={10} />}
                <span>Proyecto</span>
              </div>
            </button>
          </div>

          {/* Content */}
          <div className="p-4 max-h-96 overflow-y-auto overflow-x-hidden text-xs leading-relaxed bg-[#fcf9f4] custom-scrollbar">
            {activeTab === 'project' ? (
              <div className="space-y-3 py-8 flex flex-col items-center justify-center text-center">
                <div className="w-11 h-11 rounded-xl border border-dashed border-[#1c1c19]/20 bg-white flex items-center justify-center">
                  <Briefcase size={18} className="text-[#0f4369]/60" />
                </div>
                <p className="font-semibold text-xs text-[#1c1c19]">
                  Manejo de Proyecto
                </p>
                <p className="text-xs text-[#72777f] px-3">
                  Sección configurada. Esperando datos sobre la gestión del proyecto para su visualización.
                </p>
              </div>
            ) : activeTab === 'insights' ? (
              <div className="space-y-4">
                <div className="bg-white border border-[#1c1c19]/10 rounded-xl p-3.5 shadow-sm">
                  <h4 className="text-[#0f4369] font-semibold text-xs mb-1.5">{phaseInsight.title}</h4>
                  <p className="text-[#1c1c19]/80 italic text-xs leading-relaxed">"{phaseInsight.insight}"</p>
                </div>

                <div className="bg-white p-3.5 rounded-xl border border-[#1c1c19]/10 shadow-sm">
                  <h5 className="text-[11px] font-semibold text-[#1c1c19] uppercase tracking-wide mb-2 flex items-center gap-1.5">
                    <ChevronRight size={13} className="text-[#0f4369]" /> Recomendación del consultor
                  </h5>
                  <ul className="space-y-1.5">
                    {phaseInsight.checklist.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-[#1c1c19]/85">
                        <span className="text-[#0f4369] font-mono text-[11px] shrink-0">{idx + 1}.</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#72777f]" />
                  <input
                    type="text"
                    name="bim_assistant_search"
                    autoComplete="off"
                    placeholder="Buscar término..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white border border-[#1c1c19]/15 rounded-lg py-2 pl-8 pr-3 text-xs text-[#1c1c19] focus:outline-none focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 transition-all"
                  />
                </div>

                {glossary.length === 0 ? (
                  <div className="text-center py-6 text-[#72777f] text-xs">No hay términos disponibles</div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredGlossary.map((item) => (
                      <div key={item.id} className="p-3 bg-white rounded-xl border border-[#1c1c19]/10 shadow-sm">
                        <div className="flex justify-between items-center gap-2 mb-1">
                          <span className="font-semibold text-xs text-[#0f4369]">{item.term}</span>
                          <span className="bg-[#f6f3ee] px-2 py-0.5 rounded-full text-[11px] text-[#72777f]">{item.category}</span>
                        </div>
                        <p className="text-xs text-[#1c1c19]/75 leading-relaxed">{item.definition}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 bg-white border-t border-[#1c1c19]/10 text-[11px] flex justify-between items-center overflow-hidden">
            <div className="flex items-center gap-2 group">
              <div className={`w-2 h-2 rounded-full transition-all duration-300 ${isBimManager ? 'bg-emerald-500 animate-pulse' : 'bg-[#72777f]/40'}`} />
              <div className="relative flex items-center gap-1.5">
                <input
                  type="text"
                  name="bim_manager_key_entry"
                  autoComplete="off"
                  value={passkey}
                  placeholder={isBimManager ? "Sistema activo" : "Clave manager"}
                  style={{ WebkitTextSecurity: 'disc' }}
                  className={`bg-transparent border-none p-0 text-[11px] font-mono focus:outline-none w-28 transition-colors ${isBimManager ? 'text-emerald-600 font-semibold' : 'text-[#72777f] focus:text-[#1c1c19]'}`}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPasskey(val);
                    if (val === '123123') {
                      setBimManager(true);
                    } else if (val === 'lock') {
                      setBimManager(false);
                    }
                  }}
                />
                {isBimManager && (
                  <button
                    onClick={() => {
                      setBimManager(false);
                      setPasskey('');
                    }}
                    className="text-red-500 hover:text-red-600 transition-colors"
                    title="Desconectar clave"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
            <span className="text-[#72777f] truncate ml-2">v2.9</span>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="group relative w-14 h-14 rounded-2xl bg-[#0f4369] hover:bg-[#0a314e] text-white shadow-lg hover:shadow-xl transition-all flex items-center justify-center"
          title="Abrir Asistente BIM"
        >
          <Zap size={22} className="relative z-10" />
          <div className="absolute -top-1 -right-1 bg-white text-[#0f4369] p-0.5 rounded-full border border-[#1c1c19]/10 shadow-sm">
            <Info size={11} />
          </div>
        </button>
      )}
    </div>
  );
}
