import { NextResponse } from 'next/server';
import { hasKV, hasResend } from '../../../lib/env';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({ emailEnabled: hasResend, serverStoreEnabled: hasKV });
}
