import {
  CheckCircle2,
  Edit3,
  History,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AcademicDegree,
  AccreditationStatus,
  AdminPortalData,
  AdminRole,
  AdminUserPublic,
  Course,
  CourseSchedule,
  Institution,
  InstitutionType,
  OperatingStatus,
  VacancyAnnouncement,
  VacancyStatus,
} from '../types';
import { formatKz } from '../utils/search';

interface AdminPageProps {
  onPublicDataChanged: () => void;
}

type AdminTab =
  | 'overview'
  | 'validation'
  | 'institutions'
  | 'courses'
  | 'vacancies'
  | 'reports'
  | 'users'
  | 'history';

export function AdminPage({ onPublicDataChanged }: AdminPageProps) {
  // Keep token strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AdminUserPublic | null>(null);

  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    needsBootstrap: boolean;
    envPasscodeConfigured: boolean;
  }>({ loading: true, needsBootstrap: false, envPasscodeConfigured: false });

  // Login / Bootstrap form fields
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('admin@huilaeduca.ao');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Admin Data
  const [data, setData] = useState<AdminPortalData | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [feedback, setFeedback] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Editing modals state
  const [editingInstitution, setEditingInstitution] = useState<Partial<Institution> | null>(null);
  const [editingCourse, setEditingCourse] = useState<Partial<Course> | null>(null);
  const [editingVacancy, setEditingVacancy] = useState<Partial<VacancyAnnouncement> | null>(null);

  // User creation form
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<AdminRole>('Editor de conteúdo');
  const [newUserInstId, setNewUserInstId] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((res) => {
        setAuthStatus({
          loading: false,
          needsBootstrap: Boolean(res.needsBootstrap),
          envPasscodeConfigured: Boolean(res.envPasscodeConfigured),
        });
      })
      .catch(() => {
        setAuthStatus({ loading: false, needsBootstrap: false, envPasscodeConfigured: false });
      });
  }, []);

  const loadAdminData = useCallback(async (authToken: string) => {
    try {
      const res = await fetch('/api/admin/data', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setCurrentUser(null);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AdminPortalData;
        setData(json);
      }
    } catch {
      setErrorMsg('Erro ao carregar dados administrativos.');
    }
  }, []);

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/auth/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: authName || 'Administrador Geral',
          email: authEmail,
          password: authPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Erro ao configurar conta.');
      } else {
        setToken(json.token);
        setCurrentUser(json.user);
        setAuthStatus((prev) => ({ ...prev, needsBootstrap: false }));
        await loadAdminData(json.token);
      }
    } catch {
      setAuthError('Erro de ligação ao servidor.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Falha na autenticação.');
      } else {
        setToken(json.token);
        setCurrentUser(json.user);
        setAuthPassword('');
        await loadAdminData(json.token);
      }
    } catch {
      setAuthError('Erro de ligação ao servidor.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const notify = (msg: string) => {
    setFeedback(msg);
    setErrorMsg('');
    setTimeout(() => setFeedback(''), 3500);
  };

  const apiMutate = async (url: string, method: string, body?: unknown) => {
    if (!token) return false;
    setErrorMsg('');
    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Operação rejeitada pelo servidor.');
        return false;
      }
      await loadAdminData(token);
      onPublicDataChanged();
      return true;
    } catch {
      setErrorMsg('Erro de comunicação com o servidor.');
      return false;
    }
  };

  // Analytics data
  const areaChartData = useMemo(() => {
    if (!data) return [];
    return data.scientificAreas.map((area) => ({
      name: area.name.split(' ').slice(0, 2).join(' '),
      cursos: data.allCourses.filter((c) => c.scientificAreaId === area.id).length,
    }));
  }, [data]);

  const accreditationChartData = useMemo(() => {
    if (!data) return [];
    const statuses: AccreditationStatus[] = [
      'Acreditado',
      'Em processo de avaliação',
      'Não acreditado',
      'Informação não confirmada',
    ];
    return statuses.map((s) => ({
      name: s === 'Em processo de avaliação' ? 'Em processo' : s === 'Informação não confirmada' ? 'Não confirm.' : s,
      total: data.allCourses.filter((c) => c.inaareesStatus === s).length,
    }));
  }, [data]);

  const pendingItems = useMemo(() => {
    if (!data) return { institutions: [], courses: [], vacancies: [] };
    return {
      institutions: data.allInstitutions.filter((i) => i.validationStatus !== 'published'),
      courses: data.allCourses.filter((c) => c.validationStatus !== 'published'),
      vacancies: data.allVacancies.filter((v) => v.validationStatus !== 'published'),
    };
  }, [data]);

  const totalPending =
    pendingItems.institutions.length +
    pendingItems.courses.length +
    pendingItems.vacancies.length;

  // Auth Gate
  if (!token || !currentUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="space-y-2 border-b border-slate-200 pb-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
              <Lock className="w-4 h-4" />
              <span>Área Administrativa</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">
              {authStatus.needsBootstrap
                ? 'Configuração Inicial do Administrador'
                : 'Iniciar Sessão na Gestão'}
            </h1>
            <p className="text-xs text-slate-600">
              {authStatus.needsBootstrap
                ? 'Define a conta de Administrador Geral para gerir instituições, cursos, vagas e validações.'
                : 'Acesso reservado a Administrador Geral, Editores de Conteúdo e Gestores de Instituição.'}
            </p>
          </div>

          {authStatus.loading ? (
            <p className="text-sm text-slate-500 py-4 text-center">A verificar estado de acesso...</p>
          ) : authStatus.needsBootstrap ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              {authError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {authError}
                </p>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome do Administrador Geral
                </label>
                <input
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="Ex.: Coordenação HUILA EDUCA"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  E-mail institucional *
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Palavra-passe (mín. 8 caracteres) *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                {authSubmitting ? 'A configurar...' : 'Criar conta de Administrador Geral'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              {authError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {authError}
                </p>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  E-mail de acesso
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Palavra-passe
                </label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                {authSubmitting ? 'A entrar...' : 'Entrar no painel'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const isSuperAdmin = currentUser.role === 'Administrador geral';
  const isInstitutionManager = currentUser.role === 'Gestor de instituição';

  const tabs: { id: AdminTab; label: string; show: boolean }[] = [
    { id: 'overview', label: 'Visão Geral', show: true },
    { id: 'validation', label: `Validação (${totalPending})`, show: isSuperAdmin },
    { id: 'institutions', label: 'Instituições', show: true },
    { id: 'courses', label: 'Cursos e Propinas', show: true },
    { id: 'vacancies', label: 'Vagas e Editais', show: true },
    { id: 'reports', label: `Reportes (${data?.reports.length || 0})`, show: !isInstitutionManager },
    { id: 'users', label: 'Equipa e RBAC', show: isSuperAdmin },
    { id: 'history', label: 'Histórico', show: true },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Admin Top Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
            Painel Administrativo · {currentUser.role}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A] mt-0.5">
            Gestão da Plataforma HUILA EDUCA
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Sessão activa: {currentUser.name} ({currentUser.email})
            {!isSuperAdmin &&
              ' · Alterações submetidas ficam pendentes de validação antes de publicação.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setToken(null);
            setCurrentUser(null);
            setData(null);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg self-start cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Terminar sessão</span>
        </button>
      </div>

      {/* Feedback banners */}
      {feedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm px-4 py-3 rounded-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-900 text-sm px-4 py-3 rounded-lg">
          {errorMsg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl">
        {tabs
          .filter((t) => t.show)
          .map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === t.id
                  ? 'bg-white text-[#0B1F3A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Instituições (total / publicadas)</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] mt-1">
                {data.allInstitutions.length} / {data.institutions.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Cursos registados</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#0B1F3A] mt-1">
                {data.allCourses.length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Aguardando validação</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-1">
                {totalPending}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-xs text-slate-500">Subscritores de alertas</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#1D4ED8] mt-1">
                {data.subscriptions.length}
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-sm font-bold text-[#0B1F3A] mb-4">
                Cursos por Área Científica
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={areaChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="cursos" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-sm font-bold text-[#0B1F3A] mb-4">
                Situação de Acreditação INAAREES
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={accreditationChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="total" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: VALIDATION */}
      {activeTab === 'validation' && isSuperAdmin && data && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex items-center gap-2 text-[#0B1F3A]">
            <ShieldCheck className="w-5 h-5 text-[#B48327]" />
            <h2 className="text-lg font-bold">Fila de Validação Antes da Publicação</h2>
          </div>

          {totalPending === 0 ? (
            <p className="text-sm text-slate-600 py-4">
              Todos os registos encontram-se validados e publicados.
            </p>
          ) : (
            <div className="space-y-4">
              {pendingItems.institutions.map((i) => (
                <div
                  key={i.id}
                  className="p-4 border border-amber-200 bg-amber-50/40 rounded-lg flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-semibold text-amber-800">
                      Instituição · {i.validationStatus}
                    </p>
                    <p className="text-sm font-bold text-slate-900">{i.name}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        await apiMutate('/api/admin/validate', 'POST', {
                          entityType: 'institution',
                          id: i.id,
                          status: 'published',
                        })
                      ) {
                        notify('Instituição validada e publicada.');
                      }
                    }}
                    className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Aprovar e Publicar
                  </button>
                </div>
              ))}

              {pendingItems.courses.map((c) => (
                <div
                  key={c.id}
                  className="p-4 border border-amber-200 bg-amber-50/40 rounded-lg flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-semibold text-amber-800">
                      Curso · {c.validationStatus}
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      {c.name} ({c.degree})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        await apiMutate('/api/admin/validate', 'POST', {
                          entityType: 'course',
                          id: c.id,
                          status: 'published',
                        })
                      ) {
                        notify('Curso validado e publicado.');
                      }
                    }}
                    className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Aprovar e Publicar
                  </button>
                </div>
              ))}

              {pendingItems.vacancies.map((v) => (
                <div
                  key={v.id}
                  className="p-4 border border-amber-200 bg-amber-50/40 rounded-lg flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-semibold text-amber-800">
                      Vaga · {v.validationStatus}
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      Ano {v.academicYear} ({v.vacanciesCount ?? 'N/D'} vagas)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        await apiMutate('/api/admin/validate', 'POST', {
                          entityType: 'vacancy',
                          id: v.id,
                          status: 'published',
                        })
                      ) {
                        notify('Anúncio de vagas validado e publicado.');
                      }
                    }}
                    className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Aprovar e Publicar
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: INSTITUTIONS */}
      {activeTab === 'institutions' && data && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Instituições Cadastradas</h2>
            {!isInstitutionManager && (
              <button
                type="button"
                onClick={() =>
                  setEditingInstitution({
                    name: '',
                    acronym: '',
                    type: 'Privada',
                    municipality: 'Lubango',
                    address: '',
                    coordinates: { lat: -14.9172, lng: 13.4925 },
                    phone: '',
                    whatsapp: '',
                    email: '',
                    website: '',
                    operatingStatus: 'Em funcionamento',
                    institutionalEvaluation: 'Informação não disponibilizada oficialmente.',
                    description: '',
                    officialSource: '',
                    isDemoData: false,
                    validationStatus: isSuperAdmin ? 'published' : 'pending_review',
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nova instituição</span>
              </button>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="p-3">Instituição</th>
                  <th className="p-3">Tipo / Município</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3">Publicação</th>
                  <th className="p-3 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.allInstitutions.map((inst) => (
                  <tr key={inst.id}>
                    <td className="p-3 font-semibold text-slate-900">
                      {inst.name} ({inst.acronym})
                    </td>
                    <td className="p-3 text-slate-600">
                      {inst.type} · {inst.municipality}
                    </td>
                    <td className="p-3 text-slate-700">{inst.operatingStatus}</td>
                    <td className="p-3 font-mono text-xs text-slate-700">{inst.validationStatus}</td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setEditingInstitution(inst)}
                        className="p-1.5 text-slate-600 hover:text-[#1D4ED8] cursor-pointer"
                        aria-label="Editar instituição"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (
                              await apiMutate(`/api/admin/institutions/${inst.id}`, 'DELETE')
                            ) {
                              notify('Instituição removida.');
                            }
                          }}
                          className="p-1.5 text-slate-600 hover:text-red-700 cursor-pointer"
                          aria-label="Remover instituição"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: COURSES */}
      {activeTab === 'courses' && data && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Cursos, Propinas e Acreditação</h2>
            <button
              type="button"
              onClick={() =>
                setEditingCourse({
                  name: '',
                  scientificAreaId: data.scientificAreas[0]?.id || 'area-eng',
                  degree: 'Licenciatura',
                  institutionId:
                    currentUser.institutionId || data.allInstitutions[0]?.id || '',
                  schedule: 'Diurno',
                  vacancies: null,
                  durationYears: 4,
                  durationLabel: '4 anos (8 semestres)',
                  workloadHours: null,
                  academicCredits: null,
                  enrollmentFeeKz: null,
                  monthlyTuitionKz: null,
                  inaareesStatus: 'Informação não confirmada',
                  institutionalEvaluation: 'Informação não disponibilizada oficialmente.',
                  curriculumSummary: [],
                  accessRequirements: 'Informação não disponibilizada oficialmente.',
                  officialSource: '',
                  isDemoData: false,
                  validationStatus: isSuperAdmin ? 'published' : 'pending_review',
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo curso</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="p-3">Curso</th>
                  <th className="p-3">Instituição</th>
                  <th className="p-3 text-right">Propina</th>
                  <th className="p-3">INAAREES</th>
                  <th className="p-3">Estado</th>
                  <th className="p-3 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.allCourses.map((c) => {
                  const inst = data.allInstitutions.find((i) => i.id === c.institutionId);
                  return (
                    <tr key={c.id}>
                      <td className="p-3 font-semibold text-slate-900">
                        {c.name} ({c.degree})
                      </td>
                      <td className="p-3 text-slate-600">{inst?.acronym}</td>
                      <td className="p-3 text-right font-mono tabular-nums">
                        {formatKz(c.monthlyTuitionKz)}
                      </td>
                      <td className="p-3 text-xs">{c.inaareesStatus}</td>
                      <td className="p-3 font-mono text-xs">{c.validationStatus}</td>
                      <td className="p-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => setEditingCourse(c)}
                          className="p-1.5 text-slate-600 hover:text-[#1D4ED8] cursor-pointer"
                          aria-label="Editar curso"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {(isSuperAdmin || isInstitutionManager) && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (await apiMutate(`/api/admin/courses/${c.id}`, 'DELETE')) {
                                notify('Curso removido.');
                              }
                            }}
                            className="p-1.5 text-slate-600 hover:text-red-700 cursor-pointer"
                            aria-label="Remover curso"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: VACANCIES */}
      {activeTab === 'vacancies' && data && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Gestão de Vagas e Candidaturas</h2>
            <button
              type="button"
              onClick={() =>
                setEditingVacancy({
                  courseId: data.allCourses[0]?.id || '',
                  vacanciesCount: null,
                  academicYear: '2026/2027',
                  applicationPeriod: '',
                  accessRequirements: '',
                  requiredDocuments: [],
                  registrationFeeKz: null,
                  officialLink: '',
                  status: 'Por confirmar',
                  officialSource: '',
                  isDemoData: false,
                  validationStatus: isSuperAdmin ? 'published' : 'pending_review',
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Anunciar vaga</span>
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="p-3">Curso / Instituição</th>
                  <th className="p-3">Ano / Período</th>
                  <th className="p-3 text-right">Vagas</th>
                  <th className="p-3">Candidatura</th>
                  <th className="p-3">Publicação</th>
                  <th className="p-3 text-right">Acções</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.allVacancies.map((v) => {
                  const c = data.allCourses.find((x) => x.id === v.courseId);
                  const inst = data.allInstitutions.find((i) => i.id === v.institutionId);
                  return (
                    <tr key={v.id}>
                      <td className="p-3 font-semibold text-slate-900">
                        {c?.name || v.courseId} — {inst?.acronym}
                      </td>
                      <td className="p-3 text-xs text-slate-600">
                        {v.academicYear} · {v.applicationPeriod}
                      </td>
                      <td className="p-3 text-right font-mono tabular-nums">
                        {v.vacanciesCount ?? 'N/D'}
                      </td>
                      <td className="p-3 text-xs font-semibold">{v.status}</td>
                      <td className="p-3 font-mono text-xs">{v.validationStatus}</td>
                      <td className="p-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => setEditingVacancy(v)}
                          className="p-1.5 text-slate-600 hover:text-[#1D4ED8] cursor-pointer"
                          aria-label="Editar vaga"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {(isSuperAdmin || isInstitutionManager) && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (await apiMutate(`/api/admin/vacancies/${v.id}`, 'DELETE')) {
                                notify('Anúncio de vaga removido.');
                              }
                            }}
                            className="p-1.5 text-slate-600 hover:text-red-700 cursor-pointer"
                            aria-label="Remover vaga"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: REPORTS & MESSAGES */}
      {activeTab === 'reports' && data && !isInstitutionManager && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0B1F3A]">
              Comunicações de Informação Incorrecta
            </h2>
            {data.reports.length === 0 ? (
              <p className="text-sm text-slate-500">Nenhuma comunicação recebida até ao momento.</p>
            ) : (
              <div className="space-y-3">
                {data.reports.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-slate-500">
                        {r.targetName} · Por {r.reporterName} ({r.createdAt.slice(0, 10)})
                      </p>
                      <p className="text-sm text-slate-900">{r.description}</p>
                      {r.suggestedSource && (
                        <p className="text-xs text-slate-600">Fonte sugerida: {r.suggestedSource}</p>
                      )}
                    </div>
                    <select
                      value={r.status}
                      onChange={async (e) => {
                        if (
                          await apiMutate(`/api/admin/reports/${r.id}`, 'PATCH', {
                            status: e.target.value,
                          })
                        ) {
                          notify('Estado do reporte actualizado.');
                        }
                      }}
                      className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold"
                    >
                      <option value="Pendente">Pendente</option>
                      <option value="Em análise">Em análise</option>
                      <option value="Corrigido">Corrigido</option>
                      <option value="Rejeitado">Rejeitado</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>

          {isSuperAdmin && (
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h3 className="text-base font-bold text-[#0B1F3A]">
                  Alertas de Vagas ({data.subscriptions.length})
                </h3>
                {data.subscriptions.slice(0, 10).map((s) => (
                  <div key={s.id} className="text-xs border-b border-slate-100 pb-2">
                    <p className="font-semibold text-slate-800">
                      {s.studentName} · {s.contactEmail}
                    </p>
                    <p className="text-slate-500">
                      {s.areaInterest} · {s.municipality}
                    </p>
                  </div>
                ))}
                {data.subscriptions.length === 0 && (
                  <p className="text-xs text-slate-500">Sem subscritores registados.</p>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h3 className="text-base font-bold text-[#0B1F3A]">
                  Mensagens de Contacto ({data.contactMessages.length})
                </h3>
                {data.contactMessages.slice(0, 10).map((m) => (
                  <div key={m.id} className="text-xs border-b border-slate-100 pb-2">
                    <p className="font-semibold text-slate-800">
                      {m.name} ({m.email}) — {m.subject}
                    </p>
                    <p className="text-slate-600 mt-0.5">{m.message}</p>
                  </div>
                ))}
                {data.contactMessages.length === 0 && (
                  <p className="text-xs text-slate-500">Sem mensagens recebidas.</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: USERS & RBAC */}
      {activeTab === 'users' && isSuperAdmin && data && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#0B1F3A]">
              <Users className="w-5 h-5 text-[#B48327]" />
              <h2 className="text-base font-bold">Criar Conta de Equipa</h2>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await apiMutate('/api/admin/users', 'POST', {
                  name: newUserName,
                  email: newUserEmail,
                  role: newUserRole,
                  institutionId:
                    newUserRole === 'Gestor de instituição' ? newUserInstId : undefined,
                  password: newUserPassword,
                });
                if (ok) {
                  setNewUserName('');
                  setNewUserEmail('');
                  setNewUserPassword('');
                  notify('Conta de utilizador criada com sucesso.');
                }
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                placeholder="Nome completo"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="email"
                required
                placeholder="E-mail institucional"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value as AdminRole)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Editor de conteúdo">Editor de conteúdo</option>
                <option value="Gestor de instituição">Gestor de instituição</option>
                <option value="Administrador geral">Administrador geral</option>
              </select>

              {newUserRole === 'Gestor de instituição' && (
                <select
                  required
                  value={newUserInstId}
                  onChange={(e) => setNewUserInstId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Seleccionar instituição...</option>
                  {data.allInstitutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.acronym} — {i.name}
                    </option>
                  ))}
                </select>
              )}

              <input
                type="password"
                required
                minLength={8}
                placeholder="Palavra-passe inicial (mín. 8 caracteres)"
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="w-full py-2.5 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Adicionar membro
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0B1F3A]">Utilizadores Registados</h2>
            <div className="divide-y divide-slate-100 text-sm">
              {data.users.map((u) => (
                <div key={u.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#0B1F3A]">{u.role}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: UPDATE HISTORY */}
      {activeTab === 'history' && data && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#0B1F3A]">
            <History className="w-5 h-5 text-[#B48327]" />
            <h2 className="text-lg font-bold">Histórico de Actualizações</h2>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {data.recentUpdates.map((upd) => (
              <div key={upd.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900">{upd.entityName}</p>
                  <p className="text-slate-600 mt-0.5">{upd.summary}</p>
                </div>
                <div className="text-slate-500 sm:text-right shrink-0">
                  <p>{upd.actorName} ({upd.actorRole})</p>
                  <p className="font-mono">{upd.timestamp.slice(0, 16).replace('T', ' ')}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: EDIT / CREATE INSTITUTION */}
      {editingInstitution && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 space-y-4 my-8">
            <h3 className="text-lg font-bold text-[#0B1F3A]">
              {editingInstitution.id ? 'Editar Instituição' : 'Nova Instituição'}
            </h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const isEdit = Boolean(editingInstitution.id);
                const ok = await apiMutate(
                  isEdit
                    ? `/api/admin/institutions/${editingInstitution.id}`
                    : '/api/admin/institutions',
                  isEdit ? 'PUT' : 'POST',
                  editingInstitution
                );
                if (ok) {
                  setEditingInstitution(null);
                  notify('Registo institucional guardado.');
                }
              }}
              className="grid sm:grid-cols-2 gap-3 text-xs"
            >
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Nome oficial *</label>
                <input
                  required
                  value={editingInstitution.name || ''}
                  onChange={(e) =>
                    setEditingInstitution({ ...editingInstitution, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Sigla *</label>
                <input
                  required
                  value={editingInstitution.acronym || ''}
                  onChange={(e) =>
                    setEditingInstitution({ ...editingInstitution, acronym: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Natureza</label>
                <select
                  value={editingInstitution.type || 'Pública'}
                  onChange={(e) =>
                    setEditingInstitution({
                      ...editingInstitution,
                      type: e.target.value as InstitutionType,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Pública">Pública</option>
                  <option value="Privada">Privada</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Município</label>
                <input
                  value={editingInstitution.municipality || ''}
                  onChange={(e) =>
                    setEditingInstitution({ ...editingInstitution, municipality: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Estado</label>
                <select
                  value={editingInstitution.operatingStatus || 'Em funcionamento'}
                  onChange={(e) =>
                    setEditingInstitution({
                      ...editingInstitution,
                      operatingStatus: e.target.value as OperatingStatus,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Em funcionamento">Em funcionamento</option>
                  <option value="Em reestruturação">Em reestruturação</option>
                  <option value="Informação não confirmada">Informação não confirmada</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Endereço</label>
                <input
                  value={editingInstitution.address || ''}
                  onChange={(e) =>
                    setEditingInstitution({ ...editingInstitution, address: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={editingInstitution.coordinates?.lat ?? -14.9172}
                  onChange={(e) =>
                    setEditingInstitution({
                      ...editingInstitution,
                      coordinates: {
                        lat: Number(e.target.value),
                        lng: editingInstitution.coordinates?.lng ?? 13.4925,
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={editingInstitution.coordinates?.lng ?? 13.4925}
                  onChange={(e) =>
                    setEditingInstitution({
                      ...editingInstitution,
                      coordinates: {
                        lat: editingInstitution.coordinates?.lat ?? -14.9172,
                        lng: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Telefone</label>
                <input
                  value={editingInstitution.phone || ''}
                  onChange={(e) =>
                    setEditingInstitution({ ...editingInstitution, phone: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Website oficial</label>
                <input
                  value={editingInstitution.website || ''}
                  onChange={(e) =>
                    setEditingInstitution({ ...editingInstitution, website: e.target.value })
                  }
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Fonte oficial</label>
                <input
                  value={editingInstitution.officialSource || ''}
                  onChange={(e) =>
                    setEditingInstitution({ ...editingInstitution, officialSource: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingInstitution(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B1F3A] text-white font-semibold rounded-lg cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT / CREATE COURSE */}
      {editingCourse && data && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 space-y-4 my-8">
            <h3 className="text-lg font-bold text-[#0B1F3A]">
              {editingCourse.id ? 'Editar Curso' : 'Novo Curso'}
            </h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const isEdit = Boolean(editingCourse.id);
                const ok = await apiMutate(
                  isEdit ? `/api/admin/courses/${editingCourse.id}` : '/api/admin/courses',
                  isEdit ? 'PUT' : 'POST',
                  editingCourse
                );
                if (ok) {
                  setEditingCourse(null);
                  notify('Curso guardado.');
                }
              }}
              className="grid sm:grid-cols-2 gap-3 text-xs"
            >
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Nome do curso *</label>
                <input
                  required
                  value={editingCourse.name || ''}
                  onChange={(e) => setEditingCourse({ ...editingCourse, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Instituição</label>
                <select
                  disabled={isInstitutionManager || Boolean(editingCourse.id)}
                  value={editingCourse.institutionId || ''}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, institutionId: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {data.allInstitutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.acronym} — {i.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Área científica</label>
                <select
                  value={editingCourse.scientificAreaId || ''}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, scientificAreaId: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {data.scientificAreas.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Grau académico</label>
                <select
                  value={editingCourse.degree || 'Licenciatura'}
                  onChange={(e) =>
                    setEditingCourse({
                      ...editingCourse,
                      degree: e.target.value as AcademicDegree,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Licenciatura">Licenciatura</option>
                  <option value="Mestrado">Mestrado</option>
                  <option value="Pós-Graduação">Pós-Graduação</option>
                  <option value="Bacharelato">Bacharelato</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Regime</label>
                <select
                  value={editingCourse.schedule || 'Diurno'}
                  onChange={(e) =>
                    setEditingCourse({
                      ...editingCourse,
                      schedule: e.target.value as CourseSchedule,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Diurno">Diurno</option>
                  <option value="Pós-laboral">Pós-laboral</option>
                  <option value="Diurno e Pós-laboral">Diurno e Pós-laboral</option>
                  <option value="Semipresencial">Semipresencial</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Propina mensal (Kz) — vazio se N/D
                </label>
                <input
                  type="number"
                  value={editingCourse.monthlyTuitionKz ?? ''}
                  onChange={(e) =>
                    setEditingCourse({
                      ...editingCourse,
                      monthlyTuitionKz: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Vagas anunciadas</label>
                <input
                  type="number"
                  value={editingCourse.vacancies ?? ''}
                  onChange={(e) =>
                    setEditingCourse({
                      ...editingCourse,
                      vacancies: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Acreditação INAAREES
                </label>
                <select
                  value={editingCourse.inaareesStatus || 'Informação não confirmada'}
                  onChange={(e) =>
                    setEditingCourse({
                      ...editingCourse,
                      inaareesStatus: e.target.value as AccreditationStatus,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Acreditado">Acreditado</option>
                  <option value="Em processo de avaliação">Em processo de avaliação</option>
                  <option value="Não acreditado">Não acreditado</option>
                  <option value="Informação não confirmada">Informação não confirmada</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Duração (texto)</label>
                <input
                  value={editingCourse.durationLabel || ''}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, durationLabel: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Fonte oficial</label>
                <input
                  value={editingCourse.officialSource || ''}
                  onChange={(e) =>
                    setEditingCourse({ ...editingCourse, officialSource: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingCourse(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B1F3A] text-white font-semibold rounded-lg cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT / CREATE VACANCY */}
      {editingVacancy && data && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 space-y-4 my-8">
            <h3 className="text-lg font-bold text-[#0B1F3A]">
              {editingVacancy.id ? 'Editar Anúncio de Vaga' : 'Novo Anúncio de Vaga'}
            </h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const isEdit = Boolean(editingVacancy.id);
                const ok = await apiMutate(
                  isEdit ? `/api/admin/vacancies/${editingVacancy.id}` : '/api/admin/vacancies',
                  isEdit ? 'PUT' : 'POST',
                  editingVacancy
                );
                if (ok) {
                  setEditingVacancy(null);
                  notify('Anúncio de vaga guardado.');
                }
              }}
              className="grid sm:grid-cols-2 gap-3 text-xs"
            >
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Curso</label>
                <select
                  disabled={Boolean(editingVacancy.id)}
                  value={editingVacancy.courseId || ''}
                  onChange={(e) =>
                    setEditingVacancy({ ...editingVacancy, courseId: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {data.allCourses.map((c) => {
                    const inst = data.allInstitutions.find((i) => i.id === c.institutionId);
                    return (
                      <option key={c.id} value={c.id}>
                        {c.name} — {inst?.acronym}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Ano académico</label>
                <input
                  value={editingVacancy.academicYear || ''}
                  onChange={(e) =>
                    setEditingVacancy({ ...editingVacancy, academicYear: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Estado</label>
                <select
                  value={editingVacancy.status || 'Por confirmar'}
                  onChange={(e) =>
                    setEditingVacancy({
                      ...editingVacancy,
                      status: e.target.value as VacancyStatus,
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Aberta">Aberta</option>
                  <option value="Por confirmar">Por confirmar</option>
                  <option value="Encerrada">Encerrada</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nº de vagas</label>
                <input
                  type="number"
                  value={editingVacancy.vacanciesCount ?? ''}
                  onChange={(e) =>
                    setEditingVacancy({
                      ...editingVacancy,
                      vacanciesCount: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Taxa inscrição (Kz)</label>
                <input
                  type="number"
                  value={editingVacancy.registrationFeeKz ?? ''}
                  onChange={(e) =>
                    setEditingVacancy({
                      ...editingVacancy,
                      registrationFeeKz: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">
                  Período de candidatura
                </label>
                <input
                  value={editingVacancy.applicationPeriod || ''}
                  onChange={(e) =>
                    setEditingVacancy({ ...editingVacancy, applicationPeriod: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">
                  Link oficial de candidatura
                </label>
                <input
                  value={editingVacancy.officialLink || ''}
                  onChange={(e) =>
                    setEditingVacancy({ ...editingVacancy, officialLink: e.target.value })
                  }
                  placeholder="https://..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingVacancy(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0B1F3A] text-white font-semibold rounded-lg cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
