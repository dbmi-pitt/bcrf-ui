import { uuidSchema } from '@/lib/validation';
import 'server-only';
import { z } from 'zod';

const identitiesSchema = z.object({
  identities: z.array(
    z.object({
      id: uuidSchema,
      username: z.string().min(1).max(255),
      status: z.enum(['used', 'unused', 'closed']),
      name: z.string().trim().min(1).max(255).nullable().optional(),
      organization: z.string().trim().max(255).nullable().optional(),
    }),
  ),
});

export async function getGlobusIdentity(username) {
  const clientId = process.env.GLOBUS_CLIENT_ID;
  const clientSecret = process.env.GLOBUS_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error('Globus client credentials are not configured');
  }

  const url = new URL('https://auth.globus.org/v2/api/identities');
  url.searchParams.set('usernames', username);
  url.searchParams.set('provision', 'false');

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    throw new Error(
      `Globus identity lookup failed with status ${response.status}`,
    );
  }

  const parsed = identitiesSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error('Globus identity lookup returned an invalid response');
  }
  if (parsed.data.identities.length === 0) {
    return { success: false, error: 'Globus username not found.' };
  }
  if (parsed.data.identities.length !== 1) {
    throw new Error('Globus identity lookup returned multiple identities');
  }

  const identity = parsed.data.identities[0];
  if (identity.username.toLowerCase() !== username.toLowerCase()) {
    throw new Error('Globus identity lookup returned a different username');
  }
  if (identity.status === 'closed') {
    return { success: false, error: 'This Globus identity is closed.' };
  }
  if (!identity.name) {
    return {
      success: false,
      error: 'The Globus identity has no visible name.',
    };
  }

  return {
    success: true,
    user: {
      uuid: identity.id,
      email: identity.username,
      name: identity.name,
      organization: identity.organization || '',
    },
  };
}
