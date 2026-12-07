import { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';
import { signInAdminWithGoogle, signInFirebaseEmail } from '../../lib/firebase.ts';

interface AdminStatusResponse {
  configured: boolean;
  envConfigured: boolean;
  expectedEmail: string;
  authenticated: boolean;
}

export function AdminLogin() {
  const { settings, navigate, setAdminSession, refreshAdminData } = useStore();
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);
  const [email, setEmail] = useState('admin@x.com');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((data: AdminStatusResponse) => {
        setStatus(data);
        if (data.expectedEmail) {
          setEmail(data.expectedEmail);
        }
      })
      .catch(() => {
        setStatus({
          configured: true,
          envConfigured: false,
          expectedEmail: 'admin@x.com',
          authenticated: false,
        });
      });
  }, []);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint =
        status && !status.configured ? '/api/admin/setup' : '/api/admin/login';

      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await resp.json()) as {
        token?: string;
        email?: string;
        error?: string;
        needsSetup?: boolean;
      };

      if (!resp.ok || !data.token || !data.email) {
        if (data.needsSetup) {
          setStatus((prev) => (prev ? { ...prev, configured: false } : prev));
        }
        setError(data.error || 'Falha ao autenticar.');
        return;
      }

      // Optionally sync Firebase Auth if Email/Password provider is enabled in Firebase Console
      try {
        await signInFirebaseEmail(email.trim(), password);
      } catch {
        // Server session remains active even if Firebase Email/Password isn't enabled yet
      }

      setAdminSession(data.token, data.email);
      await refreshAdminData(data.token);
    } catch {
      setError('Erro de conexão com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const idToken = await signInAdminWithGoogle();
      const resp = await fetch('/api/admin/google-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });
      const data = (await resp.json()) as {
        token?: string;
        email?: string;
        error?: string;
      };
      if (!resp.ok || !data.token || !data.email) {
        setError(data.error || 'Conta Google não autorizada.');
        return;
      }
      setAdminSession(data.token, data.email);
      await refreshAdminData(data.token);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível autenticar com o Google.'
      );
    } finally {
      setLoading(false);
    }
  };

  const needsInitialSetup = status !== null && !status.configured;

  return (
    <div className="min-h-screen bg-[#0B0A09] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md rounded-3xl bg-[#141210] border border-[#D4AF37]/25 p-8 md:p-10 space-y-7">
        <div className="text-center space-y-3">
          <img
            src={settings.logoUrl}
            alt="Regina Perfumes"
            referrerPolicy="no-referrer"
            className="h-14 w-auto object-contain mx-auto bg-transparent"
          />
          <div>
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#D4AF37]">
              Painel Administrativo
            </p>
            <h1 className="font-serif text-2xl md:text-3xl text-[#F5F0E8] mt-1">
              {needsInitialSetup ? 'Ativar Conta Admin' : 'Acesso Exclusivo'}
            </h1>
          </div>
          {needsInitialSetup && (
            <p className="text-xs text-[#C8BFB0] leading-relaxed">
              Primeiro acesso detectado. Defina a senha inicial da conta administrativa para liberar o painel.
            </p>
          )}
        </div>

        {error && (
          <div className="p-3 rounded-2xl bg-red-950/50 border border-red-500/40 text-xs text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-[#C8BFB0] mb-1.5">
              E-mail Administrativo
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@x.com"
              className="w-full px-4 py-2.5 rounded-2xl bg-[#0B0A09] border border-white/15 focus:border-[#D4AF37] outline-none text-sm text-[#F5F0E8]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#C8BFB0] mb-1.5">
              {needsInitialSetup ? 'Definir Senha Admin' : 'Senha'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#787166] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-4 py-2.5 rounded-2xl bg-[#0B0A09] border border-white/15 focus:border-[#D4AF37] outline-none text-sm text-[#F5F0E8]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#D4AF37] hover:bg-[#E5C158] disabled:opacity-50 text-[#0B0A09] text-xs font-semibold tracking-[0.16em] uppercase transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>
              {loading
                ? 'Validando...'
                : needsInitialSetup
                  ? 'Ativar e Entrar no Painel'
                  : 'Entrar no Painel'}
            </span>
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-white/10" />
          <span className="shrink mx-3 text-[11px] uppercase tracking-widest text-[#787166]">
            ou
          </span>
          <div className="flex-grow border-t border-white/10" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full py-3 rounded-full bg-[#0B0A09] hover:bg-[#191613] border border-[#D4AF37]/30 text-[#F5F0E8] text-xs font-medium tracking-wider uppercase transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
          <span>Entrar com Google (Firebase)</span>
        </button>

        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-1.5 text-xs text-[#A89F91] hover:text-[#D4AF37] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar para a Loja</span>
          </button>
        </div>
      </div>
    </div>
  );
}
