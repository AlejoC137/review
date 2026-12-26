import React, { useState } from 'react';
import { X, UploadCloud, Loader2, CheckCircle } from 'lucide-react';
import { supabase } from '../../services/supabaseClient';

export default function EvidenceUploader({ currentUrl, onUpload, pathPrefix = 'tasks', label = 'Evidencia', bucketName = 'evidence' }) {
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e) => {
    try {
      const file = e.target.files?.[0];
      if (!file) return;

      setUploading(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${pathPrefix}_${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${pathPrefix}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from(bucketName)
        .getPublicUrl(filePath);

      onUpload(publicUrl);
    } catch (error) {
      console.error('Error uploading:', error);
      alert('Error al subir imagen: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-medium text-[#72777f] block">{label}</label>
      <div className="relative h-28 group">
        {currentUrl ? (
          <div className="h-full w-full rounded-xl border border-[#1c1c19]/15 overflow-hidden relative shadow-sm">
            <img
              src={(typeof currentUrl === 'string' && currentUrl.startsWith('blob:')) ? '' : currentUrl}
              alt="Evidencia"
              className="w-full h-full object-cover"
            />
            <button
              onClick={() => onUpload('')}
              className="absolute top-1.5 right-1.5 p-1 rounded-md bg-red-600 hover:bg-red-700 text-white transition-colors shadow-sm"
              title="Eliminar imagen"
            >
              <X size={12} />
            </button>
            <div className="absolute bottom-0 left-0 right-0 bg-[#1c1c19]/75 px-2.5 py-1 flex items-center gap-1.5">
              <CheckCircle size={11} className="text-emerald-400" />
              <span className="text-[11px] font-medium text-white">Archivo verificado</span>
            </div>
          </div>
        ) : (
          <label className={`h-full w-full rounded-xl border border-dashed border-[#1c1c19]/25 bg-[#fcf9f4] flex flex-col items-center justify-center cursor-pointer transition-all hover:border-[#0f4369]/50 hover:bg-white ${uploading ? 'pointer-events-none' : ''}`}>
            {uploading ? (
              <>
                <Loader2 size={22} className="animate-spin text-[#0f4369] mb-1.5" />
                <span className="text-[11px] font-medium text-[#0f4369]">Subiendo...</span>
              </>
            ) : (
              <>
                <UploadCloud size={22} className="text-[#72777f] mb-1 group-hover:text-[#0f4369] transition-colors" />
                <span className="text-xs font-medium text-[#1c1c19]">Subir imagen</span>
                <span className="text-[11px] text-[#72777f] mt-0.5">Máx. 100 KB</span>
              </>
            )}
            <input type="file" className="hidden" accept="image/*" onChange={handleUpload} />
          </label>
        )}
      </div>
    </div>
  );
}
