export function formatCOP(value) {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(num);
}

export function buildWhatsAppUrl(rawNumber, message) {
  const digits = String(rawNumber || '').replace(/\D/g, '');
  if (!digits || digits.length < 7) return null;
  const fullNumber = digits.startsWith('57') ? digits : `57${digits}`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const PAYMENT_METHODS = [
  {
    id: 'nequi',
    name: 'Nequi',
    badge: 'Transferencia móvil',
    color: '#200020',
    bg: '#F6EEF8',
    note: 'Pasarela preparada para credenciales oficiales de Nequi Negocios / agregador.',
  },
  {
    id: 'daviplata',
    name: 'Daviplata',
    badge: 'Billetera digital',
    color: '#C8102E',
    bg: '#FDECEF',
    note: 'Preparado para integración oficial vía pasarela colombiana.',
  },
  {
    id: 'pse',
    name: 'PSE',
    badge: 'Débito bancario',
    color: '#1D4ED8',
    bg: '#EFF6FF',
    note: 'Preparado para conectar con Wompi, PayU o ePayco.',
  },
  {
    id: 'tarjetas',
    name: 'Tarjetas',
    badge: 'Crédito y Débito',
    color: '#0F766E',
    bg: '#F0FDFA',
    note: 'Visa, Mastercard y Amex al activar credenciales del proveedor.',
  },
  {
    id: 'contraentrega',
    name: 'Contraentrega',
    badge: 'Al recibir o recoger',
    color: '#166534',
    bg: '#F0FDF4',
    note: 'Paga en tienda o al recibir tu domicilio en Cúcuta tras confirmación.',
  },
];
