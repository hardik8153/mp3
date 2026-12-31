import { checkTools } from '@/lib/server/health.js';

export const dynamic = 'force-dynamic';

export async function GET() {
  const tools = await checkTools();
  return Response.json({ tools }, { status: Object.values(tools).every(Boolean) ? 200 : 503 });
}
