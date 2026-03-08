import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const { password } = await request.json();
    const db = getDb();

    const setting = db.prepare('SELECT value FROM admin_settings WHERE key = ?').get('admin_password') as { value: string } | undefined;
    if (!setting) {
      return NextResponse.json({ error: 'Configurazione admin mancante' }, { status: 500 });
    }

    const valid = bcrypt.compareSync(password, setting.value);
    if (!valid) {
      return NextResponse.json({ error: 'Password errata' }, { status: 401 });
    }

    return NextResponse.json({ success: true, token: 'wurth-admin-' + Buffer.from(password + Date.now()).toString('base64') });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Errore server' }, { status: 500 });
  }
}
