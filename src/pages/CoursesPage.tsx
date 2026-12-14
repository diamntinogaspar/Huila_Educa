import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Download,
  ExternalLink,
  Flag,
  GitCompare,
  GraduationCap,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  Search,
  Share2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { HuilaMap } from '../components/HuilaMap';
import { AccreditationIndicator } from '../components/StatusText';
import {
  AccreditationStatus,
  Course,
  Institution,
  ScientificArea,
  VacancyAnnouncement,
} from '../types';
import {
  exportCoursePdf,
  formatKz,
  formatWhatsappHref,
  safeExternalUrl,
  scoreMatch,
} from '../utils/search';

export interface CourseFilterPreset {
  query?: string;
  institutionId?: string;
  onlyOpenVacancies?: boolean;
}

interface CoursesPageProps {
  courses: Course[];
  institutions: Institution[];
  scientificAreas: ScientificArea[];
  vacancies: VacancyAnnouncement[];
  favoriteIds: string[];
  compareIds: string[];
  initialPreset?: CourseFilterPreset;
  onToggleFavorite: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onSelectCourse: (id: string) => void;
  onSelectInstitution: (id: string) => void;
}

export function CoursesPage({
  courses,
  institutions,
  scientificAreas,
  vacancies,
  favoriteIds,
  compareIds,
  initialPreset,
  onToggleFavorite,
  onToggleCompare,
  onSelectCourse,
  onSelectInstitution,
}: CoursesPageProps) {
  const [query, setQuery] = useState(initialPreset?.query || '');
  const [areaId, setAreaId] = useState('all');
  const [institutionId, setInstitutionId] = useState(initialPreset?.institutionId || 'all');
  const [municipality, setMunicipality] = useState('all');
  const [tuitionTier, setTuitionTier] = useState<'all' | 'free' | 'up50k' | 'over50k'>('all');
  const [durationFilter, setDurationFilter] = useState<string>('all');
  const [accreditationFilter, setAccreditationFilter] = useState<'all' | AccreditationStatus>('all');
  const [onlyOpenVacancies, setOnlyOpenVacancies] = useState(
    Boolean(initialPreset?.onlyOpenVacancies)
  );
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const instMap = useMemo(() => new Map(institutions.map((i) => [i.id, i])), [institutions]);
  const areaMap = useMemo(() => new Map(scientificAreas.map((a) => [a.id, a.name])), [scientificAreas]);
  const openCourseIds = useMemo(
    () => new Set(vacancies.filter((v) => v.status === 'Aberta').map((v) => v.courseId)),
    [vacancies]
  );

  const municipalities = useMemo(
    () => Array.from(new Set(institutions.map((i) => i.municipality))).sort(),
    [institutions]
  );

  const filtered = useMemo(() => {
    const trimmed = query.trim();
    return courses
      .map((c) => {
        const inst = instMap.get(c.institutionId);
        const areaName = areaMap.get(c.scientificAreaId) || '';
        const relevance = trimmed
          ? scoreMatch(trimmed, [
              c.name,
              areaName,
              inst?.name || '',
              inst?.acronym || '',
              inst?.municipality || '',
              c.degree,
            ])
          : 1;
        return { course: c, inst, areaName, relevance };
      })
      .filter(({ course, inst, relevance }) => {
        if (relevance <= 0) return false;
        if (onlyFavorites && !favoriteIds.includes(course.id)) return false;
        if (areaId !== 'all' && course.scientificAreaId !== areaId) return false;
        if (institutionId !== 'all' && course.institutionId !== institutionId) return false;
        if (municipality !== 'all' && inst?.municipality !== municipality) return false;
        if (accreditationFilter !== 'all' && course.inaareesStatus !== accreditationFilter)
          return false;
        if (durationFilter !== 'all' && String(course.durationYears ?? '') !== durationFilter)
          return false;
        if (tuitionTier === 'free' && course.monthlyTuitionKz !== 0) return false;
        if (
          tuitionTier === 'up50k' &&
          (course.monthlyTuitionKz === null || course.monthlyTuitionKz > 50000)
        )
          return false;
        if (
          tuitionTier === 'over50k' &&
          (course.monthlyTuitionKz === null || course.monthlyTuitionKz <= 50000)
        )
          return false;
        if (
          onlyOpenVacancies &&
          !openCourseIds.has(course.id) &&
          !(course.vacancies && course.vacancies > 0)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.relevance - a.relevance);
  }, [
    courses,
    query,
    areaId,
    institutionId,
    municipality,
    tuitionTier,
    durationFilter,
    accreditationFilter,
    onlyOpenVacancies,
    onlyFavorites,
    favoriteIds,
    instMap,
    areaMap,
    openCourseIds,
  ]);

  const resetFilters = () => {
    setQuery('');
    setAreaId('all');
    setInstitutionId('all');
    setMunicipality('all');
    setTuitionTier('all');
    setDurationFilter('all');
    setAccreditationFilter('all');
    setOnlyOpenVacancies(false);
    setOnlyFavorites(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
            Catálogo Académico
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A] mt-1">
            Cursos Superiores na Huíla
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-3xl">
            Pesquisa e compara cursos por propina, duração, regime, acreditação INAAREES e vagas disponíveis.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOnlyFavorites((prev) => !prev)}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-colors self-start cursor-pointer whitespace-nowrap ${
            onlyFavorites
              ? 'bg-amber-50 border-amber-300 text-[#996D1C]'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Bookmark className="w-4 h-4" />
          <span>Cursos guardados ({favoriteIds.length})</span>
        </button>
      </div>

      {/* Advanced Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-3 border border-slate-300 rounded-lg px-3 py-2.5 focus-within:ring-2 focus-within:ring-[#1D4ED8]">
          <Search className="w-4 h-4 text-slate-500 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar por nome do curso, área ou instituição (tolerante a erros ortográficos)..."
            className="w-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Limpar pesquisa"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={areaId}
            onChange={(e) => setAreaId(e.target.value)}
            aria-label="Área científica"
            className="text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">Todas as áreas científicas</option>
            {scientificAreas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <select
            value={institutionId}
            onChange={(e) => setInstitutionId(e.target.value)}
            aria-label="Instituição"
            className="text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">Todas as instituições</option>
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.acronym} — {i.name}
              </option>
            ))}
          </select>

          <select
            value={municipality}
            onChange={(e) => setMunicipality(e.target.value)}
            aria-label="Município"
            className="text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">Todos os municípios</option>
            {municipalities.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={tuitionTier}
            onChange={(e) => setTuitionTier(e.target.value as typeof tuitionTier)}
            aria-label="Propina mensal"
            className="text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">Qualquer propina</option>
            <option value="free">Isento / Ensino Público (0 Kz)</option>
            <option value="up50k">Até 50 000 Kz / mês</option>
            <option value="over50k">Acima de 50 000 Kz / mês</option>
          </select>

          <select
            value={durationFilter}
            onChange={(e) => setDurationFilter(e.target.value)}
            aria-label="Duração"
            className="text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">Qualquer duração</option>
            <option value="2">2 anos</option>
            <option value="3">3 anos</option>
            <option value="4">4 anos</option>
            <option value="5">5 anos</option>
            <option value="6">6 anos</option>
          </select>

          <select
            value={accreditationFilter}
            onChange={(e) =>
              setAccreditationFilter(e.target.value as 'all' | AccreditationStatus)
            }
            aria-label="Acreditação INAAREES"
            className="text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">Qualquer situação INAAREES</option>
            <option value="Acreditado">Acreditado</option>
            <option value="Em processo de avaliação">Em processo de avaliação</option>
            <option value="Não acreditado">Não acreditado</option>
            <option value="Informação não confirmada">Informação não confirmada</option>
          </select>

          <label className="flex items-center gap-2 text-xs sm:text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyOpenVacancies}
              onChange={(e) => setOnlyOpenVacancies(e.target.checked)}
              className="rounded border-slate-300 text-[#0B1F3A]"
            />
            <span>Apenas com vagas disponíveis</span>
          </label>

          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-slate-600 hover:text-[#0B1F3A] border border-slate-200 rounded-lg px-3 py-2 hover:bg-slate-50 cursor-pointer"
          >
            Limpar filtros
          </button>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          <strong className="font-mono tabular-nums text-slate-900">{filtered.length}</strong>{' '}
          curso(s) encontrado(s)
        </span>
        <span>Ordenado por relevância</span>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <GraduationCap className="w-9 h-9 text-slate-400 mx-auto" />
          <p className="text-base font-bold text-slate-900">
            Nenhum curso corresponde aos critérios seleccionados
          </p>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Sugerimos alargar os filtros ou explorar áreas relacionadas como Engenharias e Tecnologias, Ciências da Saúde ou Ciências Económicas e Gestão.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg cursor-pointer"
          >
            Mostrar todos os cursos
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(({ course, inst, areaName }) => {
            const isFav = favoriteIds.includes(course.id);
            const isCmp = compareIds.includes(course.id);
            const hasOpenCall = openCourseIds.has(course.id);

            return (
              <article
                key={course.id}
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 hover:border-slate-300 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{course.degree}</span>
                      <span aria-hidden="true">·</span>
                      <span>{areaName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.schedule}</span>
                      {course.isDemoData && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-800 font-medium">DADOS DE DEMONSTRAÇÃO</span>
                        </>
                      )}
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => onSelectCourse(course.id)}
                        className="text-left group cursor-pointer"
                      >
                        <h2 className="text-xl font-bold text-[#0B1F3A] group-hover:text-[#1D4ED8] transition-colors">
                          {course.name}
                        </h2>
                      </button>
                      {inst && (
                        <button
                          type="button"
                          onClick={() => onSelectInstitution(inst.id)}
                          className="text-sm text-slate-700 hover:text-[#1D4ED8] font-medium mt-1 inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>
                            {inst.name} ({inst.acronym})
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-500">{inst.municipality}</span>
                        </button>
                      )}
                    </div>

                    <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-100 text-xs">
                      <div>
                        <p className="text-slate-500">Propina mensal</p>
                        <p className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                          {formatKz(course.monthlyTuitionKz)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Matrícula</p>
                        <p className="font-mono tabular-nums font-medium text-slate-800 mt-0.5">
                          {formatKz(course.enrollmentFeeKz, 'Isento / conforme edital')}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Duração e carga</p>
                        <p className="text-slate-800 mt-0.5">
                          {course.durationLabel}
                          {course.workloadHours ? ` · ${course.workloadHours}h` : ''}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Vagas anunciadas</p>
                        <p className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                          {course.vacancies !== null
                            ? `${course.vacancies} vagas${hasOpenCall ? ' (Aberta)' : ''}`
                            : 'Não disponibilizado'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-500">
                      <div className="flex flex-wrap items-center gap-4">
                        <AccreditationIndicator status={course.inaareesStatus} />
                        {inst && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{inst.address}</span>
                          </span>
                        )}
                      </div>
                      <span>Actualizado em {course.lastUpdated}</span>
                    </div>
                  </div>

                  <div className="flex lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-2 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                    <button
                      type="button"
                      onClick={() => onSelectCourse(course.id)}
                      className="px-4 py-2 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>Ver Ficha Técnica</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleCompare(course.id)}
                        className={`px-3 py-2 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          isCmp
                            ? 'bg-blue-50 border-[#1D4ED8] text-[#1D4ED8]'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <GitCompare className="w-3.5 h-3.5" />
                        <span>{isCmp ? 'Na comparação' : 'Comparar'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleFavorite(course.id)}
                        aria-label={isFav ? 'Remover dos favoritos' : 'Guardar nos favoritos'}
                        className={`p-2 rounded-lg border cursor-pointer ${
                          isFav
                            ? 'bg-amber-50 border-amber-300 text-[#996D1C]'
                            : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface CourseDetailViewProps {
  course: Course;
  institution: Institution | undefined;
  allInstitutions: Institution[];
  allCourses: Course[];
  area: ScientificArea | undefined;
  isFavorite: boolean;
  isComparing: boolean;
  onToggleFavorite: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onCompareSameCourse: (course: Course) => void;
  onBack: () => void;
  onSelectInstitution: (id: string) => void;
  onReport: (target: { targetType: 'course'; targetId: string; targetName: string }) => void;
}

export function CourseDetailView({
  course,
  institution,
  allInstitutions,
  allCourses,
  area,
  isFavorite,
  isComparing,
  onToggleFavorite,
  onToggleCompare,
  onCompareSameCourse,
  onBack,
  onSelectInstitution,
  onReport,
}: CourseDetailViewProps) {
  const [copiedShare, setCopiedShare] = useState(false);

  const siteUrl = safeExternalUrl(institution?.website);
  const whatsappUrl = institution ? formatWhatsappHref(institution.whatsapp) : null;

  const sameCourseAlternatives = useMemo(
    () =>
      allCourses.filter(
        (c) => c.id !== course.id && c.name.toLowerCase() === course.name.toLowerCase()
      ),
    [allCourses, course]
  );

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?curso=${encodeURIComponent(course.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    } catch {
      setCopiedShare(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar aos cursos</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCompareSameCourse(course)}
            className="px-4 py-2 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span>Comparar este curso</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleCompare(course.id)}
            className={`px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
              isComparing
                ? 'bg-blue-50 border-[#1D4ED8] text-[#1D4ED8]'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isComparing ? 'Seleccionado na comparação' : '+ Adicionar à comparação'}
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(course.id)}
            className={`px-3 py-2 text-xs font-semibold rounded-lg border inline-flex items-center gap-1.5 cursor-pointer ${
              isFavorite
                ? 'bg-amber-50 border-amber-300 text-[#996D1C]'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isFavorite ? 'Guardado' : 'Guardar'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copiedShare ? 'Link copiado' : 'Partilhar'}</span>
          </button>

          <button
            type="button"
            onClick={() => exportCoursePdf(course, institution, area)}
            className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar PDF</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>

      {/* Main Header Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 print-only-clean space-y-6">
        <div className="border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              {course.degree} · {area?.name} · {course.schedule}
            </span>
            {course.isDemoData && (
              <span className="text-amber-800 font-semibold">DADOS DE DEMONSTRAÇÃO</span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A] mt-2">
            {course.name}
          </h1>
          {institution && (
            <button
              type="button"
              onClick={() => onSelectInstitution(institution.id)}
              className="mt-2 text-base font-semibold text-[#1D4ED8] hover:underline cursor-pointer text-left"
            >
              {institution.name} ({institution.acronym}) — {institution.municipality}
            </button>
          )}
        </div>

        {/* Ficha Técnica do Curso */}
        <div>
          <h2 className="text-lg font-bold text-[#0B1F3A] mb-4">Ficha Técnica do Curso</h2>
          <dl className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden text-sm">
            <div className="grid sm:grid-cols-3 p-4 bg-slate-50/50">
              <dt className="font-semibold text-slate-600">Identificação do curso</dt>
              <dd className="sm:col-span-2 text-slate-900 font-medium mt-1 sm:mt-0">
                {course.name} ({area?.name || 'Área científica'})
              </dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4">
              <dt className="font-semibold text-slate-600">Instituição responsável</dt>
              <dd className="sm:col-span-2 text-slate-900 mt-1 sm:mt-0">
                {institution ? `${institution.name} (${institution.type})` : 'Informação não disponibilizada oficialmente.'}
              </dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4 bg-slate-50/50">
              <dt className="font-semibold text-slate-600">Grau académico e regime</dt>
              <dd className="sm:col-span-2 text-slate-900 mt-1 sm:mt-0">
                {course.degree} · Regime {course.schedule}
              </dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4">
              <dt className="font-semibold text-slate-600">Duração</dt>
              <dd className="sm:col-span-2 text-slate-900 mt-1 sm:mt-0">{course.durationLabel}</dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4 bg-slate-50/50">
              <dt className="font-semibold text-slate-600">Carga lectiva</dt>
              <dd className="sm:col-span-2 text-slate-900 font-mono tabular-nums mt-1 sm:mt-0">
                {course.workloadHours !== null
                  ? `${course.workloadHours} horas${
                      course.academicCredits !== null ? ` · ${course.academicCredits} créditos académicos` : ''
                    }`
                  : 'Informação não disponibilizada oficialmente.'}
              </dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4">
              <dt className="font-semibold text-slate-600">Plano curricular (síntese)</dt>
              <dd className="sm:col-span-2 text-slate-800 mt-1 sm:mt-0">
                {course.curriculumSummary.length > 0 ? (
                  <ul className="list-disc pl-5 space-y-1">
                    {course.curriculumSummary.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  'Informação não disponibilizada oficialmente.'
                )}
              </dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4 bg-slate-50/50">
              <dt className="font-semibold text-slate-600">Propina e matrícula</dt>
              <dd className="sm:col-span-2 text-slate-900 font-mono tabular-nums mt-1 sm:mt-0">
                Matrícula: {formatKz(course.enrollmentFeeKz, 'Isento / conforme edital')} · Propina mensal:{' '}
                {formatKz(course.monthlyTuitionKz)}
              </dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4">
              <dt className="font-semibold text-slate-600">Vagas anunciadas</dt>
              <dd className="sm:col-span-2 text-slate-900 font-mono tabular-nums mt-1 sm:mt-0">
                {course.vacancies !== null
                  ? `${course.vacancies} vagas`
                  : 'Informação não disponibilizada oficialmente.'}
              </dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4 bg-slate-50/50">
              <dt className="font-semibold text-slate-600">Acreditação INAAREES</dt>
              <dd className="sm:col-span-2 mt-1 sm:mt-0">
                <AccreditationIndicator status={course.inaareesStatus} />
              </dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4">
              <dt className="font-semibold text-slate-600">Avaliação institucional</dt>
              <dd className="sm:col-span-2 text-slate-800 mt-1 sm:mt-0">
                {course.institutionalEvaluation}
              </dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4 bg-slate-50/50">
              <dt className="font-semibold text-slate-600">Requisitos de acesso</dt>
              <dd className="sm:col-span-2 text-slate-800 mt-1 sm:mt-0">
                {course.accessRequirements}
              </dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4">
              <dt className="font-semibold text-slate-600">Localização</dt>
              <dd className="sm:col-span-2 text-slate-800 mt-1 sm:mt-0">
                {institution
                  ? `${institution.municipality} — ${institution.address} (${institution.coordinates.lat.toFixed(4)}, ${institution.coordinates.lng.toFixed(4)})`
                  : 'Informação não disponibilizada oficialmente.'}
              </dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4 bg-slate-50/50">
              <dt className="font-semibold text-slate-600">Contactos oficiais</dt>
              <dd className="sm:col-span-2 text-slate-800 mt-1 sm:mt-0 space-y-2">
                <p>
                  Telefone: {institution?.phone || 'Informação não disponibilizada oficialmente.'}
                  {institution?.email ? ` · E-mail: ${institution.email}` : ''}
                </p>
                <div className="flex flex-wrap items-center gap-2 no-print">
                  {institution?.phone &&
                    institution.phone !== 'Informação não disponibilizada oficialmente.' && (
                      <a
                        href={`tel:${institution.phone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0B1F3A] text-white text-xs font-semibold rounded-md"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Ligar</span>
                      </a>
                    )}
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 text-white text-xs font-semibold rounded-md"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {siteUrl && (
                    <a
                      href={siteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 text-[#1D4ED8] text-xs font-semibold rounded-md"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Website oficial</span>
                    </a>
                  )}
                </div>
              </dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4">
              <dt className="font-semibold text-slate-600">Fonte oficial da informação</dt>
              <dd className="sm:col-span-2 text-slate-800 mt-1 sm:mt-0">{course.officialSource}</dd>
            </div>
            <div className="grid sm:grid-cols-3 p-4 bg-slate-50/50">
              <dt className="font-semibold text-slate-600">Data da última actualização</dt>
              <dd className="sm:col-span-2 font-mono text-slate-900 mt-1 sm:mt-0">
                {course.lastUpdated}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 no-print">
          <button
            type="button"
            onClick={() =>
              onReport({
                targetType: 'course',
                targetId: course.id,
                targetName: `${course.name} — ${institution?.acronym || ''}`,
              })
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-red-700 cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Comunicar informação incorrecta neste curso</span>
          </button>

          {sameCourseAlternatives.length > 0 && (
            <span className="text-xs text-slate-600">
              Este curso também é oferecido por mais {sameCourseAlternatives.length} instituição(ões) na Huíla.
            </span>
          )}
        </div>
      </div>

      {/* Focused Map */}
      {institution && (
        <div className="no-print">
          <HuilaMap
            institutions={allInstitutions}
            courses={allCourses}
            focusInstitutionId={institution.id}
            heightClass="h-[340px]"
            onSelectInstitution={onSelectInstitution}
          />
        </div>
      )}
    </div>
  );
}
