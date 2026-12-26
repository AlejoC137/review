import React, { useState } from 'react';
import { supabase } from '../services/supabaseClient';

const UserCreationForm = () => {
  const [formData, setFormData] = useState({
    userName: '',
    mail: '',
    password: '',
    finished: true,
    admin: false
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [createdProfile, setCreatedProfile] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });
    setCreatedProfile(null);

    try {
      const payload = {
        userName: formData.userName,
        mail: formData.mail,
        password: formData.password,
        finished: formData.finished,
        admin: formData.admin
      };

      const { data, error } = await supabase
        .from('user_profiles')
        .insert([payload])
        .select();

      if (error) throw error;

      setMessage({ type: 'success', text: 'Perfil de usuario creado exitosamente.' });
      if (data && data.length > 0) {
        setCreatedProfile(data[0]);
      }

      setFormData({ userName: '', mail: '', password: '', finished: true, admin: false });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: err.message || 'Error al crear el perfil de usuario.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcf9f4] flex items-center justify-center p-6">
      <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-xl p-8 max-w-md w-full">
        <h2 className="text-xl font-semibold text-[#1c1c19] mb-6 pb-3 border-b border-[#1c1c19]/10">
          Crear Perfil de Usuario
        </h2>

        {message.text && (
          <div className={`mb-5 p-3.5 rounded-lg border text-xs font-medium ${message.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
            {message.text}
          </div>
        )}

        {createdProfile && (
          <div className="mb-5 p-4 bg-[#0f4369]/5 border border-[#0f4369]/20 rounded-xl text-[#0f4369] text-xs break-all">
            <p className="font-semibold mb-1.5">Perfil creado con ID:</p>
            <p className="select-all bg-white p-2 rounded-lg border border-[#0f4369]/15 font-mono">{createdProfile.id}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#72777f] mb-1">Nombre de usuario</label>
            <input
              type="text"
              name="userName"
              value={formData.userName}
              onChange={handleChange}
              placeholder="Ej: Juan Pérez"
              required
              className="w-full px-3.5 py-2.5 bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 focus:outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#72777f] mb-1">Correo electrónico</label>
            <input
              type="email"
              name="mail"
              value={formData.mail}
              onChange={handleChange}
              placeholder="usuario@ejemplo.com"
              required
              className="w-full px-3.5 py-2.5 bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 focus:outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#72777f] mb-1">Contraseña</label>
            <input
              type="text"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Mínimo 6 caracteres"
              required
              minLength={6}
              className="w-full px-3.5 py-2.5 bg-[#fcf9f4] border border-[#1c1c19]/15 rounded-lg focus:bg-white focus:border-[#0f4369] focus:ring-2 focus:ring-[#0f4369]/15 focus:outline-none text-sm"
            />
          </div>

          <label htmlFor="finished-checkbox" className="flex items-center gap-3 bg-[#f6f3ee] p-3 rounded-lg border border-[#1c1c19]/10 cursor-pointer">
            <input
              type="checkbox"
              name="finished"
              checked={formData.finished}
              onChange={handleChange}
              id="finished-checkbox"
              className="h-4 w-4 accent-[#0f4369] rounded cursor-pointer"
            />
            <span className="text-xs font-medium text-[#1c1c19]">Estado activo</span>
          </label>

          <label htmlFor="admin-checkbox" className="flex items-center gap-3 bg-[#f6f3ee] p-3 rounded-lg border border-[#1c1c19]/10 cursor-pointer">
            <input
              type="checkbox"
              name="admin"
              checked={formData.admin}
              onChange={handleChange}
              id="admin-checkbox"
              className="h-4 w-4 accent-[#0f4369] rounded cursor-pointer"
            />
            <span className="text-xs font-medium text-[#1c1c19]">Es administrador</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-[#0f4369] hover:bg-[#0a314e] text-white font-medium text-sm py-3 px-4 rounded-lg shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creando perfil...' : 'Crear perfil'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default UserCreationForm;
