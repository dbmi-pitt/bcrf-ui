import GlobusDataSetEmail from '@/components/email/GlobusDataSetEmail';
import { getCurrentUser } from '@/lib/auth/services';
import { hasCurrentUserGlobalReadPermission } from '@/lib/permission/actions';
import { getSummaryDataSource } from '@/lib/sources/services';
import { getUserByEmail } from '@/lib/users/services';
import { sourceIdSchema } from '@/lib/validation';
import { Resend } from 'resend';
import { z } from 'zod';

const ACCESS_REQUEST_SENDER = 'help@bcrfglobaldatahub.org';
const ACCESS_REQUEST_RECIPIENT = 'BCRFGDH@pitt.edu';
const ACCESS_REQUEST_SUBJECT = 'Request Globus Data Sets Access';

const emailRequestSchema = z
  .object({
    sourceId: sourceIdSchema,
  })
  .strict();

let resend;

function getResend() {
  if (resend) {
    return resend;
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY environment variable is not set');
  }

  resend = new Resend(apiKey);
  return resend;
}

export async function POST(req) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json(
        { error: 'Authentication required' },
        { status: 401 },
      );
    }

    if (!(await hasCurrentUserGlobalReadPermission())) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    let body;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsedBody = emailRequestSchema.safeParse(body);
    if (!parsedBody.success) {
      return Response.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const [source, userProfile] = await Promise.all([
      getSummaryDataSource(parsedBody.data.sourceId),
      getUserByEmail(user.username),
    ]);

    if (!source) {
      return Response.json({ error: 'Data source not found' }, { status: 404 });
    }

    if (!userProfile) {
      return Response.json(
        { error: 'User profile not found' },
        { status: 403 },
      );
    }

    const { data, error } = await getResend().emails.send({
      from: ACCESS_REQUEST_SENDER,
      to: ACCESS_REQUEST_RECIPIENT,
      subject: ACCESS_REQUEST_SUBJECT,
      react: <GlobusDataSetEmail sourceName={source.name} user={userProfile} />,
    });

    if (error) {
      return Response.json({ error }, { status: 500 });
    }

    return Response.json(data);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
