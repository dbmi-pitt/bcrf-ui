import API from '@/lib/api';
import URLS from '@/lib/urls';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const contentParamsSchema = z.object({
  name: z.enum(['locale', 'banner', 'summary']),
  p: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,64}(\.json)?$/)
    .nullable(),
});

export async function GET(request, { params }) {
  const { name } = await params;
  const parsed = contentParamsSchema.safeParse({
    name,
    p: request.nextUrl.searchParams.get('p'),
  });
  if (!parsed.success || (parsed.data.name === 'locale' && !parsed.data.p)) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const { name: contentName, p } = parsed.data;
  const url =
    contentName === 'locale'
      ? URLS.content.locale.base + p
      : URLS.content[contentName];
  const results = await API.fetch({ url, method: 'GET' });
  return NextResponse.json(results, { status: results ? 200 : 404 });
}
