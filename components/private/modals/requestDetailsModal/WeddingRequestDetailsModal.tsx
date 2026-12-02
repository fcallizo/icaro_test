import { type SubmitEvent, useState } from 'react';
import { formatPhoneNumberIntl } from 'react-phone-number-input';
import { PrivateRequestUpdate, RequestDetailsModalProps, setDefaultFormValues } from '@/lib/private-types';
import { RequestDetailsModalFrame } from './RequestDetailsModalFrame';
import { createFormFields } from '@/components/common/FormFields';
import { SpanishTaxIdField } from '@/components/common/SpanishTaxIdField';
import { isValidIdentityDocument, normalizeSpanishTaxId } from '@/lib/spanish-tax-id';
import { PACK_OPTIONS, SERVICE_OPTIONS, WeddingPrices, WeddingSheetBlock, WeddingSheetData } from '@/lib/wedding-form';


const toNumber = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const currency = (amount: number) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(amount);

const formatDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split('-').reverse().join('-') : value;

const formatPhone = (value: string) => (value ? formatPhoneNumberIntl(value) || value : '');

const toFileName = (name: string) =>
  (name || 'boda')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Descuento que corresponde a cada pack según la configuración. Boda sola o indeciso: 0. */
function getPackDiscount(tipoPack: string, prices: WeddingPrices) {
  if (tipoPack === 'trio') return prices.discountTrio ?? 0;
  if (tipoPack === 'duo-pre' || tipoPack === 'duo-post') return prices.discountDuo ?? 0;
  return 0;
}

