export type InstitutionType = 'Pública' | 'Privada';

export type OperatingStatus =
  | 'Em funcionamento'
  | 'Em reestruturação'
  | 'Informação não confirmada';

export type AccreditationStatus =
  | 'Acreditado'
  | 'Não acreditado'
  | 'Em processo de avaliação'
  | 'Informação não confirmada';

export type AcademicDegree =
  | 'Licenciatura'
  | 'Mestrado'
  | 'Pós-Graduação'
  | 'Bacharelato';

export type CourseSchedule =
  | 'Diurno'
  | 'Pós-laboral'
  | 'Diurno e Pós-laboral'
  | 'Semipresencial';

export type VacancyStatus = 'Aberta' | 'Encerrada' | 'Por confirmar';

export type ValidationStatus = 'published' | 'pending_review' | 'draft';

export type AdminRole =
  | 'Administrador geral'
  | 'Editor de conteúdo'
  | 'Gestor de instituição';

export interface ScientificArea {
  id: string;
  name: string;
  description: string;
}

export interface Institution {
  id: string;
  name: string;
  acronym: string;
  type: InstitutionType;
  municipality: string;
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  operatingStatus: OperatingStatus;
  institutionalEvaluation: string;
  description: string;
  imageUrl: string;
  officialSource: string;
  lastUpdated: string;
  validationStatus: ValidationStatus;
  isDemoData: boolean;
}

export interface Course {
  id: string;
  name: string;
  scientificAreaId: string;
  degree: AcademicDegree;
  institutionId: string;
  schedule: CourseSchedule;
  vacancies: number | null;
  durationYears: number | null;
  durationLabel: string;
  workloadHours: number | null;
  academicCredits: number | null;
  enrollmentFeeKz: number | null;
  monthlyTuitionKz: number | null;
  inaareesStatus: AccreditationStatus;
  institutionalEvaluation: string;
  curriculumSummary: string[];
  accessRequirements: string;
  officialSource: string;
  lastUpdated: string;
  validationStatus: ValidationStatus;
  isDemoData: boolean;
}

export interface VacancyAnnouncement {
  id: string;
  institutionId: string;
  courseId: string;
  vacanciesCount: number | null;
  academicYear: string;
  applicationPeriod: string;
  accessRequirements: string;
  requiredDocuments: string[];
  registrationFeeKz: number | null;
  officialLink: string;
  status: VacancyStatus;
  officialSource: string;
  lastUpdated: string;
  validationStatus: ValidationStatus;
  isDemoData: boolean;
}

export interface UpdateHistoryEntry {
  id: string;
  entityType: 'institution' | 'course' | 'vacancy' | 'user' | 'report';
  entityId: string;
  entityName: string;
  action: 'create' | 'update' | 'approve' | 'delete';
  actorName: string;
  actorRole: AdminRole;
  summary: string;
  timestamp: string;
}

export interface InaccuracyReport {
  id: string;
  targetType: 'institution' | 'course' | 'vacancy' | 'geral';
  targetId: string;
  targetName: string;
  reporterName: string;
  reporterEmail: string;
  description: string;
  suggestedSource: string;
  status: 'Pendente' | 'Em análise' | 'Corrigido' | 'Rejeitado';
  createdAt: string;
}

export interface VacancyAlertSubscription {
  id: string;
  studentName: string;
  contactEmail: string;
  areaInterest: string;
  municipality: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface AdminUserPublic {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  institutionId?: string;
  createdAt: string;
}

export interface PublicPortalData {
  scientificAreas: ScientificArea[];
  institutions: Institution[];
  courses: Course[];
  vacancies: VacancyAnnouncement[];
  recentUpdates: UpdateHistoryEntry[];
}

export interface AdminPortalData extends PublicPortalData {
  allInstitutions: Institution[];
  allCourses: Course[];
  allVacancies: VacancyAnnouncement[];
  reports: InaccuracyReport[];
  subscriptions: VacancyAlertSubscription[];
  contactMessages: ContactMessage[];
  users: AdminUserPublic[];
}
