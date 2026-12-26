import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import SiteLogo from '../ui/SiteLogo';

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { error } = await signIn(email, password);
      if (error) throw error;
      navigate('/roadmap');
    } catch (err) {
      setError(err.message || "Authentication failed. Verify credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-[#1c1c19]/12 rounded-2xl shadow-xl overflow-hidden">
      <div className="p-7 border-b border-[#1c1c19]/10 bg-[#f6f3ee] flex items-center gap-5">
        <div className="bg-white rounded-xl p-2 border border-[#1c1c19]/10 shadow-sm shrink-0">
          <SiteLogo className="w-12 h-12" color="#0f4369" />
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-[#1c1c19] tracking-tight leading-tight">REVIEW</h2>
          <p className="text-xs text-[#72777f] mt-0.5">La herramienta de implementación BIM</p>
        </div>
      </div>

      <div className="p-7 bg-white">
        {error && (
          <div className="mb-5 p-3.5 border border-red-200 bg-red-50 rounded-lg">
            <p className="text-xs text-red-700 font-medium">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs text-[#1c1c19] font-medium block">
              Correo electrónico
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 px-3.5 py-2.5 text-sm focus:outline-none transition-all text-[#1c1c19]"
              placeholder="usuario@empresa.com"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[#1c1c19] font-medium flex items-center justify-between">
              <span>Contraseña</span>
              <span className="text-[11px] text-[#72777f]">Mín. 8 caracteres</span>
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 px-3.5 py-2.5 text-sm focus:outline-none transition-all text-[#1c1c19] tracking-widest"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0f4369] hover:bg-[#0a314e] text-white rounded-lg py-3 text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center mt-2 shadow-sm"
          >
            {loading ? <Loader2 className="animate-spin" size={18} /> : 'Iniciar sesión'}
          </button>
        </form>
      </div>
    </div>
  );
}
