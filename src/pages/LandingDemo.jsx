import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Layers,
  Box,
  Workflow,
  ArrowRight,
  PlayCircle,
  Database
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LandingDemo = () => {
  const navigate = useNavigate();
  const { signIn, user } = useAuth();
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  React.useEffect(() => {
    if (user) {
      navigate('/roadmap');
    }
  }, [user, navigate]);

  const handleDemoLogin = async () => {
    setIsDemoLoading(true);
    const { error } = await signIn('demo@arca.com', 'demo123');

    if (error) {
      console.warn("Usuario demo no encontrado", error);
      alert("El Modo Demo no está disponible en este momento porque el usuario de prueba no ha sido creado en la base de datos por el administrador.");
    } else {
      navigate('/roadmap');
    }
    setIsDemoLoading(false);
  };

  return (
    <div className="min-h-screen bg-[#fcf9f4] font-sans overflow-hidden text-[#1c1c19]">
      {/* Navbar Minimalista */}
      <nav className="w-full px-6 py-4 flex justify-between items-center border-b border-[#1c1c19]/10 bg-white/85 backdrop-blur-md fixed top-0 z-50">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0f4369] flex items-center justify-center shadow-sm">
            <Box className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold tracking-wide text-sm text-[#1c1c19]">Arca Review</span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/login')}
            className="text-xs font-medium text-[#72777f] hover:text-[#1c1c19] px-3 py-2 rounded-lg hover:bg-[#f6f3ee] transition-colors"
          >
            Acceder
          </button>
          <button
            onClick={handleDemoLogin}
            disabled={isDemoLoading}
            className="bg-[#0f4369] hover:bg-[#0a314e] text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            {isDemoLoading ? 'Cargando...' : 'Probar Demo'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="pt-32 pb-20 px-6 max-w-7xl mx-auto relative">
        <div className="absolute top-20 right-0 w-[600px] h-[600px] bg-gradient-to-br from-[#0f4369]/8 to-transparent rounded-full blur-3xl -z-10" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-gradient-to-tr from-[#1c1c19]/5 to-transparent rounded-full blur-3xl -z-10" />

        <div className="grid lg:grid-cols-2 gap-14 items-center">
          <div className="space-y-7 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#0f4369]/10 border border-[#0f4369]/15 rounded-full">
              <span className="w-2 h-2 rounded-full bg-[#0f4369] animate-pulse" />
              <span className="text-[11px] font-medium uppercase tracking-wide text-[#0f4369]">
                Plataforma BIM v1.0
              </span>
            </div>

            <h1 className="text-4xl md:text-6xl font-semibold leading-[1.1] tracking-tight text-[#1c1c19]">
              Gestión Integral <br />
              <span className="text-[#0f4369]">Protocolos BIM</span>
            </h1>

            <p className="text-base md:text-lg text-[#72777f] max-w-lg leading-relaxed">
              Simplifica la colaboración, estandariza entregables y mantén el control total del ciclo de vida de tus proyectos de construcción con nuestra plataforma especializada.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={handleDemoLogin}
                disabled={isDemoLoading}
                className="bg-[#0f4369] hover:bg-[#0a314e] text-white rounded-xl px-7 py-3.5 text-sm font-medium transition-all flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg disabled:opacity-60"
              >
                {isDemoLoading ? (
                  <div className="w-4 h-4 border border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <PlayCircle className="w-4 h-4" />
                    Demo Interactiva
                  </>
                )}
              </button>
              <button
                onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}
                className="bg-white text-[#1c1c19] border border-[#1c1c19]/15 rounded-xl px-7 py-3.5 text-sm font-medium hover:bg-[#f6f3ee] transition-colors flex items-center justify-center shadow-sm"
              >
                Ver Características
              </button>
            </div>
          </div>

          <div className="relative z-10 group">
            {/* Mockup de la UI */}
            <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-xl overflow-hidden transition-transform duration-500 transform group-hover:-translate-y-1">
              <div className="bg-[#f6f3ee] border-b border-[#1c1c19]/10 px-4 py-2.5 flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#1c1c19]/15" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#1c1c19]/15" />
                  <div className="w-2.5 h-2.5 rounded-full bg-[#1c1c19]/15" />
                </div>
                <div className="ml-3 bg-white border border-[#1c1c19]/10 rounded-md px-3 py-0.5 text-[11px] font-mono text-[#72777f] flex-1 text-center">
                  arca-review.app/dashboard
                </div>
              </div>
              <div className="p-6 grid grid-cols-3 gap-4 bg-[#fcf9f4]">
                <div className="col-span-1 space-y-2.5">
                  <div className="h-8 bg-white border border-[#1c1c19]/10 rounded-lg shadow-sm" />
                  <div className="h-7 bg-[#f6f3ee] rounded-lg w-4/5" />
                  <div className="h-7 bg-[#f6f3ee] rounded-lg w-full" />
                  <div className="h-32 bg-white border border-[#1c1c19]/10 rounded-xl mt-6 shadow-sm" />
                </div>
                <div className="col-span-2 space-y-3.5">
                  <div className="h-12 bg-[#0f4369]/10 border border-[#0f4369]/15 rounded-xl flex items-center px-4">
                    <div className="h-3.5 w-1/3 bg-[#0f4369]/40 rounded-full" />
                  </div>
                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="h-24 bg-white border border-[#1c1c19]/10 rounded-xl shadow-sm p-3.5 space-y-2">
                      <div className="h-2.5 w-1/2 bg-[#1c1c19]/15 rounded-full" />
                      <div className="h-7 w-3/4 bg-[#0f4369]/15 rounded-lg" />
                    </div>
                    <div className="h-24 bg-white border border-[#1c1c19]/10 rounded-xl shadow-sm p-3.5 space-y-2">
                      <div className="h-2.5 w-1/2 bg-[#1c1c19]/15 rounded-full" />
                      <div className="h-7 w-3/4 bg-[#1c1c19]/10 rounded-lg" />
                    </div>
                  </div>
                  <div className="h-36 bg-white border border-[#1c1c19]/10 rounded-xl shadow-sm p-4 space-y-3">
                    <div className="flex gap-2.5 items-center">
                      <div className="h-6 w-6 rounded-full bg-[#0f4369]/20" />
                      <div className="h-5 w-full bg-[#f6f3ee] rounded-md" />
                    </div>
                    <div className="flex gap-2.5 items-center">
                      <div className="h-6 w-6 rounded-full bg-[#0f4369]/20" />
                      <div className="h-5 w-4/5 bg-[#f6f3ee] rounded-md" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Features Section */}
      <section id="features" className="py-20 bg-white border-t border-[#1c1c19]/10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-semibold text-[#1c1c19] mb-3">Todo lo que necesitas para BIM</h2>
            <p className="text-[#72777f] text-sm md:text-base max-w-2xl mx-auto">
              Potencia tu flujo de trabajo, controla tus recursos y estandariza las revisiones con herramientas diseñadas para la construcción.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-7 border border-[#1c1c19]/12 rounded-2xl bg-[#fcf9f4] hover:bg-white hover:shadow-md transition-all group">
              <div className="w-11 h-11 rounded-xl bg-[#0f4369] text-white flex items-center justify-center mb-5 shadow-sm">
                <Workflow className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold mb-2 text-[#1c1c19]">Pre-BEP & Roadmap</h3>
              <p className="text-[#72777f] leading-relaxed text-sm">
                Define objetivos, requerimientos e hitos del proyecto. Establece un plan de ejecución BIM claro desde el día uno.
              </p>
            </div>

            <div className="p-7 border border-[#1c1c19]/12 rounded-2xl bg-[#fcf9f4] hover:bg-white hover:shadow-md transition-all group">
              <div className="w-11 h-11 rounded-xl bg-[#1c1c19] text-white flex items-center justify-center mb-5 shadow-sm">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold mb-2 text-[#1c1c19]">Esquemas & Revisiones</h3>
              <p className="text-[#72777f] leading-relaxed text-sm">
                Controla la madurez de tu modelo. Revisa esquemas, especialidades y niveles de desarrollo (LOD) con facilidad.
              </p>
            </div>

            <div className="p-7 border border-[#1c1c19]/12 rounded-2xl bg-[#fcf9f4] hover:bg-white hover:shadow-md transition-all group">
              <div className="w-11 h-11 rounded-xl bg-[#0f4369] text-white flex items-center justify-center mb-5 shadow-sm">
                <Database className="w-5 h-5" />
              </div>
              <h3 className="text-base font-semibold mb-2 text-[#1c1c19]">Librería de Recursos</h3>
              <p className="text-[#72777f] leading-relaxed text-sm">
                Gestiona familias, materiales y componentes. Mantén tu estándar ordenado y accesible para todo el equipo.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-[#0f4369] text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent" />
        <div className="max-w-4xl mx-auto px-6 text-center relative z-10">
          <h2 className="text-3xl md:text-4xl font-semibold mb-4">¿Listo para optimizar tus proyectos?</h2>
          <p className="text-white/75 mb-8 text-base">
            Experimenta el Modo Demo y descubre cómo Arca Review puede transformar tu gestión BIM.
          </p>
          <button
            onClick={handleDemoLogin}
            disabled={isDemoLoading}
            className="bg-white text-[#0f4369] rounded-xl px-8 py-3.5 text-sm font-medium hover:bg-[#fcf9f4] transition-all inline-flex items-center gap-2.5 shadow-lg disabled:opacity-70"
          >
            {isDemoLoading ? 'Accediendo...' : 'Ingresar al Modo Demo'}
            {!isDemoLoading && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      </section>

      {/* Footer Minimalista */}
      <footer className="bg-[#1c1c19] text-white/60 py-7 text-center text-xs">
        <p>© {new Date().getFullYear()} Arca Review • BIM Implementation Protocol</p>
      </footer>
    </div>
  );
};

export default LandingDemo;
