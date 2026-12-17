import { CloudinaryPromoVideo } from '@/components/common/CloudinaryPromoVideo';

export function WeddingVideoTab({ }) {
  return (
    <div className="tab-panel" role="tabpanel">
      <div className="hero-block light">
        <h1>Momentos que se vuelven recuerdos</h1>
        <p>Un enfoque documental, elegante y cercano para cada detalle de tu día más importante. Trabajamos en Murcia y nos desplazamos a otras localizaciones.</p>
      </div>

      <CloudinaryPromoVideo kind="wedding" />
    </div>
  );
}
