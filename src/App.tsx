import { AdminPanel } from './components/admin/AdminPanel.tsx';
import { CartDrawer } from './components/cart/CartDrawer.tsx';
import { CheckoutModal } from './components/cart/CheckoutModal.tsx';
import { CatalogView } from './components/catalog/CatalogView.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { HomeView } from './components/home/HomeView.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { Navbar } from './components/layout/Navbar.tsx';
import { AboutView, ContactView, PolicyView } from './components/pages/StaticPages.tsx';
import { ProductDetailView } from './components/product/ProductDetailView.tsx';
import { StoreProvider, useStore } from './context/StoreContext.tsx';

function AppShell() {
  const { view } = useStore();

  if (view === 'admin') {
    return <AdminPanel />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#181512]">
      <Navbar />
      <main className="flex-1">
        {view === 'home' && <HomeView />}
        {view === 'catalog' && <CatalogView />}
        {view === 'product' && <ProductDetailView />}
        {view === 'about' && <AboutView />}
        {view === 'contact' && <ContactView />}
        {view === 'policy' && <PolicyView />}
      </main>
      <Footer />
      <CartDrawer />
      <CheckoutModal />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