async function downloadWeddingSheet(data: WeddingSheetData) {
  const [{ pdf }, { WeddingSheetPdf }] = await Promise.all([
    import('@react-pdf/renderer'),
    import('../../pdfs/WeddingContractPdf'),
  ]);

  const blob = await pdf(<WeddingSheetPdf data={data} />).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `boda-${toFileName(data.nombre)}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function WeddingRequestDetailsModal(props: RequestDetailsModalProps) {
  const { request, onSave, weddingPrices } = props;
  const [initialValues] = useState(() => setDefaultFormValues(request));
  const [values, setValues] = useState<PrivateRequestUpdate>(initialValues);
  const [generating, setGenerating] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const isDirty = JSON.stringify(values) !== JSON.stringify(initialValues);
  const hasValidIdentity = !values.documentoIdentidad.trim()
    || isValidIdentityDocument(values.tipoDocumentoIdentidad, values.documentoIdentidad);

  const title = values.nombre || 'Boda sin nombre';

  /* ---------- Servicios y precios (vienen de Configuración) ---------- */
  const serviceOptions = SERVICE_OPTIONS.map((service) => ({
    ...service,
    price:
      service.value === 'fotos' ? weddingPrices.weddingPhoto
        : service.value === 'video' ? weddingPrices.weddingVideo
          : weddingPrices.weddingComplete,
    complementPrice:
      service.value === 'fotos' ? weddingPrices.complementaryPhoto
        : service.value === 'video' ? weddingPrices.complementaryVideo
          : weddingPrices.complementaryComplete,
  }));
  const findService = (value: string) => serviceOptions.find((service) => service.value === value);

  /* ---------- Reglas del pack ---------- */
  const hasPreWedding = values.tipoPack === 'duo-pre' || values.tipoPack === 'trio';
  const hasPostWedding = values.tipoPack === 'duo-post' || values.tipoPack === 'trio';

  const preWeddingFilled = values.fechaPreboda.trim() !== '' && values.lugarPreboda.trim() !== '' && values.detallesPreboda.trim() !== '';
  const postWeddingFilled = values.fechaPostboda.trim() !== '' && values.lugarPostboda.trim() !== '' && values.detallesPostboda.trim() !== '';

  const hasCompleteBreakdown =
    values.tipoPack === 'indeciso' ||
    values.tipoPack === 'boda' ||
    (values.tipoPack === 'duo-pre' && preWeddingFilled) ||
    (values.tipoPack === 'duo-post' && postWeddingFilled) ||
    (values.tipoPack === 'trio' && preWeddingFilled && postWeddingFilled);

  /* ---------- Descuento --------- */
  const discountIsSet = values.descuentoBoda.trim() !== '';
  const discountPercent = Math.min(
    100,
    Math.max(0, discountIsSet ? toNumber(values.descuentoBoda) : getPackDiscount(values.tipoPack, weddingPrices)),
  );

  /* ---------- Importes ---------- */
  const bodaService = findService(values.servicioBoda);
  const preService = findService(values.servicioPreboda);
  const postService = findService(values.servicioPostboda);

  const bodaAmount = (bodaService?.price ?? 0) + toNumber(values.precioExtraBoda);
  const preAmount = hasPreWedding ? (preService?.complementPrice ?? 0) + toNumber(values.precioExtraPreboda) : 0;
  const postAmount = hasPostWedding ? (postService?.complementPrice ?? 0) + toNumber(values.precioExtraPostboda) : 0;

  const subtotal = bodaAmount + preAmount + postAmount;
  const discountAmount = (subtotal * discountPercent) / 100;
  const contractTotal = subtotal - discountAmount;

  /* ---------- Campos del formulario --------- */
  const formValues = {
    ...values,
    descuentoBoda: discountIsSet ? values.descuentoBoda : String(discountPercent),
  };

  const { input, inputPhone, textarea, select, inputSuffix } = createFormFields({
    values: formValues,
    idPrefix: 'request',
    onChange: (field, value) => setValues((current) => ({ ...current, [field]: value })),
    disabled: request.status === 'finished',
    wideClassName: 'col-100',
    emptyOption: 'Seleccionar...',
  });

  const valuesToSave: PrivateRequestUpdate = { ...values, descuentoBoda: String(discountPercent) };

  /* ---------- Datos para el PDF ---------- */
  const buildSheetData = (): WeddingSheetData => {
    const lines = (
      service: ReturnType<typeof findService>,
      servicePrice: number | undefined,
      extras: string,
      extrasPrice: string,
    ) => {
      const result = [
        {
          label: service?.label ?? 'Servicio sin seleccionar',
          amount: currency(servicePrice ?? 0),
        },
      ];
      if (extras.trim() !== '' || toNumber(extrasPrice) > 0) {
        result.push({
          label: `Extras: ${extras.trim() || '—'}`,
          amount: currency(toNumber(extrasPrice)),
        });
      }
      return result;
    };

    const blocks: WeddingSheetBlock[] = [
      {
        title: 'Boda',
        lines: lines(bodaService, bodaService?.price, values.extraBoda, values.precioExtraBoda),
      },
    ];

    if (hasPreWedding) {
      blocks.push({
        title: 'Preboda',
        fecha: formatDate(values.fechaPreboda),
        lugar: values.lugarPreboda,
        detalles: values.detallesPreboda,
        lines: lines(preService, preService?.complementPrice, values.extraPreboda, values.precioExtraPreboda),
      });
    }

    if (hasPostWedding) {
      blocks.push({
        title: 'Postboda',
        fecha: formatDate(values.fechaPostboda),
        lugar: values.lugarPostboda,
        detalles: values.detallesPostboda,
        lines: lines(postService, postService?.complementPrice, values.extraPostboda, values.precioExtraPostboda),
      });
    }

    return {
      nombre: values.nombre,
      email: values.email,
      presupuestoNumero: values.idPresupuesto ?? '',
      tipoDocumentoIdentidad: values.tipoDocumentoIdentidad,
      documentoIdentidad: normalizeSpanishTaxId(values.documentoIdentidad),
      fecha: formatDate(values.fecha),
      telNovio: formatPhone(values.telNovio),
      telNovia: formatPhone(values.telNovia),
      pack: PACK_OPTIONS.find((option) => option.value === values.tipoPack)?.label ?? '',
      schedule: [
        { label: 'Salida del novio', place: values.novio, time: values.horaSalidaNovio },
        { label: 'Salida de la novia', place: values.novia, time: values.horaSalidaNovia },
        { label: 'Ceremonia', place: values.ceremonia, time: values.horaCeremonia },
        { label: 'Cóctel', place: values.lugar, time: values.horaCoctel },
        { label: 'Barra libre', place: values.lugar, time: values.horaBarraLibre },
      ],
      detalles: values.detalles,
      blocks,
      discountPercent: String(discountPercent),
      subtotal: currency(subtotal),
      discount: currency(discountAmount),
      total: currency(contractTotal),
    };
  };

  const handleDownload = async () => {
    setGenerating(true);
    setPdfError('');
    try {
      await downloadWeddingSheet(buildSheetData());
    } catch (error) {
      console.error('No se pudo generar el PDF de la boda:', error);
      setPdfError('No se pudo generar el PDF. Inténtalo de nuevo.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <RequestDetailsModalFrame
      {...props}
      title={title}
      values={valuesToSave}
      canConfirm={hasCompleteBreakdown && hasValidIdentity}
      canSave={hasValidIdentity}
      onSubmit={(event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (hasValidIdentity) onSave(valuesToSave);
      }}
      isDirty={isDirty}
      rightAction={!props.isCreating && request.status !== 'pending' ? (
        <>
          <button
            type="button"
            className="private-gold-button"
            disabled={props.busy || generating || !hasValidIdentity}
            onClick={() => void handleDownload()}
          >
            {generating ? 'Generando…' : 'Generar contrato PDF'}
          </button>
          {pdfError && <span role="alert" className="private-download-error">{pdfError}</span>}
        </>
      ) : undefined}
    >
      {input('nombre', 'Nombre / empresa', 'text', true, false, false, '', undefined, 'col-75')}
      {input('idPresupuesto', 'N.º de presupuesto', 'text', true, false, true, 'XXXX-XXXX', undefined, 'col-25')}
      {input('email', 'Email', 'email', true, false, false, '')}
      {input('fecha', 'Fecha', 'date', true, false, false, '')}
      {inputPhone('telNovio', 'Teléfono del novio', true)}
      {inputPhone('telNovia', 'Teléfono de la novia', true)}
      <SpanishTaxIdField
        idPrefix="request"
        type={values.tipoDocumentoIdentidad}
        value={values.documentoIdentidad}
        onTypeChange={(tipoDocumentoIdentidad) => setValues((current) => ({ ...current, tipoDocumentoIdentidad }))}
        onValueChange={(documentoIdentidad) => setValues((current) => ({ ...current, documentoIdentidad }))}
      />

      <section className="production-contract-section col-100">
        <header className="production-contract-heading">
          <h3>Cronograma</h3>
        </header>
        <div className="production-contract-grid">
          {input('novio', 'Casa del novio', 'text', false, false, false, '', undefined, 'col-75')}
          {input('horaSalidaNovio', 'Salida del novio', 'time', false, false, false, '', undefined, 'col-25')}
          {input('novia', 'Casa de la novia', 'text', false, false, false, '', undefined, 'col-75')}
          {input('horaSalidaNovia', 'Salida de la novia', 'time', false, false, false, '', undefined, 'col-25')}
          {input('ceremonia', 'Ceremonia', 'text', false, false, false, '', undefined, 'col-75')}
          {input('horaCeremonia', 'Hora de la ceremonia', 'time', false, false, false, '', undefined, 'col-25')}
          {input('lugar', 'Banquete', 'text', false, false, false, '', undefined, 'col-75')}
          {input('horaCoctel', 'Hora del cóctel', 'time', false, false, false, '', undefined, 'col-25')}
          {input('horaBarraLibre', 'Hora de la barra libre', 'time', false, false, false, '', undefined, 'col-25')}
        </div>
      </section>

      <section className="production-contract-section col-100">
        <header className="production-contract-heading">
          <h3>Desglose técnico</h3>
          <span>Se completa antes de confirmar</span>
        </header>
        <div className="production-contract-grid">
          {select('tipoPack', 'Tipo de pack', PACK_OPTIONS)}
          {select('servicioBoda', 'Servicios', serviceOptions)}
          {textarea('detalles', 'Detalles', false, '', 7)}
          {input('extraBoda', 'Extras', 'text', false, false, false, '')}
          {inputSuffix('precioExtraBoda', 'Precio extras', true, false, false)}
        </div>

        {hasPreWedding && (
          <div className="production-contract-subapart">
            <header className="production-contract-heading">
              <h3>Información preboda</h3>
            </header>
            <div className="production-contract-grid">
              {select('servicioPreboda', 'Servicios', serviceOptions)}
              {input('fechaPreboda', 'Fecha preboda', 'date', true, false, false, '')}
              {input('lugarPreboda', 'Lugar preboda', 'text', true, true, false, '')}
              {textarea('detallesPreboda', 'Detalles preboda')}
              {input('extraPreboda', 'Extras', 'text', false, false, false, '')}
              {inputSuffix('precioExtraPreboda', 'Precio extras', true, false, false)}
            </div>
          </div>
        )}

        {hasPostWedding && (
          <div className="production-contract-subapart">
            <header className="production-contract-heading">
              <h3>Información postboda</h3>
            </header>
            <div className="production-contract-grid">
              {select('servicioPostboda', 'Servicios', serviceOptions)}
              {input('fechaPostboda', 'Fecha postboda', 'date', true, false, false, '')}
              {input('lugarPostboda', 'Lugar postboda', 'text', true, true, false, '')}
              {textarea('detallesPostboda', 'Detalles postboda')}
              {input('extraPostboda', 'Extras', 'text', false, false, false, '')}
              {inputSuffix('precioExtraPostboda', 'Precio extras', true, false, false)}
            </div>
          </div>
        )}
        <br />
        <div className="production-contract-grid">
          {inputSuffix('descuentoBoda', 'Descuento', true, false, false, '%')}
        </div>

        <div className="production-contract-totals" aria-live="polite">
          <p>Subtotal <strong>{currency(subtotal)}</strong></p>
          <p>Descuento ({discountPercent} %) <strong>{currency(discountAmount)}</strong></p>
          <p className="production-contract-total">Total del contrato <strong>{currency(contractTotal)}</strong></p>
        </div>
      </section>
    </RequestDetailsModalFrame>
  );
}
