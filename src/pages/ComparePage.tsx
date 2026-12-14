import { ArrowRight, GitCompare, Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { AccreditationIndicator } from '../components/StatusText';
import { Course, Institution, ScientificArea } from '../types';
import { formatKz } from '../utils/search';

interface ComparePageProps {
  courses: Course[];
  institutions: Institution[];
  scientificAreas: ScientificArea[];
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  onClearCompare: () => void;
  onSelectCourse: (id: string) => void;
  onSelectSameCoursePreset: (courseName: string) => void;
}

export function ComparePage({
  courses,
  institutions,
  scientificAreas,
  compareIds,
  onToggleCompare,
  onClearCompare,
  onSelectCourse,
  onSelectSameCoursePreset,
}: ComparePageProps) {
  const instMap = useMemo(() => new Map(institutions.map((i) => [i.id, i])), [institutions]);
  const areaMap = useMemo(() => new Map(scientificAreas.map((a) => [a.id, a.name])), [scientificAreas]);

  const selectedCourses = useMemo(
    () =>
      compareIds
        .map((id) => courses.find((c) => c.id === id))
        .filter((c): c is Course => Boolean(c))
        .slice(0, 3),
    [compareIds, courses]
  );

  // Courses offered by >= 2 institutions for one-click comparison presets
  const multiInstitutionCourses = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of courses) {
      counts.set(c.name, (counts.get(c.name) || 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, count]) => count >= 2)
      .map(([name]) => name);
  }, [courses]);

  const availableToAdd = useMemo(
    () => courses.filter((c) => !compareIds.includes(c.id)),
    [courses, compareIds]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
            Apoio à Decisão
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A] mt-1">
            Comparador de Instituições e Cursos
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-3xl">
            Compara até 3 opções lado a lado por propinas, duração, carga lectiva, vagas, acreditação INAAREES, localização e regime.
          </p>
        </div>

        {selectedCourses.length > 0 && (
          <button
            type="button"
            onClick={onClearCompare}
            className="px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg cursor-pointer self-start"
          >
            Limpar comparação
          </button>
        )}
      </div>

      {/* Quick presets for identical course across institutions */}
      {multiInstitutionCourses.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-slate-700">
            Comparar o mesmo curso entre instituições:
          </span>
          {multiInstitutionCourses.map((courseName) => (
            <button
              key={courseName}
              type="button"
              onClick={() => onSelectSameCoursePreset(courseName)}
              className="px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-[#0B1F3A] hover:text-white text-[#0B1F3A] rounded-lg transition-colors cursor-pointer"
            >
              {courseName}
            </button>
          ))}
        </div>
      )}

      {/* Selector bar if fewer than 3 */}
      {selectedCourses.length < 3 && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 shrink-0">
            <Plus className="w-4 h-4 text-[#1D4ED8]" />
            <span>Adicionar curso à tabela ({selectedCourses.length}/3):</span>
          </div>
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                onToggleCompare(e.target.value);
                e.target.value = '';
              }
            }}
            className="flex-1 text-sm bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
          >
            <option value="" disabled>
              Seleccionar curso e instituição...
            </option>
            {availableToAdd.map((c) => {
              const inst = instMap.get(c.institutionId);
              return (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.degree}) — {inst?.acronym || ''} ({inst?.municipality || ''})
                </option>
              );
            })}
          </select>
        </div>
      )}

      {selectedCourses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <GitCompare className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="text-lg font-bold text-slate-900">
            Nenhum curso seleccionado para comparação
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Usa o selector acima ou clica em &ldquo;Comparar&rdquo; em qualquer curso do catálogo para comparar até 3 instituições.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-4 w-52 text-xs font-semibold uppercase tracking-wider text-slate-500 align-top">
                    Critério de Comparação
                  </th>
                  {selectedCourses.map((c) => {
                    const inst = instMap.get(c.institutionId);
                    return (
                      <th key={c.id} className="p-4 min-w-[230px] align-top border-l border-slate-200">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-medium text-slate-500">
                              {inst?.acronym} · {inst?.type}
                            </p>
                            <p className="text-base font-bold text-[#0B1F3A] mt-0.5">{c.name}</p>
                            <p className="text-xs font-normal text-slate-600 mt-0.5">
                              {inst?.name}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleCompare(c.id)}
                            aria-label="Remover da comparação"
                            className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-600 bg-slate-50/50">
                    Área científica / Grau
                  </th>
                  {selectedCourses.map((c) => (
                    <td key={c.id} className="p-4 border-l border-slate-200 text-slate-800">
                      {areaMap.get(c.scientificAreaId)} · {c.degree}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-600 bg-slate-50/50">
                    Propina mensal
                  </th>
                  {selectedCourses.map((c) => (
                    <td
                      key={c.id}
                      className="p-4 border-l border-slate-200 font-mono tabular-nums font-bold text-[#0B1F3A]"
                    >
                      {formatKz(c.monthlyTuitionKz)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-600 bg-slate-50/50">
                    Taxa de matrícula
                  </th>
                  {selectedCourses.map((c) => (
                    <td
                      key={c.id}
                      className="p-4 border-l border-slate-200 font-mono tabular-nums text-slate-800"
                    >
                      {formatKz(c.enrollmentFeeKz, 'Isento / conforme edital')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-600 bg-slate-50/50">
                    Duração
                  </th>
                  {selectedCourses.map((c) => (
                    <td key={c.id} className="p-4 border-l border-slate-200 text-slate-800">
                      {c.durationLabel}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-600 bg-slate-50/50">
                    Carga lectiva
                  </th>
                  {selectedCourses.map((c) => (
                    <td
                      key={c.id}
                      className="p-4 border-l border-slate-200 font-mono tabular-nums text-slate-800"
                    >
                      {c.workloadHours !== null
                        ? `${c.workloadHours} horas${
                            c.academicCredits ? ` (${c.academicCredits} créd.)` : ''
                          }`
                        : 'Informação não disponibilizada oficialmente.'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-600 bg-slate-50/50">
                    Vagas anunciadas
                  </th>
                  {selectedCourses.map((c) => (
                    <td
                      key={c.id}
                      className="p-4 border-l border-slate-200 font-mono tabular-nums text-slate-900 font-semibold"
                    >
                      {c.vacancies !== null
                        ? `${c.vacancies} vagas`
                        : 'Informação não disponibilizada oficialmente.'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-600 bg-slate-50/50">
                    Acreditação INAAREES
                  </th>
                  {selectedCourses.map((c) => (
                    <td key={c.id} className="p-4 border-l border-slate-200">
                      <AccreditationIndicator status={c.inaareesStatus} />
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-600 bg-slate-50/50">
                    Regime de funcionamento
                  </th>
                  {selectedCourses.map((c) => (
                    <td key={c.id} className="p-4 border-l border-slate-200 text-slate-800">
                      {c.schedule}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-600 bg-slate-50/50">
                    Localização
                  </th>
                  {selectedCourses.map((c) => {
                    const inst = instMap.get(c.institutionId);
                    return (
                      <td key={c.id} className="p-4 border-l border-slate-200 text-xs text-slate-700">
                        <p className="font-semibold text-slate-900">{inst?.municipality}</p>
                        <p className="mt-0.5">{inst?.address}</p>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <th className="p-4 text-xs font-semibold text-slate-600 bg-slate-50/50">
                    Ficha completa
                  </th>
                  {selectedCourses.map((c) => (
                    <td key={c.id} className="p-4 border-l border-slate-200">
                      <button
                        type="button"
                        onClick={() => onSelectCourse(c.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        <span>Ver Ficha Técnica</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
