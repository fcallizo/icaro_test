import Link from 'next/link';
import { PageHeader } from '@/components/common/PageHeader';
import { PublicLegalFooter } from '@/components/common/PublicLegalFooter';
import { RUTA_LOGO_ALAS, RUTA_LOGO_CAMARA } from '@/lib/properties';

export function LandingSelector() {
  return (
    <div className="page-shell home-page">
      <div className="intro-screen">
        <div className="intro-inner">
          <div className="logo-animado">
            <img src={RUTA_LOGO_CAMARA} alt="Cámara" className="capa-camara" />
            <img src={RUTA_LOGO_ALAS} className="capa-alas" />
          </div>
          <h1 className="intro-title">ÍCARO STUDIO</h1>
          <div className="intro-progress" />
        </div>
      </div>

      <PageHeader
        view="selector"
        theme="dark"
      />

      <section className="selector-screen">
        <div className="selector-grid">
          <Link href="/produccion-audiovisual" className="selector-panel panel-cine">
            <div className="panel-overlay" />
            <div className="panel-content">
              <h2>PRODUCCIÓN AUDIOVISUAL</h2>
              <div className="divider" />
              <p>Vídeos para marcas, eventos y proyectos con una mirada cinematográfica.</p>
              <span className="cta">Descubrir proyectos</span>
            </div>
          </Link>

          <Link href="/bodas" className="selector-panel panel-weddings">
            <div className="panel-overlay" />
            <div className="panel-content">
              <h2>VÍDEO Y FOTOGRAFÍA DE BODAS</h2>
              <div className="divider" />
              <p>Historias auténticas, capturadas con mirada documental y estética cinematográfica.</p>
              <span className="cta">Descubrir bodas</span>
            </div>
          </Link>
        </div>
      </section>
      <PublicLegalFooter />
    </div>
  );
}
