import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Trash2, AlertTriangle, Lock, ShieldAlert, ArrowRight, Loader2 } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';
import { lifecycleService } from '../../services/lifecycleService';
import { useAuth } from '../../context/AuthContext';

export default function DeleteProjectModal({ isOpen, onClose, project, onProjectDeleted }) {
  const { user, isAdmin } = useAuth();

  const [step, setStep] = useState(1);
  const [password, setPassword] = useState('');
  const [confirmName, setConfirmName] = useState('');
  const [verifyingPassword, setVerifyingPassword] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setPassword('');
    setConfirmName('');
    setErrorMsg(null);
    setVerifyingPassword(false);
    setDeleting(false);
  }, [isOpen, project]);

  if (!isOpen || !project) return null;

  // Verification Step 1: Admin password check
  const handleVerifyPassword = async (e) => {
    e.preventDefault();
    if (!password) {
      setErrorMsg('Debes ingresar tu clave de Administrador.');
      return;
    }

    setVerifyingPassword(true);
    setErrorMsg(null);

    try {
      if (user?.password && user.password === password) {
        setStep(2);
        setErrorMsg(null);
        return;
      }

      const { data, error } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('id', user?.id || localStorage.getItem('custom_user_id'))
        .eq('password', password)
        .maybeSingle();

      if (!error && data) {
        setStep(2);
        setErrorMsg(null);
      } else {
        setErrorMsg('Clave de administrador incorrecta. Verifica tu contraseña.');
      }
    } catch (err) {
      console.error("Error verificando clave:", err);
      setErrorMsg('Error al verificar la clave de seguridad.');
    } finally {
      setVerifyingPassword(false);
    }
  };

  // Step 2: Final deletion confirmation
  const handleFinalDelete = async (e) => {
    e.preventDefault();

    if (confirmName.trim().toLowerCase() !== project.name.trim().toLowerCase()) {
      setErrorMsg(`El nombre ingresado no coincide con "${project.name}".`);
      return;
    }

    setDeleting(true);
    setErrorMsg(null);

    try {
      await lifecycleService.deleteProject(project.id);
      if (onProjectDeleted) {
        await onProjectDeleted(project.id);
      }
      onClose();
    } catch (err) {
      console.error("Error al eliminar proyecto:", err);
      setErrorMsg(err.message || 'Ocurrió un error al eliminar el proyecto.');
    } finally {
      setDeleting(false);
    }
  };

  const isNameMatched = confirmName.trim().toLowerCase() === project.name.trim().toLowerCase();

  const modalContent = (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-[#1c1c19]/50 backdrop-blur-sm p-4 animate-fadeIn">
      <div
        className="bg-white border border-red-200 rounded-2xl w-full max-w-lg shadow-2xl relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex justify-between items-center border-b border-red-800/20 bg-red-600 text-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center">
              <ShieldAlert size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight leading-tight">
                Eliminar Proyecto
              </h2>
              <span className="text-xs text-red-100">
                Paso {step} de 2 · Confirmación de seguridad
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="hover:bg-white/15 p-2 rounded-lg transition-colors text-white/80 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Step Indicators */}
        <div className="grid grid-cols-2 border-b border-[#1c1c19]/12 text-center text-xs font-semibold">
          <div className={`py-2.5 border-r border-[#1c1c19]/12 ${step === 1 ? 'bg-red-50 text-red-700' : 'bg-[#f6f3ee] text-[#72777f]'}`}>
            1. Verificación de Clave
          </div>
          <div className={`py-2.5 ${step === 2 ? 'bg-red-50 text-red-700' : 'bg-[#f6f3ee] text-[#72777f]'}`}>
            2. Confirmación Definitiva
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 bg-[#fcf9f4]">
          {errorMsg && (
            <div className="mb-5 bg-red-50 border border-red-200 rounded-lg text-red-700 px-4 py-3 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {/* STEP 1: PASSWORD CONFIRMATION */}
          {step === 1 && (
            <form onSubmit={handleVerifyPassword} className="space-y-5">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 items-start">
                <AlertTriangle size={20} className="text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 leading-relaxed">
                  <p className="font-bold mb-1">Acción de Administrador Requerida</p>
                  <p>
                    Vas a eliminar el proyecto <strong className="underline">{project.name}</strong>. Para continuar, confirma tu identidad de administrador ingresando tu contraseña.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#1c1c19] flex items-center gap-1.5">
                  <Lock size={14} className="text-red-600" />
                  Contraseña de Administrador <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#1c1c19]/12">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 bg-white text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg text-xs font-semibold hover:bg-[#f6f3ee] transition-all"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={verifyingPassword || !password}
                  className="px-5 py-2.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {verifyingPassword ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Verificando...</span>
                    </>
                  ) : (
                    <>
                      <span>Verificar Clave</span>
                      <ArrowRight size={15} />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: DOUBLE CONFIRMATION WITH PROJECT NAME */}
          {step === 2 && (
            <form onSubmit={handleFinalDelete} className="space-y-5">
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex gap-3 items-start text-red-900">
                <ShieldAlert size={22} className="text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <p className="font-bold text-sm mb-1">Advertencia irreversible</p>
                  <p>
                    Esta acción eliminará el proyecto <strong className="underline">{project.name}</strong> y toda su información, tableros, subproyectos y materiales asociados.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#1c1c19]">
                  Escribe exactamente el nombre del proyecto para confirmar:
                </label>
                <div className="p-2.5 bg-white border border-red-200 rounded-lg font-mono font-semibold text-center text-xs text-red-600 selection:bg-red-100">
                  {project.name}
                </div>
                <input
                  type="text"
                  required
                  autoFocus
                  value={confirmName}
                  onChange={(e) => setConfirmName(e.target.value)}
                  placeholder="Escribe el nombre del proyecto aquí..."
                  className="w-full bg-white border border-[#1c1c19]/15 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#1c1c19] focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#1c1c19]/12">
                <button
                  type="button"
                  onClick={() => { setStep(1); setErrorMsg(null); }}
                  className="text-xs font-medium text-[#72777f] hover:text-[#1c1c19] underline"
                >
                  ← Volver al Paso 1
                </button>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 bg-white text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg text-xs font-semibold hover:bg-[#f6f3ee] transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={deleting || !isNameMatched}
                    className="px-5 py-2.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 shadow-sm transition-all flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {deleting ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>Eliminando...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 size={15} />
                        <span>Eliminar Definitivamente</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
