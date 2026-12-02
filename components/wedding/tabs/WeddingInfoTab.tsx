import { WeddingPrices } from '@/lib/wedding-form';
import { useCallback, useState } from 'react';
import type { WeddingOffer } from '@/lib/wedding-form';
import { WeddingExtrasModal } from '../WeddingExtrasModal';

type WeddingInfoTabProps = {
  prices: WeddingPrices;
  offers: WeddingOffer[];
  onReserve: () => void;
};

export function WeddingInfoTab({ prices, offers, onReserve }: WeddingInfoTabProps) {
  const [showExtras, setShowExtras] = useState(false);
  const closeExtras = useCallback(() => setShowExtras(false), []);

  const duoBasePrice = prices.complementaryComplete + prices.weddingComplete;
  const trioBasePrice = 2 * prices.complementaryComplete + prices.weddingComplete;

  function discountedPrice(originalPrice: number, discountPercentage: number): number {
    const discountAmount = (originalPrice * discountPercentage) / 100;
    return originalPrice - discountAmount;
  }

  return (
    <div className="tab-panel" role="tabpanel">
      <section aria-labelledby="wedding-planning-title">
        <div className="hero-block light">
          <h1>Cada detalle merece su momento</h1>
          <p>Empezamos por lo que hace único vuestro día. Conocemos los lugares, los momentos importantes y el estilo que imagináis para dar forma a una cobertura natural y personal.</p>
        </div>

        <div className="hero-crop">
          <img
            className="hero-img"
            src="https://images.unsplash.com/photo-1544078751-58fee2d8a03b?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
            alt="Boda" />
        </div>

        <div className="divider-block light">
          <div className="divider-title" >
            <h2>Aportamos nuestro granito de arena</h2>
          </div>
          <p>Esto es lo que podemos hacer por vosotros en ese día tan especial</p>
        </div>

        <div className="wedding-story-list">
          <div className="wedding-story-row">
            <div className="wedding-story-image card-three-wedding" role="img" aria-label="Pareja celebrando su boda" />
            <article>
              <h4>Una historia que recordar</h4>
              <p>Compartid las personas, gestos y cariño que queréis volver a sentir cada vez que veáis vuestra boda.</p>
            </article>
          </div>
          <div className="wedding-story-row">
            <article>
              <h4>Un día sin prisas</h4>
              <p>Coordinamos los horarios junto al resto de equipos para estar siempre presentes y capturar cada minuto desde el principio hasta el final de su día especial.</p>
            </article>
            <div className="wedding-story-image card-four-wedding" role="img" aria-label="Novios durante su celebración" />
          </div>
          <div className="wedding-story-row">
            <div className="wedding-story-image card-two-wedding" role="img" aria-label="Celebración al aire libre" />
            <article>
              <h4>Recuerdos a vuestra medida</h4>
              <p>Podemos orientar la cobertura hacia película documental, reportaje fotográfico o una combinación de ambos.</p>
            </article>
          </div>
        </div>

      </section>

      <section>
        <div className="divider-block light">
          <div className="divider-title" >
            <h2>Nuestras Tarifas</h2>
          </div>
          <p> Precios por servicio. ¡Combinadlos y ahorrad! </p>
        </div>

        <div className="cards-grid wedding-pricing-grid">
          <div className="booking-form combo-card wedding-panel wedding-pricing-prewedding">
            <div className="card-title">Pre-boda <span className="popular-tag complement-tag">Complemento</span></div>
            <div className="price-row">
              <div className='price-text'>
                <strong>Sesión fotográfica</strong><span>Una sesión relajada antes del gran día. Hasta 1 h y 30 fotos editadas.</span>
              </div>
              <div className='price-money'>
                <b className="single-price"><span className="price-start">Desde</span>{prices.complementaryPhoto} €</b>
              </div>
            </div>
            <div className="price-row">
              <div className='price-text'>
                <strong>Película documental</strong><span>Una pieza breve de 2–3 min, grabada durante la sesión.</span>
              </div>
              <div className='price-money'>
                <b className="single-price"><span className="price-start">Desde</span>{prices.complementaryVideo} €</b>
              </div>
            </div>
            <div className="price-row no-border">
              <div className='price-text'>
                <strong>Pack completo</strong><span>Sesión fotográfica + película documental.</span>
              </div>
              <div className='price-money'>
                <b className="package-price"><span className="price-start">Desde</span>{prices.complementaryComplete} €</b>
              </div>
            </div>
          </div>

          <div className="booking-form combo-card featured wedding-panel wedding-pricing-wedding">
            <div className="card-title">Boda</div>
            <div className="price-row">
              <div className='price-text'>
                <strong>Reportaje fotográfico</strong><span>Hasta 6 h de cobertura y un mínimo de 250 fotos editadas.</span>
              </div>
              <div className='price-money'>
                <b className="single-price"><span className="price-start">Desde</span>{prices.weddingPhoto} €</b>
              </div>
            </div>
            <div className="price-row">
              <div className='price-text'>
                <strong>Película documental</strong><span>Hasta 6 h de cobertura y una película de 5–8 min.</span>
              </div>
              <div className='price-money'>
                <b className="single-price"><span className="price-start">Desde</span>{prices.weddingVideo} €</b>
              </div>
            </div>
            <div className="price-row no-border">
              <div className='price-text'>
                <strong>Pack completo</strong><span>Reportaje fotográfico + película documental.</span>
              </div>
              <div className='price-money'>
                <b className="package-price"><span className="price-start">Desde</span>{prices.weddingComplete} €</b>
              </div>
            </div>
          </div>

          <div className="booking-form combo-card wedding-panel wedding-pricing-postwedding">
            <div className="card-title">Post-boda <span className="popular-tag complement-tag">Complemento</span></div>
            <div className="price-row">
              <div className='price-text'>
                <strong>Sesión fotográfica</strong> <span>Una sesión después de la boda, donde elijáis. Hasta 1 h y 30 fotos editadas.</span>
              </div>
              <div className='price-money'>
                <b className="single-price"><span className="price-start">Desde</span>{prices.complementaryPhoto} €</b>
              </div>
            </div>
            <div className="price-row">
              <div className='price-text'>
                <strong>Película documental</strong> <span>Una pieza breve de 2–3 min, grabada durante la sesión.</span>
              </div>
              <div className='price-money'>
                <b className="single-price"><span className="price-start">Desde</span>{prices.complementaryVideo} €</b>
              </div>
            </div>
            <div className="price-row no-border">
              <div className='price-text'>
                <strong>Pack completo</strong> <span>Sesión fotográfica + película documental.</span>
              </div>
              <div className='price-money'>
                <b className="package-price"><span className="price-start">Desde</span>{prices.complementaryComplete} €</b>
              </div>
            </div>
          </div>
        </div>

        <div className="combo-block">
          <h2 className="combo-heading">Packs combinados</h2>
          <div className="cards-grid combo-grid">
            <div className="info-card combo-card wedding-panel centred-card">
              <span className="discount-badge">{prices.discountDuo}% dto.</span>
              <div className="card-title">Dúo Pack · Boda + complemento</div>
              <p className="combo-desc">Boda + pre-boda o post-boda. Combinad vuestra boda con uno de los complementos y consegid un {prices.discountDuo}% de descuento.</p>
              <div className="combo-price">
                <span className="old-price">Desde {duoBasePrice} €</span>
                <span className="new-price">Desde {discountedPrice(duoBasePrice, prices.discountDuo)} €</span>
              </div>
              <p className="saving-label">Os ahorráis {duoBasePrice - discountedPrice(duoBasePrice, prices.discountDuo)} €</p>
            </div>

            <div className="info-card combo-card featured wedding-panel centred-card">
              <span className="discount-badge">{prices.discountTrio}% dto.</span>
              <span className="popular-tag">Más elegido</span>
              <div className="card-title">Trío Pack · Experiencia Completa</div>
              <p className="combo-desc">Pack Pre-boda + boda + post-boda. Todo con un {prices.discountTrio}% de descuento.</p>
              <div className="combo-price">
                <span className="old-price">Desde {trioBasePrice} €</span>
                <span className="new-price">Desde {discountedPrice(trioBasePrice, prices.discountTrio)} €</span>
              </div>
              <p className="saving-label">Os ahorráis {trioBasePrice - discountedPrice(trioBasePrice, prices.discountTrio)} €</p>
            </div>
          </div>
          <p className="pricing-note">Descuento aplicado sobre el precio de los packs completos de cada servicio.</p>
          <p className="pricing-note">Los precios son orientativos: las horas adicionales, el desplazamiento y las necesidades de cada pareja pueden modificar el presupuesto final. Consultadnos para una propuesta personalizada.</p>
        </div>

        <div className="wedding-extras-cta">
          <p>¿Queréis personalizar aún más vuestro día?</p>
          <button type="button" className="submit-btn" onClick={() => setShowExtras(true)}>
            Qué extras podéis incluir en vuestra boda
          </button>
        </div>
      </section>

      <div className="divider-block light">
        <div className="divider-title" >
          <h2>¿Hablamos de vuestra boda?</h2>
        </div>
        <p> Contadnos la fecha y el lugar y os respondemos en menos de 24 h con una propuesta sin compromiso. </p>
        <button className="submit-btn" onClick={() => onReserve()}>Consultar Disponibilidad</button>
      </div>
      {showExtras && <WeddingExtrasModal offers={offers} onClose={closeExtras} />}
    </div>
  );
}
