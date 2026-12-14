import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { HuilaMap } from '../components/HuilaMap';
import { AccreditationIndicator, OperatingStatusText } from '../components/StatusText';
import { Course, Institution, ScientificArea, VacancyAnnouncement } from '../types';
import { formatKz, formatWhatsappHref, safeExternalUrl } from '../utils/search';

interface InstitutionsPageProps {
  institutions: Institution[];
  courses: Course[];
  scientificAreas: ScientificArea[];
  onSelectInstitution: (id: string) => void;
}

export function InstitutionsPage({
  institutions,
  courses,
  scientificAreas,
  onSelectInstitution,
}: InstitutionsPageProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | 'Pública' | 'Privada'>('all');
  const [municipalityFilter, setMunicipalityFilter] = useState<string>('all');
  const [areaFilter, setAreaFilter] = useState<string>('all');

  const municipalities = useMemo(
    () => Array.from(new Set(institutions.map((i) => i.municipality))).sort(),
    [institutions]
  );

  const filteredInstitutions = useMemo(() => {
    return institutions.filter((inst) => {
      if (typeFilter !== 'all' && inst.type !== typeFilter) return false;
      if (municipalityFilter !== 'all' && inst.municipality !== municipalityFilter) return false;
      if (areaFilter !== 'all') {
        const offersArea = courses.some(
          (c) => c.institutionId === inst.id && c.scientificAreaId === areaFilter
        );
        if (!offersArea) return false;
      }
      return true;
    });
  }, [institutions, courses, typeFilter, municipalityFilter, areaFilter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
          Catálogo Institucional
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A] mt-1">
          Instituições de Ensino Superior na Huíla
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-3xl">
          Consulta universidades e institutos superiores públicos e privados registados na província, com localização, contactos oficiais e oferta formativa.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(['all', 'Pública', 'Privada'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                typeFilter === t
                  ? 'bg-white text-[#0B1F3A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t === 'all' ? 'Todas' : `${t}s`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={municipalityFilter}
            onChange={(e) => setMunicipalityFilter(e.target.value)}
            aria-label="Filtrar por município"
            className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">Todos os municípios</option>
            {municipalities.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            aria-label="Filtrar por área de formação"
            className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">Todas as áreas de formação</option>
            {scientificAreas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results count */}
      <p className="text-xs font-medium text-slate-500">
        A mostrar <span className="font-mono tabular-nums text-slate-900">{filteredInstitutions.length}</span> instituição(ões).
      </p>

      {filteredInstitutions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-base font-semibold text-slate-900">
            Nenhuma instituição encontrada com estes filtros
          </p>
          <button
            type="button"
            onClick={() => {
              setTypeFilter('all');
              setMunicipalityFilter('all');
              setAreaFilter('all');
            }}
            className="mt-2 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {filteredInstitutions.map((inst) => {
            const instCourses = courses.filter((c) => c.institutionId === inst.id);
            const siteUrl = safeExternalUrl(inst.website);
            return (
              <article
                key={inst.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="grid sm:grid-cols-12">
                    <div className="sm:col-span-4 h-44 sm:h-auto bg-slate-100 relative">
                      <img
                        src={inst.imageUrl}
                        alt={inst.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="sm:col-span-8 p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span>
                          {inst.type} · {inst.municipality}
                        </span>
                        {inst.isDemoData && (
                          <span className="text-amber-800 font-medium">DADOS DE DEMONSTRAÇÃO</span>
                        )}
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => onSelectInstitution(inst.id)}
                          className="text-left group cursor-pointer"
                        >
                          <h2 className="text-lg font-bold text-[#0B1F3A] group-hover:text-[#1D4ED8] transition-colors">
                            {inst.name}
                          </h2>
                        </button>
                        <p className="text-xs font-mono text-slate-500 mt-0.5">{inst.acronym}</p>
                      </div>

                      <div className="space-y-1.5 text-xs text-slate-600">
                        <p className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span>{inst.address}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{inst.phone}</span>
                        </p>
                        {siteUrl && (
                          <p className="flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <a
                              href={siteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#1D4ED8] hover:underline truncate"
                            >
                              {inst.website}
                            </a>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs">
                    <OperatingStatusText status={inst.operatingStatus} />
                    <span className="text-slate-300">|</span>
                    <span className="font-medium text-slate-700 tabular-nums">
                      {instCourses.length} curso(s) cadastrado(s)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectInstitution(inst.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1F3A] hover:text-[#1D4ED8] cursor-pointer"
                  >
                    <span>Abrir perfil</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface InstitutionDetailViewProps {
  institution: Institution;
  allInstitutions: Institution[];
  courses: Course[];
  scientificAreas: ScientificArea[];
  vacancies: VacancyAnnouncement[];
  onBack: () => void;
  onSelectCourse: (courseId: string) => void;
  onReport: (target: { targetType: 'institution'; targetId: string; targetName: string }) => void;
}

export function InstitutionDetailView({
  institution,
  allInstitutions,
  courses,
  scientificAreas,
  vacancies,
  onBack,
  onSelectCourse,
  onReport,
}: InstitutionDetailViewProps) {
  const areaMap = useMemo(
    () => new Map(scientificAreas.map((a) => [a.id, a.name])),
    [scientificAreas]
  );
  const instCourses = useMemo(
    () => courses.filter((c) => c.institutionId === institution.id),
    [courses, institution.id]
  );
  const instVacancies = useMemo(
    () => vacancies.filter((v) => v.institutionId === institution.id),
    [vacancies, institution.id]
  );

  const siteUrl = safeExternalUrl(institution.website);
  const whatsappUrl = formatWhatsappHref(institution.whatsapp);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar às instituições</span>
      </button>

      {/* Institutional Header */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid lg:grid-cols-12">
        <div className="lg:col-span-5 h-60 lg:h-auto bg-slate-100">
          <img
            src={institution.imageUrl}
            alt={institution.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              {institution.type} · {institution.municipality} · {institution.acronym}
            </span>
            {institution.isDemoData && (
              <span className="text-amber-800 font-semibold">DADOS DE DEMONSTRAÇÃO</span>
            )}
          </div>

          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
              {institution.name}
            </h1>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed">
              {institution.description || 'Informação institucional complementar não disponibilizada oficialmente.'}
            </p>
          </div>

          <dl className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-xs">
            <div>
              <dt className="text-slate-500 font-medium">Estado de funcionamento</dt>
              <dd className="mt-1">
                <OperatingStatusText status={institution.operatingStatus} />
              </dd>
            </div>
            <div>
              <dt className="text-slate-500 font-medium">Avaliação institucional</dt>
              <dd className="mt-1 text-slate-800">{institution.institutionalEvaluation}</dd>
            </div>
            <div>
              <dt className="text-slate-500 font-medium">Endereço</dt>
              <dd className="mt-1 text-slate-800">{institution.address}</dd>
            </div>
            <div>
              <dt className="text-slate-500 font-medium">Fonte e última actualização</dt>
              <dd className="mt-1 text-slate-800">
                {institution.officialSource} · <span className="font-mono">{institution.lastUpdated}</span>
              </dd>
            </div>
          </dl>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
            {institution.phone && institution.phone !== 'Informação não disponibilizada oficialmente.' && (
              <a
                href={`tel:${institution.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{institution.phone}</span>
              </a>
            )}
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            )}
            {institution.email && (
              <a
                href={`mailto:${institution.email}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{institution.email}</span>
              </a>
            )}
            {siteUrl && (
              <a
                href={siteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 text-[#1D4ED8] text-xs font-semibold rounded-lg"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Website oficial</span>
              </a>
            )}
            <button
              type="button"
              onClick={() =>
                onReport({
                  targetType: 'institution',
                  targetId: institution.id,
                  targetName: institution.name,
                })
              }
              className="text-xs font-medium text-slate-500 hover:text-slate-900 underline ml-auto cursor-pointer"
            >
              Comunicar erro neste perfil
            </button>
          </div>
        </div>
      </div>

      {/* Courses offered */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
          Cursos oferecidos ({instCourses.length})
        </h2>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Curso</th>
                  <th className="py-3 px-4">Área Científica</th>
                  <th className="py-3 px-4">Grau / Regime</th>
                  <th className="py-3 px-4 text-right">Propina Mensal</th>
                  <th className="py-3 px-4 text-right">Vagas</th>
                  <th className="py-3 px-4">INAAREES</th>
                  <th className="py-3 px-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {instCourses.map((course) => (
                  <tr key={course.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{course.name}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      {areaMap.get(course.scientificAreaId)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700">
                      {course.degree} · {course.schedule}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-semibold text-slate-900">
                      {formatKz(course.monthlyTuitionKz)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700">
                      {course.vacancies ?? 'N/D'}
                    </td>
                    <td className="py-3.5 px-4">
                      <AccreditationIndicator status={course.inaareesStatus} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course.id)}
                        className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Ficha técnica
                      </button>
                    </td>
                  </tr>
                ))}
                {instCourses.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-sm text-slate-500">
                      Sem cursos cadastrados para esta instituição.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Vacancies for this institution */}
      {instVacancies.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
            Vagas e candidaturas registadas
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {instVacancies.map((v) => {
              const c = courses.find((x) => x.id === v.courseId);
              return (
                <div key={v.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                  <div className="flex justify-between items-center text-xs text-slate-500">
                    <span>Ano {v.academicYear}</span>
                    <span className="font-semibold text-[#0B1F3A]">{v.status}</span>
                  </div>
                  <h3 className="font-bold text-slate-900">{c?.name || 'Curso'}</h3>
                  <p className="text-xs text-slate-600">
                    Período: {v.applicationPeriod} · Vagas: {v.vacanciesCount ?? 'Não confirmado'}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Map */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
          Localização geográfica
        </h2>
        <HuilaMap
          institutions={allInstitutions}
          courses={courses}
          focusInstitutionId={institution.id}
          heightClass="h-[360px]"
        />
      </section>
    </div>
  );
}
