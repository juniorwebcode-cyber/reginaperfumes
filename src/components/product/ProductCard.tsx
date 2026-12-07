import { useState } from 'react';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import {
  formatBRL,
  getBottleUrlForSize,
  getPriceForSize,
  getStockForSize,
} from '../../lib/utils.ts';
import type { BottleSize, Product } from '../../types/index.ts';
import { BottleShowcase } from './BottleShowcase.tsx';

export function ProductCard({ product }: { product: Product }) {
  const { settings, navigate, addToCart } = useStore();
  const [selectedSize, setSelectedSize] = useState<BottleSize>('50ml');

  const bottleUrl = getBottleUrlForSize(product, selectedSize, settings);
  const price = getPriceForSize(product, selectedSize);
  const stock = getStockForSize(product, selectedSize);
  const outOfStock = stock <= 0;

  return (
    <article className="group flex flex-col bg-white rounded-3xl border border-[#EAE3D5] shadow-[0_6px_26px_rgba(24,21,18,0.03)] hover:shadow-[0_18px_42px_rgba(24,21,18,0.08)] hover:border-[#C5A059]/60 transition-all duration-300 hover:-translate-y-1 overflow-hidden">
      {/* Bottle Display Pedestal */}
      <div
        onClick={() => navigate('product', product.id)}
        className="relative cursor-pointer bg-gradient-to-b from-[#F8F5EE] to-[#EFEAE0] border-b border-[#EAE3D5] px-4 pt-6 pb-4"
      >
        <BottleShowcase
          bottleUrl={bottleUrl}
          logoUrl={settings.logoUrl}
          size={selectedSize}
          productName={product.name}
          compact
        />
      </div>

      {/* Details */}
      <div className="flex flex-col flex-1 p-6 gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#7D7368] mb-1.5">
            <span>{product.category}</span>
            {product.batchCode && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Lote {product.batchCode}</span>
              </>
            )}
          </div>

          <h3
            onClick={() => navigate('product', product.id)}
            className="font-serif text-xl text-[#181512] group-hover:text-[#9E7830] transition-colors cursor-pointer line-clamp-1"
          >
            {product.name}
          </h3>

          <p className="text-xs text-[#5E564D] mt-1.5 line-clamp-2 leading-relaxed">
            {product.shortDescription}
          </p>
        </div>

        {/* Rounded Segmented Size Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[#F3EFE7] border border-[#E6DFD3]">
          {(['30ml', '50ml', '100ml'] as BottleSize[]).map((size) => {
            const active = selectedSize === size;
            return (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                className={`py-1.5 rounded-full text-xs font-mono tabular-nums transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#181512] font-semibold shadow-xs'
                    : 'text-[#6E655B] hover:text-[#181512]'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>

        {/* Price & Rounded Actions */}
        <div className="mt-auto pt-3 flex items-center justify-between gap-3 border-t border-[#F0EAE0]">
          <div>
            <p className="font-mono tabular-nums text-base font-semibold text-[#181512]">
              {formatBRL(price)}
            </p>
            <p className="text-[11px] text-[#847A6E] tabular-nums">
              {outOfStock ? 'Indisponível' : `${stock} disponíveis`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('product', product.id)}
              className="px-3.5 py-2 rounded-full text-xs font-medium text-[#4D463E] hover:text-[#181512] border border-[#DFD7C8] hover:border-[#9E7830] transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              title="Ver detalhes e escolher tamanho"
            >
              <span>Detalhes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(product, selectedSize, 1)}
              className="px-4 py-2 rounded-full bg-[#181512] hover:bg-[#9E7830] disabled:opacity-40 disabled:cursor-not-allowed text-[#FAF8F4] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Adicionar</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
