import {
  ArrowRight,
  Bell,
  Bookmark,
  Building2,
  CheckCircle2,
  GitCompare,
  GraduationCap,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { AppRoute } from '../components/Header';
import { HuilaMap } from '../components/HuilaMap';
import { SmartSearchBar } from '../components/SmartSearchBar';
import { AccreditationIndicator, VacancyStatusIndicator } from '../components/StatusText';
import { Course, Institution, ScientificArea, VacancyAnnouncement } from '../types';
import { formatKz } from '../utils/search';

interface HomePageProps {
  institutions: Institution[];
  courses: Course[];
  scientificAreas: ScientificArea[];
  vacancies: VacancyAnnouncement[];
  favoriteIds: string[];
  compareIds: string[];
  onToggleFavorite: (courseId: string) => void;
  onToggleCompare: (courseId: string) => void;
  onNavigate: (route: AppRoute) => void;
  onSelectCourse: (courseId: string) => void;
  onSelectInstitution: (institutionId: string) => void;
  onSearchSubmit: (filters: {
    query: string;
    institutionId: string;
    onlyOpenVacancies: boolean;
  }) => void;
}

export function HomePage({
  institutions,
  courses,
  scientificAreas,
  vacancies,
  favoriteIds,
  compareIds,
  onToggleFavorite,
  onToggleCompare,
  onNavigate,
  onSelectCourse,
  onSelectInstitution,
  onSearchSubmit,
}: HomePageProps) {
  const [alertName, setAlertName] = useState('');
  const [alertEmail, setAlertEmail] = useState('');
  const [alertArea, setAlertArea] = useState('Todas as áreas');
  const [alertMunicipality, setAlertMunicipality] = useState('Toda a província');
  const [alertStatus, setAlertStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');

  const instMap = useMemo(() => new Map(institutions.map((i) => [i.id, i])), [institutions]);
  const areaMap = useMemo(() => new Map(scientificAreas.map((a) => [a.id, a.name])), [scientificAreas]);
  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  // Real data-driven KPI indicators (no invented counts)
  const totalInstitutions = institutions.length;
  const totalCourses = courses.length;
  const totalAreas = useMemo(() => {
    const activeAreas = new Set(courses.map((c) => c.scientificAreaId));
    return activeAreas.size || scientificAreas.length;
  }, [courses, scientificAreas]);
  const totalAnnouncedVacancies = useMemo(
    () =>
      vacancies.reduce(
        (acc, v) => acc + (typeof v.vacanciesCount === 'number' ? v.vacanciesCount : 0),
        0
      ),
    [vacancies]
  );

  const featuredCourses = useMemo(() => courses.slice(0, 6), [courses]);
  const openVacancies = useMemo(
    () => vacancies.filter((v) => v.status === 'Aberta').slice(0, 4),
    [vacancies]
  );

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setAlertStatus('saving');
    try {
      const res = await fetch('/api/public/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: alertName,
          contactEmail: alertEmail,
          areaInterest: alertArea,
          municipality: alertMunicipality,
        }),
      });
      if (res.ok) {
        setAlertStatus('done');
        setAlertName('');
        setAlertEmail('');
      } else {
        setAlertStatus('error');
      }
    } catch {
      setAlertStatus('error');
    }
  };

  return (
    <div className="space-y-16 pb-8">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12">
          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6 py-2">
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
                  Província da Huíla · Portal do Ensino Superior
                </p>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-bold text-[#0B1F3A] leading-[1.12] tracking-tight">
                  Encontra o curso certo. Escolhe a universidade ideal. Constrói o teu futuro.
                </h1>
                <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                  Descobre os cursos, instituições, vagas e oportunidades de formação superior disponíveis na província da Huíla, tudo num único lugar.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="px-6 py-3 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>Explorar catálogo de cursos</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('compare')}
                  className="px-5 py-3 bg-white border border-slate-300 hover:bg-slate-50 text-[#0B1F3A] text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <GitCompare className="w-4 h-4 text-[#1D4ED8]" />
                  <span>Comparar instituições</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('map')}
                  className="px-5 py-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer"
                >
                  <MapPin className="w-4 h-4 text-[#B48327]" />
                  <span>Ver mapa da Huíla</span>
                </button>
              </div>

              <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">
                Nota de transparência: Os registos actuais encontram-se identificados como <strong className="text-slate-700">DADOS DE DEMONSTRAÇÃO</strong> e estruturados para integração directa com editais oficiais e base do INAAREES.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/hero_huila_campus_1797286796111.jpg"
                  alt="Campus universitário na província da Huíla com vista para a serra do Lubango"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F3A]/85 via-[#0B1F3A]/20 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                  <p className="text-xs font-medium text-[#E3BE6E]">Lubango · Matala · Caconda</p>
                  <p className="text-sm font-semibold mt-0.5">
                    Informação centralizada para candidatos ao Ensino Superior
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Central Smart Search Bar */}
          <div className="mt-8">
            <SmartSearchBar
              courses={courses}
              institutions={institutions}
              scientificAreas={scientificAreas}
              vacancies={vacancies}
              onSelectCourse={onSelectCourse}
              onSelectInstitution={onSelectInstitution}
              onSearchSubmit={onSearchSubmit}
            />
          </div>

          {/* 4-Column Real Data KPI Strip */}
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Instituições cadastradas</p>
              <p className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1 tabular-nums font-mono">
                {totalInstitutions}
              </p>
              <p className="text-xs text-slate-500 mt-1">Públicas e privadas na Huíla</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Cursos disponíveis</p>
              <p className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1 tabular-nums font-mono">
                {totalCourses}
              </p>
              <p className="text-xs text-slate-500 mt-1">Licenciaturas, mestrados e mais</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Áreas de formação</p>
              <p className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1 tabular-nums font-mono">
                {totalAreas}
              </p>
              <p className="text-xs text-slate-500 mt-1">Áreas científicas activas</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">Vagas anunciadas</p>
              <p className="text-2xl sm:text-3xl font-bold text-[#1D4ED8] mt-1 tabular-nums font-mono">
                {totalAnnouncedVacancies}
              </p>
              <p className="text-xs text-slate-500 mt-1">Em editais registados (Demo)</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Courses Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
              Oferta Formativa
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1">
              Cursos em destaque
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Ver todos os cursos</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredCourses.map((course) => {
            const inst = instMap.get(course.institutionId);
            const area = areaMap.get(course.scientificAreaId);
            const isFav = favoriteIds.includes(course.id);
            const isCmp = compareIds.includes(course.id);

            return (
              <article
                key={course.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="text-xs text-slate-500 flex items-center justify-between gap-2">
                    <span className="truncate">
                      {course.degree} · {area}
                    </span>
                    {course.isDemoData && (
                      <span className="text-[11px] font-medium text-amber-800 shrink-0">
                        DADOS DE DEMONSTRAÇÃO
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectCourse(course.id)}
                    className="mt-2 text-left block w-full group cursor-pointer"
                  >
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors">
                      {course.name}
                    </h3>
                  </button>

                  <p className="text-sm text-slate-600 mt-1">
                    {inst ? `${inst.name} (${inst.municipality})` : 'Instituição'}
                  </p>

                  <dl className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Propina mensal</dt>
                      <dd className="font-mono tabular-nums font-semibold text-slate-900 text-right">
                        {formatKz(course.monthlyTuitionKz)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Duração / Regime</dt>
                      <dd className="text-slate-800 text-right">
                        {course.durationLabel} · {course.schedule}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 items-center">
                      <dt className="text-slate-500">INAAREES</dt>
                      <dd>
                        <AccreditationIndicator status={course.inaareesStatus} />
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course.id)}
                    className="text-xs font-semibold text-[#0B1F3A] hover:text-[#1D4ED8] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Ficha técnica</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleCompare(course.id)}
                      title="Comparar curso"
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                        isCmp
                          ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {isCmp ? 'A comparar' : 'Comparar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(course.id)}
                      aria-label={isFav ? 'Remover dos favoritos' : 'Guardar nos favoritos'}
                      className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                        isFav
                          ? 'bg-amber-50 text-[#996D1C] border-amber-300'
                          : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Higher Education Institutions Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
              Rede Académica da Huíla
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1">
              Instituições de Ensino Superior
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('institutions')}
            className="text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Ver catálogo completo</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {institutions.slice(0, 6).map((inst) => {
            const count = courses.filter((c) => c.institutionId === inst.id).length;
            return (
              <article
                key={inst.id}
                onClick={() => onSelectInstitution(inst.id)}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-slate-300 transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="h-40 bg-slate-100 relative overflow-hidden">
                    <img
                      src={inst.imageUrl}
                      alt={inst.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-slate-500">
                      {inst.type} · {inst.municipality} · {count} curso(s)
                    </p>
                    <h3 className="text-base font-bold text-slate-900 mt-1.5">
                      {inst.name}
                    </h3>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2">{inst.address}</p>
                  </div>
                </div>
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#0B1F3A]">
                  <span>{inst.acronym}</span>
                  <span className="inline-flex items-center gap-1">
                    <span>Ver detalhes</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Open Vacancies & Alert Subscription */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-end justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
                  Acesso ao Ensino Superior
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1">
                  Oportunidades e vagas abertas
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('vacancies')}
                className="text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>Todas as vagas</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {openVacancies.map((vac) => {
                const inst = instMap.get(vac.institutionId);
                const course = courseMap.get(vac.courseId);
                return (
                  <div
                    key={vac.id}
                    className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <VacancyStatusIndicator status={vac.status} />
                        <span aria-hidden="true">·</span>
                        <span>Ano {vac.academicYear}</span>
                        {vac.isDemoData && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-800 font-medium">DADOS DE DEMONSTRAÇÃO</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900">
                        {course?.name || 'Curso Superior'} — {inst?.acronym}
                      </h3>
                      <p className="text-xs text-slate-600">
                        Período: {vac.applicationPeriod} · Município: {inst?.municipality}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p className="text-xs text-slate-500">Vagas</p>
                        <p className="text-lg font-bold font-mono tabular-nums text-[#0B1F3A]">
                          {vac.vacanciesCount ?? 'N/D'}
                        </p>
                      </div>
                      {course && (
                        <button
                          type="button"
                          onClick={() => onSelectCourse(course.id)}
                          className="px-3.5 py-2 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          Ver curso
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {openVacancies.length === 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
                  Não existem candidaturas abertas registadas neste momento.
                </div>
              )}
            </div>
          </div>

          {/* Vacancy Notifications Signup */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center gap-2.5 text-[#0B1F3A]">
              <Bell className="w-5 h-5 text-[#B48327]" />
              <h3 className="text-lg font-bold">Alertas de novas vagas</h3>
            </div>
            <p className="text-sm text-slate-600 mt-2">
              Regista o teu contacto para receber notificações quando forem publicados novos editais e períodos de candidatura na Huíla.
            </p>

            {alertStatus === 'done' ? (
              <div className="mt-5 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-900 flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Subscrição registada.</p>
                  <p className="text-xs mt-0.5">
                    Serás notificado assim que novas vagas forem validadas na plataforma.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="mt-5 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nome do candidato
                  </label>
                  <input
                    type="text"
                    required
                    value={alertName}
                    onChange={(e) => setAlertName(e.target.value)}
                    placeholder="O teu nome completo"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Endereço de e-mail
                  </label>
                  <input
                    type="email"
                    required
                    value={alertEmail}
                    onChange={(e) => setAlertEmail(e.target.value)}
                    placeholder="estudante@email.com"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Área de interesse
                    </label>
                    <select
                      value={alertArea}
                      onChange={(e) => setAlertArea(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Todas as áreas">Todas as áreas</option>
                      {scientificAreas.map((a) => (
                        <option key={a.id} value={a.name}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Município
                    </label>
                    <select
                      value={alertMunicipality}
                      onChange={(e) => setAlertMunicipality(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Toda a província">Toda a província</option>
                      <option value="Lubango">Lubango</option>
                      <option value="Matala">Matala</option>
                      <option value="Caconda">Caconda</option>
                    </select>
                  </div>
                </div>
                {alertStatus === 'error' && (
                  <p className="text-xs text-red-700">
                    Verifica os dados inseridos e tenta novamente.
                  </p>
                )}
                <button
                  type="submit"
                  disabled={alertStatus === 'saving'}
                  className="w-full py-2.5 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {alertStatus === 'saving' ? 'A registar...' : 'Activar alertas de vagas'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Huíla Map Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
            Localização Geográfica
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1">
            Onde estão os campi na província da Huíla
          </h2>
        </div>
        <HuilaMap
          institutions={institutions}
          courses={courses}
          onSelectInstitution={onSelectInstitution}
        />
      </section>

      {/* Importance of INAAREES Accreditation Section */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5">
              <div className="h-64 lg:h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/banner_accreditation_library_1797286795933.jpg"
                  alt="Biblioteca universitária com estudantes a investigar"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-5 flex flex-col justify-center">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Garantia de Qualidade Académica</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-2">
                  Porquê verificar a acreditação do curso no INAAREES antes da matrícula?
                </h2>
                <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
                  Em Angola, o Instituto Nacional de Avaliação, Acreditação e Reconhecimento de Estudos do Ensino Superior (INAAREES) avalia a qualidade científica, docente e infra-estrutural dos cursos superiores. Verificar esta situação protege o teu investimento, facilita o reconhecimento de diplomas e assegura validade profissional.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <AccreditationIndicator status="Acreditado" />
                  <p className="text-xs text-slate-600 mt-2">
                    Curso avaliado e reconhecido formalmente com acreditação activa junto do INAAREES.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <AccreditationIndicator status="Em processo de avaliação" />
                  <p className="text-xs text-slate-600 mt-2">
                    Processo submetido e em curso de verificação documental ou visita de avaliação externa.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <AccreditationIndicator status="Não acreditado" />
                  <p className="text-xs text-slate-600 mt-2">
                    Curso sem acreditação atribuída após avaliação. Recomenda-se contacto directo com o MESCTI/INAAREES.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <AccreditationIndicator status="Informação não confirmada" />
                  <p className="text-xs text-slate-600 mt-2">
                    Ausência de registo confirmado na base pública. Não significa necessariamente falta de acreditação.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
