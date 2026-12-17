import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type VideoResource = {
  secure_url: string;
};

type SearchResponse = {
  resources?: VideoResource[];
};

const PROMO_TAGS = {
  cinema: 'Promo_eventos',
  wedding: 'Promo_bodas',
} as const;

export async function GET(request: NextRequest) {
  const kind = request.nextUrl.searchParams.get('kind');
  if (kind !== 'cinema' && kind !== 'wedding') {
    return NextResponse.json({ error: 'Tipo de vídeo no válido.' }, { status: 400 });
  }

  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;

  if (!cloud || !key || !secret) {
    return NextResponse.json(
      { error: 'Falta configurar Cloudinary en el servidor.' },
      { status: 503 }
    );
  }

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloud}/resources/search`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          expression: `resource_type:video AND type:upload AND asset_folder="Videos_promo" AND tags=${PROMO_TAGS[kind]}`,
          max_results: 1,
          sort_by: [{ created_at: 'desc' }],
        }),
        cache: 'no-store',
      }
    );

    if (!response.ok) {
      console.error('Cloudinary promo video search error:', response.status, await response.text());
      return NextResponse.json(
        { error: 'No se pudo consultar el vídeo promocional en Cloudinary.' },
        { status: 502 }
      );
    }

    const data = (await response.json()) as SearchResponse;
    return NextResponse.json(
      { video: data.resources?.[0]?.secure_url ?? null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Could not load Cloudinary promo video:', error);
    return NextResponse.json(
      { error: 'No se pudo cargar el vídeo promocional.' },
      { status: 500 }
    );
  }
}
