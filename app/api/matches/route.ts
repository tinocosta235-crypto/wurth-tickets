import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const team = searchParams.get('team');

    let query = `
      SELECT
        m.*,
        (SELECT COUNT(*) FROM requests r WHERE r.match_id = m.id AND r.status != 'rejected') as tickets_used,
        (SELECT COUNT(*) FROM requests r WHERE r.match_id = m.id AND r.status = 'approved') as tickets_approved
      FROM matches m
    `;

    const params: string[] = [];
    if (team) {
      query += ' WHERE m.team = ?';
      params.push(team);
    }
    query += ' ORDER BY m.date ASC, m.time ASC';

    const matches = db.prepare(query).all(...params);
    return NextResponse.json({ matches });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Errore nel recupero delle partite' }, { status: 500 });
  }
}
