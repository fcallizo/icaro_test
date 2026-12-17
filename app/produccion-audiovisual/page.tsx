import type { Metadata } from 'next';
import { PublicExperience } from '@/components/PublicExperience';

export const metadata: Metadata = {
  title: 'Producción audiovisual | Ícaro Studio',
  description: 'Producción audiovisual para marcas, eventos y proyectos creativos en Murcia, con disponibilidad para otras localizaciones.',
  alternates: {
    canonical: '/produccion-audiovisual',
  },
};

export default function AudiovisualProductionPage() {
  return <PublicExperience initialView="cinema" />;
}
