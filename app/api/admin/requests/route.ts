import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(request: Request) {
  try {
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const match_id = searchParams.get('match_id');
    const team = searchParams.get('team');

    let query = `
      SELECT r.*, m.opponent, m.date, m.time, m.team, m.is_home, m.venue
      FROM requests r
      JOIN matches m ON r.match_id = m.id
      WHERE 1=1
    `;
    const params: (string | number)[] = [];

    if (status) { query += ' AND r.status = ?'; params.push(status); }
    if (match_id) { query += ' AND r.match_id = ?'; params.push(Number(match_id)); }
    if (team) { query += ' AND m.team = ?'; params.push(team); }

    query += ' ORDER BY r.created_at DESC';

    const requests = db.prepare(query).all(...params);
    return NextResponse.json({ requests });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Errore nel recupero delle richieste' }, { status: 500 });
  }
}
