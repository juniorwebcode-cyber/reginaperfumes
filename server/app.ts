import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { put } from '@vercel/blob';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };
import {
  INITIAL_COUPONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
} from '../src/data/initialData.ts';
import type {
  BottleSize,
  Coupon,
  CustomerAddress,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  SiteSettings,
} from '../src/types/index.ts';
import { formatAddressSummary, buildWhatsAppUrl } from '../src/lib/whatsapp.ts';
import { getPriceForSize, slugifyId } from '../src/lib/utils.ts';

interface StoreData {
  products: Product[];
  orders: Order[];
  coupons: Coupon[];
  settings: SiteSettings;
}

interface AdminCredentialRecord {
  email: string;
  salt: string;
  hash: string;
  claimedAt: string;
}

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'regina-perfumes-data')
  : path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'admin-auth.json');
const UPLOADS_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'regina-perfumes-uploads')
  : path.resolve(process.cwd(), 'public', 'uploads');

const RUNTIME_SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const ADMIN_ALLOWED_GOOGLE_EMAIL = 'juniorwebcode@gmail.com';
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12;

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function readStore(): StoreData {
  ensureDirs();
  if (!fs.existsSync(STORE_FILE)) {
    const initial: StoreData = {
      products: INITIAL_PRODUCTS,
      orders: INITIAL_ORDERS,
      coupons: INITIAL_COUPONS,
      settings: INITIAL_SETTINGS,
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const mergedSettings = parsed.settings
      ? { ...INITIAL_SETTINGS, ...parsed.settings }
      : INITIAL_SETTINGS;
    if (mergedSettings.heroBannerUrl?.includes('hero_regina_atelier_1796677260818')) {
      mergedSettings.heroBannerUrl = INITIAL_SETTINGS.heroBannerUrl;
    }
    if (!mergedSettings.whatsappNumber || mergedSettings.whatsappNumber === '5511999999999') {
      mergedSettings.whatsappNumber = INITIAL_SETTINGS.whatsappNumber;
    }
    if (mergedSettings.brandTitle === 'Regina Perfumes') {
      mergedSettings.brandTitle = INITIAL_SETTINGS.brandTitle;
    }
    if (
      !mergedSettings.logoUrl ||
      mergedSettings.logoUrl.includes('Logo-Luxuoso-Regina-Perfumes.png')
    ) {
      mergedSettings.logoUrl = INITIAL_SETTINGS.logoUrl;
    }
    if (mergedSettings.whatsappMessageTemplate?.includes('Regina Perfumes')) {
      mergedSettings.whatsappMessageTemplate =
        mergedSettings.whatsappMessageTemplate.replace(/Regina Perfumes/g, 'Regina Profumi');
    }
    if (mergedSettings.instagramUrl?.includes('reginaperfumes')) {
      mergedSettings.instagramUrl = mergedSettings.instagramUrl.replace(
        /reginaperfumes/g,
        'reginaprofumi'
      );
    }
    if (mergedSettings.facebookUrl?.includes('reginaperfumes')) {
      mergedSettings.facebookUrl = mergedSettings.facebookUrl.replace(
        /reginaperfumes/g,
        'reginaprofumi'
      );
    }
    if (mergedSettings.tiktokUrl?.includes('reginaperfumes')) {
      mergedSettings.tiktokUrl = mergedSettings.tiktokUrl.replace(
        /reginaperfumes/g,
        'reginaprofumi'
      );
    }
    return {
      products: Array.isArray(parsed.products) ? parsed.products : INITIAL_PRODUCTS,
      orders: Array.isArray(parsed.orders) ? parsed.orders : INITIAL_ORDERS,
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : INITIAL_COUPONS,
      settings: mergedSettings,
    };
  } catch {
    return {
      products: INITIAL_PRODUCTS,
      orders: INITIAL_ORDERS,
      coupons: INITIAL_COUPONS,
      settings: INITIAL_SETTINGS,
    };
  }
}

function writeStore(data: StoreData): void {
  ensureDirs();
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function readClaimedAdmin(): AdminCredentialRecord | null {
  ensureDirs();
  if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
  try {
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as AdminCredentialRecord;
    if (parsed?.email && parsed?.salt && parsed?.hash) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function hashPasswordScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function constantTimeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signSessionToken(email: string, authMode: 'password' | 'google'): string {
  const payload = Buffer.from(
    JSON.stringify({
      email,
      role: 'admin',
      authMode,
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(
  token: string
): { email: string; role: string; authMode: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', RUNTIME_SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!constantTimeMatch(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { email?: string; role?: string; authMode?: string; exp?: number };
    if (
      !decoded.email ||
      decoded.role !== 'admin' ||
      !decoded.exp ||
      decoded.exp < Date.now()
    ) {
      return null;
    }
    return {
      email: decoded.email,
      role: decoded.role,
      authMode: decoded.authMode || 'password',
    };
  } catch {
    return null;
  }
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Autenticação administrativa necessária.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Sessão expirada ou inválida.' });
    return;
  }
  (req as express.Request & { adminEmail?: string }).adminEmail = session.email;
  next();
}

function isSafeString(val: unknown, maxLen: number): val is string {
  return typeof val === 'string' && val.length <= maxLen;
}

function evaluateCoupon(
  coupons: Coupon[],
  codeInput: string,
  subtotal: number
): { valid: boolean; coupon?: Coupon; discount: number; message?: string } {
  const normalized = codeInput.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, discount: 0, message: 'Informe um código de cupom.' };
  }
  const coupon = coupons.find((c) => c.code.toUpperCase() === normalized);
  if (!coupon || !coupon.active) {
    return { valid: false, discount: 0, message: 'Cupom inválido ou inativo.' };
  }
  if (coupon.expiresAt) {
    const expiryTime = Date.parse(`${coupon.expiresAt}T23:59:59Z`);
    if (!Number.isNaN(expiryTime) && expiryTime < Date.now()) {
      return { valid: false, discount: 0, message: 'Este cupom expirou.' };
    }
  }
  if (coupon.singleUse && coupon.usedCount >= 1) {
    return { valid: false, discount: 0, message: 'Este cupom de uso único já foi utilizado.' };
  }
  const rawDiscount =
    coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value;
  const discount = Math.min(subtotal, Math.max(0, Number(rawDiscount.toFixed(2))));
  return { valid: true, coupon, discount };
}

export function createApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Public Storefront Read (No PII, No Coupons List)
  app.get('/api/store', (_req, res) => {
    const store = readStore();
    res.json({
      products: store.products.filter((p) => p.active),
      settings: store.settings,
    });
  });

  // Coupon Validation
  app.post('/api/coupons/validate', (req, res) => {
    const { code, subtotal } = req.body as { code?: unknown; subtotal?: unknown };
    if (!isSafeString(code, 40) || typeof subtotal !== 'number' || subtotal < 0) {
      res.status(400).json({ valid: false, message: 'Dados inválidos para validação.' });
      return;
    }
    const store = readStore();
    const result = evaluateCoupon(store.coupons, code, subtotal);
    if (!result.valid || !result.coupon) {
      res.status(400).json({ valid: false, discount: 0, message: result.message });
      return;
    }
    res.json({
      valid: true,
      code: result.coupon.code,
      type: result.coupon.type,
      value: result.coupon.value,
      discount: result.discount,
    });
  });

  // Checkout Order Creation + WhatsApp Dispatch URL
  app.post('/api/orders', (req, res) => {
    const body = req.body as {
      customerName?: unknown;
      customerPhone?: unknown;
      address?: Partial<CustomerAddress>;
      items?: Array<{ productId?: unknown; size?: unknown; quantity?: unknown }>;
      couponCode?: unknown;
      notes?: unknown;
    };

    if (
      !isSafeString(body.customerName, 140) ||
      body.customerName.trim().length < 2 ||
      !isSafeString(body.customerPhone, 40) ||
      body.customerPhone.replace(/\D/g, '').length < 8
    ) {
      res.status(400).json({ error: 'Nome completo e telefone válidos são obrigatórios.' });
      return;
    }

    const addr = body.address;
    if (
      !addr ||
      !isSafeString(addr.street, 180) ||
      !isSafeString(addr.number, 30) ||
      !isSafeString(addr.neighborhood, 100) ||
      !isSafeString(addr.city, 100) ||
      !isSafeString(addr.state, 40) ||
      !isSafeString(addr.zipCode, 20) ||
      addr.street.trim().length < 2 ||
      addr.city.trim().length < 2
    ) {
      res.status(400).json({ error: 'Preencha todos os campos obrigatórios do endereço.' });
      return;
    }

    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
      res.status(400).json({ error: 'O carrinho está vazio.' });
      return;
    }

    const store = readStore();
    const orderItems: OrderItem[] = [];
    let subtotal = 0;
    let totalCount = 0;

    for (const reqItem of body.items) {
      if (
        !isSafeString(reqItem.productId, 128) ||
        (reqItem.size !== '30ml' && reqItem.size !== '50ml' && reqItem.size !== '100ml') ||
        typeof reqItem.quantity !== 'number' ||
        !Number.isInteger(reqItem.quantity) ||
        reqItem.quantity < 1 ||
        reqItem.quantity > 50
      ) {
        res.status(400).json({ error: 'Item de pedido inválido.' });
        return;
      }

      const product = store.products.find((p) => p.id === reqItem.productId && p.active);
      if (!product) {
        res.status(404).json({ error: 'Produto selecionado não encontrado.' });
        return;
      }

      const size = reqItem.size as BottleSize;
      const unitPrice = getPriceForSize(product, size);
      subtotal += unitPrice * reqItem.quantity;
      totalCount += reqItem.quantity;
      orderItems.push({
        productId: product.id,
        productName: product.name,
        size,
        quantity: reqItem.quantity,
        unitPrice,
      });

      // Decrement stock & increment salesCount safely
      if (size === '30ml') product.stock30ml = Math.max(0, product.stock30ml - reqItem.quantity);
      if (size === '50ml') product.stock50ml = Math.max(0, product.stock50ml - reqItem.quantity);
      if (size === '100ml') product.stock100ml = Math.max(0, product.stock100ml - reqItem.quantity);
      product.salesCount = (product.salesCount || 0) + reqItem.quantity;
    }

    subtotal = Number(subtotal.toFixed(2));
    let discount = 0;
    let appliedCouponCode: string | undefined;

    if (isSafeString(body.couponCode, 40) && body.couponCode.trim()) {
      const couponEval = evaluateCoupon(store.coupons, body.couponCode, subtotal);
      if (couponEval.valid && couponEval.coupon) {
        discount = couponEval.discount;
        appliedCouponCode = couponEval.coupon.code;
        couponEval.coupon.usedCount += 1;
      }
    }

    const total = Number(Math.max(0, subtotal - discount).toFixed(2));
    const cleanAddress: CustomerAddress = {
      street: addr.street.trim(),
      number: addr.number.trim(),
      complement: isSafeString(addr.complement, 120) ? addr.complement.trim() : undefined,
      neighborhood: addr.neighborhood.trim(),
      city: addr.city.trim(),
      state: addr.state.trim().toUpperCase(),
      zipCode: addr.zipCode.trim(),
    };

    const orderId = `RP-${Math.floor(1050 + Math.random() * 8900)}`;
    const now = new Date().toISOString();
    const order: Order = {
      id: orderId,
      customerName: body.customerName.trim(),
      customerPhone: body.customerPhone.trim(),
      addressSummary: formatAddressSummary(cleanAddress),
      address: cleanAddress,
      notes: isSafeString(body.notes, 600) ? body.notes.trim() : undefined,
      couponCode: appliedCouponCode,
      subtotal,
      discount,
      total,
      status: 'Pendente',
      itemCount: totalCount,
      items: orderItems,
      createdAt: now,
      updatedAt: now,
    };

    store.orders.unshift(order);
    writeStore(store);

    const whatsappUrl = buildWhatsAppUrl(
      {
        orderId: order.id,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        address: cleanAddress,
        items: orderItems,
        subtotal,
        discount,
        couponCode: appliedCouponCode,
        total,
        notes: order.notes,
      },
      store.settings
    );

    res.status(201).json({ order, whatsappUrl });
  });

  // Admin Authentication Status & Setup
  app.get('/api/admin/status', (req, res) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSWORD?.trim());
    const claimed = readClaimedAdmin();
    const header = req.headers.authorization || '';
    const session = header.startsWith('Bearer ')
      ? verifySessionToken(header.slice('Bearer '.length).trim())
      : null;

    res.json({
      configured: envConfigured || Boolean(claimed),
      envConfigured,
      expectedEmail: process.env.ADMIN_EMAIL?.trim() || claimed?.email || 'admin@x.com',
      authenticated: Boolean(session),
      adminEmail: session?.email || null,
      authMode: session?.authMode || null,
    });
  });

  // One-time Admin Setup/Claim when ADMIN_PASSWORD env var is not configured
  app.post('/api/admin/setup', (req, res) => {
    if (process.env.ADMIN_PASSWORD?.trim()) {
      res.status(409).json({ error: 'Senha administrativa já configurada via variáveis de ambiente.' });
      return;
    }
    if (readClaimedAdmin()) {
      res.status(409).json({ error: 'Conta administrativa já ativada. Faça login.' });
      return;
    }
    const { email, password } = req.body as { email?: unknown; password?: unknown };
    if (
      !isSafeString(email, 160) ||
      !email.includes('@') ||
      !isSafeString(password, 128) ||
      password.length < 6
    ) {
      res.status(400).json({ error: 'Informe um e-mail válido e senha com no mínimo 6 caracteres.' });
      return;
    }

    ensureDirs();
    const normalizedEmail = email.trim().toLowerCase();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasswordScrypt(password, salt);
    const record: AdminCredentialRecord = {
      email: normalizedEmail,
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), 'utf8');
    const token = signSessionToken(normalizedEmail, 'password');
    res.status(201).json({ token, email: normalizedEmail });
  });

  // Admin Password Login (verifies env ADMIN_PASSWORD or scrypt-claimed password)
  app.post('/api/admin/login', (req, res) => {
    const { email, password } = req.body as { email?: unknown; password?: unknown };
    if (!isSafeString(email, 160) || !isSafeString(password, 128)) {
      res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const envPassword = process.env.ADMIN_PASSWORD?.trim();
    const envEmail = (process.env.ADMIN_EMAIL?.trim() || 'admin@x.com').toLowerCase();

    if (envPassword) {
      const salt = 'regina-env-salt';
      const expectedHash = hashPasswordScrypt(envPassword, salt);
      const providedHash = hashPasswordScrypt(password, salt);
      if (normalizedEmail !== envEmail || !constantTimeMatch(providedHash, expectedHash)) {
        res.status(401).json({ error: 'Credenciais administrativas inválidas.' });
        return;
      }
      const token = signSessionToken(normalizedEmail, 'password');
      res.json({ token, email: normalizedEmail });
      return;
    }

    const claimed = readClaimedAdmin();
    if (!claimed) {
      res.status(412).json({
        error: 'Defina a senha inicial de administrador para ativar o painel.',
        needsSetup: true,
      });
      return;
    }

    const providedHash = hashPasswordScrypt(password, claimed.salt);
    if (
      normalizedEmail !== claimed.email.toLowerCase() ||
      !constantTimeMatch(providedHash, claimed.hash)
    ) {
      res.status(401).json({ error: 'Credenciais administrativas inválidas.' });
      return;
    }

    const token = signSessionToken(claimed.email, 'password');
    res.json({ token, email: claimed.email });
  });

  // Exchange verified Firebase Google ID token for Admin session
  app.post('/api/admin/google-session', async (req, res) => {
    const { idToken } = req.body as { idToken?: unknown };
    if (!isSafeString(idToken, 4096) || !idToken) {
      res.status(400).json({ error: 'Token Google inválido.' });
      return;
    }
    try {
      const verifyResp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseConfig.apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );
      if (!verifyResp.ok) {
        res.status(401).json({ error: 'Falha ao validar sessão Google.' });
        return;
      }
      const payload = (await verifyResp.json()) as {
        users?: Array<{ email?: string; emailVerified?: boolean }>;
      };
      const user = payload.users?.[0];
      if (
        !user?.email ||
        !user.emailVerified ||
        user.email.toLowerCase() !== ADMIN_ALLOWED_GOOGLE_EMAIL
      ) {
        res.status(403).json({ error: 'Conta Google não autorizada como administrador.' });
        return;
      }
      const token = signSessionToken(user.email, 'google');
      res.json({ token, email: user.email });
    } catch {
      res.status(500).json({ error: 'Erro ao validar autenticação Google.' });
    }
  });

  // Protected Admin Data Fetch
  app.get('/api/admin/data', requireAdmin, (_req, res) => {
    const store = readStore();
    res.json(store);
  });

  // Protected Image Upload (Vercel Blob Storage when BLOB_READ_WRITE_TOKEN is set, else confined local uploads)
  app.post('/api/upload', requireAdmin, async (req, res) => {
    const { filename, mimeType, base64Data } = req.body as {
      filename?: unknown;
      mimeType?: unknown;
      base64Data?: unknown;
    };

    const allowedMimes: Record<string, string> = {
      'image/png': 'png',
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/webp': 'webp',
    };

    if (
      !isSafeString(filename, 140) ||
      !isSafeString(mimeType, 50) ||
      !allowedMimes[mimeType] ||
      !isSafeString(base64Data, 8 * 1024 * 1024)
    ) {
      res.status(400).json({ error: 'Arquivo de imagem inválido (use PNG, JPG ou WebP até 5MB).' });
      return;
    }

    const cleanBase64 = base64Data.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Imagem excede o limite de 5MB.' });
      return;
    }

    const ext = allowedMimes[mimeType];
    const baseName = slugifyId(path.basename(filename, path.extname(filename))).slice(0, 48);
    const safeFileName = `${baseName}-${Date.now()}.${ext}`;

    if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
      try {
        const blob = await put(`regina-perfumes/${safeFileName}`, buffer, {
          access: 'public',
          contentType: mimeType,
          token: process.env.BLOB_READ_WRITE_TOKEN.trim(),
        });
        res.json({ url: blob.url, storage: 'vercel-blob' });
        return;
      } catch (err) {
        res.status(502).json({
          error: err instanceof Error ? err.message : 'Falha no upload para Vercel Blob.',
        });
        return;
      }
    }

    ensureDirs();
    const resolvedTarget = path.resolve(UPLOADS_DIR, safeFileName);
    if (!resolvedTarget.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Caminho de arquivo inválido.' });
      return;
    }
    fs.writeFileSync(resolvedTarget, buffer);
    res.json({ url: `/uploads/${safeFileName}`, storage: 'local' });
  });

  // Protected Admin Product CRUD
  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const body = req.body as Partial<Product>;
    if (!isSafeString(body.name, 140) || body.name.trim().length < 2) {
      res.status(400).json({ error: 'Nome do perfume é obrigatório.' });
      return;
    }
    const store = readStore();
    const id = body.id ? slugifyId(body.id) : slugifyId(body.name);
    const uniqueId = store.products.some((p) => p.id === id) ? `${id}-${Date.now()}` : id;
    const newProduct: Product = {
      id: uniqueId,
      name: body.name.trim(),
      inspiration: isSafeString(body.inspiration, 140) ? body.inspiration.trim() : '',
      shortDescription: isSafeString(body.shortDescription, 260)
        ? body.shortDescription.trim()
        : 'Fragrância exclusiva de alta fixação.',
      longDescription: isSafeString(body.longDescription, 2500)
        ? body.longDescription.trim()
        : 'Criação de alta perfumaria com matérias-primas selecionadas e concentração intensa.',
      category:
        body.category === 'Masculino' || body.category === 'Unissex' ? body.category : 'Feminino',
      price30ml: Number(body.price30ml) || 89.9,
      price50ml: Number(body.price50ml) || 149.9,
      price100ml: Number(body.price100ml) || 249.9,
      stock30ml: Math.max(0, Number(body.stock30ml) || 0),
      stock50ml: Math.max(0, Number(body.stock50ml) || 0),
      stock100ml: Math.max(0, Number(body.stock100ml) || 0),
      bottle30mlUrl: isSafeString(body.bottle30mlUrl, 1000) ? body.bottle30mlUrl : store.settings.bottle30mlUrl,
      bottle50mlUrl: isSafeString(body.bottle50mlUrl, 1000) ? body.bottle50mlUrl : store.settings.bottle50mlUrl,
      bottle100mlUrl: isSafeString(body.bottle100mlUrl, 1000) ? body.bottle100mlUrl : store.settings.bottle100mlUrl,
      active: body.active !== false,
      featured: Boolean(body.featured),
      batchCode: isSafeString(body.batchCode, 80) ? body.batchCode : '',
      manufactureDate: isSafeString(body.manufactureDate, 40) ? body.manufactureDate : '',
      expiryDate: isSafeString(body.expiryDate, 40) ? body.expiryDate : '',
      olfactoryNotes: isSafeString(body.olfactoryNotes, 400) ? body.olfactoryNotes : '',
      salesCount: 0,
      updatedAt: new Date().toISOString(),
    };
    store.products.unshift(newProduct);
    writeStore(store);
    res.status(201).json(newProduct);
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = req.params.id;
    const store = readStore();
    const idx = store.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Produto não encontrado.' });
      return;
    }
    const existing = store.products[idx];
    const body = req.body as Partial<Product>;
    const updated: Product = {
      ...existing,
      name: isSafeString(body.name, 140) && body.name.trim() ? body.name.trim() : existing.name,
      inspiration: isSafeString(body.inspiration, 140) ? body.inspiration : existing.inspiration,
      shortDescription: isSafeString(body.shortDescription, 260)
        ? body.shortDescription
        : existing.shortDescription,
      longDescription: isSafeString(body.longDescription, 2500)
        ? body.longDescription
        : existing.longDescription,
      category:
        body.category === 'Feminino' || body.category === 'Masculino' || body.category === 'Unissex'
          ? body.category
          : existing.category,
      price30ml: typeof body.price30ml === 'number' ? Math.max(0, body.price30ml) : existing.price30ml,
      price50ml: typeof body.price50ml === 'number' ? Math.max(0, body.price50ml) : existing.price50ml,
      price100ml: typeof body.price100ml === 'number' ? Math.max(0, body.price100ml) : existing.price100ml,
      stock30ml: typeof body.stock30ml === 'number' ? Math.max(0, body.stock30ml) : existing.stock30ml,
      stock50ml: typeof body.stock50ml === 'number' ? Math.max(0, body.stock50ml) : existing.stock50ml,
      stock100ml: typeof body.stock100ml === 'number' ? Math.max(0, body.stock100ml) : existing.stock100ml,
      bottle30mlUrl: isSafeString(body.bottle30mlUrl, 1000) ? body.bottle30mlUrl : existing.bottle30mlUrl,
      bottle50mlUrl: isSafeString(body.bottle50mlUrl, 1000) ? body.bottle50mlUrl : existing.bottle50mlUrl,
      bottle100mlUrl: isSafeString(body.bottle100mlUrl, 1000) ? body.bottle100mlUrl : existing.bottle100mlUrl,
      active: typeof body.active === 'boolean' ? body.active : existing.active,
      featured: typeof body.featured === 'boolean' ? body.featured : existing.featured,
      batchCode: isSafeString(body.batchCode, 80) ? body.batchCode : existing.batchCode,
      manufactureDate: isSafeString(body.manufactureDate, 40) ? body.manufactureDate : existing.manufactureDate,
      expiryDate: isSafeString(body.expiryDate, 40) ? body.expiryDate : existing.expiryDate,
      olfactoryNotes: isSafeString(body.olfactoryNotes, 400) ? body.olfactoryNotes : existing.olfactoryNotes,
      updatedAt: new Date().toISOString(),
    };
    store.products[idx] = updated;
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const store = readStore();
    store.products = store.products.filter((p) => p.id !== req.params.id);
    writeStore(store);
    res.json({ ok: true });
  });

  // Protected Admin Order Status Update
  app.put('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const store = readStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado.' });
      return;
    }
    const { status } = req.body as { status?: OrderStatus };
    const validStatuses: OrderStatus[] = [
      'Pendente',
      'Confirmado',
      'Enviado',
      'Entregue',
      'Cancelado',
    ];
    if (status && validStatuses.includes(status)) {
      order.status = status;
      order.updatedAt = new Date().toISOString();
      writeStore(store);
    }
    res.json(order);
  });

  // Protected Admin Coupon CRUD
  app.post('/api/admin/coupons', requireAdmin, (req, res) => {
    const body = req.body as Partial<Coupon>;
    if (!isSafeString(body.code, 40) || body.code.trim().length < 2) {
      res.status(400).json({ error: 'Código do cupom é obrigatório.' });
      return;
    }
    const store = readStore();
    const coupon: Coupon = {
      id: `cp-${slugifyId(body.code)}-${Date.now()}`,
      code: body.code.trim().toUpperCase(),
      type: body.type === 'fixed' ? 'fixed' : 'percent',
      value: Math.max(1, Number(body.value) || 10),
      expiresAt: isSafeString(body.expiresAt, 40) ? body.expiresAt : undefined,
      singleUse: Boolean(body.singleUse),
      usedCount: 0,
      active: body.active !== false,
    };
    store.coupons.unshift(coupon);
    writeStore(store);
    res.status(201).json(coupon);
  });

  app.put('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const store = readStore();
    const idx = store.coupons.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Cupom não encontrado.' });
      return;
    }
    const body = req.body as Partial<Coupon>;
    store.coupons[idx] = {
      ...store.coupons[idx],
      code: isSafeString(body.code, 40) && body.code.trim() ? body.code.trim().toUpperCase() : store.coupons[idx].code,
      type: body.type === 'fixed' || body.type === 'percent' ? body.type : store.coupons[idx].type,
      value: typeof body.value === 'number' ? Math.max(1, body.value) : store.coupons[idx].value,
      expiresAt: isSafeString(body.expiresAt, 40) ? body.expiresAt : store.coupons[idx].expiresAt,
      singleUse: typeof body.singleUse === 'boolean' ? body.singleUse : store.coupons[idx].singleUse,
      active: typeof body.active === 'boolean' ? body.active : store.coupons[idx].active,
    };
    writeStore(store);
    res.json(store.coupons[idx]);
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    const store = readStore();
    store.coupons = store.coupons.filter((c) => c.id !== req.params.id);
    writeStore(store);
    res.json({ ok: true });
  });

  // Protected Admin Site Settings Update
  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const store = readStore();
    const body = req.body as Partial<SiteSettings>;
    store.settings = {
      ...store.settings,
      brandTitle: isSafeString(body.brandTitle, 100) && body.brandTitle.trim() ? body.brandTitle.trim() : store.settings.brandTitle,
      heroTitle: isSafeString(body.heroTitle, 160) ? body.heroTitle : store.settings.heroTitle,
      heroSubtitle: isSafeString(body.heroSubtitle, 400) ? body.heroSubtitle : store.settings.heroSubtitle,
      whatsappNumber: isSafeString(body.whatsappNumber, 30) ? body.whatsappNumber.replace(/\D/g, '') : store.settings.whatsappNumber,
      whatsappMessageTemplate: isSafeString(body.whatsappMessageTemplate, 1000) ? body.whatsappMessageTemplate : store.settings.whatsappMessageTemplate,
      logoUrl: isSafeString(body.logoUrl, 1000) && body.logoUrl.trim() ? body.logoUrl.trim() : store.settings.logoUrl,
      heroBannerUrl: isSafeString(body.heroBannerUrl, 1000) ? body.heroBannerUrl : store.settings.heroBannerUrl,
      bottle30mlUrl: isSafeString(body.bottle30mlUrl, 1000) ? body.bottle30mlUrl : store.settings.bottle30mlUrl,
      bottle50mlUrl: isSafeString(body.bottle50mlUrl, 1000) ? body.bottle50mlUrl : store.settings.bottle50mlUrl,
      bottle100mlUrl: isSafeString(body.bottle100mlUrl, 1000) ? body.bottle100mlUrl : store.settings.bottle100mlUrl,
      instagramUrl: isSafeString(body.instagramUrl, 300) ? body.instagramUrl : store.settings.instagramUrl,
      facebookUrl: isSafeString(body.facebookUrl, 300) ? body.facebookUrl : store.settings.facebookUrl,
      tiktokUrl: isSafeString(body.tiktokUrl, 300) ? body.tiktokUrl : store.settings.tiktokUrl,
      accentColor: isSafeString(body.accentColor, 30) ? body.accentColor : store.settings.accentColor,
      updatedAt: new Date().toISOString(),
    };
    writeStore(store);
    res.json(store.settings);
  });

  return app;
}
