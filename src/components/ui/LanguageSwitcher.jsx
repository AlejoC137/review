import React from 'react';
import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';

export default function LanguageSwitcher({ className = "", showText = true }) {
  const { i18n } = useTranslation();

  const toggleLanguage = () => {
    const newLang = i18n.language.startsWith('es') ? 'en' : 'es';
    i18n.changeLanguage(newLang);
  };

  const currentLang = i18n.language.startsWith('es') ? 'ES' : 'EN';

  return (
    <button
      onClick={toggleLanguage}
      className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-[#1c1c19]/12 bg-[#f6f3ee] hover:bg-[#ebe7df] transition-colors text-xs font-medium text-[#1c1c19] ${className} ${!showText ? 'justify-center space-x-0' : ''}`}
      title={currentLang === 'EN' ? 'Cambiar a Español' : 'Switch to English'}
    >
      <Languages size={14} className="text-[#0f4369]" />
      {showText && <span>{currentLang}</span>}
    </button>
  );
}
