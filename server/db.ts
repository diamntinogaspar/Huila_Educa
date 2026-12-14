import fs from 'fs';
import path from 'path';
import type {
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
} from '../src/types.ts';
import {
  SEED_COURSES,
  SEED_INSTITUTIONS,
  SEED_SCIENTIFIC_AREAS,
  SEED_UPDATES,
  SEED_VACANCIES,
} from './seedData.ts';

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

const PRIMARY_DATA_DIR = path.resolve(process.cwd(), 'data');
const FALLBACK_DATA_DIR = path.resolve('/tmp', 'huila_educa_data');

function resolveDbPaths(): { dir: string; file: string }[] {
  return [
    { dir: PRIMARY_DATA_DIR, file: path.resolve(PRIMARY_DATA_DIR, 'huila_educa_db.json') },
    { dir: FALLBACK_DATA_DIR, file: path.resolve(FALLBACK_DATA_DIR, 'huila_educa_db.json') },
  ];
}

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
  for (const candidate of resolveDbPaths()) {
    try {
      if (fs.existsSync(candidate.file)) {
        const raw = fs.readFileSync(candidate.file, 'utf8');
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
    } catch {
      // try next path or seed state
    }
  }
  cachedState = createInitialState();
  saveDatabase(cachedState);
  return cachedState;
}

export function saveDatabase(state: DatabaseState): void {
  cachedState = state;
  for (const candidate of resolveDbPaths()) {
    try {
      if (!fs.existsSync(candidate.dir)) {
        fs.mkdirSync(candidate.dir, { recursive: true });
      }
      const tmpFile = `${candidate.file}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
      fs.renameSync(tmpFile, candidate.file);
      return;
    } catch {
      // try fallback writable directory (/tmp) or remain in-memory
    }
  }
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
