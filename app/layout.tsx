import 'react-phone-number-input/style.css';
import './globals.css';
import type { Metadata } from 'next';

const title = 'Ícaro Studio | Producción Audiovisual Premium';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.icarostudio.es'),
  title: title,
  description: 'Vídeo y fotografía de bodas con enfoque documental y producción audiovisual para marcas y eventos en Murcia. Nos desplazamos a otras localizaciones según cada proyecto.',
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: '/logos/favicon.ico',
    apple: '/logos/favicon.ico',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <meta charSet="UTF-8" />
        <link rel="icon" type="image/png" href="/logos/favicon-96x96.png" sizes="96x96" />
        <link rel="icon" type="image/svg+xml" href="/logos/favicon.svg" />
        <link rel="shortcut icon" href="/logos/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/logos/apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-title" content="icarostudio" />
        <link rel="manifest" href="/logos/site.webmanifest" />
      </head>

      <body>{children}</body>
    </html>
  );
}
