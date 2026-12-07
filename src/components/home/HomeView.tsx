import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { GENERATED_MEDIA } from '../../data/initialData.ts';
import { useStore } from '../../context/StoreContext.tsx';
import type { FragranceCategory } from '../../types/index.ts';
import { ProductCard } from '../product/ProductCard.tsx';
import { LuxuryLoader } from '../ui/LuxuryLoader.tsx';

export function HomeView() {
  const { products, settings, navigate, loadingStore } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<'Todos' | FragranceCategory>('Todos');

  const showcaseList = useMemo(() => {
    const base =
      selectedCategory === 'Todos'
        ? products
        : products.filter((p) => p.category === selectedCategory);
    const featured = base.filter((p) => p.featured);
    return (featured.length >= 3 ? featured : base).slice(0, 6);
  }, [products, selectedCategory]);

  if (loadingStore) {
    return <LuxuryLoader />;
  }

  return (
    <div className="bg-[#FAF8F4] text-[#181512]">
      {/* 1. Sunlit Split Architectural Hero */}
      <section className="max-w-7xl mx-auto px-5 md:px-10 pt-8 pb-16 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Column */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-between bg-white rounded-3xl border border-[#EAE3D5] p-8 md:p-12 shadow-[0_12px_40px_rgba(24,21,18,0.03)]"
          >
            <div>
              <img
                src={settings.logoUrl}
                alt={settings.brandTitle}
                referrerPolicy="no-referrer"
                className="h-16 md:h-20 w-auto object-contain bg-transparent mb-8"
              />

              <p className="text-xs tracking-[0.22em] uppercase text-[#9E7830] font-semibold mb-3">
                Haute Parfumerie · Coleção Signature
              </p>

              <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#181512] leading-[1.1] tracking-tight mb-5">
                {settings.heroTitle}
              </h1>

              <p className="text-base text-[#5C544B] leading-relaxed max-w-lg mb-8">
                {settings.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate('catalog')}
                  className="px-7 py-3.5 rounded-full bg-[#181512] hover:bg-[#9E7830] text-[#FAF8F4] text-xs font-semibold tracking-[0.16em] uppercase transition-colors inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap shadow-sm"
                >
                  <span>Descubra a Coleção</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('about')}
                  className="px-7 py-3.5 rounded-full bg-[#FAF8F4] border border-[#DDD4C5] hover:border-[#9E7830] text-[#181512] text-xs font-semibold tracking-[0.14em] uppercase transition-colors cursor-pointer whitespace-nowrap"
                >
                  Nossa Maison
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-[#EFEAE0] pt-6 mt-10">
              <div>
                <p className="font-mono tabular-nums text-sm font-semibold text-[#181512]">
                  30 · 50 · 100ml
                </p>
                <p className="text-xs text-[#7D7368] mt-0.5">Frascos em Cristal</p>
              </div>
              <div>
                <p className="font-serif text-sm font-semibold text-[#181512]">
                  Alta Fixação
                </p>
                <p className="text-xs text-[#7D7368] mt-0.5">Extração Nobre</p>
              </div>
              <div>
                <p className="font-serif text-sm font-semibold text-[#181512]">
                  Concierge
                </p>
                <p className="text-xs text-[#7D7368] mt-0.5">Envio Todo Brasil</p>
              </div>
            </div>
          </motion.div>

          {/* Right Sunlit Campaign Frame */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 relative min-h-[360px] rounded-3xl overflow-hidden border border-[#EAE3D5] shadow-[0_20px_50px_rgba(24,21,18,0.06)]"
          >
            <img
              src={settings.heroBannerUrl || GENERATED_MEDIA.heroAtelier}
              alt="Regina Perfumes Atelier"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </motion.div>
        </div>
      </section>

      {/* 2. Featured Collection Grid */}
      <section className="max-w-7xl mx-auto px-5 md:px-10 py-14 border-t border-[#EAE3D5]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#9E7830] font-semibold mb-2">
              Curadoria da Maison
            </p>
            <h2 className="font-serif text-3xl md:text-4xl text-[#181512]">
              Fragrâncias em Destaque
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 rounded-full bg-[#EFEBE2] border border-[#E5DFD3]">
              {(['Todos', 'Feminino', 'Masculino', 'Unissex'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-white text-[#181512] font-semibold shadow-xs'
                      : 'text-[#6B6257] hover:text-[#181512]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => navigate('catalog')}
              className="px-5 py-2.5 rounded-full border border-[#DFD7C8] hover:border-[#9E7830] text-xs font-semibold text-[#181512] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Ver todos ({products.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {showcaseList.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 3. Craftsmanship & Flagship Boutique */}
      <section className="max-w-7xl mx-auto px-5 md:px-10 py-16 border-t border-[#EAE3D5]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 rounded-3xl overflow-hidden border border-[#EAE3D5] min-h-[340px]">
            <img
              src={GENERATED_MEDIA.editorialCraft}
              alt="Ingredientes nobres Regina Perfumes"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center bg-white rounded-3xl border border-[#EAE3D5] p-8 md:p-12 shadow-[0_12px_36px_rgba(24,21,18,0.03)]">
            <p className="text-xs tracking-[0.2em] uppercase text-[#9E7830] font-semibold mb-3">
              Savoir-Faire & Cristal
            </p>
            <h2 className="font-serif text-3xl md:text-4xl text-[#181512] mb-5">
              Três Volumes em Cristal e Ouro Champagne
            </h2>
            <p className="text-sm md:text-base text-[#5C544B] leading-relaxed mb-8">
              Cada criação Regina Perfumes é envasada sob controle rigoroso de lote e maceração olfativa. Escolha o frasco de 30ml para acompanhar seus compromissos, o clássico 50ml ou o majestoso Grand Flacon de 100ml.
            </p>

            <div className="rounded-2xl overflow-hidden border border-[#EAE3D5] h-44 mb-8">
              <img
                src={GENERATED_MEDIA.boutiqueBanner}
                alt="Boutique Regina Perfumes"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div>
              <button
                type="button"
                onClick={() => navigate('catalog')}
                className="px-7 py-3.5 rounded-full bg-[#181512] hover:bg-[#9E7830] text-[#FAF8F4] text-xs font-semibold tracking-[0.16em] uppercase transition-colors inline-flex items-center gap-2.5 cursor-pointer"
              >
                <span>Explorar Todas as Fragrâncias</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
