import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'path';
import {
  hashPassword,
  signSessionToken,
  verifyEnvPasscode,
  verifyPassword,
  verifySessionToken,
} from './server/auth.ts';
import type { TokenPayload } from './server/auth.ts';
import { loadDatabase, saveDatabase, toPublicUser } from './server/db.ts';
import type {
  AdminRole,
  Course,
  InaccuracyReport,
  Institution,
  UpdateHistoryEntry,
  ValidationStatus,
  VacancyAnnouncement,
} from './src/types.ts';

dotenv.config();

interface AuthenticatedRequest extends Request {
  adminUser?: TokenPayload;
}

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function cleanOptionalUrl(val: unknown): string {
  const s = cleanStr(val, 400);
  if (!s) return '';
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function cleanNumOrNull(val: unknown, min: number, max: number): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Autenticação administrativa necessária.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Sessão expirada ou inválida. Inicie sessão novamente.' });
    return;
  }
  req.adminUser = payload;
  next();
}

function addUpdateLog(
  entityType: UpdateHistoryEntry['entityType'],
  entityId: string,
  entityName: string,
  action: UpdateHistoryEntry['action'],
  user: TokenPayload,
  summary: string
): void {
  const db = loadDatabase();
  db.updates.unshift({
    id: `upd-${crypto.randomUUID().slice(0, 8)}`,
    entityType,
    entityId,
    entityName,
    action,
    actorName: user.name,
    actorRole: user.role,
    summary,
    timestamp: new Date().toISOString(),
  });
  db.updates = db.updates.slice(0, 120);
  saveDatabase(db);
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  // Public portal data (only published records)
  app.get('/api/public/data', (_req, res) => {
    const db = loadDatabase();
    res.json({
      scientificAreas: db.scientificAreas,
      institutions: db.institutions.filter((i) => i.validationStatus === 'published'),
      courses: db.courses.filter((c) => c.validationStatus === 'published'),
      vacancies: db.vacancies.filter((v) => v.validationStatus === 'published'),
      recentUpdates: db.updates.slice(0, 12),
    });
  });

  // Public student submissions: inaccuracy reports
  app.post('/api/public/reports', (req, res) => {
    const db = loadDatabase();
    const targetType = cleanStr(req.body?.targetType, 30) as InaccuracyReport['targetType'];
    const targetId = cleanStr(req.body?.targetId, 120);
    const targetName = cleanStr(req.body?.targetName, 200);
    const reporterName = cleanStr(req.body?.reporterName, 120);
    const reporterEmail = cleanStr(req.body?.reporterEmail, 160);
    const description = cleanStr(req.body?.description, 1500);
    const suggestedSource = cleanStr(req.body?.suggestedSource, 400);

    if (!description || description.length < 10) {
      res.status(400).json({ error: 'Descreva o erro identificado com pelo menos 10 caracteres.' });
      return;
    }

    const report: InaccuracyReport = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      targetType: ['institution', 'course', 'vacancy', 'geral'].includes(targetType)
        ? targetType
        : 'geral',
      targetId,
      targetName: targetName || 'Informação Geral',
      reporterName: reporterName || 'Utilizador Anónimo',
      reporterEmail,
      description,
      suggestedSource,
      status: 'Pendente',
      createdAt: new Date().toISOString(),
    };

    db.reports.unshift(report);
    saveDatabase(db);
    res.status(201).json({ ok: true, id: report.id });
  });

  // Public student submissions: vacancy notifications
  app.post('/api/public/subscriptions', (req, res) => {
    const db = loadDatabase();
    const studentName = cleanStr(req.body?.studentName, 120);
    const contactEmail = cleanStr(req.body?.contactEmail, 160);
    const areaInterest = cleanStr(req.body?.areaInterest, 120);
    const municipality = cleanStr(req.body?.municipality, 80);

    if (!contactEmail || !contactEmail.includes('@')) {
      res.status(400).json({ error: 'Indique um endereço de e-mail válido.' });
      return;
    }

    db.subscriptions.unshift({
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
      studentName: studentName || 'Candidato',
      contactEmail,
      areaInterest: areaInterest || 'Todas as áreas',
      municipality: municipality || 'Toda a província',
      createdAt: new Date().toISOString(),
    });
    saveDatabase(db);
    res.status(201).json({ ok: true });
  });

  // Public contact message
  app.post('/api/public/contact', (req, res) => {
    const db = loadDatabase();
    const name = cleanStr(req.body?.name, 120);
    const email = cleanStr(req.body?.email, 160);
    const subject = cleanStr(req.body?.subject, 160);
    const message = cleanStr(req.body?.message, 2000);

    if (!name || !email.includes('@') || message.length < 10) {
      res.status(400).json({ error: 'Preencha nome, e-mail válido e mensagem (mínimo 10 caracteres).' });
      return;
    }

    db.contactMessages.unshift({
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      subject: subject || 'Esclarecimento Académico',
      message,
      createdAt: new Date().toISOString(),
    });
    saveDatabase(db);
    res.status(201).json({ ok: true });
  });

  // Auth status (checks whether first-run admin claim is needed)
  app.get('/api/auth/status', (_req, res) => {
    const db = loadDatabase();
    const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const hasAdminUser = db.users.some((u) => u.role === 'Administrador geral');
    res.json({
      needsBootstrap: !envPasscodeConfigured && !hasAdminUser,
      envPasscodeConfigured,
      hasUsers: db.users.length > 0,
    });
  });

  // First-run atomic admin claim (locks itself once claimed or when ADMIN_PASSCODE is configured)
  app.post('/api/auth/bootstrap', (req, res) => {
    const db = loadDatabase();
    const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const hasAdminUser = db.users.some((u) => u.role === 'Administrador geral');

    if (envPasscodeConfigured || hasAdminUser) {
      res.status(403).json({ error: 'A conta de Administrador Geral já foi configurada.' });
      return;
    }

    const name = cleanStr(req.body?.name, 100) || 'Administrador Geral';
    const email = cleanStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email.includes('@') || password.length < 8) {
      res.status(400).json({
        error: 'Indique um e-mail válido e uma palavra-passe com pelo menos 8 caracteres.',
      });
      return;
    }

    const newAdmin = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      role: 'Administrador geral' as AdminRole,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    db.users.push(newAdmin);
    saveDatabase(db);

    const token = signSessionToken({
      userId: newAdmin.id,
      email: newAdmin.email,
      name: newAdmin.name,
      role: newAdmin.role,
    });

    res.status(201).json({
      token,
      user: toPublicUser(newAdmin),
    });
  });

  // Login (supports user email+password OR configured ADMIN_PASSCODE)
  app.post('/api/auth/login', (req, res) => {
    const db = loadDatabase();
    const email = cleanStr(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (verifyEnvPasscode(password) && (!email || email === 'admin@huilaeduca.ao')) {
      const token = signSessionToken({
        userId: 'env-admin',
        email: email || 'admin@huilaeduca.ao',
        name: 'Administrador Geral',
        role: 'Administrador geral',
      });
      res.json({
        token,
        user: {
          id: 'env-admin',
          name: 'Administrador Geral',
          email: email || 'admin@huilaeduca.ao',
          role: 'Administrador geral',
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }

    const found = db.users.find((u) => u.email.toLowerCase() === email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      res.status(401).json({ error: 'Credenciais inválidas. Verifique o e-mail e a palavra-passe.' });
      return;
    }

    const token = signSessionToken({
      userId: found.id,
      email: found.email,
      name: found.name,
      role: found.role,
      institutionId: found.institutionId,
    });

    res.json({
      token,
      user: toPublicUser(found),
    });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.adminUser });
  });

  // Admin full dataset
  app.get('/api/admin/data', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const user = req.adminUser!;
    const isInstitutionManager = user.role === 'Gestor de instituição' && user.institutionId;

    const institutions = isInstitutionManager
      ? db.institutions.filter((i) => i.id === user.institutionId)
      : db.institutions;
    const courses = isInstitutionManager
      ? db.courses.filter((c) => c.institutionId === user.institutionId)
      : db.courses;
    const vacancies = isInstitutionManager
      ? db.vacancies.filter((v) => v.institutionId === user.institutionId)
      : db.vacancies;

    res.json({
      scientificAreas: db.scientificAreas,
      institutions: db.institutions.filter((i) => i.validationStatus === 'published'),
      courses: db.courses.filter((c) => c.validationStatus === 'published'),
      vacancies: db.vacancies.filter((v) => v.validationStatus === 'published'),
      allInstitutions: institutions,
      allCourses: courses,
      allVacancies: vacancies,
      recentUpdates: db.updates.slice(0, 30),
      reports: user.role === 'Gestor de instituição' ? [] : db.reports,
      subscriptions: user.role === 'Administrador geral' ? db.subscriptions : [],
      contactMessages: user.role === 'Administrador geral' ? db.contactMessages : [],
      users: user.role === 'Administrador geral' ? db.users.map(toPublicUser) : [],
    });
  });

  // Admin user management (Administrador geral only)
  app.post('/api/admin/users', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    if (user.role !== 'Administrador geral') {
      res.status(403).json({ error: 'Apenas o Administrador Geral pode criar contas de equipa.' });
      return;
    }

    const db = loadDatabase();
    const name = cleanStr(req.body?.name, 100);
    const email = cleanStr(req.body?.email, 160).toLowerCase();
    const role = cleanStr(req.body?.role, 40) as AdminRole;
    const institutionId = cleanStr(req.body?.institutionId, 120) || undefined;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (
      !name ||
      !email.includes('@') ||
      password.length < 8 ||
      !['Administrador geral', 'Editor de conteúdo', 'Gestor de instituição'].includes(role)
    ) {
      res.status(400).json({ error: 'Dados inválidos para criação de utilizador.' });
      return;
    }

    if (role === 'Gestor de instituição' && !institutionId) {
      res.status(400).json({ error: 'Seleccione a instituição associada ao Gestor.' });
      return;
    }

    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'Já existe uma conta registada com este e-mail.' });
      return;
    }

    const newUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      role,
      institutionId: role === 'Gestor de instituição' ? institutionId : undefined,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    saveDatabase(db);
    addUpdateLog('user', newUser.id, newUser.name, 'create', user, `Conta criada com perfil ${role}.`);

    res.status(201).json({ user: toPublicUser(newUser) });
  });

  // Institutions CRUD
  app.post('/api/admin/institutions', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    if (user.role === 'Gestor de instituição') {
      res.status(403).json({ error: 'Gestores de instituição não podem criar novas instituições.' });
      return;
    }
    const db = loadDatabase();
    const name = cleanStr(req.body?.name, 200);
    if (!name) {
      res.status(400).json({ error: 'O nome oficial da instituição é obrigatório.' });
      return;
    }

    const requestedStatus = cleanStr(req.body?.validationStatus, 30) as ValidationStatus;
    const validationStatus: ValidationStatus =
      user.role === 'Administrador geral' && ['published', 'pending_review', 'draft'].includes(requestedStatus)
        ? requestedStatus
        : 'pending_review';

    const newInst: Institution = {
      id: `inst-${crypto.randomUUID().slice(0, 8)}`,
      name,
      acronym: cleanStr(req.body?.acronym, 30) || name.slice(0, 6).toUpperCase(),
      type: req.body?.type === 'Privada' ? 'Privada' : 'Pública',
      municipality: cleanStr(req.body?.municipality, 60) || 'Lubango',
      address: cleanStr(req.body?.address, 260) || 'Informação não disponibilizada oficialmente.',
      coordinates: {
        lat: Number(req.body?.coordinates?.lat) || -14.9172,
        lng: Number(req.body?.coordinates?.lng) || 13.4925,
      },
      phone: cleanStr(req.body?.phone, 60) || 'Informação não disponibilizada oficialmente.',
      whatsapp: cleanStr(req.body?.whatsapp, 60),
      email: cleanStr(req.body?.email, 140),
      website: cleanOptionalUrl(req.body?.website),
      operatingStatus: ['Em funcionamento', 'Em reestruturação', 'Informação não confirmada'].includes(
        req.body?.operatingStatus
      )
        ? req.body.operatingStatus
        : 'Informação não confirmada',
      institutionalEvaluation:
        cleanStr(req.body?.institutionalEvaluation, 400) || 'Informação não disponibilizada oficialmente.',
      description: cleanStr(req.body?.description, 1200) || '',
      imageUrl: '/src/assets/images/campus_lubango_public_1797286796552.jpg',
      officialSource:
        cleanStr(req.body?.officialSource, 300) || 'Registo administrativo HUILA EDUCA',
      lastUpdated: new Date().toISOString().slice(0, 10),
      validationStatus,
      isDemoData: Boolean(req.body?.isDemoData),
    };

    db.institutions.unshift(newInst);
    saveDatabase(db);
    addUpdateLog('institution', newInst.id, newInst.name, 'create', user, `Instituição adicionada (${validationStatus}).`);
    res.status(201).json({ institution: newInst });
  });

  app.put('/api/admin/institutions/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    const db = loadDatabase();
    const idx = db.institutions.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Instituição não encontrada.' });
      return;
    }
    if (user.role === 'Gestor de instituição' && user.institutionId !== db.institutions[idx].id) {
      res.status(403).json({ error: 'Sem permissão para editar outra instituição.' });
      return;
    }

    const cur = db.institutions[idx];
    const requestedStatus = cleanStr(req.body?.validationStatus, 30) as ValidationStatus;
    const validationStatus: ValidationStatus =
      user.role === 'Administrador geral' && ['published', 'pending_review', 'draft'].includes(requestedStatus)
        ? requestedStatus
        : 'pending_review';

    const updated: Institution = {
      ...cur,
      name: cleanStr(req.body?.name, 200) || cur.name,
      acronym: cleanStr(req.body?.acronym, 30) || cur.acronym,
      type: req.body?.type === 'Privada' ? 'Privada' : req.body?.type === 'Pública' ? 'Pública' : cur.type,
      municipality: cleanStr(req.body?.municipality, 60) || cur.municipality,
      address: cleanStr(req.body?.address, 260) || cur.address,
      coordinates: {
        lat: Number(req.body?.coordinates?.lat) || cur.coordinates.lat,
        lng: Number(req.body?.coordinates?.lng) || cur.coordinates.lng,
      },
      phone: cleanStr(req.body?.phone, 60) || cur.phone,
      whatsapp: req.body?.whatsapp !== undefined ? cleanStr(req.body.whatsapp, 60) : cur.whatsapp,
      email: req.body?.email !== undefined ? cleanStr(req.body.email, 140) : cur.email,
      website: req.body?.website !== undefined ? cleanOptionalUrl(req.body.website) : cur.website,
      operatingStatus: ['Em funcionamento', 'Em reestruturação', 'Informação não confirmada'].includes(
        req.body?.operatingStatus
      )
        ? req.body.operatingStatus
        : cur.operatingStatus,
      institutionalEvaluation:
        cleanStr(req.body?.institutionalEvaluation, 400) || cur.institutionalEvaluation,
      description: req.body?.description !== undefined ? cleanStr(req.body.description, 1200) : cur.description,
      officialSource: cleanStr(req.body?.officialSource, 300) || cur.officialSource,
      lastUpdated: new Date().toISOString().slice(0, 10),
      validationStatus,
      isDemoData: req.body?.isDemoData !== undefined ? Boolean(req.body.isDemoData) : cur.isDemoData,
    };

    db.institutions[idx] = updated;
    saveDatabase(db);
    addUpdateLog('institution', updated.id, updated.name, 'update', user, `Instituição actualizada (${validationStatus}).`);
    res.json({ institution: updated });
  });

  app.delete('/api/admin/institutions/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    if (user.role !== 'Administrador geral') {
      res.status(403).json({ error: 'Apenas o Administrador Geral pode remover instituições.' });
      return;
    }
    const db = loadDatabase();
    const target = db.institutions.find((i) => i.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Instituição não encontrada.' });
      return;
    }
    db.institutions = db.institutions.filter((i) => i.id !== target.id);
    db.courses = db.courses.filter((c) => c.institutionId !== target.id);
    db.vacancies = db.vacancies.filter((v) => v.institutionId !== target.id);
    saveDatabase(db);
    addUpdateLog('institution', target.id, target.name, 'delete', user, 'Instituição e registos associados removidos.');
    res.json({ ok: true });
  });

  // Courses CRUD
  app.post('/api/admin/courses', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    const db = loadDatabase();
    const name = cleanStr(req.body?.name, 200);
    const institutionId =
      user.role === 'Gestor de instituição' && user.institutionId
        ? user.institutionId
        : cleanStr(req.body?.institutionId, 120);

    if (!name || !db.institutions.some((i) => i.id === institutionId)) {
      res.status(400).json({ error: 'Nome do curso e instituição válida são obrigatórios.' });
      return;
    }

    const requestedStatus = cleanStr(req.body?.validationStatus, 30) as ValidationStatus;
    const validationStatus: ValidationStatus =
      user.role === 'Administrador geral' && ['published', 'pending_review', 'draft'].includes(requestedStatus)
        ? requestedStatus
        : 'pending_review';

    const newCourse: Course = {
      id: `crs-${crypto.randomUUID().slice(0, 8)}`,
      name,
      scientificAreaId: cleanStr(req.body?.scientificAreaId, 60) || db.scientificAreas[0].id,
      degree: ['Licenciatura', 'Mestrado', 'Pós-Graduação', 'Bacharelato'].includes(req.body?.degree)
        ? req.body.degree
        : 'Licenciatura',
      institutionId,
      schedule: ['Diurno', 'Pós-laboral', 'Diurno e Pós-laboral', 'Semipresencial'].includes(
        req.body?.schedule
      )
        ? req.body.schedule
        : 'Diurno',
      vacancies: cleanNumOrNull(req.body?.vacancies, 0, 5000),
      durationYears: cleanNumOrNull(req.body?.durationYears, 1, 8),
      durationLabel: cleanStr(req.body?.durationLabel, 80) || 'Informação não disponibilizada oficialmente.',
      workloadHours: cleanNumOrNull(req.body?.workloadHours, 0, 12000),
      academicCredits: cleanNumOrNull(req.body?.academicCredits, 0, 600),
      enrollmentFeeKz: cleanNumOrNull(req.body?.enrollmentFeeKz, 0, 5000000),
      monthlyTuitionKz: cleanNumOrNull(req.body?.monthlyTuitionKz, 0, 5000000),
      inaareesStatus: [
        'Acreditado',
        'Não acreditado',
        'Em processo de avaliação',
        'Informação não confirmada',
      ].includes(req.body?.inaareesStatus)
        ? req.body.inaareesStatus
        : 'Informação não confirmada',
      institutionalEvaluation:
        cleanStr(req.body?.institutionalEvaluation, 400) || 'Informação não disponibilizada oficialmente.',
      curriculumSummary: Array.isArray(req.body?.curriculumSummary)
        ? req.body.curriculumSummary.map((s: unknown) => cleanStr(s, 200)).filter(Boolean).slice(0, 12)
        : [],
      accessRequirements:
        cleanStr(req.body?.accessRequirements, 500) || 'Informação não disponibilizada oficialmente.',
      officialSource: cleanStr(req.body?.officialSource, 300) || 'Registo administrativo HUILA EDUCA',
      lastUpdated: new Date().toISOString().slice(0, 10),
      validationStatus,
      isDemoData: Boolean(req.body?.isDemoData),
    };

    db.courses.unshift(newCourse);
    saveDatabase(db);
    addUpdateLog('course', newCourse.id, newCourse.name, 'create', user, `Curso adicionado (${validationStatus}).`);
    res.status(201).json({ course: newCourse });
  });

  app.put('/api/admin/courses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    const db = loadDatabase();
    const idx = db.courses.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Curso não encontrado.' });
      return;
    }
    const cur = db.courses[idx];
    if (user.role === 'Gestor de instituição' && user.institutionId !== cur.institutionId) {
      res.status(403).json({ error: 'Sem permissão para editar cursos de outra instituição.' });
      return;
    }

    const requestedStatus = cleanStr(req.body?.validationStatus, 30) as ValidationStatus;
    const validationStatus: ValidationStatus =
      user.role === 'Administrador geral' && ['published', 'pending_review', 'draft'].includes(requestedStatus)
        ? requestedStatus
        : 'pending_review';

    const updated: Course = {
      ...cur,
      name: cleanStr(req.body?.name, 200) || cur.name,
      scientificAreaId: cleanStr(req.body?.scientificAreaId, 60) || cur.scientificAreaId,
      degree: ['Licenciatura', 'Mestrado', 'Pós-Graduação', 'Bacharelato'].includes(req.body?.degree)
        ? req.body.degree
        : cur.degree,
      schedule: ['Diurno', 'Pós-laboral', 'Diurno e Pós-laboral', 'Semipresencial'].includes(
        req.body?.schedule
      )
        ? req.body.schedule
        : cur.schedule,
      vacancies: req.body?.vacancies !== undefined ? cleanNumOrNull(req.body.vacancies, 0, 5000) : cur.vacancies,
      durationYears:
        req.body?.durationYears !== undefined ? cleanNumOrNull(req.body.durationYears, 1, 8) : cur.durationYears,
      durationLabel: cleanStr(req.body?.durationLabel, 80) || cur.durationLabel,
      workloadHours:
        req.body?.workloadHours !== undefined ? cleanNumOrNull(req.body.workloadHours, 0, 12000) : cur.workloadHours,
      academicCredits:
        req.body?.academicCredits !== undefined ? cleanNumOrNull(req.body.academicCredits, 0, 600) : cur.academicCredits,
      enrollmentFeeKz:
        req.body?.enrollmentFeeKz !== undefined
          ? cleanNumOrNull(req.body.enrollmentFeeKz, 0, 5000000)
          : cur.enrollmentFeeKz,
      monthlyTuitionKz:
        req.body?.monthlyTuitionKz !== undefined
          ? cleanNumOrNull(req.body.monthlyTuitionKz, 0, 5000000)
          : cur.monthlyTuitionKz,
      inaareesStatus: [
        'Acreditado',
        'Não acreditado',
        'Em processo de avaliação',
        'Informação não confirmada',
      ].includes(req.body?.inaareesStatus)
        ? req.body.inaareesStatus
        : cur.inaareesStatus,
      institutionalEvaluation:
        cleanStr(req.body?.institutionalEvaluation, 400) || cur.institutionalEvaluation,
      curriculumSummary: Array.isArray(req.body?.curriculumSummary)
        ? req.body.curriculumSummary.map((s: unknown) => cleanStr(s, 200)).filter(Boolean).slice(0, 12)
        : cur.curriculumSummary,
      accessRequirements: cleanStr(req.body?.accessRequirements, 500) || cur.accessRequirements,
      officialSource: cleanStr(req.body?.officialSource, 300) || cur.officialSource,
      lastUpdated: new Date().toISOString().slice(0, 10),
      validationStatus,
      isDemoData: req.body?.isDemoData !== undefined ? Boolean(req.body.isDemoData) : cur.isDemoData,
    };

    db.courses[idx] = updated;
    saveDatabase(db);
    addUpdateLog('course', updated.id, updated.name, 'update', user, `Curso actualizado (${validationStatus}).`);
    res.json({ course: updated });
  });

  app.delete('/api/admin/courses/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    const db = loadDatabase();
    const target = db.courses.find((c) => c.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Curso não encontrado.' });
      return;
    }
    if (user.role === 'Gestor de instituição' && user.institutionId !== target.institutionId) {
      res.status(403).json({ error: 'Sem permissão para remover este curso.' });
      return;
    }
    if (user.role === 'Editor de conteúdo') {
      res.status(403).json({ error: 'Editores não podem eliminar registos directamente.' });
      return;
    }
    db.courses = db.courses.filter((c) => c.id !== target.id);
    db.vacancies = db.vacancies.filter((v) => v.courseId !== target.id);
    saveDatabase(db);
    addUpdateLog('course', target.id, target.name, 'delete', user, 'Curso removido.');
    res.json({ ok: true });
  });

  // Vacancies CRUD
  app.post('/api/admin/vacancies', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    const db = loadDatabase();
    const courseId = cleanStr(req.body?.courseId, 120);
    const course = db.courses.find((c) => c.id === courseId);
    if (!course) {
      res.status(400).json({ error: 'Curso seleccionado não encontrado.' });
      return;
    }
    if (user.role === 'Gestor de instituição' && user.institutionId !== course.institutionId) {
      res.status(403).json({ error: 'Sem permissão para anunciar vagas desta instituição.' });
      return;
    }

    const requestedStatus = cleanStr(req.body?.validationStatus, 30) as ValidationStatus;
    const validationStatus: ValidationStatus =
      user.role === 'Administrador geral' && ['published', 'pending_review', 'draft'].includes(requestedStatus)
        ? requestedStatus
        : 'pending_review';

    const newVac: VacancyAnnouncement = {
      id: `vac-${crypto.randomUUID().slice(0, 8)}`,
      institutionId: course.institutionId,
      courseId: course.id,
      vacanciesCount: cleanNumOrNull(req.body?.vacanciesCount, 0, 5000),
      academicYear: cleanStr(req.body?.academicYear, 30) || '2026/2027',
      applicationPeriod:
        cleanStr(req.body?.applicationPeriod, 120) || 'Informação não disponibilizada oficialmente.',
      accessRequirements:
        cleanStr(req.body?.accessRequirements, 500) || 'Informação não disponibilizada oficialmente.',
      requiredDocuments: Array.isArray(req.body?.requiredDocuments)
        ? req.body.requiredDocuments.map((s: unknown) => cleanStr(s, 200)).filter(Boolean).slice(0, 12)
        : [],
      registrationFeeKz: cleanNumOrNull(req.body?.registrationFeeKz, 0, 500000),
      officialLink: cleanOptionalUrl(req.body?.officialLink),
      status: ['Aberta', 'Encerrada', 'Por confirmar'].includes(req.body?.status)
        ? req.body.status
        : 'Por confirmar',
      officialSource: cleanStr(req.body?.officialSource, 300) || 'Edital institucional',
      lastUpdated: new Date().toISOString().slice(0, 10),
      validationStatus,
      isDemoData: Boolean(req.body?.isDemoData),
    };

    db.vacancies.unshift(newVac);
    saveDatabase(db);
    addUpdateLog('vacancy', newVac.id, `${course.name} (${newVac.academicYear})`, 'create', user, `Vaga registada (${validationStatus}).`);
    res.status(201).json({ vacancy: newVac });
  });

  app.put('/api/admin/vacancies/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    const db = loadDatabase();
    const idx = db.vacancies.findIndex((v) => v.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Anúncio de vaga não encontrado.' });
      return;
    }
    const cur = db.vacancies[idx];
    if (user.role === 'Gestor de instituição' && user.institutionId !== cur.institutionId) {
      res.status(403).json({ error: 'Sem permissão para editar vagas de outra instituição.' });
      return;
    }

    const requestedStatus = cleanStr(req.body?.validationStatus, 30) as ValidationStatus;
    const validationStatus: ValidationStatus =
      user.role === 'Administrador geral' && ['published', 'pending_review', 'draft'].includes(requestedStatus)
        ? requestedStatus
        : 'pending_review';

    const updated: VacancyAnnouncement = {
      ...cur,
      vacanciesCount:
        req.body?.vacanciesCount !== undefined
          ? cleanNumOrNull(req.body.vacanciesCount, 0, 5000)
          : cur.vacanciesCount,
      academicYear: cleanStr(req.body?.academicYear, 30) || cur.academicYear,
      applicationPeriod: cleanStr(req.body?.applicationPeriod, 120) || cur.applicationPeriod,
      accessRequirements: cleanStr(req.body?.accessRequirements, 500) || cur.accessRequirements,
      requiredDocuments: Array.isArray(req.body?.requiredDocuments)
        ? req.body.requiredDocuments.map((s: unknown) => cleanStr(s, 200)).filter(Boolean).slice(0, 12)
        : cur.requiredDocuments,
      registrationFeeKz:
        req.body?.registrationFeeKz !== undefined
          ? cleanNumOrNull(req.body.registrationFeeKz, 0, 500000)
          : cur.registrationFeeKz,
      officialLink:
        req.body?.officialLink !== undefined ? cleanOptionalUrl(req.body.officialLink) : cur.officialLink,
      status: ['Aberta', 'Encerrada', 'Por confirmar'].includes(req.body?.status)
        ? req.body.status
        : cur.status,
      officialSource: cleanStr(req.body?.officialSource, 300) || cur.officialSource,
      lastUpdated: new Date().toISOString().slice(0, 10),
      validationStatus,
      isDemoData: req.body?.isDemoData !== undefined ? Boolean(req.body.isDemoData) : cur.isDemoData,
    };

    db.vacancies[idx] = updated;
    saveDatabase(db);
    addUpdateLog('vacancy', updated.id, updated.academicYear, 'update', user, `Vaga actualizada (${validationStatus}).`);
    res.json({ vacancy: updated });
  });

  app.delete('/api/admin/vacancies/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    const db = loadDatabase();
    const target = db.vacancies.find((v) => v.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Vaga não encontrada.' });
      return;
    }
    if (user.role === 'Editor de conteúdo' || (user.role === 'Gestor de instituição' && user.institutionId !== target.institutionId)) {
      res.status(403).json({ error: 'Sem permissão para eliminar este anúncio.' });
      return;
    }
    db.vacancies = db.vacancies.filter((v) => v.id !== target.id);
    saveDatabase(db);
    addUpdateLog('vacancy', target.id, target.academicYear, 'delete', user, 'Anúncio de vaga removido.');
    res.json({ ok: true });
  });

  // Approve pending item (Administrador geral only)
  app.post('/api/admin/validate', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    if (user.role !== 'Administrador geral') {
      res.status(403).json({ error: 'Apenas o Administrador Geral pode validar e publicar registos.' });
      return;
    }
    const db = loadDatabase();
    const entityType = cleanStr(req.body?.entityType, 20);
    const id = cleanStr(req.body?.id, 120);
    const status: ValidationStatus = req.body?.status === 'draft' ? 'draft' : 'published';

    if (entityType === 'institution') {
      const item = db.institutions.find((i) => i.id === id);
      if (!item) return void res.status(404).json({ error: 'Registo não encontrado.' });
      item.validationStatus = status;
      item.lastUpdated = new Date().toISOString().slice(0, 10);
      saveDatabase(db);
      addUpdateLog('institution', item.id, item.name, 'approve', user, `Estado alterado para ${status}.`);
      return void res.json({ ok: true });
    }
    if (entityType === 'course') {
      const item = db.courses.find((c) => c.id === id);
      if (!item) return void res.status(404).json({ error: 'Registo não encontrado.' });
      item.validationStatus = status;
      item.lastUpdated = new Date().toISOString().slice(0, 10);
      saveDatabase(db);
      addUpdateLog('course', item.id, item.name, 'approve', user, `Estado alterado para ${status}.`);
      return void res.json({ ok: true });
    }
    if (entityType === 'vacancy') {
      const item = db.vacancies.find((v) => v.id === id);
      if (!item) return void res.status(404).json({ error: 'Registo não encontrado.' });
      item.validationStatus = status;
      item.lastUpdated = new Date().toISOString().slice(0, 10);
      saveDatabase(db);
      addUpdateLog('vacancy', item.id, item.academicYear, 'approve', user, `Estado alterado para ${status}.`);
      return void res.json({ ok: true });
    }
    res.status(400).json({ error: 'Tipo de entidade inválido.' });
  });

  // Update inaccuracy report status
  app.patch('/api/admin/reports/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.adminUser!;
    if (user.role === 'Gestor de instituição') {
      res.status(403).json({ error: 'Sem permissão para gerir comunicações de erro.' });
      return;
    }
    const db = loadDatabase();
    const report = db.reports.find((r) => r.id === req.params.id);
    if (!report) {
      res.status(404).json({ error: 'Comunicação não encontrada.' });
      return;
    }
    const nextStatus = cleanStr(req.body?.status, 30) as InaccuracyReport['status'];
    if (!['Pendente', 'Em análise', 'Corrigido', 'Rejeitado'].includes(nextStatus)) {
      res.status(400).json({ error: 'Estado inválido.' });
      return;
    }
    report.status = nextStatus;
    saveDatabase(db);
    addUpdateLog('report', report.id, report.targetName, 'update', user, `Reporte marcado como ${nextStatus}.`);
    res.json({ report });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HUILA EDUCA server running at http://localhost:${PORT}`);
  });
}

startServer();
