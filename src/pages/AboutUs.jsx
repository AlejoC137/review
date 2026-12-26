import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Award, Target, User, Briefcase,
  GraduationCap, Mail, Phone, MapPin,
  ExternalLink, Layers, ChevronRight
} from 'lucide-react';

export default function AboutUs() {
  const { t } = useTranslation();

  return (
    <>
      <div className="container mx-auto max-w-6xl relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-500 py-8 px-4 md:px-8">

        {/* Header Section: Software Info */}
        <section className="mb-8">
          <div className="w-full bg-white border border-[#1c1c19]/12 rounded-2xl shadow-sm p-6 md:p-10">
            <div className="flex flex-col md:flex-row md:items-center gap-5 mb-8">
              <div className="w-14 h-14 rounded-xl bg-[#0f4369] text-white flex items-center justify-center shadow-sm shrink-0">
                <Target size={28} strokeWidth={1.75} />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-[#1c1c19] leading-tight">
                  {t('about.software_title').split(' ')[0]}{' '}
                  <span className="text-[#0f4369]">{t('about.software_title').split(' ').slice(1).join(' ')}</span>
                </h1>
                <p className="text-xs font-medium tracking-wider text-[#72777f] mt-1.5 uppercase">
                  {t('about.software_subtitle')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <p className="text-base md:text-lg leading-relaxed text-[#1c1c19]/85">
                  {t('about.software_desc')}
                </p>
              </div>
              <div className="space-y-5 pt-4 border-t border-[#1c1c19]/10 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#0f4369] mb-1.5">{t('about.purpose_title')}</h3>
                  <p className="text-xs text-[#72777f] leading-relaxed italic">
                    "{t('about.purpose_desc')}"
                  </p>
                </div>
                <div>
                  <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#0f4369] mb-1.5">{t('about.architecture_title')}</h3>
                  <p className="text-xs text-[#72777f] leading-relaxed">
                    {t('about.architecture_desc')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Profile Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10">

          {/* Main Bio Section */}
          <div className="lg:col-span-8 space-y-6">

            {/* Profile Card */}
            <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-sm p-6 md:p-10 relative overflow-hidden">
              <div className="relative z-10">
                <div className="flex items-center gap-2.5 mb-5">
                  <span className="w-6 h-0.5 bg-[#0f4369] rounded-full" />
                  <span className="text-[11px] font-semibold tracking-wider uppercase text-[#0f4369]">
                    {t('about.headers.founder_profile')}
                  </span>
                </div>

                <h2 className="text-2xl md:text-3xl font-semibold text-[#1c1c19] mb-2 tracking-tight">
                  {t('about.profile.name')}
                </h2>
                <h3 className="text-xs font-medium text-[#0f4369] uppercase tracking-wider mb-6 flex items-center gap-2">
                  <Briefcase size={14} />
                  {t('about.profile.role')}
                </h3>

                <p className="text-sm md:text-base text-[#1c1c19]/80 leading-relaxed">
                  {t('about.profile.summary')}
                </p>
              </div>
            </div>

            {/* Professional Experience */}
            <div className="bg-[#1c1c19] text-white p-6 md:p-9 rounded-2xl shadow-md border border-[#1c1c19]">
              <div className="flex items-center gap-3 mb-8 pb-4 border-b border-white/10">
                <Briefcase className="text-[#64b5f6]" size={20} />
                <h2 className="text-lg font-semibold tracking-wide">{t('about.experience.title')}</h2>
              </div>

              <div className="space-y-9">
                {/* TvS */}
                <div className="relative pl-6 border-l border-white/20 hover:border-[#64b5f6] transition-colors">
                  <div className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#64b5f6]" />
                  <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-2 mb-3">
                    <div>
                      <h4 className="text-base font-semibold text-white">{t('about.experience.tvs.company')}</h4>
                      <p className="text-[#64b5f6] text-xs mt-0.5 font-medium">{t('about.experience.tvs.role')}</p>
                    </div>
                    <span className="text-[11px] font-mono bg-white/10 px-3 py-1 rounded-full text-white/75 whitespace-nowrap">
                      {t('about.experience.tvs.period')}
                    </span>
                  </div>
                  <p className="text-xs md:text-sm text-white/75 leading-relaxed mb-3">
                    {t('about.experience.tvs.desc')}
                  </p>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-1.5">
                    {t('about.experience.tvs.responsibilities')?.split(', ').map((item, i) => (
                      <li key={i} className="text-xs text-white/60 flex items-start gap-1.5">
                        <ChevronRight size={13} className="shrink-0 mt-0.5 text-[#64b5f6]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Plan B */}
                <div className="relative pl-6 border-l border-white/20 hover:border-[#64b5f6] transition-colors">
                  <div className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-white/50" />
                  <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-2 mb-2.5">
                    <div>
                      <h4 className="text-base font-semibold text-white">{t('about.experience.planb.company')}</h4>
                      <p className="text-[#64b5f6] text-xs mt-0.5 font-medium">{t('about.experience.planb.role')}</p>
                    </div>
                    <span className="text-[11px] font-mono bg-white/10 px-3 py-1 rounded-full text-white/75 whitespace-nowrap">
                      {t('about.experience.planb.period')}
                    </span>
                  </div>
                  <p className="text-xs md:text-sm text-white/75 leading-relaxed">
                    {t('about.experience.planb.desc')}
                  </p>
                </div>

                {/* JG ARQ */}
                <div className="relative pl-6 border-l border-white/20 hover:border-[#64b5f6] transition-colors">
                  <div className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full bg-white/50" />
                  <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-2 mb-2.5">
                    <div>
                      <h4 className="text-base font-semibold text-white">{t('about.experience.jgarq.company')}</h4>
                      <p className="text-[#64b5f6] text-xs mt-0.5 font-medium">{t('about.experience.jgarq.role')}</p>
                    </div>
                    <span className="text-[11px] font-mono bg-white/10 px-3 py-1 rounded-full text-white/75 whitespace-nowrap">
                      {t('about.experience.jgarq.period')}
                    </span>
                  </div>
                  <p className="text-xs md:text-sm text-white/75 leading-relaxed">
                    {t('about.experience.jgarq.desc')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar Info */}
          <div className="lg:col-span-4 space-y-6">

            {/* Projects Highlights */}
            <div className="bg-[#f6f3ee] border border-[#1c1c19]/12 rounded-2xl shadow-sm p-6">
              <div className="flex items-center gap-2.5 mb-5">
                <Layers size={18} className="text-[#0f4369]" />
                <h2 className="font-semibold text-sm text-[#1c1c19]">{t('about.headers.key_projects')}</h2>
              </div>

              <div className="space-y-4">
                {(() => {
                  const projectsObj = t('about.projects', { returnObjects: true });
                  const projectKeys = (projectsObj && typeof projectsObj === 'object') ? Object.keys(projectsObj) : [];
                  return projectKeys.map((key) => (
                    <div key={key} className="bg-white border border-[#1c1c19]/10 rounded-xl p-4 shadow-sm">
                      <div className="flex justify-between items-start gap-2 mb-1.5">
                        <h4 className="font-semibold text-xs text-[#1c1c19]">
                          {t(`about.projects.${key}.name`)}
                        </h4>
                        {t(`about.projects.${key}.finished`) && (
                          <span className="text-[11px] font-medium bg-[#0f4369]/10 text-[#0f4369] px-2 py-0.5 rounded-full shrink-0">
                            {t(`about.projects.${key}.finished`).split(' ')[0]}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#72777f] leading-relaxed mb-2.5">
                        {t(`about.projects.${key}.desc`)}
                      </p>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#1c1c19]/80 font-medium">
                        <User size={12} className="text-[#0f4369]" />
                        <span>{t(`about.projects.${key}.role`) || 'Project Architect'}</span>
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </div>

            {/* Education & Skills */}
            <div className="bg-white border border-[#1c1c19]/12 rounded-2xl shadow-sm p-6 space-y-6">
              <div>
                <div className="flex items-center gap-2.5 mb-4">
                  <GraduationCap size={18} className="text-[#0f4369]" />
                  <h2 className="font-semibold text-sm text-[#1c1c19]">{t('about.education.title')}</h2>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-[#1c1c19]">{t('about.education.degree')}</p>
                    <p className="text-xs text-[#72777f]">{t('about.education.university')}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-[#1c1c19]/85">{t('about.education.specialization')}</p>
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-[#1c1c19]/10">
                <div className="flex items-center gap-2.5 mb-4">
                  <Award size={18} className="text-[#0f4369]" />
                  <h2 className="font-semibold text-sm text-[#1c1c19]">{t('about.skills.title')}</h2>
                </div>
                <div className="space-y-4">
                  <div>
                    <h4 className="text-[11px] font-semibold text-[#0f4369] uppercase tracking-wide mb-2">{t('about.headers.tech_stack')}</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {t('about.skills.technical').split(', ').map((skill, i) => (
                        <span key={i} className="text-[11px] font-medium bg-[#fcf9f4] border border-[#1c1c19]/12 text-[#1c1c19] px-2.5 py-1 rounded-full">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="text-[11px] font-semibold text-[#0f4369] uppercase tracking-wide mb-1">Languages</h4>
                    <p className="text-xs text-[#72777f]">{t('about.skills.languages')}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Card */}
            <div className="bg-[#0f4369] text-white rounded-2xl shadow-md p-6">
              <h2 className="font-semibold text-sm mb-5">{t('about.contact.title')}</h2>
              <div className="space-y-3.5 text-xs">
                <div className="flex items-center gap-3">
                  <MapPin size={15} className="text-[#64b5f6] shrink-0" />
                  <span>{t('about.contact.location')}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail size={15} className="text-[#64b5f6] shrink-0" />
                  <a href="mailto:diegoa.patinoa@gmail.com" className="hover:text-[#64b5f6] transition-colors underline decoration-white/30">
                    diegoa.patinoa@gmail.com
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Phone size={15} className="text-[#64b5f6] shrink-0" />
                  <span>(+57) 3246341679</span>
                </div>
                <div className="pt-4 mt-4 border-t border-white/15">
                  <a
                    href="https://dapatinoa.wixsite.com/apportafolio"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between w-full bg-white text-[#0f4369] font-medium text-xs px-4 py-2.5 rounded-lg hover:bg-[#fcf9f4] transition-colors shadow-sm"
                  >
                    {t('about.headers.visit_portfolio')}
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="py-8 border-t border-[#1c1c19]/12 flex flex-col md:flex-row justify-between items-center gap-4 mb-6 text-[11px] text-[#72777f]">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              REF: <span className="text-[#1c1c19] font-medium font-mono">AR-PAT-PROFILE-2025</span>
            </div>
            <div>
              Estado: <span className="text-emerald-700 font-medium">Autenticado</span>
            </div>
          </div>
          <div className="text-center md:text-right leading-relaxed">
            © 2024-2025 ARCA Construcción Digital • Alejandro Patiño
          </div>
        </div>
      </div>

      {/* Custom Styles for scrollbar */}
      <style dangerouslySetInnerHTML={{
        __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #fcf9f4;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(28, 28, 25, 0.25);
          border-radius: 9999px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #0f4369;
        }
      `}} />
    </>
  );
}
