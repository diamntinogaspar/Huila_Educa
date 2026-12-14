import { Calendar, ExternalLink, FileText } from 'lucide-react';
import { useMemo, useState } from 'react';
import { VacancyStatusIndicator } from '../components/StatusText';
import { Course, Institution, VacancyAnnouncement, VacancyStatus } from '../types';
import { formatKz, safeExternalUrl } from '../utils/search';

interface VacanciesPageProps {
  vacancies: VacancyAnnouncement[];
  courses: Course[];
  institutions: Institution[];
  onSelectCourse: (id: string) => void;
  onSelectInstitution: (id: string) => void;
}

export function VacanciesPage({
  vacancies,
  courses,
  institutions,
  onSelectCourse,
  onSelectInstitution,
}: VacanciesPageProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | VacancyStatus>('all');
  const [institutionFilter, setInstitutionFilter] = useState('all');
  const [municipalityFilter, setMunicipalityFilter] = useState('all');
  const [courseSearch, setCourseSearch] = useState('');

  const instMap = useMemo(() => new Map(institutions.map((i) => [i.id, i])), [institutions]);
  const courseMap = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);

  const municipalities = useMemo(
    () => Array.from(new Set(institutions.map((i) => i.municipality))).sort(),
    [institutions]
  );

  const filtered = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return vacancies
      .filter((v) => {
        const inst = instMap.get(v.institutionId);
        const course = courseMap.get(v.courseId);
        if (statusFilter !== 'all' && v.status !== statusFilter) return false;
        if (institutionFilter !== 'all' && v.institutionId !== institutionFilter) return false;
        if (municipalityFilter !== 'all' && inst?.municipality !== municipalityFilter) return false;
        if (q && !(course?.name.toLowerCase().includes(q) || inst?.name.toLowerCase().includes(q))) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const order: Record<VacancyStatus, number> = {
          Aberta: 0,
          'Por confirmar': 1,
          Encerrada: 2,
        };
        return order[a.status] - order[b.status];
      });
  }, [vacancies, statusFilter, institutionFilter, municipalityFilter, courseSearch, instMap, courseMap]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
          Editais e Acesso
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A] mt-1">
          Vagas e Candidaturas ao Ensino Superior
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-3xl">
          Consulta períodos de candidatura, número de vagas, documentos exigidos, taxas de inscrição e links oficiais na província da Huíla.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'Aberta', 'Por confirmar', 'Encerrada'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'all' ? 'Todos os estados' : st}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={courseSearch}
            onChange={(e) => setCourseSearch(e.target.value)}
            placeholder="Filtrar por nome do curso..."
            className="text-sm border border-slate-300 rounded-lg px-3 py-2 w-full sm:w-64"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <select
            value={institutionFilter}
            onChange={(e) => setInstitutionFilter(e.target.value)}
            className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">Todas as instituições</option>
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.acronym} — {i.name}
              </option>
            ))}
          </select>

          <select
            value={municipalityFilter}
            onChange={(e) => setMunicipalityFilter(e.target.value)}
            className="text-sm bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700"
          >
            <option value="all">Todos os municípios</option>
            {municipalities.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Vacancy cards */}
      <div className="space-y-4">
        {filtered.map((vac) => {
          const inst = instMap.get(vac.institutionId);
          const course = courseMap.get(vac.courseId);
          const link = safeExternalUrl(vac.officialLink);
          const isOpen = vac.status === 'Aberta';

          return (
            <article
              key={vac.id}
              className={`rounded-xl border p-6 space-y-4 ${
                isOpen
                  ? 'bg-white border-emerald-300 shadow-xs'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <VacancyStatusIndicator status={vac.status} />
                    <span aria-hidden="true">·</span>
                    <span>Ano académico {vac.academicYear}</span>
                    {vac.isDemoData && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-800 font-medium">DADOS DE DEMONSTRAÇÃO</span>
                      </>
                    )}
                  </div>

                  <h2 className="text-xl font-bold text-[#0B1F3A]">
                    {course?.name || 'Curso Superior'}
                  </h2>

                  {inst && (
                    <button
                      type="button"
                      onClick={() => onSelectInstitution(inst.id)}
                      className="text-sm font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      {inst.name} ({inst.municipality})
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-6 shrink-0 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
                  <div>
                    <p className="text-xs text-slate-500">Vagas</p>
                    <p className="text-xl font-bold font-mono tabular-nums text-[#0B1F3A]">
                      {vac.vacanciesCount ?? 'N/D'}
                    </p>
                  </div>
                  <div className="h-8 w-px bg-slate-200" />
                  <div>
                    <p className="text-xs text-slate-500">Taxa de inscrição</p>
                    <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {formatKz(vac.registrationFeeKz, 'Isento')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 text-xs">
                <div className="space-y-2">
                  <p className="flex items-center gap-1.5 font-semibold text-slate-900">
                    <Calendar className="w-4 h-4 text-[#B48327]" />
                    <span>Período de candidatura: {vac.applicationPeriod}</span>
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    <span className="font-semibold text-slate-900">Requisitos de acesso:</span>{' '}
                    {vac.accessRequirements}
                  </p>
                  <p className="text-slate-500">
                    Fonte: {vac.officialSource} · Actualizado em {vac.lastUpdated}
                  </p>
                </div>

                <div>
                  <p className="flex items-center gap-1.5 font-semibold text-slate-900 mb-1.5">
                    <FileText className="w-4 h-4 text-[#1D4ED8]" />
                    <span>Documentos necessários</span>
                  </p>
                  {vac.requiredDocuments.length > 0 ? (
                    <ul className="list-disc pl-5 space-y-1 text-slate-700">
                      {vac.requiredDocuments.map((doc, idx) => (
                        <li key={idx}>{doc}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-slate-500">Informação não disponibilizada oficialmente.</p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                {course && (
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course.id)}
                    className="text-xs font-semibold text-[#0B1F3A] hover:text-[#1D4ED8] cursor-pointer"
                  >
                    Ver ficha técnica completa do curso
                  </button>
                )}

                {link ? (
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg ${
                      isOpen
                        ? 'bg-[#0B1F3A] hover:bg-[#132F54] text-white'
                        : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                    }`}
                  >
                    <span>Aceder ao portal oficial de candidatura</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-500">
                    Link oficial de candidatura não disponibilizado oficialmente.
                  </span>
                )}
              </div>
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
            Nenhum anúncio de vagas encontrado com os filtros seleccionados.
          </div>
        )}
      </div>
    </div>
  );
}
