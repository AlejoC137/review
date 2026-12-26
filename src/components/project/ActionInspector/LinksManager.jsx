import React, { useState } from 'react';
import { Link as LinkIcon, X, Trash2, ExternalLink } from 'lucide-react';

export default function LinksManager({ linksStr, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');

  const links = React.useMemo(() => {
    try {
      const parsed = JSON.parse(linksStr || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }, [linksStr]);

  const handleAddLink = () => {
    if (!newUrl.trim()) return;
    const link = {
      id: Date.now(),
      title: newTitle || 'Enlace sin título',
      url: newUrl.startsWith('http') ? newUrl : `https://${newUrl}`,
    };
    const updated = [...links, link];
    onChange(JSON.stringify(updated));
    setNewTitle('');
    setNewUrl('');
  };

  const handleRemoveLink = (id) => {
    const updated = links.filter(l => l.id !== id);
    onChange(JSON.stringify(updated));
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`h-8 px-3 rounded-lg border flex items-center gap-1.5 transition-colors text-xs font-medium ${
          isOpen
            ? 'bg-amber-600 text-white border-amber-600'
            : 'bg-white text-[#1c1c19] border-[#1c1c19]/15 hover:bg-[#f6f3ee]'
        }`}
      >
        <LinkIcon size={13} />
        <span>Links ({links.length})</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#1c1c19]/45 backdrop-blur-sm p-4">
          <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-xl w-full max-w-md flex flex-col max-h-[75vh] overflow-hidden">
            <div className="bg-[#f6f3ee] border-b border-[#1c1c19]/10 px-5 py-4 flex justify-between items-center">
              <h3 className="text-sm font-semibold text-[#1c1c19] flex items-center gap-2">
                <LinkIcon size={16} className="text-[#0f4369]" /> Enlaces de interés
              </h3>
              <button onClick={() => setIsOpen(false)} className="p-1 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-white transition-colors">
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto bg-[#fcf9f4]">
              {/* New Link Form */}
              <div className="space-y-3 p-4 bg-white border border-[#1c1c19]/12 rounded-xl shadow-sm">
                <div>
                  <label className="text-xs font-medium text-[#72777f] block mb-1">Título del enlace</label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg px-3 py-2 text-xs text-[#1c1c19] outline-none focus:bg-white focus:border-[#0f4369]"
                    placeholder="Ej. Carpeta Drive, Plano PDF..."
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[#72777f] block mb-1">URL (destino)</label>
                  <input
                    type="text"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg px-3 py-2 text-xs text-[#1c1c19] outline-none focus:bg-white focus:border-[#0f4369]"
                    placeholder="https://..."
                  />
                </div>
                <button
                  onClick={handleAddLink}
                  disabled={!newUrl.trim()}
                  className="w-full py-2 bg-[#0f4369] text-white rounded-lg text-xs font-medium hover:bg-[#0b3350] transition-colors disabled:opacity-40"
                >
                  Añadir enlace
                </button>
              </div>

              {/* History */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#72777f] pb-1.5 border-b border-[#1c1c19]/10">
                  Enlaces registrados
                </h4>
                {links.length === 0 ? (
                  <div className="text-center py-6 text-[#72777f] text-xs">No hay enlaces guardados</div>
                ) : (
                  links.map(link => (
                    <div key={link.id} className="bg-white border border-[#1c1c19]/12 rounded-xl p-3 flex items-center justify-between gap-3 shadow-sm">
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-semibold text-[#1c1c19] block truncate">{link.title}</span>
                        <span className="text-[11px] font-mono text-[#72777f] block truncate">{link.url}</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-[#0f4369] text-white hover:bg-[#0b3350] transition-colors"
                        >
                          <ExternalLink size={13} />
                        </a>
                        <button
                          onClick={() => handleRemoveLink(link.id)}
                          className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
