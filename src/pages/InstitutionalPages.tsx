import { CheckCircle2, HelpCircle, Mail, MapPin, Shield } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AppRoute } from '../components/Header';
import { AccreditationIndicator } from '../components/StatusText';

interface InstitutionalPagesProps {
  route: 'about' | 'faq' | 'sources' | 'privacy' | 'terms' | 'contact';
  onNavigate: (route: AppRoute) => void;
  onOpenReport: () => void;
}

export function InstitutionalPages({
  route,
  onNavigate,
  onOpenReport,
}: InstitutionalPagesProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const tabs: { id: InstitutionalPagesProps['route']; label: string }[] = [
    { id: 'about', label: 'Sobre e Como Funciona' },
    { id: 'sources', label: 'Fontes de Informação' },
    { id: 'faq', label: 'Perguntas Frequentes' },
    { id: 'privacy', label: 'Privacidade' },
    { id: 'terms', label: 'Termos de Utilização' },
    { id: 'contact', label: 'Contactos' },
  ];

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erro ao enviar mensagem.');
      } else {
        setSent(true);
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
      }
    } catch {
      setError('Não foi possível contactar o servidor.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onNavigate(t.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              route === t.id
                ? 'bg-white text-[#0B1F3A] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {route === 'about' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-8">
          <div className="space-y-3 border-b border-slate-200 pb-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#996D1C]">
              Sobre a Plataforma
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A]">
              HUILA EDUCA — Transparência no Ensino Superior da Huíla
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-prose">
              A plataforma HUILA EDUCA nasceu para eliminar a fragmentação da informação académica na província da Huíla. Reunimos num único portal os cursos superiores, instituições públicas e privadas, vagas, propinas, localização geográfica e situação de acreditação pelo INAAREES.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#0B1F3A]">Como funciona</h2>
            <ol className="grid sm:grid-cols-2 gap-4 text-sm">
              <li className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-[#0B1F3A]">01. Pesquisa centralizada</p>
                <p className="text-slate-600 mt-1">
                  Pesquisa por curso, área científica ou universidade mesmo com pequenos erros ortográficos.
                </p>
              </li>
              <li className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-[#0B1F3A]">02. Comparação objectiva</p>
                <p className="text-slate-600 mt-1">
                  Compara até três instituições que oferecem o mesmo curso em propinas, carga lectiva, vagas e acreditação.
                </p>
              </li>
              <li className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-[#0B1F3A]">03. Verificação e validação</p>
                <p className="text-slate-600 mt-1">
                  Cada registo inclui fonte oficial e data de actualização. Qualquer alteração passa por validação administrativa antes de ser publicada.
                </p>
              </li>
              <li className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-[#0B1F3A]">04. Contacto directo</p>
                <p className="text-slate-600 mt-1">
                  Consulta a localização exacta no mapa da Huíla e acede aos contactos e portais oficiais das instituições.
                </p>
              </li>
            </ol>
          </div>
        </div>
      )}

      {route === 'sources' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-6">
          <h1 className="font-display text-3xl font-bold text-[#0B1F3A]">
            Fontes de Informação e Confiabilidade
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-prose">
            A HUILA EDUCA não inventa valores de propinas, vagas, nem estados de acreditação. Sempre que não existe confirmação documental pública, é apresentada explicitamente a indicação &ldquo;Informação não disponibilizada oficialmente.&rdquo;.
          </p>

          <div className="space-y-3 border-t border-slate-200 pt-6 text-sm text-slate-700">
            <h2 className="font-bold text-[#0B1F3A]">Fontes oficiais utilizadas para validação:</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>INAAREES — Instituto Nacional de Avaliação, Acreditação e Reconhecimento de Estudos do Ensino Superior.</li>
              <li>MESCTI — Ministério do Ensino Superior, Ciência, Tecnologia e Inovação.</li>
              <li>Websites oficiais, editais de acesso e comunicados das Instituições de Ensino Superior da Huíla.</li>
            </ul>
          </div>

          <div className="border-t border-slate-200 pt-6 space-y-3">
            <h2 className="font-bold text-[#0B1F3A] text-sm">Estados distintos de acreditação:</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-3 border border-slate-200 rounded-lg">
                <AccreditationIndicator status="Acreditado" />
              </div>
              <div className="p-3 border border-slate-200 rounded-lg">
                <AccreditationIndicator status="Em processo de avaliação" />
              </div>
              <div className="p-3 border border-slate-200 rounded-lg">
                <AccreditationIndicator status="Não acreditado" />
              </div>
              <div className="p-3 border border-slate-200 rounded-lg">
                <AccreditationIndicator status="Informação não confirmada" />
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Nota: A ausência de informação confirmada nunca é tratada como falta de acreditação.
            </p>
          </div>
        </div>
      )}

      {route === 'faq' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-2 text-[#0B1F3A]">
            <HelpCircle className="w-6 h-6 text-[#B48327]" />
            <h1 className="font-display text-3xl font-bold">Perguntas Frequentes</h1>
          </div>

          <div className="divide-y divide-slate-200">
            {[
              {
                q: 'A HUILA EDUCA substitui o portal de inscrição da universidade?',
                a: 'Não. A HUILA EDUCA é um portal centralizado de informação e apoio à decisão. As candidaturas formais e pagamentos são sempre realizados através dos canais oficiais de cada instituição de ensino superior.',
              },
              {
                q: 'O que significa a etiqueta "DADOS DE DEMONSTRAÇÃO"?',
                a: 'Indica registos estruturados para validação técnica da plataforma enquanto se conclui a integração com os editais oficiais de cada instituição e do INAAREES.',
              },
              {
                q: 'Qual é a diferença entre "Não acreditado" e "Informação não confirmada"?',
                a: '"Não acreditado" significa que existe uma deliberação conhecida de não acreditação. "Informação não confirmada" significa apenas que o registo oficial ainda não foi disponibilizado ou verificado.',
              },
              {
                q: 'Como posso comunicar um erro numa propina ou contacto?',
                a: 'Podes usar o botão "Comunicar informação incorrecta" presente nas fichas dos cursos, nos perfis das instituições e no rodapé da plataforma.',
              },
            ].map((item, idx) => (
              <div key={idx} className="py-5">
                <h2 className="text-base font-bold text-slate-900">{item.q}</h2>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={onOpenReport}
              className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Comunicar informação incorrecta
            </button>
          </div>
        </div>
      )}

      {route === 'privacy' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-4 text-sm text-slate-700 leading-relaxed">
          <div className="flex items-center gap-2 text-[#0B1F3A]">
            <Shield className="w-5 h-5 text-[#B48327]" />
            <h1 className="font-display text-3xl font-bold">Política de Privacidade</h1>
          </div>
          <p className="max-w-prose">
            A plataforma HUILA EDUCA recolhe apenas os dados estritamente necessários quando o utilizador opta voluntariamente por subscrever alertas de vagas, comunicar informações incorrectas ou enviar mensagens de contacto.
          </p>
          <p className="max-w-prose">
            A lista de cursos guardados nos favoritos e os itens seleccionados para comparação são armazenados localmente no navegador do estudante, sem partilha comercial com terceiros.
          </p>
        </div>
      )}

      {route === 'terms' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-4 text-sm text-slate-700 leading-relaxed">
          <h1 className="font-display text-3xl font-bold text-[#0B1F3A]">
            Termos de Utilização
          </h1>
          <p className="max-w-prose">
            A informação disponibilizada na HUILA EDUCA destina-se a orientar candidatos e estudantes do ensino superior na província da Huíla. Antes de efectuar matrículas ou pagamentos, os candidatos devem confirmar os editais vigentes directamente junto da respectiva instituição e dos órgãos reguladores (MESCTI e INAAREES).
          </p>
        </div>
      )}

      {route === 'contact' && (
        <div className="grid md:grid-cols-12 gap-8">
          <div className="md:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">Contactos</h1>
            <p className="text-sm text-slate-600">
              Para instituições que pretendam actualizar os seus dados oficiais ou estudantes com dúvidas sobre a plataforma.
            </p>
            <div className="space-y-3 pt-2 text-sm text-slate-700">
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#B48327]" />
                <span>Lubango, Província da Huíla, Angola</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#1D4ED8]" />
                <span>contacto@huilaeduca.ao</span>
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onOpenReport}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Comunicar dado académico incorrecto
              </button>
            </div>
          </div>

          <div className="md:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-lg font-bold text-[#0B1F3A] mb-4">Enviar mensagem</h2>
            {sent ? (
              <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-700 mx-auto" />
                <p className="font-semibold text-emerald-950">Mensagem enviada com sucesso.</p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="text-xs font-semibold text-emerald-800 underline cursor-pointer"
                >
                  Enviar nova mensagem
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                {error && (
                  <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                    {error}
                  </p>
                )}
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nome *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assunto</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Ex.: Actualização de edital institucional"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mensagem *</label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={sending}
                  className="px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-sm font-semibold rounded-lg cursor-pointer"
                >
                  {sending ? 'A enviar...' : 'Enviar mensagem'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
