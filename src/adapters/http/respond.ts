import { NextResponse } from 'next/server';
import type { z } from 'zod';
import type { DomainErrorCode, DomainResult } from '../../domain/types';

export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 }),
    };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: parsed.error.issues
            .map(i => `${i.path.join('.') || 'body'}: ${i.message}`)
            .join('; '),
        },
        { status: 400 },
      ),
    };
  }
  return { ok: true, data: parsed.data };
}

function statusForErrorCode(code: DomainErrorCode): number {
  switch (code) {
    case 'INVALID_CREDENTIALS':
      return 401;
    case 'FORBIDDEN':
      return 403;
    case 'EMAIL_TAKEN':
      return 409;
    default:
      return 422;
  }
}

export function fromDomainResult<T>(result: DomainResult<T>, statusOnOk = 200): NextResponse {
  if (!result.ok) {
    return NextResponse.json(
      { code: result.error.code, error: result.error.message },
      { status: statusForErrorCode(result.error.code) },
    );
  }
  return NextResponse.json(result.value, { status: statusOnOk });
}
