import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = getDb();
    const { status, admin_notes } = await request.json();

    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return NextResponse.json({ error: 'Stato non valido' }, { status: 400 });
    }

    // If approving, check we don't exceed total_tickets
    if (status === 'approved') {
      const req = db.prepare('SELECT * FROM requests WHERE id = ?').get(id) as { match_id: number } | undefined;
      if (!req) return NextResponse.json({ error: 'Richiesta non trovata' }, { status: 404 });

      const match = db.prepare('SELECT total_tickets FROM matches WHERE id = ?').get(req.match_id) as { total_tickets: number };
      const approvedCount = (db.prepare(
        "SELECT COUNT(*) as c FROM requests WHERE match_id = ? AND status = 'approved' AND id != ?"
      ).get(req.match_id, id) as { c: number }).c;

      if (approvedCount >= match.total_tickets) {
        return NextResponse.json({ error: `Limite biglietti approvati raggiunto (${match.total_tickets}/${match.total_tickets})` }, { status: 400 });
      }
    }

    const result = db.prepare(
      "UPDATE requests SET status = ?, admin_notes = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(status, admin_notes || null, id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Richiesta non trovata' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Errore aggiornamento' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const db = getDb();
    const result = db.prepare('DELETE FROM requests WHERE id = ?').run(id);
    if (result.changes === 0) return NextResponse.json({ error: 'Richiesta non trovata' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Errore eliminazione' }, { status: 500 });
  }
}
