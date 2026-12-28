import { NextResponse } from 'next/server';
import { currentOwnerId } from '@/lib/owner';
import { getOwnedDashboardStats } from '@/server/services/dashboard-read-service';
import { logger } from '@/lib/logger';

export async function GET() {
  try {
    const ownerId = await currentOwnerId();
    if (!ownerId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const data = await getOwnedDashboardStats(ownerId);
    if (!data) return NextResponse.json({ error: 'No business found' }, { status: 404 });
    return NextResponse.json({ success: true, data });
  } catch {
    logger.error('Failed to load dashboard stats');
    return NextResponse.json({ error: 'Failed to load stats' }, { status: 500 });
  }
}
