export function normalizeWhatsappNumber(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '923001234567';
  if (digits.startsWith('03')) return '92' + digits.slice(1);
  return digits;
}

export function buildWhatsappUrl(phone: string, message: string): string {
  const num = normalizeWhatsappNumber(phone);
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

export function openWhatsappRedirect(phone: string, message: string): void {
  const url = buildWhatsappUrl(phone, message);
  window.open(url, '_blank', 'noopener,noreferrer');
}
