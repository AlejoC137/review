import React, { useState } from 'react';
import LoginForm from '../components/auth/LoginForm';
import { useNavigate } from 'react-router-dom';

const CarouselContent = ({ slide }) => {
  const slides = [
    {
      title: "Bienvenido a Arca Review",
      content: (
        <div className="text-[#72777f] font-sans mb-6 leading-relaxed space-y-3 text-sm min-h-[132px]">
          <p>
            <strong className="text-[#1c1c19]">Arca Review</strong> es la herramienta definitiva para la gestión e implementación de protocolos BIM (Building Information Modeling).
          </p>
          <p>
            Nuestra plataforma está diseñada para acompañarte en todo el ciclo de vida de tus proyectos: desde la planificación y diseño (Pre-BEP), hasta la gestión de recursos, seguimiento de entregables y revisión esquemática.
          </p>
        </div>
      )
    },
    {
      title: "Colaboración Eficiente",
      content: (
        <div className="text-[#72777f] font-sans mb-6 leading-relaxed space-y-3 text-sm min-h-[132px]">
          <div className="bg-[#f6f3ee] rounded-xl w-full h-24 mb-3 border border-[#1c1c19]/12 flex items-center justify-center overflow-hidden relative group">
            <span className="text-[#72777f] text-xs font-medium">Vista de colaboración</span>
            <div className="absolute inset-0 bg-[#0f4369]/5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <p>
            Conecta a tu equipo, centraliza la documentación y estandariza los flujos de trabajo de manera ágil y visual.
          </p>
        </div>
      )
    },
    {
      title: "Control Total",
      content: (
        <div className="text-[#72777f] font-sans mb-6 leading-relaxed space-y-3 text-sm min-h-[132px]">
          <div className="bg-[#f6f3ee] rounded-xl w-full h-24 mb-3 border border-[#1c1c19]/12 flex items-center justify-center overflow-hidden relative group">
            <span className="text-[#72777f] text-xs font-medium">Control en tiempo real</span>
            <div className="absolute inset-0 bg-[#0f4369]/5 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <p>
            Mantén el control total sobre los cambios de esquemas, los módulos de desarrollo y las métricas clave del proyecto BIM en tiempo real.
          </p>
        </div>
      )
    }
  ];

  const current = slides[slide] || slides[0];

  return (
    <div className="animate-in fade-in slide-in-from-right-4 duration-300">
      <h2 className="text-xl md:text-2xl font-semibold text-[#1c1c19] mb-3 tracking-tight">{current.title}</h2>
      {current.content}
    </div>
  );
};

export default function Login() {
  const [showWelcome, setShowWelcome] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden font-sans bg-[#fcf9f4]">
      <div className="absolute top-8 left-8 bottom-8 right-8 border border-[#1c1c19]/8 rounded-2xl pointer-events-none md:block hidden" />

      <div className="relative z-10 w-full px-4 flex justify-center">
        {showWelcome ? (
          <div className="w-full max-w-md bg-white border border-[#1c1c19]/12 rounded-2xl relative shadow-xl p-8">
            <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#0f4369]/10 text-[#0f4369] text-[11px] font-medium mb-4">
              Nuevo
            </div>

            <CarouselContent slide={currentSlide} />

            {/* Carousel Dots */}
            <div className="flex justify-center gap-2 mb-6">
              {[0, 1, 2].map((idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentSlide(idx)}
                  className={`h-2 rounded-full transition-all ${currentSlide === idx ? 'w-6 bg-[#0f4369]' : 'w-2 bg-[#1c1c19]/15 hover:bg-[#1c1c19]/30'}`}
                  aria-label={`Ir a diapositiva ${idx + 1}`}
                />
              ))}
            </div>

            <div className="flex flex-col gap-2.5">
              <div className="flex gap-2.5">
                <button
                  onClick={() => setCurrentSlide(prev => Math.max(0, prev - 1))}
                  disabled={currentSlide === 0}
                  className="flex-1 bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg hover:bg-[#ebe7df] py-2 text-xs font-medium transition-colors disabled:opacity-35"
                >
                  Anterior
                </button>
                <button
                  onClick={() => setCurrentSlide(prev => Math.min(2, prev + 1))}
                  disabled={currentSlide === 2}
                  className="flex-1 bg-[#f6f3ee] text-[#1c1c19] border border-[#1c1c19]/12 rounded-lg hover:bg-[#ebe7df] py-2 text-xs font-medium transition-colors disabled:opacity-35"
                >
                  Siguiente
                </button>
              </div>

              <button
                onClick={() => navigate('/admin/user-create')}
                className="w-full bg-white text-[#1c1c19] border border-[#1c1c19]/15 rounded-lg hover:bg-[#f6f3ee] py-2.5 text-xs font-medium transition-colors flex items-center justify-center mt-1"
              >
                Nuevo Usuario
              </button>
              <button
                onClick={() => setShowWelcome(false)}
                className="w-full bg-[#0f4369] hover:bg-[#0a314e] text-white rounded-lg py-2.5 text-xs font-medium transition-colors flex items-center justify-center shadow-sm"
              >
                Acceder
              </button>
            </div>
          </div>
        ) : (
          <LoginForm />
        )}
      </div>

      <div className="absolute bottom-10 right-10 text-[11px] text-[#72777f] hidden md:block text-right">
        <span className="block mb-0.5 text-[#1c1c19] font-medium">v1.0</span>
        BIM Implementation Protocol
      </div>
    </div>
  );
}
