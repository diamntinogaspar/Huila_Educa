import { AppRoute } from './Header';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
  onOpenReport: () => void;
}

export function Footer({ onNavigate, onOpenReport }: FooterProps) {
  return (
    <footer className="bg-[#0B1F3A] text-slate-200 border-t border-[#132F54] mt-16 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-white/10">
          <div>
            <p className="font-display text-lg font-bold text-white tracking-tight">
              HUILA EDUCA
            </p>
            <p className="text-xs text-[#E3BE6E] mt-1 font-medium">
              O teu futuro académico começa aqui.
            </p>
            <p className="text-xs text-slate-300 mt-3 leading-relaxed">
              Portal centralizado de consulta do ensino superior na província da Huíla, Angola. Transparência sobre cursos, propinas, vagas e acreditação INAAREES.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Explorar Plataforma
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('institutions')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Catálogo de Instituições
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Catálogo de Cursos
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('vacancies')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Vagas e Candidaturas
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('compare')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Comparador de Instituições
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('map')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Mapa da Huíla
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Transparência e Apoio
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Sobre a plataforma e como funciona
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('sources')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Fontes de informação
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('faq')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Perguntas frequentes
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenReport}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Comunicar informação incorrecta
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Institucional e Gestão
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contactos
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Política de privacidade
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Termos de utilização
                </button>
              </li>
              <li className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-md transition-colors cursor-pointer"
                >
                  Painel Administrativo
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} HUILA EDUCA — Lubango, Província da Huíla, Angola.</p>
          <p>
            Nota de transparência: Os registos marcados como &ldquo;DADOS DE DEMONSTRAÇÃO&rdquo; servem para validação funcional antes da integração de editais oficiais.
          </p>
        </div>
      </div>
    </footer>
  );
}
