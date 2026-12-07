import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  CloudUpload,
  Edit3,
  ExternalLink,
  Eye,
  LogOut,
  Package,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShoppingCart,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import {
  deleteCouponFromFirestore,
  deleteProductFromFirestore,
  seedCatalogToFirestore,
  syncCouponToFirestore,
  syncOrderStatusToFirestore,
  syncProductToFirestore,
  syncSettingsToFirestore,
} from '../../lib/firebase.ts';
import { formatBRL } from '../../lib/utils.ts';
import type {
  Coupon,
  FragranceCategory,
  Order,
  OrderStatus,
  Product,
  SiteSettings,
} from '../../types/index.ts';
import { AdminLogin } from './AdminLogin.tsx';
import { ImageUploadField } from './ImageUploadField.tsx';

type AdminTab = 'dashboard' | 'products' | 'orders' | 'coupons' | 'settings';

export function AdminPanel() {
  const {
    adminToken,
    adminEmail,
    firebaseUser,
    logoutAdmin,
    navigate,
    adminProducts,
    adminOrders,
    adminCoupons,
    settings,
    refreshAdminData,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [toast, setToast] = useState<string | null>(null);
  const [syncingFs, setSyncingFs] = useState(false);

  // Products state
  const [productSearch, setProductSearch] = useState('');
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);

  // Orders state
  const [orderFilter, setOrderFilter] = useState<'Todos' | OrderStatus>('Todos');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Coupons state
  const [newCoupon, setNewCoupon] = useState<{
    code: string;
    type: 'percent' | 'fixed';
    value: number;
    expiresAt: string;
    singleUse: boolean;
  }>({
    code: '',
    type: 'percent',
    value: 10,
    expiresAt: '2027-12-31',
    singleUse: false,
  });

  // Settings state
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Dashboard analytics
  const analytics = useMemo(() => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    let totalRevenue = 0;
    let dayRevenue = 0;
    let weekRevenue = 0;
    let monthRevenue = 0;

    const validOrders = adminOrders.filter((o) => o.status !== 'Cancelado');
    for (const order of validOrders) {
      totalRevenue += order.total;
      const created = Date.parse(order.createdAt);
      if (!Number.isNaN(created)) {
        const diff = now - created;
        if (diff <= dayMs) dayRevenue += order.total;
        if (diff <= 7 * dayMs) weekRevenue += order.total;
        if (diff <= 30 * dayMs) monthRevenue += order.total;
      }
    }

    const dailyMap = new Map<string, number>();
    for (const order of validOrders) {
      const dateKey = order.createdAt.slice(5, 10);
      dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + order.total);
    }
    const chartData = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, revenue]) => ({ date, revenue: Number(revenue.toFixed(2)) }));

    const topProducts = [...adminProducts]
      .sort((a, b) => (b.salesCount || 0) - (a.salesCount || 0))
      .slice(0, 6)
      .map((p) => ({
        name: p.name.split('—')[0].trim().slice(0, 16),
        vendas: p.salesCount || 0,
      }));

    return {
      totalRevenue,
      dayRevenue,
      weekRevenue,
      monthRevenue,
      chartData,
      topProducts,
    };
  }, [adminOrders, adminProducts]);

  if (!adminToken) {
    return <AdminLogin />;
  }

  const handleSyncToFirestore = async () => {
    if (!firebaseUser) {
      notify('Faça login com Google para sincronizar diretamente com o Firestore.');
      return;
    }
    setSyncingFs(true);
    try {
      await seedCatalogToFirestore(adminProducts, adminCoupons, settings);
      notify('Catálogo, cupons e configurações sincronizados com o Firestore.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erro ao sincronizar Firestore.');
    } finally {
      setSyncingFs(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingProduct(true);
    try {
      const isNew = !editingProduct.id;
      const url = isNew
        ? '/api/admin/products'
        : `/api/admin/products/${encodeURIComponent(editingProduct.id || '')}`;
      const resp = await fetch(url, {
        method: isNew ? 'POST' : 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(editingProduct),
      });
      const saved = (await resp.json()) as Product & { error?: string };
      if (!resp.ok) {
        notify(saved.error || 'Erro ao salvar produto.');
        return;
      }
      if (firebaseUser) {
        await syncProductToFirestore(saved).catch(() => undefined);
      }
      await refreshAdminData();
      setEditingProduct(null);
      notify('Fragrância salva com sucesso.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductActive = async (product: Product) => {
    const resp = await fetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ active: !product.active }),
    });
    if (resp.ok) {
      const updated = (await resp.json()) as Product;
      if (firebaseUser) {
        await syncProductToFirestore(updated).catch(() => undefined);
      }
      await refreshAdminData();
      notify(`${updated.name} ${updated.active ? 'ativado' : 'desativado'}.`);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    const resp = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (resp.ok) {
      if (firebaseUser) {
        await deleteProductFromFirestore(productId).catch(() => undefined);
      }
      await refreshAdminData();
      notify('Produto removido do catálogo.');
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    const resp = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (resp.ok) {
      const updated = (await resp.json()) as Order;
      if (firebaseUser) {
        await syncOrderStatusToFirestore(updated).catch(() => undefined);
      }
      await refreshAdminData();
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(updated);
      }
      notify(`Pedido #${orderId} atualizado para ${status}.`);
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(newCoupon),
    });
    if (resp.ok) {
      const created = (await resp.json()) as Coupon;
      if (firebaseUser) {
        await syncCouponToFirestore(created).catch(() => undefined);
      }
      setNewCoupon({
        code: '',
        type: 'percent',
        value: 10,
        expiresAt: '2027-12-31',
        singleUse: false,
      });
      await refreshAdminData();
      notify(`Cupom ${created.code} criado.`);
    }
  };

  const handleToggleCoupon = async (coupon: Coupon) => {
    const resp = await fetch(`/api/admin/coupons/${encodeURIComponent(coupon.id)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ active: !coupon.active }),
    });
    if (resp.ok) {
      const updated = (await resp.json()) as Coupon;
      if (firebaseUser) {
        await syncCouponToFirestore(updated).catch(() => undefined);
      }
      await refreshAdminData();
    }
  };

  const handleDeleteCoupon = async (couponId: string) => {
    const resp = await fetch(`/api/admin/coupons/${encodeURIComponent(couponId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (resp.ok) {
      if (firebaseUser) {
        await deleteCouponFromFirestore(couponId).catch(() => undefined);
      }
      await refreshAdminData();
      notify('Cupom removido.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const resp = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(settingsForm),
      });
      if (resp.ok) {
        const updated = (await resp.json()) as SiteSettings;
        if (firebaseUser) {
          await syncSettingsToFirestore(updated).catch(() => undefined);
        }
        await refreshAdminData();
        notify('Configurações da loja salvas com sucesso.');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const filteredProducts = adminProducts.filter(
    (p) =>
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.category.toLowerCase().includes(productSearch.toLowerCase())
  );

  const filteredOrders =
    orderFilter === 'Todos'
      ? adminOrders
      : adminOrders.filter((o) => o.status === orderFilter);

  const navTabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'products', label: 'Produtos', icon: <Package className="w-4 h-4" /> },
    { id: 'orders', label: 'Pedidos', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'coupons', label: 'Cupons', icon: <Tag className="w-4 h-4" /> },
    { id: 'settings', label: 'Configurações', icon: <SettingsIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#0B0A09] text-[#F5F0E8] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 bg-[#11100E] border-b lg:border-b-0 lg:border-r border-[#D4AF37]/15 flex flex-col justify-between">
        <div>
          <div className="p-6 border-b border-white/10 flex items-center justify-between lg:block">
            <div>
              <p className="font-serif text-xl text-[#D4AF37]">Regina Perfumes</p>
              <p className="text-[11px] text-[#A89F91] mt-0.5 truncate">{adminEmail}</p>
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === 'settings') setSettingsForm(settings);
                }}
                className={`flex items-center gap-3 px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#D4AF37] text-[#0B0A09] font-semibold'
                    : 'text-[#C8BFB0] hover:bg-[#191613] hover:text-[#F5F0E8]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 flex lg:flex-col gap-2">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-white/15 hover:border-[#D4AF37] text-xs text-[#C8BFB0] hover:text-[#F5F0E8] transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Ver Loja</span>
          </button>
          <button
            type="button"
            onClick={() => void logoutAdmin()}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 border border-red-500/30 text-xs text-red-300 hover:bg-red-950/40 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      {/* Main Viewport */}
      <main className="flex-1 p-5 md:p-10 overflow-y-auto">
        {toast && (
          <div className="mb-6 px-4 py-3 bg-[#191613] border border-[#D4AF37] text-xs text-[#F3E5AB] flex items-center justify-between">
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-[#A89F91] hover:text-[#F5F0E8]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF37]">
                  Visão Executiva
                </p>
                <h1 className="font-serif text-3xl text-[#F5F0E8]">
                  Dashboard de Vendas
                </h1>
              </div>

              {firebaseUser && (
                <button
                  type="button"
                  disabled={syncingFs}
                  onClick={handleSyncToFirestore}
                  className="px-4 py-2.5 bg-[#191613] border border-[#D4AF37]/40 hover:bg-[#D4AF37] hover:text-[#0B0A09] text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>
                    {syncingFs ? 'Sincronizando...' : 'Sincronizar com Firestore'}
                  </span>
                </button>
              )}
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {[
                { label: 'Vendas Hoje', value: formatBRL(analytics.dayRevenue) },
                { label: 'Vendas na Semana', value: formatBRL(analytics.weekRevenue) },
                { label: 'Vendas no Mês', value: formatBRL(analytics.monthRevenue) },
                { label: 'Faturamento Total', value: formatBRL(analytics.totalRevenue) },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="bg-[#141210] border border-[#D4AF37]/15 p-6"
                >
                  <p className="text-xs text-[#A89F91] uppercase tracking-wider mb-2">
                    {kpi.label}
                  </p>
                  <p className="font-mono tabular-nums text-2xl font-semibold text-[#D4AF37]">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <div className="bg-[#141210] border border-white/10 p-6">
                <h2 className="font-serif text-lg text-[#F5F0E8] mb-4">
                  Evolução de Faturamento
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.chartData}>
                      <XAxis dataKey="date" stroke="#787166" fontSize={11} />
                      <YAxis stroke="#787166" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#141210',
                          borderColor: '#D4AF37',
                          fontSize: 12,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#D4AF37"
                        fill="#D4AF37"
                        fillOpacity={0.18}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-[#141210] border border-white/10 p-6">
                <h2 className="font-serif text-lg text-[#F5F0E8] mb-4">
                  Fragrâncias Mais Vendidas
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.topProducts}>
                      <XAxis dataKey="name" stroke="#787166" fontSize={11} />
                      <YAxis stroke="#787166" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#141210',
                          borderColor: '#D4AF37',
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="vendas" fill="#C89D7C" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Recent Orders */}
            <div className="bg-[#141210] border border-white/10 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-lg text-[#F5F0E8]">Pedidos Recentes</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-xs text-[#D4AF37] hover:underline cursor-pointer"
                >
                  Gerenciar todos ({adminOrders.length})
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-[#A89F91] uppercase">
                    <tr>
                      <th className="py-3 pr-4">Pedido</th>
                      <th className="py-3 pr-4">Cliente</th>
                      <th className="py-3 pr-4">Itens</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {adminOrders.slice(0, 6).map((order) => (
                      <tr key={order.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-4 font-mono tabular-nums text-[#D4AF37]">
                          #{order.id}
                        </td>
                        <td className="py-3 pr-4 text-[#F5F0E8]">{order.customerName}</td>
                        <td className="py-3 pr-4 font-mono tabular-nums text-[#C8BFB0]">
                          {order.itemCount}
                        </td>
                        <td className="py-3 pr-4 text-[#C8BFB0]">{order.status}</td>
                        <td className="py-3 text-right font-mono tabular-nums text-[#F5F0E8]">
                          {formatBRL(order.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRODUCTS CRUD */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF37]">
                  Catálogo ({adminProducts.length})
                </p>
                <h1 className="font-serif text-3xl text-[#F5F0E8]">
                  Gestão de Produtos
                </h1>
              </div>

              <button
                type="button"
                onClick={() =>
                  setEditingProduct({
                    name: '',
                    inspiration: '',
                    shortDescription: '',
                    longDescription: '',
                    category: 'Feminino',
                    price30ml: 89.9,
                    price50ml: 149.9,
                    price100ml: 249.9,
                    stock30ml: 20,
                    stock50ml: 15,
                    stock100ml: 10,
                    bottle30mlUrl: settings.bottle30mlUrl,
                    bottle50mlUrl: settings.bottle50mlUrl,
                    bottle100mlUrl: settings.bottle100mlUrl,
                    active: true,
                    featured: false,
                    batchCode: '',
                    manufactureDate: '',
                    expiryDate: '',
                    olfactoryNotes: '',
                  })
                }
                className="px-5 py-2.5 bg-[#D4AF37] hover:bg-[#E5C158] text-[#0B0A09] text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Novo Perfume</span>
              </button>
            </div>

            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#787166] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Filtrar produtos..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#141210] border border-white/15 focus:border-[#D4AF37] outline-none text-sm text-[#F5F0E8]"
              />
            </div>

            <div className="bg-[#141210] border border-white/10 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#A89F91] uppercase">
                  <tr>
                    <th className="py-3.5 px-4">Perfume</th>
                    <th className="py-3.5 px-4">Categoria</th>
                    <th className="py-3.5 px-4 text-right">30ml</th>
                    <th className="py-3.5 px-4 text-right">50ml</th>
                    <th className="py-3.5 px-4 text-right">100ml</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[#F5F0E8]">{product.name}</p>
                        {product.batchCode && (
                          <p className="text-[11px] font-mono text-[#787166]">
                            Lote {product.batchCode}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#C8BFB0]">{product.category}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {formatBRL(product.price30ml)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {formatBRL(product.price50ml)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {formatBRL(product.price100ml)}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleProductActive(product)}
                          className={`px-2.5 py-1 border text-[11px] cursor-pointer ${
                            product.active
                              ? 'border-emerald-500/40 text-emerald-400'
                              : 'border-white/15 text-[#787166]'
                          }`}
                        >
                          {product.active ? 'Ativo' : 'Inativo'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingProduct(product)}
                          className="p-1.5 text-[#D4AF37] hover:bg-white/5 cursor-pointer"
                          title="Editar"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProduct(product.id)}
                          className="p-1.5 text-red-400 hover:bg-white/5 cursor-pointer"
                          title="Remover"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Product Edit/Create Modal */}
            {editingProduct && (
              <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
                <form
                  onSubmit={handleSaveProduct}
                  className="bg-[#141210] border border-[#D4AF37]/30 w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 md:p-8 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-white/10 pb-4">
                    <h2 className="font-serif text-2xl text-[#F5F0E8]">
                      {editingProduct.id ? 'Editar Fragrância' : 'Nova Fragrância'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="text-[#A89F91] hover:text-[#F5F0E8]"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-[#C8BFB0] mb-1">
                        Nome Completo *
                      </label>
                      <input
                        type="text"
                        required
                        value={editingProduct.name || ''}
                        onChange={(e) =>
                          setEditingProduct({ ...editingProduct, name: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-sm text-[#F5F0E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#C8BFB0] mb-1">
                        Inspiração / Linha
                      </label>
                      <input
                        type="text"
                        value={editingProduct.inspiration || ''}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            inspiration: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-sm text-[#F5F0E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#C8BFB0] mb-1">
                        Categoria
                      </label>
                      <select
                        value={editingProduct.category || 'Feminino'}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            category: e.target.value as FragranceCategory,
                          })
                        }
                        className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-sm text-[#F5F0E8]"
                      >
                        <option value="Feminino">Feminino</option>
                        <option value="Masculino">Masculino</option>
                        <option value="Unissex">Unissex</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-6 pt-5">
                      <label className="flex items-center gap-2 text-xs text-[#C8BFB0] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editingProduct.active !== false}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              active: e.target.checked,
                            })
                          }
                          className="accent-[#D4AF37]"
                        />
                        <span>Produto Ativo</span>
                      </label>
                      <label className="flex items-center gap-2 text-xs text-[#C8BFB0] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(editingProduct.featured)}
                          onChange={(e) =>
                            setEditingProduct({
                              ...editingProduct,
                              featured: e.target.checked,
                            })
                          }
                          className="accent-[#D4AF37]"
                        />
                        <span>Destaque na Home</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8BFB0] mb-1">
                      Descrição Curta *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingProduct.shortDescription || ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          shortDescription: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-sm text-[#F5F0E8]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8BFB0] mb-1">
                      Descrição Longa (Tom de Luxo) *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={editingProduct.longDescription || ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          longDescription: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-sm text-[#F5F0E8]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-[#C8BFB0] mb-1">
                      Notas Olfativas
                    </label>
                    <input
                      type="text"
                      value={editingProduct.olfactoryNotes || ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          olfactoryNotes: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-sm text-[#F5F0E8]"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-4">
                    <div>
                      <label className="block text-xs text-[#D4AF37] mb-1">
                        Preço 30ml (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={editingProduct.price30ml ?? 89.9}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            price30ml: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-sm font-mono text-[#F5F0E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#D4AF37] mb-1">
                        Preço 50ml (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={editingProduct.price50ml ?? 149.9}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            price50ml: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-sm font-mono text-[#F5F0E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#D4AF37] mb-1">
                        Preço 100ml (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={editingProduct.price100ml ?? 249.9}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            price100ml: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-sm font-mono text-[#F5F0E8]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-[#A89F91] mb-1">
                        Estoque 30ml
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editingProduct.stock30ml ?? 0}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            stock30ml: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-sm font-mono text-[#F5F0E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A89F91] mb-1">
                        Estoque 50ml
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editingProduct.stock50ml ?? 0}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            stock50ml: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-sm font-mono text-[#F5F0E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A89F91] mb-1">
                        Estoque 100ml
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editingProduct.stock100ml ?? 0}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            stock100ml: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-sm font-mono text-[#F5F0E8]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-[#A89F91] mb-1">Lote</label>
                      <input
                        type="text"
                        value={editingProduct.batchCode || ''}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            batchCode: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-xs font-mono text-[#F5F0E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A89F91] mb-1">
                        Fabricação
                      </label>
                      <input
                        type="text"
                        value={editingProduct.manufactureDate || ''}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            manufactureDate: e.target.value,
                          })
                        }
                        placeholder="01/2026"
                        className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-xs font-mono text-[#F5F0E8]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#A89F91] mb-1">
                        Validade
                      </label>
                      <input
                        type="text"
                        value={editingProduct.expiryDate || ''}
                        onChange={(e) =>
                          setEditingProduct({
                            ...editingProduct,
                            expiryDate: e.target.value,
                          })
                        }
                        placeholder="01/2029"
                        className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-xs font-mono text-[#F5F0E8]"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-white/10 pt-4">
                    <p className="text-xs uppercase tracking-wider text-[#D4AF37]">
                      Imagens dos Frascos (Upload via Vercel Blob / Storage)
                    </p>
                    <ImageUploadField
                      label="Frasco 30ml"
                      value={editingProduct.bottle30mlUrl || ''}
                      onChange={(url) =>
                        setEditingProduct({ ...editingProduct, bottle30mlUrl: url })
                      }
                    />
                    <ImageUploadField
                      label="Frasco 50ml"
                      value={editingProduct.bottle50mlUrl || ''}
                      onChange={(url) =>
                        setEditingProduct({ ...editingProduct, bottle50mlUrl: url })
                      }
                    />
                    <ImageUploadField
                      label="Frasco 100ml"
                      value={editingProduct.bottle100mlUrl || ''}
                      onChange={(url) =>
                        setEditingProduct({ ...editingProduct, bottle100mlUrl: url })
                      }
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setEditingProduct(null)}
                      className="px-5 py-2.5 border border-white/15 text-xs text-[#C8BFB0] cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="px-6 py-2.5 bg-[#D4AF37] text-[#0B0A09] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                    >
                      {savingProduct ? 'Salvando...' : 'Salvar Produto'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF37]">
                  Vendas & Logística
                </p>
                <h1 className="font-serif text-3xl text-[#F5F0E8]">
                  Gestão de Pedidos
                </h1>
              </div>

              <div className="flex flex-wrap gap-1.5 bg-[#141210] p-1 border border-white/10">
                {(
                  ['Todos', 'Pendente', 'Confirmado', 'Enviado', 'Entregue', 'Cancelado'] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`px-3 py-1.5 text-xs cursor-pointer ${
                      orderFilter === st
                        ? 'bg-[#D4AF37] text-[#0B0A09] font-semibold'
                        : 'text-[#C8BFB0] hover:text-[#F5F0E8]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#141210] border border-white/10 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#A89F91] uppercase">
                  <tr>
                    <th className="py-3.5 px-4">ID</th>
                    <th className="py-3.5 px-4">Cliente</th>
                    <th className="py-3.5 px-4">WhatsApp</th>
                    <th className="py-3.5 px-4 text-right">Total</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Detalhes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4 font-mono tabular-nums text-[#D4AF37]">
                        #{order.id}
                      </td>
                      <td className="py-3.5 px-4 text-[#F5F0E8]">{order.customerName}</td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-[#C8BFB0]">
                        {order.customerPhone}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {formatBRL(order.total)}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            void handleOrderStatusChange(
                              order.id,
                              e.target.value as OrderStatus
                            )
                          }
                          className="bg-[#0B0A09] border border-white/15 px-2.5 py-1 text-xs text-[#F5F0E8]"
                        >
                          <option value="Pendente">Pendente</option>
                          <option value="Confirmado">Confirmado</option>
                          <option value="Enviado">Enviado</option>
                          <option value="Entregue">Entregue</option>
                          <option value="Cancelado">Cancelado</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="p-1.5 text-[#D4AF37] hover:bg-white/5 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedOrder && (
              <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
                <div className="bg-[#141210] border border-[#D4AF37]/30 w-full max-w-lg p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <h2 className="font-serif text-xl text-[#D4AF37]">
                      Pedido #{selectedOrder.id}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(null)}
                      className="text-[#A89F91] hover:text-[#F5F0E8]"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="text-xs space-y-2 text-[#C8BFB0]">
                    <p>
                      <strong className="text-[#F5F0E8]">Cliente:</strong>{' '}
                      {selectedOrder.customerName}
                    </p>
                    <p>
                      <strong className="text-[#F5F0E8]">WhatsApp:</strong>{' '}
                      {selectedOrder.customerPhone}
                    </p>
                    <p>
                      <strong className="text-[#F5F0E8]">Endereço:</strong>{' '}
                      {selectedOrder.addressSummary}
                    </p>
                    {selectedOrder.notes && (
                      <p>
                        <strong className="text-[#F5F0E8]">Observações:</strong>{' '}
                        {selectedOrder.notes}
                      </p>
                    )}
                  </div>
                  <div className="border-t border-white/10 pt-3 space-y-1.5 text-xs">
                    {selectedOrder.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {item.quantity}x {item.productName} ({item.size})
                        </span>
                        <span className="font-mono tabular-nums">
                          {formatBRL(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between pt-2 border-t border-white/10 font-semibold text-[#D4AF37]">
                      <span>Total</span>
                      <span className="font-mono tabular-nums">
                        {formatBRL(selectedOrder.total)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: COUPONS */}
        {activeTab === 'coupons' && (
          <div className="space-y-6">
            <div className="border-b border-white/10 pb-6">
              <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF37]">
                Campanhas & Benefícios
              </p>
              <h1 className="font-serif text-3xl text-[#F5F0E8]">
                Cupons de Desconto
              </h1>
            </div>

            <form
              onSubmit={handleCreateCoupon}
              className="bg-[#141210] border border-[#D4AF37]/15 p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
            >
              <div>
                <label className="block text-xs text-[#C8BFB0] mb-1">Código *</label>
                <input
                  type="text"
                  required
                  value={newCoupon.code}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })
                  }
                  placeholder="VIP20"
                  className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-xs font-mono uppercase text-[#F5F0E8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#C8BFB0] mb-1">Tipo</label>
                <select
                  value={newCoupon.type}
                  onChange={(e) =>
                    setNewCoupon({
                      ...newCoupon,
                      type: e.target.value as 'percent' | 'fixed',
                    })
                  }
                  className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-xs text-[#F5F0E8]"
                >
                  <option value="percent">Porcentagem (%)</option>
                  <option value="fixed">Valor Fixo (R$)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#C8BFB0] mb-1">Valor</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={newCoupon.value}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, value: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-xs font-mono text-[#F5F0E8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#C8BFB0] mb-1">Validade</label>
                <input
                  type="date"
                  value={newCoupon.expiresAt}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, expiresAt: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-xs font-mono text-[#F5F0E8]"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#C8BFB0] py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCoupon.singleUse}
                  onChange={(e) =>
                    setNewCoupon({ ...newCoupon, singleUse: e.target.checked })
                  }
                  className="accent-[#D4AF37]"
                />
                <span>Uso único</span>
              </label>
              <button
                type="submit"
                className="py-2.5 px-4 bg-[#D4AF37] text-[#0B0A09] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Criar Cupom
              </button>
            </form>

            <div className="bg-[#141210] border border-white/10 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-[#A89F91] uppercase">
                  <tr>
                    <th className="py-3.5 px-4">Código</th>
                    <th className="py-3.5 px-4">Desconto</th>
                    <th className="py-3.5 px-4">Validade</th>
                    <th className="py-3.5 px-4">Regra</th>
                    <th className="py-3.5 px-4">Usos</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Excluir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {adminCoupons.map((cp) => (
                    <tr key={cp.id}>
                      <td className="py-3.5 px-4 font-mono text-[#D4AF37] font-semibold">
                        {cp.code}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">
                        {cp.type === 'percent' ? `${cp.value}%` : formatBRL(cp.value)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#C8BFB0]">
                        {cp.expiresAt || 'Sem limite'}
                      </td>
                      <td className="py-3.5 px-4 text-[#C8BFB0]">
                        {cp.singleUse ? 'Uso único' : 'Ilimitado'}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums">
                        {cp.usedCount}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleCoupon(cp)}
                          className={`px-2.5 py-1 border text-[11px] cursor-pointer ${
                            cp.active
                              ? 'border-emerald-500/40 text-emerald-400'
                              : 'border-white/15 text-[#787166]'
                          }`}
                        >
                          {cp.active ? 'Ativo' : 'Inativo'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => void handleDeleteCoupon(cp.id)}
                          className="p-1.5 text-red-400 hover:bg-white/5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: SITE SETTINGS */}
        {activeTab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="space-y-8 max-w-4xl">
            <div className="border-b border-white/10 pb-6">
              <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF37]">
                Identidade & Canais
              </p>
              <h1 className="font-serif text-3xl text-[#F5F0E8]">
                Configurações do Site
              </h1>
            </div>

            <div className="bg-[#141210] border border-white/10 p-6 space-y-4">
              <h2 className="font-serif text-lg text-[#D4AF37]">
                WhatsApp & Mensagem Automática
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#C8BFB0] mb-1">
                    Número do WhatsApp (com DDI e DDD, ex: 556599724951)
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                    }
                    className="w-full px-3.5 py-2 bg-[#0B0A09] border border-white/15 text-sm font-mono text-[#F5F0E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#C8BFB0] mb-1">
                    Cor de Destaque Principal
                  </label>
                  <input
                    type="text"
                    value={settingsForm.accentColor}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, accentColor: e.target.value })
                    }
                    className="w-full px-3.5 py-2 bg-[#0B0A09] border border-white/15 text-sm font-mono text-[#F5F0E8]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#C8BFB0] mb-1">
                  Saudação Automática do Pedido no WhatsApp
                </label>
                <textarea
                  rows={2}
                  value={settingsForm.whatsappMessageTemplate}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      whatsappMessageTemplate: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 bg-[#0B0A09] border border-white/15 text-sm text-[#F5F0E8]"
                />
              </div>
            </div>

            <div className="bg-[#141210] border border-white/10 p-6 space-y-4">
              <h2 className="font-serif text-lg text-[#D4AF37]">
                Textos da Home & Redes Sociais
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#C8BFB0] mb-1">
                    Nome da Marca
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsForm.brandTitle}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, brandTitle: e.target.value })
                    }
                    className="w-full px-3.5 py-2 bg-[#0B0A09] border border-white/15 text-sm text-[#F5F0E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#C8BFB0] mb-1">
                    Título Principal (Hero)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.heroTitle}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, heroTitle: e.target.value })
                    }
                    className="w-full px-3.5 py-2 bg-[#0B0A09] border border-white/15 text-sm text-[#F5F0E8]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#C8BFB0] mb-1">
                  Descrição da Home
                </label>
                <textarea
                  rows={2}
                  value={settingsForm.heroSubtitle}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, heroSubtitle: e.target.value })
                  }
                  className="w-full px-3.5 py-2 bg-[#0B0A09] border border-white/15 text-sm text-[#F5F0E8]"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#C8BFB0] mb-1">Instagram</label>
                  <input
                    type="text"
                    value={settingsForm.instagramUrl}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-xs text-[#F5F0E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#C8BFB0] mb-1">Facebook</label>
                  <input
                    type="text"
                    value={settingsForm.facebookUrl}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, facebookUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-xs text-[#F5F0E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#C8BFB0] mb-1">TikTok</label>
                  <input
                    type="text"
                    value={settingsForm.tiktokUrl}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, tiktokUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#0B0A09] border border-white/15 text-xs text-[#F5F0E8]"
                  />
                </div>
              </div>
            </div>

            <div className="bg-[#141210] border border-white/10 p-6 space-y-4">
              <h2 className="font-serif text-lg text-[#D4AF37]">
                Logo, Banner & Frascos Oficiais (Upload Vercel Blob / Storage)
              </h2>
              <ImageUploadField
                label="Logo Oficial Regina Perfumes"
                value={settingsForm.logoUrl}
                onChange={(url) => setSettingsForm({ ...settingsForm, logoUrl: url })}
              />
              <ImageUploadField
                label="Banner Principal da Home"
                value={settingsForm.heroBannerUrl}
                onChange={(url) =>
                  setSettingsForm({ ...settingsForm, heroBannerUrl: url })
                }
              />
              <ImageUploadField
                label="Frasco Padrão 30ml"
                value={settingsForm.bottle30mlUrl}
                onChange={(url) =>
                  setSettingsForm({ ...settingsForm, bottle30mlUrl: url })
                }
              />
              <ImageUploadField
                label="Frasco Padrão 50ml"
                value={settingsForm.bottle50mlUrl}
                onChange={(url) =>
                  setSettingsForm({ ...settingsForm, bottle50mlUrl: url })
                }
              />
              <ImageUploadField
                label="Frasco Padrão 100ml"
                value={settingsForm.bottle100mlUrl}
                onChange={(url) =>
                  setSettingsForm({ ...settingsForm, bottle100mlUrl: url })
                }
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-8 py-3.5 bg-[#D4AF37] hover:bg-[#E5C158] text-[#0B0A09] text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer"
            >
              {savingSettings ? 'Salvando...' : 'Salvar Todas as Configurações'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
