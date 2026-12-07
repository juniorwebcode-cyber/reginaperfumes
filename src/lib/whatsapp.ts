import type { CustomerAddress, OrderItem, SiteSettings } from '../types/index.ts';
import { formatBRL } from './utils.ts';

export interface WhatsAppOrderPayload {
  orderId: string;
  customerName: string;
  customerPhone: string;
  address: CustomerAddress;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  total: number;
  notes?: string;
}

export function formatAddressSummary(address: CustomerAddress): string {
  const comp = address.complement ? `, ${address.complement}` : '';
  return `${address.street}, ${address.number}${comp} - ${address.neighborhood}, ${address.city}/${address.state} - CEP ${address.zipCode}`;
}

export function buildWhatsAppMessage(
  payload: WhatsAppOrderPayload,
  settings: SiteSettings
): string {
  const header =
    settings.whatsappMessageTemplate?.trim() ||
    'Olá, *Regina Perfumes*! Gostaria de finalizar meu pedido exclusivo:';

  const lines: string[] = [
    header,
    '',
    `*Pedido:* #${payload.orderId}`,
    `*Cliente:* ${payload.customerName}`,
    `*Telefone / WhatsApp:* ${payload.customerPhone}`,
    `*Endereço de Entrega:* ${formatAddressSummary(payload.address)}`,
    '',
    '*Itens Selecionados:*',
  ];

  for (const item of payload.items) {
    lines.push(
      `• ${item.quantity}x ${item.productName} (${item.size}) — ${formatBRL(item.unitPrice * item.quantity)}`
    );
  }

  lines.push('');
  lines.push(`*Subtotal:* ${formatBRL(payload.subtotal)}`);
  if (payload.discount > 0) {
    lines.push(
      `*Desconto${payload.couponCode ? ` (${payload.couponCode})` : ''}:* -${formatBRL(payload.discount)}`
    );
  }
  lines.push(`*Total:* *${formatBRL(payload.total)}*`);

  if (payload.notes?.trim()) {
    lines.push('');
    lines.push(`*Observações:* ${payload.notes.trim()}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(
  payload: WhatsAppOrderPayload,
  settings: SiteSettings
): string {
  const digits = (settings.whatsappNumber || '556599724951').replace(/\D/g, '');
  const message = buildWhatsAppMessage(payload, settings);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
