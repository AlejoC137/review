import React from 'react';
import { createPortal } from 'react-dom';
import { X, Lock, Unlock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function AdminModal({ isOpen, onClose }) {
  const { isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-[#1c1c19]/50 backdrop-blur-sm p-4">
      <div className="bg-white border border-[#1c1c19]/12 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
        <div className="flex justify-between items-center border-b border-[#1c1c19]/10 bg-[#f6f3ee] px-5 py-4">
          <div className="flex items-center gap-2.5">
            {isAdmin ? <Unlock size={17} className="text-[#0f4369]" /> : <Lock size={17} className="text-[#1c1c19]" />}
            <h2 className="font-semibold text-sm text-[#1c1c19]">Configuración del Sistema</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-[#72777f] hover:text-[#1c1c19] hover:bg-[#1c1c19]/5 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="p-6">
          {isAdmin ? (
            <div className="text-center space-y-5">
              <p className="text-[#72777f] text-sm">El modo administrador está activo.</p>
              <button
                onClick={async () => {
                  await signOut();
                  onClose();
                  navigate('/');
                }}
                className="w-full bg-[#1c1c19] hover:bg-[#0f4369] text-white rounded-lg font-medium text-xs py-2.5 transition-colors shadow-sm"
              >
                Cerrar sesión / Desactivar
              </button>
            </div>
          ) : (
            <div className="text-center space-y-5">
              <p className="text-[#72777f] text-sm">Debes autenticarte para acceder a las funciones de administración.</p>
              <button
                onClick={() => {
                  onClose();
                  navigate('/login');
                }}
                className="w-full bg-[#0f4369] hover:bg-[#0a314e] text-white rounded-lg font-medium text-xs py-2.5 transition-colors shadow-sm"
              >
                Ir al portal de acceso
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
