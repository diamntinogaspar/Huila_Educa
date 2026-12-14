import { jsPDF } from 'jspdf';
import { Course, Institution, ScientificArea } from '../types';

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

export function scoreMatch(query: string, fields: string[]): number {
  const q = normalizeText(query);
  if (!q) return 1;
  const qTokens = q.split(' ').filter(Boolean);
  const normalizedFields = fields.map(normalizeText).filter(Boolean);
  const combined = normalizedFields.join(' ');

  // Direct substring match gets highest score
  if (normalizedFields[0] && normalizedFields[0] === q) return 120;
  if (normalizedFields[0] && normalizedFields[0].startsWith(q)) return 100;
  if (combined.includes(q)) return 85;

  let totalScore = 0;
  let matchedTokens = 0;
  const words = combined.split(' ').filter(Boolean);

  for (const qt of qTokens) {
    if (combined.includes(qt)) {
      totalScore += 25;
      matchedTokens++;
      continue;
    }
    // Typo-tolerant token match
    const maxDist = qt.length >= 6 ? 2 : qt.length >= 4 ? 1 : 0;
    if (maxDist > 0) {
      let best = Infinity;
      for (const w of words) {
        if (Math.abs(w.length - qt.length) <= maxDist) {
          const d = levenshtein(qt, w);
          if (d < best) best = d;
        }
      }
      if (best <= maxDist) {
        totalScore += best === 1 ? 16 : 10;
        matchedTokens++;
      }
    }
  }

  if (matchedTokens === 0) return 0;
  if (matchedTokens === qTokens.length) totalScore += 20;
  return totalScore;
}

export function formatKz(amount: number | null, zeroLabel = 'Isento (Ensino Público)'): string {
  if (amount === null || amount === undefined) {
    return 'Informação não disponibilizada oficialmente.';
  }
  if (amount === 0) {
    return zeroLabel;
  }
  return `${new Intl.NumberFormat('pt-AO').format(amount)} Kz`;
}

export function safeExternalUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatWhatsappHref(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 9) return null;
  return `https://wa.me/${digits}`;
}

export function exportCoursePdf(
  course: Course,
  institution: Institution | undefined,
  area: ScientificArea | undefined
): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const marginX = 18;
  let y = 20;

  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('HUILA EDUCA — Ficha Técnica do Curso', marginX, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Portal de Informação do Ensino Superior na Província da Huíla, Angola', marginX, 20);

  y = 38;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(course.name, marginX, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${institution ? `${institution.name} (${institution.acronym})` : 'Instituição'} · ${area?.name || ''}`,
    marginX,
    y
  );
  y += 6;

  if (course.isDemoData) {
    doc.setTextColor(180, 83, 9);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('AVISO: DADOS DE DEMONSTRAÇÃO (estrutura preparada para integração oficial).', marginX, y);
    y += 7;
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(marginX, y, 192, y);
  y += 7;

  const rows: [string, string][] = [
    ['Grau Académico', course.degree],
    ['Regime de Funcionamento', course.schedule],
    ['Duração', course.durationLabel],
    [
      'Carga Lectiva / Créditos',
      course.workloadHours !== null
        ? `${course.workloadHours} horas${course.academicCredits ? ` · ${course.academicCredits} créditos` : ''}`
        : 'Informação não disponibilizada oficialmente.',
    ],
    [
      'Vagas Anunciadas',
      course.vacancies !== null
        ? `${course.vacancies} vagas`
        : 'Informação não disponibilizada oficialmente.',
    ],
    ['Taxa de Matrícula', formatKz(course.enrollmentFeeKz, 'Isento / conforme edital')],
    ['Propina Mensal', formatKz(course.monthlyTuitionKz)],
    ['Acreditação INAAREES', course.inaareesStatus],
    ['Avaliação Institucional', course.institutionalEvaluation],
    ['Requisitos de Acesso', course.accessRequirements],
    ['Município / Endereço', institution ? `${institution.municipality} — ${institution.address}` : 'N/D'],
    ['Contactos Oficiais', institution ? `${institution.phone}${institution.email ? ` · ${institution.email}` : ''}` : 'N/D'],
    ['Fonte da Informação', course.officialSource],
    ['Última Actualização', course.lastUpdated],
  ];

  for (const [label, value] of rows) {
    if (y > 265) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(11, 31, 58);
    doc.text(`${label}:`, marginX, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    const wrapped = doc.splitTextToSize(value || 'Informação não disponibilizada oficialmente.', 120);
    doc.text(wrapped, marginX + 52, y);
    y += Math.max(6.5, wrapped.length * 4.8 + 2);
  }

  if (course.curriculumSummary.length > 0) {
    if (y > 240) {
      doc.addPage();
      y = 20;
    }
    y += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(11, 31, 58);
    doc.text('Principais Áreas do Plano Curricular', marginX, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    for (const item of course.curriculumSummary) {
      const lines = doc.splitTextToSize(`• ${item}`, 172);
      doc.text(lines, marginX, y);
      y += lines.length * 4.8 + 1.5;
    }
  }

  const safeFile = normalizeText(course.name).replace(/\s+/g, '-');
  doc.save(`huila-educa-${safeFile}.pdf`);
}
