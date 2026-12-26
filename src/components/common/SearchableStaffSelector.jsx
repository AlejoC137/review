import React, { useState, useRef, useEffect } from 'react';
import { Search, User, Check, ChevronDown, X } from 'lucide-react';

const SearchableStaffSelector = ({
    staffers = [],
    value,
    onChange,
    placeholder = "Seleccionar personal...",
    label,
    showIcon = true
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const containerRef = useRef(null);

    const selectedStaffer = staffers.find(s => s.id === value);

    const filteredStaffers = staffers.filter(s =>
        (s.name || s.nombre || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.role_description || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (staffer) => {
        onChange(staffer.id);
        setIsOpen(false);
        setSearchTerm('');
    };

    return (
        <div className="flex flex-col gap-1 w-full" ref={containerRef}>
            {label && <label className="text-[11px] font-semibold text-[#72777f] uppercase tracking-wider">{label}</label>}
            <div className="relative">
                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    style={{ height: '30px' }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 bg-white border border-[#1c1c19]/15 rounded-lg text-[11px] font-semibold hover:bg-[#f6f3ee] transition-all text-left box-border"
                >
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        {showIcon && <User size={12} className="text-[#72777f] shrink-0" />}
                        <span className={`truncate ${selectedStaffer ? 'text-[#1c1c19]' : 'text-[#72777f] italic'}`}>
                            {selectedStaffer ? (selectedStaffer.name || selectedStaffer.nombre) : placeholder}
                        </span>
                    </div>
                    <ChevronDown size={12} className={`text-[#72777f] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {isOpen && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-[#1c1c19]/12 rounded-xl shadow-lg z-[100] overflow-hidden flex flex-col max-h-[250px]">
                        <div className="p-2 border-b border-[#1c1c19]/12 bg-[#fcf9f4] flex items-center gap-2">
                            <Search size={14} className="text-[#72777f]" />
                            <input
                                autoFocus
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Buscar nombre o rol..."
                                className="w-full bg-transparent border-none p-0 text-[11px] font-medium text-[#1c1c19] focus:ring-0 focus:outline-none placeholder:text-[#72777f]"
                            />
                            {searchTerm && (
                                <button onClick={() => setSearchTerm('')} className="text-[#72777f] hover:text-[#1c1c19]">
                                    <X size={12} />
                                </button>
                            )}
                        </div>
                        <div className="overflow-y-auto flex-1 custom-scrollbar">
                            {filteredStaffers.length > 0 ? (
                                filteredStaffers.map((staffer) => (
                                    <button
                                        key={staffer.id}
                                        onClick={() => handleSelect(staffer)}
                                        className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-left hover:bg-[#0f4369] hover:text-white transition-colors border-b border-[#1c1c19]/8 last:border-0 group ${value === staffer.id ? 'bg-[#0f4369]/8' : ''}`}
                                    >
                                        <div className="flex-1 min-w-0">
                                            <div className={`text-[11px] font-semibold uppercase truncate ${value === staffer.id ? 'text-[#0f4369] group-hover:text-white' : 'text-[#1c1c19] group-hover:text-white'}`}>
                                                {staffer.name || staffer.nombre}
                                            </div>
                                            {staffer.role_description && (
                                                <div className="text-[10.5px] font-medium text-[#72777f] truncate mt-0.5 group-hover:text-white/75">
                                                    {staffer.role_description}
                                                </div>
                                            )}
                                        </div>
                                        {value === staffer.id && <Check size={12} className="text-[#0f4369] group-hover:text-white shrink-0" />}
                                    </button>
                                ))
                            ) : (
                                <div className="px-3 py-4 text-center text-[11px] text-[#72777f] italic font-medium">
                                    No se encontraron resultados
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SearchableStaffSelector;
