import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const db = getDb();
    const body = await request.json();

    const {
      match_id,
      seller_name,
      seller_surname,
      seller_email,
      seller_code,
      client_code,
      recipient_name,
      recipient_surname,
      recipient_city,
      recipient_province,
      recipient_birth_municipality,
    } = body;

    // Validate required fields
    const required = { match_id, seller_name, seller_surname, seller_email, seller_code, client_code, recipient_name, recipient_surname, recipient_city, recipient_province, recipient_birth_municipality };
    for (const [key, value] of Object.entries(required)) {
      if (!value && value !== 0) {
        return NextResponse.json({ error: `Campo obbligatorio mancante: ${key}` }, { status: 400 });
      }
    }

    // Check match exists and is not played
    const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(match_id) as { is_played: number; total_tickets: number } | undefined;
    if (!match) {
      return NextResponse.json({ error: 'Partita non trovata' }, { status: 404 });
    }
    if (match.is_played) {
      return NextResponse.json({ error: 'Non puoi richiedere biglietti per una partita già giocata' }, { status: 400 });
    }

    // Check total tickets available (max 4 per match, approved + pending)
    const usedTickets = (db.prepare(
      "SELECT COUNT(*) as c FROM requests WHERE match_id = ? AND status != 'rejected'"
    ).get(match_id) as { c: number }).c;

    if (usedTickets >= match.total_tickets) {
      return NextResponse.json({ error: 'Biglietti esauriti per questa partita (4/4 già richiesti)' }, { status: 400 });
    }

    // Check seller already has 2 requests for this match (pending or approved)
    const sellerTickets = (db.prepare(
      "SELECT COUNT(*) as c FROM requests WHERE match_id = ? AND seller_email = ? AND status != 'rejected'"
    ).get(match_id, seller_email) as { c: number }).c;

    if (sellerTickets >= 2) {
      return NextResponse.json({ error: 'Hai già raggiunto il limite di 2 richieste per questa partita' }, { status: 400 });
    }

    // Check duplicate client_code across ALL matches (any status that is not rejected)
    const existingClientCode = db.prepare(
      "SELECT r.id, m.opponent, m.date, m.team FROM requests r JOIN matches m ON r.match_id = m.id WHERE r.client_code = ? AND r.status != 'rejected'"
    ).get(client_code) as { id: number; opponent: string; date: string; team: string } | undefined;

    if (existingClientCode) {
      const teamLabel = existingClientCode.team === 'torino' ? 'Torino' : 'Genoa';
      return NextResponse.json({
        error: `Il codice cliente ${client_code} è già stato utilizzato per la partita ${teamLabel} vs ${existingClientCode.opponent} del ${formatDate(existingClientCode.date)}`
      }, { status: 400 });
    }

    // Insert request
    const result = db.prepare(`
      INSERT INTO requests (
        match_id, seller_name, seller_surname, seller_email, seller_code,
        client_code, recipient_name, recipient_surname, recipient_city,
        recipient_province, recipient_birth_municipality
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      match_id, seller_name, seller_surname, seller_email, seller_code,
      client_code, recipient_name, recipient_surname, recipient_city,
      recipient_province, recipient_birth_municipality
    );

    return NextResponse.json({ success: true, id: result.lastInsertRowid }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Errore nel salvataggio della richiesta' }, { status: 500 });
  }
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
