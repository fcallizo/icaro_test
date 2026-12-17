
// Info general ICARO

export const STUDIO = {
  brand: 'ÍCARO STUDIO',
  legal: 'Guillermo Callizo Rodríguez',
  cif: 'No publicado',
  address: 'Murcia, España',
  email: 'info@icarostudio.es',
  phone: '+34 633 716 171',
  tagline: 'Fotografía · Vídeo · Producciones',
  insurance: 'Seguro de responsabilidad civil: Allianz, póliza R-0000000',
} as const;

// ruta iamgenes

export const RUTA_LOGO_ALAS = "/logos/web-app-manifest-1024x1024.png";

export const RUTA_LOGO_COMPLETO = "/logos/logo_completo.png";

export const RUTA_LOGO_CAMARA = "/logos/logo_camara.png";


export type PageView = 'selector' | 'cinema' | 'wedding';

export type PageTheme = 'light' | 'dark';

export type TabMode = 'video' | 'trabajos' | 'info' | 'reserva' | 'sobreMi';

export type EventType = 'wedding' | 'production' | 'prewedding' | 'postwedding';

// Default values for form fields

export function setNullValue(value: string): string | null {
  const trimmed = value.trim();
  return trimmed || null;
}

/** Etiqueta legible del tipo de evento (misma tabla que usaba el tab). */

const EVENT_TYPE_LABELS: Record<EventType, string> = {
  wedding: 'Boda',
  production: 'Producción',
  prewedding: 'Preboda',
  postwedding: 'Postboda',
};

export function eventTypeLabel(type: EventType) {
  return EVENT_TYPE_LABELS[type] ?? type;
}

// PDF

export const GOLD = '#F5C31F';
export const INK = '#111111';
export const MUTED = '#6b7280';
export const LINE = '#e2e4e8';
export const SOFT = '#f6f7f9';