import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { getPriceForSize } from '../../lib/utils.ts';
import type { BottleSize, FragranceCategory } from '../../types/index.ts';
import { ProductCard } from '../product/ProductCard.tsx';
import { LuxuryLoader } from '../ui/LuxuryLoader.tsx';

export function CatalogView() {
  const { products, loadingStore } = useStore();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'Todos' | FragranceCategory>('Todos');
  const [priceRefSize, setPriceRefSize] = useState<BottleSize>('50ml');
  const [maxPrice, setMaxPrice] = useState<number>(350);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (category !== 'Todos' && p.category !== category) return false;
        if (
          q &&
          !p.name.toLowerCase().includes(q) &&
          !(p.inspiration || '').toLowerCase().includes(q) &&
          !p.shortDescription.toLowerCase().includes(q)
        ) {
          return false;
        }
        const refPrice = getPriceForSize(p, priceRefSize);
        if (refPrice > maxPrice) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') {
          return getPriceForSize(a, priceRefSize) - getPriceForSize(b, priceRefSize);
        }
        if (sortBy === 'price-desc') {
          return getPriceForSize(b, priceRefSize) - getPriceForSize(a, priceRefSize);
        }
        return (b.salesCount || 0) - (a.salesCount || 0);
      });
  }, [products, search, category, priceRefSize, maxPrice, sortBy]);

  if (loadingStore) {
    return <LuxuryLoader label="Carregando Catálogo..." />;
  }

  return (
    <div className="max-w-7xl mx-auto px-5 md:px-10 py-14">
      <div className="border-b border-[#E5DFD3] pb-8 mb-8">
        <p className="text-xs tracking-[0.2em] uppercase text-[#9E7830] font-semibold mb-2">
          Coleção Completa
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <h1 className="font-serif text-3xl md:text-5xl text-[#181512]">
            Todas as Fragrâncias
          </h1>
          <p className="text-xs font-mono tabular-nums text-[#7D7368]">
            {filtered.length} de {products.length} perfumes exibidos
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-3xl border border-[#EAE3D5] p-5 mb-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center shadow-[0_6px_24px_rgba(24,21,18,0.03)]">
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-[#847A6E] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar perfume, nota ou inspiração..."
            className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#FAF8F4] border border-[#E5DFD3] focus:border-[#9E7830] outline-none text-sm text-[#181512] placeholder:text-[#9A9084]"
          />
        </div>

        <div className="lg:col-span-4 flex items-center gap-1 p-1 rounded-full bg-[#F3EFE7] border border-[#E5DFD3] overflow-x-auto">
          {(['Todos', 'Feminino', 'Masculino', 'Unissex'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`flex-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                category === cat
                  ? 'bg-white text-[#181512] font-semibold shadow-xs'
                  : 'text-[#6B6257] hover:text-[#181512]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="lg:col-span-4 flex flex-wrap sm:flex-nowrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-[#5C544B] shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#9E7830]" />
            <select
              value={priceRefSize}
              onChange={(e) => setPriceRefSize(e.target.value as BottleSize)}
              className="rounded-full bg-[#FAF8F4] border border-[#E5DFD3] px-3 py-2 text-xs text-[#181512] outline-none focus:border-[#9E7830]"
              aria-label="Volume para filtro de preço"
            >
              <option value="30ml">30ml</option>
              <option value="50ml">50ml</option>
              <option value="100ml">100ml</option>
            </select>
          </div>

          <div className="flex-1 min-w-[120px]">
            <div className="flex justify-between text-[11px] text-[#7D7368] font-mono tabular-nums mb-1">
              <span>Até R$ {maxPrice}</span>
            </div>
            <input
              type="range"
              min={80}
              max={350}
              step={10}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#9E7830] cursor-pointer"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')
            }
            className="rounded-full bg-[#FAF8F4] border border-[#E5DFD3] px-3.5 py-2 text-xs text-[#181512] outline-none focus:border-[#9E7830]"
            aria-label="Ordenar coleção"
          >
            <option value="featured">Mais Procurados</option>
            <option value="price-asc">Menor Preço</option>
            <option value="price-desc">Maior Preço</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#EAE3D5] bg-white p-12 text-center">
          <p className="font-serif text-2xl text-[#181512] mb-2">
            Nenhuma fragrância encontrada
          </p>
          <p className="text-sm text-[#7D7368] mb-6">
            Ajuste os filtros de categoria, volume ou faixa de preço para explorar o catálogo.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('Todos');
              setMaxPrice(350);
            }}
            className="px-6 py-2.5 rounded-full bg-[#181512] hover:bg-[#9E7830] text-[#FAF8F4] text-xs font-semibold uppercase tracking-wider cursor-pointer transition-colors"
          >
            Limpar Filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
