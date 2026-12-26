import { useAuth } from '../../context/AuthContext';
import { LogOut, User, Menu } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SiteLogo from '../ui/SiteLogo';
import LanguageSwitcher from '../ui/LanguageSwitcher';

export default function Header({ title, onMenuClick, className = "" }) {
  const { user, signOut } = useAuth();
  const { t } = useTranslation();

  return (
    <header className={`h-16 border-b border-[#1c1c19]/12 flex items-center justify-between px-4 md:px-6 shrink-0 relative z-20 shadow-sm bg-white ${className}`}>
      <div className="flex items-center space-x-2.5 md:space-x-3.5">
        <button
          onClick={onMenuClick}
          className="p-2 -ml-2 rounded-lg text-[#1c1c19] hover:bg-[#f6f3ee] md:hidden transition-colors"
          title={t('header.toggle_menu')}
        >
          <Menu size={20} />
        </button>
        <SiteLogo className="w-5 h-5 md:w-6 md:h-6" color="#0f4369" />
        <h1 id="header-title" className="text-xs md:text-sm font-semibold tracking-wide text-[#1c1c19] line-clamp-1">{title}</h1>
      </div>

      <div className="flex items-center space-x-2.5 md:space-x-3.5">
        <LanguageSwitcher />

        <div className="flex items-center space-x-2 text-xs text-[#1c1c19] bg-[#f6f3ee] px-3 py-1.5 rounded-lg border border-[#1c1c19]/10">
          <User size={13} className="text-[#0f4369] shrink-0" />
          <span className="font-medium truncate max-w-[90px] md:max-w-none">
            {user?.userName || user?.email?.split('@')[0] || t('header.guest')}
          </span>
        </div>

        <button
          onClick={() => signOut()}
          className="text-[#72777f] hover:bg-red-50 hover:text-red-600 transition-colors p-2 rounded-lg border border-transparent hover:border-red-200"
          title={t('header.logout')}
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
