import { ArrowRight, Building2, GraduationCap, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Course, Institution, ScientificArea, VacancyAnnouncement } from '../types';
import { formatKz, scoreMatch } from '../utils/search';
import { AccreditationIndicator } from './StatusText';

interface SmartSearchBarProps {
  courses: Course[];
  institutions: Institution[];
  scientificAreas: ScientificArea[];
  vacancies: VacancyAnnouncement[];
  onSelectCourse: (courseId: string) => void;
  onSelectInstitution: (institutionId: string) => void;
  onSearchSubmit: (filters: {
    query: string;
    institutionId: string;
    onlyOpenVacancies: boolean;
  }) => void;
}

export function SmartSearchBar({
  courses,
  institutions,
  scientificAreas,
  vacancies,
  onSelectCourse,
  onSelectInstitution,
  onSearchSubmit,
}: SmartSearchBarProps) {
  const [query, setQuery] = useState('');
  const [institutionFilter, setInstitutionFilter] = useState('all');
  const [onlyOpenVacancies, setOnlyOpenVacancies] = useState(false);
  const [focused, setFocused] = useState(false);

  const areaMap = useMemo(
    () => new Map(scientificAreas.map((a) => [a.id, a.name])),
    [scientificAreas]
  );
  const instMap = useMemo(
    () => new Map(institutions.map((i) => [i.id, i])),
    [institutions]
  );
  const openCourseIds = useMemo(
    () => new Set(vacancies.filter((v) => v.status === 'Aberta').map((v) => v.courseId)),
    [vacancies]
  );

  const matchedResults = useMemo(() => {
    const trimmed = query.trim();
    const filteredCourses = courses.filter((c) => {
      if (institutionFilter !== 'all' && c.institutionId !== institutionFilter) return false;
      if (onlyOpenVacancies && !openCourseIds.has(c.id) && !(c.vacancies && c.vacancies > 0)) {
        return false;
      }
      return true;
    });

    const scoredCourses = filteredCourses
      .map((course) => {
        const inst = instMap.get(course.institutionId);
        const areaName = areaMap.get(course.scientificAreaId) || '';
        const score = trimmed
          ? scoreMatch(trimmed, [
              course.name,
              areaName,
              inst?.name || '',
              inst?.acronym || '',
              inst?.municipality || '',
              course.degree,
            ])
          : 1;
        return { course, inst, areaName, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);

    const matchedInstitutions = trimmed
      ? institutions
          .filter((i) => institutionFilter === 'all' || i.id === institutionFilter)
          .map((inst) => ({
            inst,
            score: scoreMatch(trimmed, [inst.name, inst.acronym, inst.municipality]),
          }))
          .filter((r) => r.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 3)
      : [];

    return {
      courses: scoredCourses.slice(0, 6),
      totalCourses: scoredCourses.length,
      institutions: matchedInstitutions,
    };
  }, [query, institutionFilter, onlyOpenVacancies, courses, institutions, instMap, areaMap, openCourseIds]);

  const suggestions = [
    'Engenharia Informática',
    'Medicina',
    'Direito',
    'Economia',
    'Engenharia Agronómica',
    'ISCED-Huíla',
  ];

  const showDropdown = focused && (query.trim().length > 0 || institutionFilter !== 'all' || onlyOpenVacancies);

  return (
    <div className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setFocused(false);
          onSearchSubmit({
            query: query.trim(),
            institutionId: institutionFilter,
            onlyOpenVacancies,
          });
        }}
        className="bg-white border border-slate-300 rounded-xl shadow-sm p-2 sm:p-2.5 flex flex-col lg:flex-row items-stretch lg:items-center gap-2"
      >
        <div className="flex-1 flex items-center gap-3 px-3 py-2 min-w-0">
          <Search className="w-5 h-5 text-[#0B1F3A] shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onFocus={() => setFocused(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setFocused(true);
            }}
            placeholder="Pesquisar curso, área científica ou universidade (ex.: Engenharia Informática)..."
            aria-label="Pesquisar cursos, áreas ou instituições"
            className="w-full text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpar pesquisa"
              className="p-1 text-slate-400 hover:text-slate-700 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="h-px lg:h-8 lg:w-px bg-slate-200 shrink-0" />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 px-1">
          <select
            value={institutionFilter}
            onChange={(e) => {
              setInstitutionFilter(e.target.value);
              setFocused(true);
            }}
            aria-label="Filtrar por instituição"
            className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          >
            <option value="all">Todas as instituições</option>
            {institutions.map((inst) => (
              <option key={inst.id} value={inst.id}>
                {inst.acronym} — {inst.municipality}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-700 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={onlyOpenVacancies}
              onChange={(e) => {
                setOnlyOpenVacancies(e.target.checked);
                setFocused(true);
              }}
              className="rounded border-slate-300 text-[#0B1F3A] focus:ring-[#1D4ED8]"
            />
            <span>Com vagas abertas</span>
          </label>

          <button
            type="submit"
            className="px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pesquisar
          </button>
        </div>
      </form>

      {/* Quick autocomplete suggestions */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 px-1">
        <span className="font-medium text-slate-500">Sugestões rápidas:</span>
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setQuery(s);
              setFocused(true);
            }}
            className="hover:text-[#0B1F3A] underline decoration-slate-300 underline-offset-4 transition-colors cursor-pointer"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Instant results dropdown */}
      {showDropdown && (
        <div className="mt-2 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-30 relative">
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
            <span>
              {matchedResults.totalCourses > 0
                ? `${matchedResults.totalCourses} curso(s) encontrado(s)`
                : 'Nenhum curso correspondente'}
            </span>
            <button
              type="button"
              onClick={() => setFocused(false)}
              className="text-slate-500 hover:text-slate-800 font-medium cursor-pointer"
            >
              Fechar
            </button>
          </div>

          {matchedResults.institutions.length > 0 && (
            <div className="border-b border-slate-100 px-4 py-2.5">
              <p className="text-xs font-semibold text-slate-500 mb-2">Instituições correspondentes</p>
              <div className="grid sm:grid-cols-3 gap-2">
                {matchedResults.institutions.map(({ inst }) => (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => {
                      setFocused(false);
                      onSelectInstitution(inst.id);
                    }}
                    className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-50 text-left border border-slate-200 transition-colors cursor-pointer"
                  >
                    <Building2 className="w-4 h-4 text-[#0B1F3A] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">{inst.acronym}</p>
                      <p className="text-xs text-slate-500 truncate">{inst.municipality}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedResults.courses.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {matchedResults.courses.map(({ course, inst, areaName }) => {
                const hasOpen = openCourseIds.has(course.id);
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => {
                      setFocused(false);
                      onSelectCourse(course.id);
                    }}
                    className="w-full px-4 py-3 hover:bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <GraduationCap className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                        <span className="font-semibold text-sm text-slate-900 truncate">
                          {course.name}
                        </span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs text-slate-600">{course.degree}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 pl-6">
                        {inst ? `${inst.name} (${inst.municipality})` : ''} · {areaName}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 pl-6 sm:pl-0 shrink-0">
                      <span className="text-xs font-mono tabular-nums text-slate-700">
                        {formatKz(course.monthlyTuitionKz)}
                      </span>
                      <span className="text-xs text-slate-300">|</span>
                      <AccreditationIndicator status={course.inaareesStatus} />
                      <span className="text-xs text-slate-300">|</span>
                      <span className="text-xs font-medium text-slate-700 tabular-nums">
                        {hasOpen
                          ? `Vagas abertas (${course.vacancies ?? 'Consultar'})`
                          : course.vacancies !== null
                            ? `${course.vacancies} vagas`
                            : 'Vagas por confirmar'}
                      </span>
                    </div>
                  </button>
                );
              })}
              {matchedResults.totalCourses > 6 && (
                <button
                  type="button"
                  onClick={() => {
                    setFocused(false);
                    onSearchSubmit({
                      query: query.trim(),
                      institutionId: institutionFilter,
                      onlyOpenVacancies,
                    });
                  }}
                  className="w-full py-2.5 px-4 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0B1F3A] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Ver todos os {matchedResults.totalCourses} cursos no catálogo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div className="p-6 text-center">
              <p className="text-sm font-medium text-slate-800">
                Não encontrámos cursos exactos para &ldquo;{query}&rdquo;.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Experimente pesquisar por áreas relacionadas como Engenharias, Medicina, Direito, Economia ou Ciências da Educação.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
