import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { MADRID_TIME_ZONE } from '@/lib/date-time';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: 'CRON_SECRET no está configurado.' }, { status: 503 });
  }
  if (request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }
  if (!sql) {
    return NextResponse.json({ error: 'La base de datos no está configurada.' }, { status: 503 });
  }

  const expiredEvents = await sql`
    WITH expired_events AS (
      UPDATE events
      SET status = 'rejected', updated_at = NOW(), decided_at = NOW()
      WHERE type IN ('wedding', 'production')
        AND status = 'pending'
        AND event_date IS NOT NULL
        AND event_date::DATE < (CURRENT_TIMESTAMP AT TIME ZONE ${MADRID_TIME_ZONE})::DATE
      RETURNING id, type, event_date
    ), rejected_related_events AS (
      UPDATE events child
      SET status = 'rejected', updated_at = NOW(), decided_at = NOW()
      FROM expired_events parent
      WHERE parent.type = 'wedding'
        AND child.parent_event_id = parent.id
      RETURNING child.id
    )
    SELECT id FROM expired_events;
  `;

  return NextResponse.json({ success: true, rejectedCount: expiredEvents.length });
}
