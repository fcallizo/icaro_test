import { CloudinaryPromoVideo } from '@/components/common/CloudinaryPromoVideo';

export function CinemaVideoTab({ }) {
  return (
    <div className="tab-panel" role="tabpanel">
      <div className="hero-block">
        <h1>Creación audiovisual de alto impacto</h1>
        <p>Especialistas en la creación de piezas visuales con identidad propia. Flujos de trabajo avanzados y un tratamiento de color cinematográfico orientado a potenciar el mensaje. Trabajamos en Murcia y nos desplazamos a otras localizaciones.</p>
      </div>

      <CloudinaryPromoVideo kind="cinema" />
    </div>
  );
}
