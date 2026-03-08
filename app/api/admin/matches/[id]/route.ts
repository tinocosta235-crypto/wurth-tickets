import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = getDb();
    const body = await request.json();
    const { score_home, score_away, is_played, total_tickets, opponent, date, time, venue, is_home, competition } = body;

    db.prepare(`
      UPDATE matches SET
        score_home = COALESCE(?, score_home),
        score_away = COALESCE(?, score_away),
        is_played = COALESCE(?, is_played),
        total_tickets = COALESCE(?, total_tickets),
        opponent = COALESCE(?, opponent),
        date = COALESCE(?, date),
        time = COALESCE(?, time),
        venue = COALESCE(?, venue),
        is_home = COALESCE(?, is_home),
        competition = COALESCE(?, competition)
      WHERE id = ?
    `).run(
      score_home ?? null, score_away ?? null, is_played ?? null, total_tickets ?? null,
      opponent ?? null, date ?? null, time ?? null, venue ?? null, is_home ?? null, competition ?? null,
      id
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Errore aggiornamento partita' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = getDb();
    const result = db.prepare('DELETE FROM matches WHERE id = ?').run(id);
    if (result.changes === 0) return NextResponse.json({ error: 'Partita non trovata' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Errore eliminazione partita' }, { status: 500 });
  }
}
