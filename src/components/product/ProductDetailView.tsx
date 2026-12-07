import { useState } from 'react';
import { ArrowLeft, Minus, Plus, ShieldCheck, ShoppingBag } from 'lucide-react';
import { GENERATED_MEDIA } from '../../data/initialData.ts';
import { useStore } from '../../context/StoreContext.tsx';
import {
  formatBRL,
  getBottleUrlForSize,
  getPriceForSize,
  getStockForSize,
} from '../../lib/utils.ts';
import type { BottleSize } from '../../types/index.ts';
import { BottleShowcase } from './BottleShowcase.tsx';

export function ProductDetailView() {
  const { products, selectedProductId, settings, navigate, addToCart } = useStore();
  const [selectedSize, setSelectedSize] = useState<BottleSize>('50ml');
  const [quantity, setQuantity] = useState(1);
  const [activeGalleryMode, setActiveGalleryMode] = useState<'bottle' | 'mood'>('bottle');

  const product = products.find((p) => p.id === selectedProductId) || products[0];

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-5 py-20 text-center">
        <p className="font-serif text-2xl text-[#181512] mb-4">Produto não encontrado</p>
        <button
          type="button"
          onClick={() => navigate('catalog')}
          className="px-6 py-2.5 rounded-full bg-[#181512] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider"
        >
          Voltar ao Catálogo
        </button>
      </div>
    );
  }

  const bottleUrl = getBottleUrlForSize(product, selectedSize, settings);
  const currentPrice = getPriceForSize(product, selectedSize);
  const currentStock = getStockForSize(product, selectedSize);
  const moodImage =
    product.category === 'Masculino'
      ? GENERATED_MEDIA.boutiqueBanner
      : GENERATED_MEDIA.editorialCraft;

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-10 py-10 md:py-16">
      <button
        type="button"
        onClick={() => navigate('catalog')}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#E5DFD3] bg-white text-xs tracking-wider uppercase text-[#5C544B] hover:text-[#181512] hover:border-[#9E7830] mb-8 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Voltar à Coleção</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Sticky Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-28 space-y-4">
          <div className="rounded-3xl bg-gradient-to-b from-[#F8F5EE] to-[#EFEAE0] border border-[#EAE3D5] overflow-hidden shadow-[0_12px_36px_rgba(24,21,18,0.04)]">
            {activeGalleryMode === 'bottle' ? (
              <div className="p-6">
                <BottleShowcase
                  bottleUrl={bottleUrl}
                  logoUrl={settings.logoUrl}
                  size={selectedSize}
                  productName={product.name}
                />
              </div>
            ) : (
              <div className="h-[360px] md:h-[480px] relative">
                <img
                  src={moodImage}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-4 gap-3">
            {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  setSelectedSize(sz);
                  setActiveGalleryMode('bottle');
                }}
                className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                  activeGalleryMode === 'bottle' && selectedSize === sz
                    ? 'border-[#9E7830] bg-white shadow-xs'
                    : 'border-[#EAE3D5] bg-[#F5F2EB] hover:bg-white'
                }`}
              >
                <span className="block font-mono tabular-nums text-xs font-semibold text-[#9E7830]">
                  {sz}
                </span>
                <span className="block text-[11px] text-[#7D7368] mt-0.5">Frasco</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setActiveGalleryMode('mood')}
              className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                activeGalleryMode === 'mood'
                  ? 'border-[#9E7830] bg-white shadow-xs'
                  : 'border-[#EAE3D5] bg-[#F5F2EB] hover:bg-white'
              }`}
            >
              <span className="block text-xs font-semibold text-[#181512]">Atelier</span>
              <span className="block text-[11px] text-[#7D7368] mt-0.5">Ambiente</span>
            </button>
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-[#EAE3D5] p-7 md:p-10 space-y-7 shadow-[0_12px_36px_rgba(24,21,18,0.03)]">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9E7830] font-semibold mb-2">
              <span>{product.category}</span>
              {product.inspiration && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#7D7368] font-normal">{product.inspiration}</span>
                </>
              )}
            </div>
            <h1 className="font-serif text-3xl md:text-4xl text-[#181512] mb-3">
              {product.name}
            </h1>
            <p className="font-mono tabular-nums text-2xl md:text-3xl text-[#181512] font-semibold">
              {formatBRL(currentPrice)}
            </p>
          </div>

          <p className="text-sm md:text-base text-[#5C544B] leading-relaxed">
            {product.longDescription}
          </p>

          {product.olfactoryNotes && (
            <div className="border-t border-b border-[#EFEAE0] py-4">
              <p className="text-xs tracking-[0.18em] uppercase text-[#847A6E] mb-1.5">
                Pirâmide Olfativa
              </p>
              <p className="text-sm text-[#181512]">{product.olfactoryNotes}</p>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs tracking-[0.16em] uppercase text-[#5C544B] font-semibold">
                Selecione o Volume
              </span>
              <span className="text-xs font-mono tabular-nums text-[#7D7368]">
                {currentStock > 0 ? `${currentStock} unidades disponíveis` : 'Esgotado'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {(['30ml', '50ml', '100ml'] as BottleSize[]).map((sz) => {
                const active = selectedSize === sz;
                const szPrice = getPriceForSize(product, sz);
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => {
                      setSelectedSize(sz);
                      setActiveGalleryMode('bottle');
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#9E7830] bg-[#FAF6EE] shadow-xs'
                        : 'border-[#EAE3D5] bg-[#FAF8F4] hover:border-[#C5A059]'
                    }`}
                  >
                    <span className="block font-mono tabular-nums text-sm font-semibold text-[#181512]">
                      {sz}
                    </span>
                    <span className="block font-mono tabular-nums text-xs text-[#9E7830] mt-1">
                      {formatBRL(szPrice)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
            <div className="inline-flex items-center justify-between rounded-full border border-[#DFD7C8] bg-[#FAF8F4] px-4 py-2.5 sm:w-36">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-1 text-[#5C544B] hover:text-[#181512] cursor-pointer"
                aria-label="Diminuir quantidade"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono tabular-nums text-sm font-semibold text-[#181512]">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, currentStock), q + 1))}
                className="p-1 text-[#5C544B] hover:text-[#181512] cursor-pointer"
                aria-label="Aumentar quantidade"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={currentStock <= 0}
              onClick={() => addToCart(product, selectedSize, quantity)}
              className="flex-1 py-3.5 px-7 rounded-full bg-[#181512] hover:bg-[#9E7830] disabled:opacity-40 text-[#FAF8F4] text-xs font-semibold tracking-[0.16em] uppercase transition-colors inline-flex items-center justify-center gap-2.5 cursor-pointer shadow-sm"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Adicionar ao Carrinho</span>
            </button>
          </div>

          {(product.batchCode || product.manufactureDate || product.expiryDate) && (
            <div className="pt-4 border-t border-[#EFEAE0] flex flex-wrap items-center gap-4 text-xs text-[#7D7368] font-mono tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-[#5C544B] font-sans">
                <ShieldCheck className="w-4 h-4 text-[#9E7830]" />
                Autenticidade Garantida
              </span>
              {product.batchCode && <span>Lote: {product.batchCode}</span>}
              {product.manufactureDate && <span>Fab.: {product.manufactureDate}</span>}
              {product.expiryDate && <span>Val.: {product.expiryDate}</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
