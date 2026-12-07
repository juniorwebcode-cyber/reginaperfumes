import { MessageCircle } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { isSafeHttpUrl } from '../../lib/utils.ts';

export function Footer() {
  const { settings, navigate } = useStore();

  const whatsappDigits = (settings.whatsappNumber || '556599724951').replace(/\D/g, '');
  const whatsappLink = `https://wa.me/${whatsappDigits}`;

  return (
    <footer className="bg-[#F2EEE6] border-t border-[#E5DFD3] text-[#4D463E]">
      <div className="max-w-7xl mx-auto px-5 md:px-10 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Brand with transparent logo */}
        <div className="md:col-span-5 space-y-4">
          <img
            src={settings.logoUrl}
            alt={settings.brandTitle}
            referrerPolicy="no-referrer"
            className="h-14 w-auto object-contain bg-transparent"
          />
          <p className="text-xs md:text-sm text-[#6B6257] max-w-sm leading-relaxed">
            Alta perfumaria de luxo em frascos de 30ml, 50ml e 100ml. Fixação prolongada, apresentação nobre e atendimento personalizado.
          </p>
        </div>

        {/* Navigation */}
        <div className="md:col-span-3 space-y-3">
          <p className="text-xs tracking-[0.18em] uppercase text-[#9E7830] font-semibold">
            Navegação
          </p>
          <ul className="space-y-2.5 text-sm">
            <li>
              <button
                type="button"
                onClick={() => navigate('home')}
                className="hover:text-[#181512] transition-colors cursor-pointer"
              >
                Maison
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('catalog')}
                className="hover:text-[#181512] transition-colors cursor-pointer"
              >
                Catálogo Completo
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('about')}
                className="hover:text-[#181512] transition-colors cursor-pointer"
              >
                Sobre a Marca
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('contact')}
                className="hover:text-[#181512] transition-colors cursor-pointer"
              >
                Contato
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => navigate('policy')}
                className="hover:text-[#181512] transition-colors cursor-pointer"
              >
                Política de Privacidade e Entrega
              </button>
            </li>
          </ul>
        </div>

        {/* Social & WhatsApp */}
        <div className="md:col-span-4 space-y-4">
          <p className="text-xs tracking-[0.18em] uppercase text-[#9E7830] font-semibold">
            Canais Oficiais
          </p>
          <div className="flex flex-wrap gap-2.5 text-sm">
            {isSafeHttpUrl(settings.instagramUrl) && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-full bg-white border border-[#E2DBD0] hover:border-[#9E7830] hover:text-[#181512] transition-colors text-xs font-medium"
              >
                Instagram
              </a>
            )}
            {isSafeHttpUrl(settings.facebookUrl) && (
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-full bg-white border border-[#E2DBD0] hover:border-[#9E7830] hover:text-[#181512] transition-colors text-xs font-medium"
              >
                Facebook
              </a>
            )}
            {isSafeHttpUrl(settings.tiktokUrl) && (
              <a
                href={settings.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-full bg-white border border-[#E2DBD0] hover:border-[#9E7830] hover:text-[#181512] transition-colors text-xs font-medium"
              >
                TikTok
              </a>
            )}
          </div>

          <div className="pt-1">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#181512] hover:bg-[#9E7830] text-[#FAF8F4] text-xs font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Atendimento via WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-[#E2DBD0] py-5 px-5 md:px-10">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#7A7167]">
          <p>© {new Date().getFullYear()} {settings.brandTitle}. Todos os direitos reservados.</p>
          <button
            type="button"
            onClick={() => navigate('admin')}
            className="hover:text-[#9E7830] transition-colors cursor-pointer"
          >
            Acesso Administrativo
          </button>
        </div>
      </div>
    </footer>
  );
}
