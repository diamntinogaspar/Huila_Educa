/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { ArrowRight, GitCompare, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { AppRoute, Header } from './components/Header';
import { ReportInaccuracyModal } from './components/ReportInaccuracyModal';
import { AdminPage } from './pages/AdminPage';
import { ComparePage } from './pages/ComparePage';
import { CourseDetailView, CourseFilterPreset, CoursesPage } from './pages/CoursesPage';
import { HomePage } from './pages/HomePage';
import { InstitutionalPages } from './pages/InstitutionalPages';
import { InstitutionDetailView, InstitutionsPage } from './pages/InstitutionsPage';
import { MapPage } from './pages/MapPage';
import { VacanciesPage } from './pages/VacanciesPage';
import {
  SEED_COURSES,
  SEED_INSTITUTIONS,
  SEED_SCIENTIFIC_AREAS,
  SEED_UPDATES,
  SEED_VACANCIES,
} from './data/seedData';
import { Course, PublicPortalData } from './types';

const FAVORITES_KEY = 'huila_educa_favorites_v1';
const COMPARE_KEY = 'huila_educa_compare_v1';

const FALLBACK_PORTAL_DATA: PublicPortalData = {
  scientificAreas: SEED_SCIENTIFIC_AREAS,
  institutions: SEED_INSTITUTIONS,
  courses: SEED_COURSES,
  vacancies: SEED_VACANCIES,
  recentUpdates: SEED_UPDATES,
};

export default function App() {
  const [data, setData] = useState<PublicPortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string>('');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [courseFilterPreset, setCourseFilterPreset] = useState<CourseFilterPreset | undefined>(
    undefined
  );

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(COMPARE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [reportModalTarget, setReportModalTarget] = useState<{
    open: boolean;
    target?: {
      targetType: 'institution' | 'course' | 'vacancy' | 'geral';
      targetId: string;
      targetName: string;
    };
  }>({ open: false });

  const fetchPortalData = useCallback(async () => {
    try {
      const res = await fetch('/api/public/data');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('Servidor API indisponível');
      }
      const json = (await res.json()) as PublicPortalData;
      setData(json);
      setLoadError('');

      // Deep link support (?curso=...)
      const params = new URLSearchParams(window.location.search);
      const cursoParam = params.get('curso');
      if (cursoParam && json.courses.some((c) => c.id === cursoParam)) {
        setSelectedCourseId(cursoParam);
        setRoute('course-detail');
      }
    } catch {
      // Fallback to bundled demonstration dataset so the portal always loads cleanly
      setData(FALLBACK_PORTAL_DATA);
      setLoadError('');
      const params = new URLSearchParams(window.location.search);
      const cursoParam = params.get('curso');
      if (cursoParam && FALLBACK_PORTAL_DATA.courses.some((c) => c.id === cursoParam)) {
        setSelectedCourseId(cursoParam);
        setRoute('course-detail');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPortalData();
  }, [fetchPortalData]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteIds));
    } catch {
      // ignore storage errors
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(compareIds));
    } catch {
      // ignore storage errors
    }
  }, [compareIds]);

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    if (nextRoute !== 'courses') {
      setCourseFilterPreset(undefined);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectInstitution = (id: string) => {
    setSelectedInstitutionId(id);
    setRoute('institution-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCourse = (id: string) => {
    setSelectedCourseId(id);
    setRoute('course-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFavorite = (courseId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleToggleCompare = (courseId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(courseId)) return prev.filter((id) => id !== courseId);
      if (prev.length >= 3) {
        return [...prev.slice(1), courseId];
      }
      return [...prev, courseId];
    });
  };

  const handleCompareSameCourse = (course: Course) => {
    if (!data) return;
    const matching = data.courses
      .filter((c) => c.name.toLowerCase() === course.name.toLowerCase())
      .map((c) => c.id)
      .slice(0, 3);
    setCompareIds(matching.length > 0 ? matching : [course.id]);
    navigate('compare');
  };

  const handleSelectSameCoursePreset = (courseName: string) => {
    if (!data) return;
    const matching = data.courses
      .filter((c) => c.name.toLowerCase() === courseName.toLowerCase())
      .map((c) => c.id)
      .slice(0, 3);
    setCompareIds(matching);
  };

  const handleSearchSubmit = (filters: {
    query: string;
    institutionId: string;
    onlyOpenVacancies: boolean;
  }) => {
    setCourseFilterPreset(filters);
    setRoute('courses');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeInstitution = data?.institutions.find((i) => i.id === selectedInstitutionId);
  const activeCourse = data?.courses.find((c) => c.id === selectedCourseId);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header currentRoute={route} onNavigate={navigate} />

      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#0B1F3A] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm text-slate-600">A carregar dados do ensino superior da Huíla...</p>
          </div>
        ) : loadError || !data ? (
          <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
            <p className="text-base font-semibold text-red-800">{loadError}</p>
            <button
              type="button"
              onClick={fetchPortalData}
              className="px-5 py-2 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        ) : (
          <>
            {route === 'home' && (
              <HomePage
                institutions={data.institutions}
                courses={data.courses}
                scientificAreas={data.scientificAreas}
                vacancies={data.vacancies}
                favoriteIds={favoriteIds}
                compareIds={compareIds}
                onToggleFavorite={handleToggleFavorite}
                onToggleCompare={handleToggleCompare}
                onNavigate={navigate}
                onSelectCourse={handleSelectCourse}
                onSelectInstitution={handleSelectInstitution}
                onSearchSubmit={handleSearchSubmit}
              />
            )}

            {route === 'institutions' && (
              <InstitutionsPage
                institutions={data.institutions}
                courses={data.courses}
                scientificAreas={data.scientificAreas}
                onSelectInstitution={handleSelectInstitution}
              />
            )}

            {route === 'institution-detail' && activeInstitution && (
              <InstitutionDetailView
                institution={activeInstitution}
                allInstitutions={data.institutions}
                courses={data.courses}
                scientificAreas={data.scientificAreas}
                vacancies={data.vacancies}
                onBack={() => navigate('institutions')}
                onSelectCourse={handleSelectCourse}
                onReport={(target) => setReportModalTarget({ open: true, target })}
              />
            )}

            {route === 'courses' && (
              <CoursesPage
                courses={data.courses}
                institutions={data.institutions}
                scientificAreas={data.scientificAreas}
                vacancies={data.vacancies}
                favoriteIds={favoriteIds}
                compareIds={compareIds}
                initialPreset={courseFilterPreset}
                onToggleFavorite={handleToggleFavorite}
                onToggleCompare={handleToggleCompare}
                onSelectCourse={handleSelectCourse}
                onSelectInstitution={handleSelectInstitution}
              />
            )}

            {route === 'course-detail' && activeCourse && (
              <CourseDetailView
                course={activeCourse}
                institution={data.institutions.find((i) => i.id === activeCourse.institutionId)}
                allInstitutions={data.institutions}
                allCourses={data.courses}
                area={data.scientificAreas.find((a) => a.id === activeCourse.scientificAreaId)}
                isFavorite={favoriteIds.includes(activeCourse.id)}
                isComparing={compareIds.includes(activeCourse.id)}
                onToggleFavorite={handleToggleFavorite}
                onToggleCompare={handleToggleCompare}
                onCompareSameCourse={handleCompareSameCourse}
                onBack={() => navigate('courses')}
                onSelectInstitution={handleSelectInstitution}
                onReport={(target) => setReportModalTarget({ open: true, target })}
              />
            )}

            {route === 'vacancies' && (
              <VacanciesPage
                vacancies={data.vacancies}
                courses={data.courses}
                institutions={data.institutions}
                onSelectCourse={handleSelectCourse}
                onSelectInstitution={handleSelectInstitution}
              />
            )}

            {route === 'compare' && (
              <ComparePage
                courses={data.courses}
                institutions={data.institutions}
                scientificAreas={data.scientificAreas}
                compareIds={compareIds}
                onToggleCompare={handleToggleCompare}
                onClearCompare={() => setCompareIds([])}
                onSelectCourse={handleSelectCourse}
                onSelectSameCoursePreset={handleSelectSameCoursePreset}
              />
            )}

            {route === 'map' && (
              <MapPage
                institutions={data.institutions}
                courses={data.courses}
                onSelectInstitution={handleSelectInstitution}
              />
            )}

            {(route === 'about' ||
              route === 'faq' ||
              route === 'sources' ||
              route === 'privacy' ||
              route === 'terms' ||
              route === 'contact') && (
              <InstitutionalPages
                route={route}
                onNavigate={navigate}
                onOpenReport={() => setReportModalTarget({ open: true })}
              />
            )}

            {route === 'admin' && <AdminPage onPublicDataChanged={fetchPortalData} />}
          </>
        )}
      </main>

      {/* Floating Compare Bar when student has selected courses (not shown on compare/admin pages) */}
      {compareIds.length > 0 && route !== 'compare' && route !== 'admin' && (
        <div className="fixed bottom-4 right-4 z-30 bg-[#0B1F3A] text-white border border-[#132F54] rounded-xl shadow-lg px-4 py-3 flex items-center gap-4 no-print">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <GitCompare className="w-4 h-4 text-[#E3BE6E]" />
            <span>{compareIds.length}/3 curso(s) na comparação</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('compare')}
            className="px-3 py-1.5 bg-white text-[#0B1F3A] text-xs font-bold rounded-md inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Comparar</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCompareIds([])}
            aria-label="Limpar comparação"
            className="text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <Footer
        onNavigate={navigate}
        onOpenReport={() => setReportModalTarget({ open: true })}
      />

      <ReportInaccuracyModal
        open={reportModalTarget.open}
        defaultTarget={reportModalTarget.target}
        onClose={() => setReportModalTarget({ open: false })}
      />
    </div>
  );
}
