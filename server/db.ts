import fs from 'fs';
import path from 'path';
import {
  AdminRole,
  AdminUserPublic,
  ContactMessage,
  Course,
  InaccuracyReport,
  Institution,
  ScientificArea,
  UpdateHistoryEntry,
  VacancyAlertSubscription,
  VacancyAnnouncement,
} from '../src/types.js';
import {
  SEED_COURSES,
  SEED_INSTITUTIONS,
  SEED_SCIENTIFIC_AREAS,
  SEED_UPDATES,
  SEED_VACANCIES,
} from './seedData.js';

export interface StoredAdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  institutionId?: string;
  passwordHash: string;
  createdAt: string;
}

export interface DatabaseState {
  scientificAreas: ScientificArea[];
  institutions: Institution[];
  courses: Course[];
  vacancies: VacancyAnnouncement[];
  updates: UpdateHistoryEntry[];
  reports: InaccuracyReport[];
  subscriptions: VacancyAlertSubscription[];
  contactMessages: ContactMessage[];
  users: StoredAdminUser[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'huila_educa_db.json');

function createInitialState(): DatabaseState {
  return {
    scientificAreas: SEED_SCIENTIFIC_AREAS,
    institutions: SEED_INSTITUTIONS,
    courses: SEED_COURSES,
    vacancies: SEED_VACANCIES,
    updates: SEED_UPDATES,
    reports: [],
    subscriptions: [],
    contactMessages: [],
    users: [],
  };
}

let cachedState: DatabaseState | null = null;

export function loadDatabase(): DatabaseState {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<DatabaseState>;
      cachedState = {
        scientificAreas: parsed.scientificAreas ?? SEED_SCIENTIFIC_AREAS,
        institutions: parsed.institutions ?? SEED_INSTITUTIONS,
        courses: parsed.courses ?? SEED_COURSES,
        vacancies: parsed.vacancies ?? SEED_VACANCIES,
        updates: parsed.updates ?? SEED_UPDATES,
        reports: parsed.reports ?? [],
        subscriptions: parsed.subscriptions ?? [],
        contactMessages: parsed.contactMessages ?? [],
        users: parsed.users ?? [],
      };
      return cachedState;
    }
  } catch (err) {
    console.error('Erro ao ler base de dados local, iniciando com dados demonstrativos:', err);
  }
  cachedState = createInitialState();
  saveDatabase(cachedState);
  return cachedState;
}

export function saveDatabase(state: DatabaseState): void {
  cachedState = state;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function toPublicUser(user: StoredAdminUser): AdminUserPublic {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    institutionId: user.institutionId,
    createdAt: user.createdAt,
  };
}
