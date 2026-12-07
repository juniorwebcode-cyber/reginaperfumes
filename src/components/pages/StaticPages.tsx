import { useState } from 'react';
import { Lock, MessageCircle, ShieldCheck, Truck } from 'lucide-react';
import { GENERATED_MEDIA } from '../../data/initialData.ts';
import { useStore } from '../../context/StoreContext.tsx';

export function AboutView() {
  const { settings, navigate } = useStore();
  return (
    <div className="max-w-6xl mx-auto px-5 md:px-10 py-16 space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs tracking-[0.2em] uppercase text-[#9E7830] font-semibold">
            A Maison Regina Perfumes
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-[#181512]">
            Alta Perfumaria com Alma Artesanal
          </h1>
          <p className="text-sm md:text-base text-[#5C544B] leading-relaxed">
            Nascida da paixão pelas grandes casas olfativas internacionais, a{' '}
            <strong className="text-[#181512] font-semibold">
              {settings.brandTitle}
            </strong>{' '}
            reúne essências concentradas de altíssima pureza, maceração controlada e frascos de vidro cristalino com acabamento em ouro champagne.
          </p>
          <p className="text-sm md:text-base text-[#5C544B] leading-relaxed">
            Cada fragrância passa por rigorosa inspeção de lote, data de fabricação e fixação prolongada, oferecendo uma experiência sensorial comparável às maisons europeias mais prestigiadas em formatos de 30ml, 50ml e 100ml.
          </p>
          <button
            type="button"
            onClick={() => navigate('catalog')}
            className="px-7 py-3.5 rounded-full bg-[#181512] hover:bg-[#9E7830] text-[#FAF8F4] text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer"
          >
            Explorar Coleção
          </button>
        </div>
        <div className="lg:col-span-6 rounded-3xl border border-[#EAE3D5] overflow-hidden shadow-[0_14px_40px_rgba(24,21,18,0.05)]">
          <img
            src={GENERATED_MEDIA.editorialCraft}
            alt="Atelier Regina Perfumes"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#E5DFD3] pt-12">
        <div className="bg-white rounded-3xl border border-[#EAE3D5] p-7">
          <ShieldCheck className="w-6 h-6 text-[#9E7830] mb-4" />
          <h3 className="font-serif text-xl text-[#181512] mb-2">
            Concentração Intensa
          </h3>
          <p className="text-xs md:text-sm text-[#5C544B] leading-relaxed">
            Óleos aromáticos selecionados para projeção equilibrada e fixação superior ao longo do dia e da noite.
          </p>
        </div>
        <div className="bg-white rounded-3xl border border-[#EAE3D5] p-7">
          <Truck className="w-6 h-6 text-[#9E7830] mb-4" />
          <h3 className="font-serif text-xl text-[#181512] mb-2">
            Envio Protegido
          </h3>
          <p className="text-xs md:text-sm text-[#5C544B] leading-relaxed">
            Embalagens reforçadas e rastreamento completo para todo o Brasil com atendimento dedicado via WhatsApp.
          </p>
        </div>
        <div className="bg-white rounded-3xl border border-[#EAE3D5] p-7">
          <Lock className="w-6 h-6 text-[#9E7830] mb-4" />
          <h3 className="font-serif text-xl text-[#181512] mb-2">
            Controle de Lote
          </h3>
          <p className="text-xs md:text-sm text-[#5C544B] leading-relaxed">
            Rastreabilidade de fabricação e validade em cada frasco, assegurando frescor e integridade olfativa.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ContactView() {
  const { settings } = useStore();
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');

  const handleConcierge = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = (settings.whatsappNumber || '556599724951').replace(/\D/g, '');
    const text = `Olá, *${settings.brandTitle}*! Meu nome é ${name || 'Cliente'}.\n${message || 'Gostaria de receber consultoria olfativa sobre as fragrâncias.'}`;
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="max-w-4xl mx-auto px-5 md:px-10 py-16">
      <div className="border-b border-[#E5DFD3] pb-8 mb-10">
        <p className="text-xs tracking-[0.2em] uppercase text-[#9E7830] font-semibold mb-2">
          Concierge & Atendimento
        </p>
        <h1 className="font-serif text-3xl md:text-5xl text-[#181512]">
          Fale com a Regina Perfumes
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-5 rounded-3xl bg-white border border-[#EAE3D5] p-7 space-y-6">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#847A6E] mb-1">
              WhatsApp Concierge
            </p>
            <p className="font-mono tabular-nums text-base font-semibold text-[#9E7830]">
              +{settings.whatsappNumber}
            </p>
          </div>
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#847A6E] mb-1">
              Horário de Atendimento
            </p>
            <p className="text-sm text-[#5C544B]">
              Segunda a Sábado, das 09h às 19h
            </p>
          </div>
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#847A6E] mb-1">
              Consultoria Olfativa
            </p>
            <p className="text-sm text-[#5C544B] leading-relaxed">
              Auxiliamos na escolha da fragrância ideal para ocasiões especiais, presentes ou assinatura pessoal.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleConcierge}
          className="md:col-span-7 rounded-3xl bg-white border border-[#EAE3D5] p-7 space-y-5"
        >
          <div>
            <label className="block text-xs tracking-wider uppercase text-[#5C544B] font-semibold mb-2">
              Seu Nome
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Como gostaria de ser chamado(a)?"
              className="w-full px-4 py-2.5 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512]"
            />
          </div>

          <div>
            <label className="block text-xs tracking-wider uppercase text-[#5C544B] font-semibold mb-2">
              Mensagem ou Dúvida
            </label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Descreva as notas que mais aprecia ou tire dúvidas sobre seu pedido..."
              className="w-full px-4 py-2.5 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-full bg-[#181512] hover:bg-[#9E7830] text-[#FAF8F4] text-xs font-semibold tracking-wider uppercase transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Iniciar Atendimento no WhatsApp</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export function PolicyView() {
  return (
    <div className="max-w-4xl mx-auto px-5 md:px-10 py-16 space-y-10">
      <div className="border-b border-[#E5DFD3] pb-8">
        <p className="text-xs tracking-[0.2em] uppercase text-[#9E7830] font-semibold mb-2">
          Transparência & Compromisso
        </p>
        <h1 className="font-serif text-3xl md:text-5xl text-[#181512]">
          Política de Privacidade e Entrega
        </h1>
      </div>

      <div className="space-y-6 text-sm md:text-base text-[#5C544B] leading-relaxed">
        <section className="rounded-3xl bg-white border border-[#EAE3D5] p-7 space-y-3">
          <h2 className="font-serif text-2xl text-[#181512]">
            1. Proteção de Dados e Privacidade
          </h2>
          <p>
            As informações fornecidas no momento da finalização do pedido (nome completo, telefone/WhatsApp e endereço de entrega) são utilizadas exclusivamente para o processamento, envio e acompanhamento da sua compra na Regina Perfumes. Não compartilhamos ou comercializamos dados de clientes com terceiros.
          </p>
        </section>

        <section className="rounded-3xl bg-white border border-[#EAE3D5] p-7 space-y-3">
          <h2 className="font-serif text-2xl text-[#181512]">
            2. Prazos de Postagem e Entrega
          </h2>
          <p>
            Após a confirmação do pedido via WhatsApp, o preparo artesanal e despacho ocorrem em até 1 a 2 dias úteis. Todos os frascos são protegidos em embalagens acolchoadas de alta segurança e acompanham código de rastreamento.
          </p>
        </section>

        <section className="rounded-3xl bg-white border border-[#EAE3D5] p-7 space-y-3">
          <h2 className="font-serif text-2xl text-[#181512]">
            3. Trocas e Garantia de Integridade
          </h2>
          <p>
            Caso o frasco chegue avariado durante o transporte, realizamos a reposição imediata sem custos adicionais mediante envio de foto no recebimento pelo nosso canal oficial de WhatsApp.
          </p>
        </section>
      </div>
    </div>
  );
}
