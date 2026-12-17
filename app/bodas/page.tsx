import type { Metadata } from 'next';
import { PublicExperience } from '@/components/PublicExperience';

export const metadata: Metadata = {
  title: 'Vídeo y fotografía de bodas | Ícaro Studio',
  description: 'Fotografía y vídeo de bodas en Murcia, con enfoque documental y estética cinematográfica. Nos desplazamos a otras localizaciones.',
  alternates: {
    canonical: '/bodas',
  },
};

export default function WeddingsPage() {
  return <PublicExperience initialView="wedding" />;
}
