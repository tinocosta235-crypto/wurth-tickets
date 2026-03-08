import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const db = getDb();
    const body = await request.json();
    const { team, opponent, date, time, venue, is_home, competition, total_tickets } = body;

    if (!team || !opponent || !date || !time || !venue) {
      return NextResponse.json({ error: 'Campi obbligatori mancanti' }, { status: 400 });
    }

    const result = db.prepare(`
      INSERT INTO matches (team, opponent, date, time, venue, is_home, competition, total_tickets)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(team, opponent, date, time, venue, is_home ? 1 : 0, competition || 'Serie A', total_tickets || 4);

    return NextResponse.json({ success: true, id: result.lastInsertRowid }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Errore creazione partita' }, { status: 500 });
  }
}
