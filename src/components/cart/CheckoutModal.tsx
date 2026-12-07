import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, ExternalLink, MessageCircle, Tag, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { formatBRL } from '../../lib/utils.ts';
import type { Order } from '../../types/index.ts';

export function CheckoutModal() {
  const {
    cart,
    cartSubtotal,
    isCheckoutOpen,
    setIsCheckoutOpen,
    clearCart,
    refreshPublicStore,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [stateUf, setStateUf] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [notes, setNotes] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
  } | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [completedOrder, setCompletedOrder] = useState<{
    order: Order;
    whatsappUrl: string;
  } | null>(null);

  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const total = Math.max(0, Number((cartSubtotal - discount).toFixed(2)));

  const handleApplyCoupon = async () => {
    setCouponMsg(null);
    if (!couponInput.trim()) return;
    try {
      const resp = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponInput.trim(), subtotal: cartSubtotal }),
      });
      const data = (await resp.json()) as {
        valid?: boolean;
        code?: string;
        discount?: number;
        message?: string;
      };
      if (!resp.ok || !data.valid || !data.code) {
        setAppliedCoupon(null);
        setCouponMsg(data.message || 'Cupom inválido.');
        return;
      }
      setAppliedCoupon({ code: data.code, discount: data.discount || 0 });
      setCouponMsg(`Cupom ${data.code} aplicado com sucesso.`);
    } catch {
      setCouponMsg('Erro ao validar cupom.');
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const resp = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          address: {
            street,
            number,
            complement,
            neighborhood,
            city,
            state: stateUf,
            zipCode,
          },
          items: cart.map((item) => ({
            productId: item.productId,
            size: item.size,
            quantity: item.quantity,
          })),
          couponCode: appliedCoupon?.code,
          notes,
        }),
      });
      const data = (await resp.json()) as {
        order?: Order;
        whatsappUrl?: string;
        error?: string;
      };
      if (!resp.ok || !data.order || !data.whatsappUrl) {
        setErrorMsg(data.error || 'Não foi possível concluir o pedido.');
        return;
      }
      setCompletedOrder({ order: data.order, whatsappUrl: data.whatsappUrl });
      clearCart();
      void refreshPublicStore();
      window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer');
    } catch {
      setErrorMsg('Erro de conexão ao registrar o pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setIsCheckoutOpen(false);
    setCompletedOrder(null);
    setErrorMsg(null);
  };

  return (
    <AnimatePresence>
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#181512]/45 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            className="relative z-10 w-full max-w-2xl rounded-3xl bg-white border border-[#EAE3D5] p-6 md:p-8 max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-4 mb-6">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#9E7830] font-semibold">
                  Regina Perfumes · Concierge
                </p>
                <h2 className="font-serif text-2xl text-[#181512]">
                  {completedOrder ? 'Pedido Registrado' : 'Finalizar Pedido'}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-2 rounded-full text-[#6B6257] hover:bg-[#F3EFE7] hover:text-[#181512] cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {completedOrder ? (
              <div className="space-y-6 py-4 text-center">
                <CheckCircle2 className="w-12 h-12 text-[#9E7830] mx-auto" />
                <div>
                  <h3 className="font-serif text-2xl text-[#181512] mb-2">
                    Pedido #{completedOrder.order.id} Confirmado
                  </h3>
                  <p className="text-sm text-[#5C544B] max-w-md mx-auto leading-relaxed">
                    Seu resumo exclusivo foi gerado e encaminhado para o nosso WhatsApp oficial. Caso a janela não tenha aberto automaticamente, clique abaixo:
                  </p>
                </div>

                <div className="rounded-2xl bg-[#FAF8F4] border border-[#EAE3D5] p-4 text-left text-xs space-y-1.5 max-w-md mx-auto font-mono tabular-nums text-[#5C544B]">
                  <p>Cliente: {completedOrder.order.customerName}</p>
                  <p>Itens: {completedOrder.order.itemCount}</p>
                  <p className="text-[#9E7830] font-semibold">
                    Total: {formatBRL(completedOrder.order.total)}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <a
                    href={completedOrder.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-[#181512] hover:bg-[#9E7830] text-[#FAF8F4] text-xs font-semibold tracking-wider uppercase inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Abrir Pedido no WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-full border border-[#DFD7C8] text-xs text-[#5C544B] hover:text-[#181512] uppercase tracking-wider cursor-pointer"
                  >
                    Continuar na Loja
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitOrder} className="space-y-5">
                {errorMsg && (
                  <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
                    {errorMsg}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#5C544B] font-medium mb-1.5">
                      Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Ex: Maria Clara Almeida"
                      className="w-full px-4 py-2.5 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#5C544B] font-medium mb-1.5">
                      Telefone / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="w-full px-4 py-2.5 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512]"
                    />
                  </div>
                </div>

                <div className="border-t border-[#EFEAE0] pt-4">
                  <p className="text-xs tracking-[0.16em] uppercase text-[#9E7830] font-semibold mb-3">
                    Endereço de Entrega
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                    <div className="md:col-span-4">
                      <label className="block text-xs text-[#5C544B] mb-1">CEP *</label>
                      <input
                        type="text"
                        required
                        value={zipCode}
                        onChange={(e) => setZipCode(e.target.value)}
                        placeholder="00000-000"
                        className="w-full px-3.5 py-2 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512]"
                      />
                    </div>
                    <div className="md:col-span-6">
                      <label className="block text-xs text-[#5C544B] mb-1">Rua / Avenida *</label>
                      <input
                        type="text"
                        required
                        value={street}
                        onChange={(e) => setStreet(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs text-[#5C544B] mb-1">Número *</label>
                      <input
                        type="text"
                        required
                        value={number}
                        onChange={(e) => setNumber(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512]"
                      />
                    </div>
                    <div className="md:col-span-4">
                      <label className="block text-xs text-[#5C544B] mb-1">Complemento</label>
                      <input
                        type="text"
                        value={complement}
                        onChange={(e) => setComplement(e.target.value)}
                        placeholder="Apto, bloco..."
                        className="w-full px-3.5 py-2 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512]"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-xs text-[#5C544B] mb-1">Bairro *</label>
                      <input
                        type="text"
                        required
                        value={neighborhood}
                        onChange={(e) => setNeighborhood(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512]"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-xs text-[#5C544B] mb-1">Cidade *</label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-xs text-[#5C544B] mb-1">Estado *</label>
                      <input
                        type="text"
                        required
                        maxLength={2}
                        value={stateUf}
                        onChange={(e) => setStateUf(e.target.value.toUpperCase())}
                        placeholder="SP"
                        className="w-full px-3.5 py-2 rounded-2xl bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512]"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#EFEAE0] pt-4">
                  <div>
                    <label className="block text-xs text-[#5C544B] mb-1.5">
                      Cupom de Desconto
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="w-3.5 h-3.5 text-[#847A6E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          placeholder="Ex: REGINA10"
                          className="w-full pl-9 pr-3 py-2 rounded-full bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-xs font-mono uppercase text-[#181512]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-4 py-2 rounded-full border border-[#9E7830]/50 text-xs font-medium text-[#9E7830] hover:bg-[#9E7830] hover:text-white transition-colors cursor-pointer"
                      >
                        Aplicar
                      </button>
                    </div>
                    {couponMsg && (
                      <p
                        className={`text-[11px] mt-1.5 ${
                          appliedCoupon ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {couponMsg}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs text-[#5C544B] mb-1.5">
                      Observações
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Cartão presente, melhor horário..."
                      className="w-full px-4 py-2 rounded-full bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512]"
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FAF8F4] border border-[#EAE3D5] p-4 space-y-2 text-sm">
                  <div className="flex justify-between text-[#5C544B]">
                    <span>Subtotal ({cart.reduce((s, i) => s + i.quantity, 0)} itens)</span>
                    <span className="font-mono tabular-nums">{formatBRL(cartSubtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Desconto ({appliedCoupon?.code})</span>
                      <span className="font-mono tabular-nums">-{formatBRL(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-semibold text-[#181512] border-t border-[#E5DFD3] pt-2">
                    <span>Total do Pedido</span>
                    <span className="font-mono tabular-nums text-[#9E7830]">
                      {formatBRL(total)}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || cart.length === 0}
                  className="w-full py-3.5 rounded-full bg-[#181512] hover:bg-[#9E7830] disabled:opacity-50 text-[#FAF8F4] text-xs font-semibold tracking-[0.16em] uppercase transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Gerando Pedido...'
                      : 'Confirmar e Enviar no WhatsApp'}
                  </span>
                </button>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
