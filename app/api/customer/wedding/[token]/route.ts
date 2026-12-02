import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { setNullValue } from '@/lib/properties';

type RouteContext = {
  params: Promise<{ token: string }>;
};

const scheduleFields = [
  'horaSalidaNovio',
  'horaSalidaNovia',
  'horaCeremonia',
  'horaCoctel',
  'horaBarraLibre',
] as const;

const textFields = [
  'nombre',
  'email',
  'fecha',
  'telNovio',
  'telNovia',
  'lugar',
  'novia',
  'novio',
  'ceremonia',
  'detalles',
  'tipoPack',
  'fechaPreboda',
  'lugarPreboda',
  'detallesPreboda',
  'fechaPostboda',
  'lugarPostboda',
  'detallesPostboda',
  'servicioBoda',
  'servicioPreboda',
  'servicioPostboda',
  ...scheduleFields,
] as const;

type WeddingFormValues = Record<(typeof textFields)[number], string>;

function getTokenHash(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  return createHash('sha256').update(token).digest('hex');
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

async function findWedding(tokenHash: string) {
  if (!sql) return null;
  const rows = await sql`
    SELECT e.id, e.event_date AS fecha, w.name AS nombre, w.email, w.groom_phone AS "telNovio", e.status,
      w.bride_phone AS "telNovia", w.location AS lugar, w.bride_location AS novia,
      w.groom_location AS novio, w.ceremony_location AS ceremonia,
      w.groom_departure_time AS "horaSalidaNovio",
      w.bride_departure_time AS "horaSalidaNovia",
      w.ceremony_time AS "horaCeremonia",
      w.cocktail_time AS "horaCoctel",
      w.open_bar_time AS "horaBarraLibre",
      w.details AS detalles, w.package_type AS "tipoPack",
      w.wedding_service AS "servicioBoda",
      w.prewedding_service AS "servicioPreboda",
      w.postwedding_service AS "servicioPostboda",
      (SELECT pe.event_date FROM events pe WHERE pe.parent_event_id = e.id AND pe.type = 'prewedding') AS "fechaPreboda",
      w.prewedding_location AS "lugarPreboda", w.prewedding_details AS "detallesPreboda",
      (SELECT pe.event_date FROM events pe WHERE pe.parent_event_id = e.id AND pe.type = 'postwedding') AS "fechaPostboda",
      w.postwedding_location AS "lugarPostboda", w.postwedding_details AS "detallesPostboda"
    FROM events e
    JOIN wedding_requests w ON w.event_id = e.id
    WHERE w.customer_form_token_hash = ${tokenHash}
      AND e.type = 'wedding' AND e.status IN ('pending', 'confirmed')
    LIMIT 1;
  `;
  return rows[0] ?? null;
}

async function getOccupiedDates(weddingId: string) {
  if (!sql) throw new Error('La base de datos no está configurada.');

  const [calendarSetting] = await sql`
    SELECT boolean_value FROM app_settings
    WHERE setting_key = 'unify_calendars'
    LIMIT 1;
  `;
  const unifyCalendars = Boolean(calendarSetting?.boolean_value);
  const rows = await sql`
    SELECT DISTINCT LEFT(e.event_date, 10) AS date
    FROM events e
    LEFT JOIN events parent ON parent.id = e.parent_event_id
    WHERE (e.status IN ('confirmed', 'finished') OR parent.status IN ('confirmed', 'finished'))
      AND e.event_date IS NOT NULL
      AND COALESCE(e.parent_event_id::text, e.id::text) <> ${weddingId}
      AND (${unifyCalendars} OR e.type IN ('wedding', 'prewedding', 'postwedding'))
  ` as Array<{ date: string }>;

  return rows.map((row) => row.date);
}

async function getBlockedRanges() {
  if (!sql) throw new Error('La base de datos no está configurada.');

  return await sql`
    SELECT to_char(start_date, 'YYYY-MM-DD') AS "startDate",
      to_char(end_date, 'YYYY-MM-DD') AS "endDate"
    FROM calendar_blocks;
  ` as Array<{ startDate: string; endDate: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { token } = await params;
  const tokenHash = getTokenHash(token);
  if (!tokenHash) return NextResponse.json({ error: 'Enlace no válido o ya no disponible.' }, { status: 404 });
  if (!sql) return NextResponse.json({ error: 'El formulario no está disponible temporalmente.' }, { status: 503 });

  const wedding = await findWedding(tokenHash);
  if (!wedding) return NextResponse.json({ error: 'Enlace no válido o ya no disponible.' }, { status: 404 });
  const [occupiedDates, blockedRanges] = await Promise.all([
    getOccupiedDates(String(wedding.id)),
    getBlockedRanges(),
  ]);
  return NextResponse.json(
    { wedding, occupiedDates, blockedRanges },
    { headers: { 'Cache-Control': 'no-store, private' } },
  );
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { token } = await params;
  const tokenHash = getTokenHash(token);
  if (!tokenHash) return NextResponse.json({ error: 'Enlace no válido o ya no disponible.' }, { status: 404 });
  if (!sql) return NextResponse.json({ error: 'El formulario no está disponible temporalmente.' }, { status: 503 });

  const existingWedding = await findWedding(tokenHash);
  if (!existingWedding) return NextResponse.json({ error: 'Enlace no válido o ya no disponible.' }, { status: 404 });
  if (existingWedding.status !== 'pending') {
    return NextResponse.json({ error: 'La solicitud ya no está pendiente y no se puede editar.' }, { status: 409 });
  }

  const payload = await request.json().catch(() => null);
  const rawValues = payload?.values;
  if (!rawValues || typeof rawValues !== 'object' || Array.isArray(rawValues) ||
      textFields.some((field) => {
        const value = rawValues[field];
        return (typeof value !== 'string' && value !== null) ||
          (typeof value === 'string' && value.length > 10000);
      })) {
    return NextResponse.json({ error: 'Revisa los datos del formulario e inténtalo de nuevo.' }, { status: 400 });
  }

  const text = (field: (typeof textFields)[number]) =>
    typeof rawValues[field] === 'string' ? rawValues[field].trim() : '';
  const values: WeddingFormValues = {
    nombre: text('nombre'),
    email: text('email'),
    fecha: text('fecha'),
    telNovio: text('telNovio'),
    telNovia: text('telNovia'),
    lugar: text('lugar'),
    novia: text('novia'),
    novio: text('novio'),
    ceremonia: text('ceremonia'),
    horaSalidaNovio: text('horaSalidaNovio'),
    horaSalidaNovia: text('horaSalidaNovia'),
    horaCeremonia: text('horaCeremonia'),
    horaCoctel: text('horaCoctel'),
    horaBarraLibre: text('horaBarraLibre'),
    detalles: text('detalles'),
    tipoPack: text('tipoPack'),
    fechaPreboda: text('fechaPreboda'),
    lugarPreboda: text('lugarPreboda'),
    detallesPreboda: text('detallesPreboda'),
    fechaPostboda: text('fechaPostboda'),
    lugarPostboda: text('lugarPostboda'),
    detallesPostboda: text('detallesPostboda'),
    servicioBoda: text('servicioBoda'),
    servicioPreboda: text('servicioPreboda'),
    servicioPostboda: text('servicioPostboda'),
  };
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email);
  if (values.nombre.length > 250 || values.email.length > 254) {
    return NextResponse.json({ error: 'El nombre o el correo superan la longitud permitida.' }, { status: 400 });
  }
  if (!values.nombre || !validEmail || !isValidDate(values.fecha) || !values.telNovio || !values.telNovia) {
    return NextResponse.json({ error: 'Nombre, email, fecha, teléfonos y lugar de celebración son obligatorios.' }, { status: 400 });
  }
  if (values.fecha !== existingWedding.fecha) {
    return NextResponse.json({ error: 'La fecha de la boda no se puede cambiar desde este formulario.' }, { status: 400 });
  }
  if (!['indeciso', 'boda', 'duo-pre', 'duo-post', 'trio'].includes(values.tipoPack)) {
    return NextResponse.json({ error: 'Selecciona un tipo de pack válido.' }, { status: 400 });
  }
  if (scheduleFields.some((field) => values[field] !== '' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(values[field]))) {
    return NextResponse.json({ error: 'Comprueba que los horarios sean válidos.' }, { status: 400 });
  }

  const includesPreWedding = ['duo-pre', 'trio'].includes(values.tipoPack);
  const includesPostWedding = ['duo-post', 'trio'].includes(values.tipoPack);
  const fechaPreboda = includesPreWedding ? values.fechaPreboda : '';
  const fechaPostboda = includesPostWedding ? values.fechaPostboda : '';
  const secondaryDates = [fechaPreboda, fechaPostboda];
  if (secondaryDates.some((date) => date !== '' && !isValidDate(date))) {
    return NextResponse.json({ error: 'Las fechas de preboda y postboda deben ser válidas.' }, { status: 400 });
  }
  if (includesPreWedding &&
      (!values.fechaPreboda || !values.lugarPreboda)) {
    return NextResponse.json({ error: 'Completa la fecha y el lugar de la preboda para el pack seleccionado.' }, { status: 400 });
  }
  if (includesPostWedding &&
      (!values.fechaPostboda || !values.lugarPostboda)) {
    return NextResponse.json({ error: 'Completa la fecha y el lugar de la postboda para el pack seleccionado.' }, { status: 400 });
  }

  const secondaryDatesToCheck = secondaryDates.filter((date): date is string => date !== '');
  if (secondaryDatesToCheck.length > 0) {
    const [occupiedDates, blockedRanges] = await Promise.all([
      getOccupiedDates(String(existingWedding.id)),
      getBlockedRanges(),
    ]);
    if (secondaryDatesToCheck.some((date) => occupiedDates.includes(date))) {
      return NextResponse.json({ error: 'Una de las fechas seleccionadas ya está ocupada. Elige otra fecha.' }, { status: 409 });
    }
    if (secondaryDatesToCheck.some((date) =>
      blockedRanges.some((range) => date >= range.startDate && date <= range.endDate),
    )) {
      return NextResponse.json({ error: 'Una de las fechas seleccionadas está bloqueada. Elige otra fecha.' }, { status: 409 });
    }
  }

  const updatedRows = await sql`
    WITH updated_event AS (
      UPDATE events SET event_date = ${values.fecha}, updated_at = NOW()
      WHERE id = ${existingWedding.id} AND type = 'wedding' AND status = 'pending'
      RETURNING id
    )
    UPDATE wedding_requests AS w SET
      name = ${values.nombre}, email = ${values.email},
      groom_phone = ${values.telNovio}, bride_phone = ${values.telNovia},
      groom_location = ${setNullValue(values.novio)},
      groom_departure_time = ${setNullValue(values.horaSalidaNovio)},
      bride_location = ${setNullValue(values.novia)},
      bride_departure_time = ${setNullValue(values.horaSalidaNovia)},
      ceremony_location = ${setNullValue(values.ceremonia)},
      ceremony_time = ${setNullValue(values.horaCeremonia)},
      location = ${setNullValue(values.lugar)},
      cocktail_time = ${setNullValue(values.horaCoctel)},
      open_bar_time = ${setNullValue(values.horaBarraLibre)},
      details = ${values.detalles},
      package_type = ${values.tipoPack},
      wedding_service = ${values.servicioBoda},
      prewedding_service = ${includesPreWedding ? values.servicioPreboda : null},
      prewedding_location = ${includesPreWedding ? setNullValue(values.lugarPreboda) : null},
      prewedding_details = ${includesPreWedding ? setNullValue(values.detallesPreboda) : null},
      postwedding_service = ${includesPostWedding ? values.servicioPostboda : null},
      postwedding_location = ${includesPostWedding ? setNullValue(values.lugarPostboda) : null},
      postwedding_details = ${includesPostWedding ? setNullValue(values.detallesPostboda) : null}
    FROM updated_event AS e
    WHERE w.event_id = e.id
    RETURNING w.event_id;
  `;
  if (updatedRows.length === 0) {
    return NextResponse.json({ error: 'La solicitud ya no está pendiente o no está disponible para editarse.' }, { status: 409 });
  }

  const secondaryEvents = [
    { type: 'prewedding', date: fechaPreboda },
    { type: 'postwedding', date: fechaPostboda },
  ] as const;
  for (const secondaryEvent of secondaryEvents) {
    if (!secondaryEvent.date) {
      await sql`DELETE FROM events
        WHERE parent_event_id = ${existingWedding.id} AND type = ${secondaryEvent.type};`;
      continue;
    }
    await sql`
      INSERT INTO events (type, event_date, status, parent_event_id, decided_at)
      SELECT ${secondaryEvent.type}, ${secondaryEvent.date}, parent.status, parent.id,
        CASE WHEN parent.status = 'pending' THEN NULL ELSE COALESCE(parent.decided_at, NOW()) END
      FROM events parent
      WHERE parent.id = ${existingWedding.id} AND parent.type = 'wedding'
      ON CONFLICT (parent_event_id, type) WHERE parent_event_id IS NOT NULL
      DO UPDATE SET event_date = EXCLUDED.event_date, updated_at = NOW();
    `;
  }

  return NextResponse.json({ success: true });
}
