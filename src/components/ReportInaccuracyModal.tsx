import { CheckCircle2, X } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface ReportInaccuracyModalProps {
  open: boolean;
  onClose: () => void;
  defaultTarget?: {
    targetType: 'institution' | 'course' | 'vacancy' | 'geral';
    targetId: string;
    targetName: string;
  };
}

export function ReportInaccuracyModal({
  open,
  onClose,
  defaultTarget,
}: ReportInaccuracyModalProps) {
  const [reporterName, setReporterName] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [description, setDescription] = useState('');
  const [suggestedSource, setSuggestedSource] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: defaultTarget?.targetType || 'geral',
          targetId: defaultTarget?.targetId || '',
          targetName: defaultTarget?.targetName || 'Informação Geral',
          reporterName,
          reporterEmail,
          description,
          suggestedSource,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Não foi possível enviar a comunicação.');
      } else {
        setSubmitted(true);
        setDescription('');
        setSuggestedSource('');
      }
    } catch {
      setError('Erro de ligação ao servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 id="report-modal-title" className="text-lg font-bold text-[#0B1F3A]">
              Comunicar informação incorrecta
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Referência: {defaultTarget?.targetName || 'Portal HUILA EDUCA'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              onClose();
            }}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
            <p className="text-base font-semibold text-slate-900">
              Comunicação registada com sucesso
            </p>
            <p className="text-sm text-slate-600">
              A equipa editorial da HUILA EDUCA irá verificar a fonte indicada antes de actualizar o registo público.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                onClose();
              }}
              className="mt-2 px-5 py-2 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg cursor-pointer"
            >
              Concluir
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="pt-4 space-y-4">
            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                {error}
              </p>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  O teu nome (opcional)
                </label>
                <input
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  placeholder="Ex.: Manuel João"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  E-mail de contacto (opcional)
                </label>
                <input
                  type="email"
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  placeholder="exemplo@email.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                O que está desactualizado ou incorrecto? *
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                placeholder="Descreve o valor de propina, vagas, estado de acreditação ou contacto que precisa de correcção..."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Fonte oficial de referência (opcional)
              </label>
              <input
                type="text"
                value={suggestedSource}
                onChange={(e) => setSuggestedSource(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                placeholder="Ex.: Edital nº 04/2026 ou link do portal da instituição"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-sm font-semibold rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'A enviar...' : 'Enviar comunicação'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
