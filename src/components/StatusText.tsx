import {
  AlertCircle,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import { AccreditationStatus, OperatingStatus, VacancyStatus } from '../types';

export function AccreditationIndicator({ status }: { status: AccreditationStatus }) {
  switch (status) {
    case 'Acreditado':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
          <span>Acreditado (INAAREES)</span>
        </span>
      );
    case 'Em processo de avaliação':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
          <span>Em processo de avaliação</span>
        </span>
      );
    case 'Não acreditado':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 whitespace-nowrap">
          <ShieldAlert className="w-3.5 h-3.5 text-red-700 shrink-0" aria-hidden="true" />
          <span>Não acreditado</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
          <HelpCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
          <span>Informação não confirmada</span>
        </span>
      );
  }
}

export function VacancyStatusIndicator({ status }: { status: VacancyStatus }) {
  switch (status) {
    case 'Aberta':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
          <span>Candidatura Aberta</span>
        </span>
      );
    case 'Encerrada':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 whitespace-nowrap">
          <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
          <span>Encerrada</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 whitespace-nowrap">
          <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
          <span>Por confirmar</span>
        </span>
      );
  }
}

export function OperatingStatusText({ status }: { status: OperatingStatus }) {
  if (status === 'Em funcionamento') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
        <span>Em funcionamento</span>
      </span>
    );
  }
  if (status === 'Em reestruturação') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
        <span>Em reestruturação</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap">
      <HelpCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
      <span>Informação não confirmada</span>
    </span>
  );
}
