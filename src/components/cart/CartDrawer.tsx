import { AnimatePresence, motion } from 'motion/react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { formatBRL } from '../../lib/utils.ts';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    isCartOpen,
    setIsCartOpen,
    setIsCheckoutOpen,
    updateCartQuantity,
    removeFromCart,
    settings,
  } = useStore();

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="fixed inset-0 bg-[#181512]/40 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-[#FAF8F4] border-l border-[#E5DFD3] flex flex-col h-full shadow-2xl"
          >
            <div className="px-6 py-5 border-b border-[#E5DFD3] bg-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#9E7830]" />
                <h2 className="font-serif text-xl text-[#181512]">
                  Sua Sacola ({cartCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="p-2 rounded-full text-[#6B6257] hover:bg-[#F3EFE7] hover:text-[#181512] cursor-pointer"
                aria-label="Fechar sacola"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3.5">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <ShoppingBag className="w-10 h-10 text-[#9E7830]/45 mb-4" />
                  <p className="font-serif text-lg text-[#181512] mb-1">
                    Sua sacola está vazia
                  </p>
                  <p className="text-xs text-[#7D7368] max-w-xs">
                    Explore nossa coleção e selecione o volume desejado (30ml, 50ml ou 100ml).
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="flex gap-4 p-3.5 rounded-2xl bg-white border border-[#EAE3D5]"
                  >
                    <div className="relative w-16 h-20 shrink-0 rounded-xl bg-[#F5F2EB] border border-[#EAE3D5] flex items-center justify-center p-1">
                      <img
                        src={item.bottleUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-16 w-auto object-contain mix-blend-multiply"
                      />
                      <img
                        src={settings.logoUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="absolute w-7 h-auto object-contain bg-transparent top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif text-sm text-[#181512] truncate">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId, item.size)}
                          className="text-[#847A6E] hover:text-red-600 transition-colors cursor-pointer"
                          aria-label={`Remover ${item.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-xs text-[#7D7368] font-mono tabular-nums mt-0.5">
                        {item.size} · {formatBRL(item.unitPrice)}
                      </p>

                      <div className="flex items-center justify-between mt-3">
                        <div className="inline-flex items-center rounded-full border border-[#DFD7C8] bg-[#FAF8F4]">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(
                                item.productId,
                                item.size,
                                item.quantity - 1
                              )
                            }
                            className="px-2.5 py-1 text-[#5C544B] hover:text-[#181512] cursor-pointer"
                            aria-label="Diminuir"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-mono tabular-nums text-[#181512]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(
                                item.productId,
                                item.size,
                                item.quantity + 1
                              )
                            }
                            className="px-2.5 py-1 text-[#5C544B] hover:text-[#181512] cursor-pointer"
                            aria-label="Aumentar"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <p className="font-mono tabular-nums text-sm font-semibold text-[#181512]">
                          {formatBRL(item.unitPrice * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-[#E5DFD3] bg-white space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#5C544B]">Subtotal</span>
                  <span className="font-mono tabular-nums text-lg font-semibold text-[#181512]">
                    {formatBRL(cartSubtotal)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCartOpen(false);
                    setIsCheckoutOpen(true);
                  }}
                  className="w-full py-3.5 rounded-full bg-[#181512] hover:bg-[#9E7830] text-[#FAF8F4] text-xs font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer"
                >
                  Finalizar Pedido via WhatsApp
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
