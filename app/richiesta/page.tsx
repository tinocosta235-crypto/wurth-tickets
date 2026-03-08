'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';

interface Match {
  id: number;
  team: 'torino' | 'genoa';
  opponent: string;
  date: string;
  time: string;
  venue: string;
  is_home: number;
  competition: string;
  is_played: number;
  total_tickets: number;
  tickets_used: number;
}

const TEAM_CONFIG = {
  torino: { label: 'Torino FC', color: '#8B1A1A', colorLight: '#e74c3c', accent: '#c0392b' },
  genoa:  { label: 'Genoa CFC', color: '#003087', colorLight: '#4a90d9', accent: '#CC0000' },
};

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('it-IT', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
}

function InputField({
  label, name, value, onChange, type = 'text', placeholder, required = true, hint
}: {
  label: string; name: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; required?: boolean; hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-white/60 uppercase tracking-wider">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="input-dark w-full px-4 py-3 rounded-xl text-sm"
      />
      {hint && <p className="text-xs text-white/30">{hint}</p>}
    </div>
  );
}

function RequestFormContent() {
  const searchParams = useSearchParams();
  const preselectedMatch = searchParams.get('match');

  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    match_id: preselectedMatch || '',
    seller_name: '',
    seller_surname: '',
    seller_email: '',
    seller_code: '',
    client_code: '',
    recipient_name: '',
    recipient_surname: '',
    recipient_city: '',
    recipient_province: '',
    recipient_birth_municipality: '',
  });

  useEffect(() => {
    fetch('/api/matches')
      .then(r => r.json())
      .then(d => {
        const upcoming = (d.matches || []).filter((m: Match) => !m.is_played && m.tickets_used < m.total_tickets);
        setMatches(upcoming);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const set = (field: string) => (value: string) => setForm(prev => ({ ...prev, [field]: value }));

  const selectedMatch = matches.find(m => String(m.id) === String(form.match_id));
  const selectedCfg = selectedMatch ? TEAM_CONFIG[selectedMatch.team] : null;
  const availableTickets = selectedMatch ? selectedMatch.total_tickets - selectedMatch.tickets_used : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, match_id: Number(form.match_id) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Errore nella richiesta');
      } else {
        setSuccess(true);
      }
    } catch {
      setError('Errore di connessione. Riprova.');
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen grid-bg flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center px-4 pt-16">
          <div className="glass rounded-3xl p-10 text-center max-w-md w-full" style={{ borderColor: 'rgba(52,211,153,0.3)', boxShadow: '0 0 40px rgba(52,211,153,0.1)' }}>
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6" style={{ background: 'rgba(52,211,153,0.15)', border: '2px solid rgba(52,211,153,0.4)' }}>
              <span className="text-4xl">✓</span>
            </div>
            <h2 className="text-2xl font-black text-white mb-3">Richiesta Inviata!</h2>
            <p className="text-white/60 mb-2">La tua richiesta è stata registrata con successo.</p>
            <p className="text-white/40 text-sm mb-8">Riceverai conferma dopo l&apos;approvazione da parte dell&apos;amministratore.</p>
            <div className="flex gap-3">
              <button
                onClick={() => { setSuccess(false); setForm(prev => ({ ...prev, client_code: '', recipient_name: '', recipient_surname: '', recipient_city: '', recipient_province: '', recipient_birth_municipality: '' })); }}
                className="flex-1 py-3 rounded-xl text-sm font-semibold glass border border-white/10 text-white hover:bg-white/10 transition-all"
              >
                Nuova Richiesta
              </button>
              <Link href="/" className="flex-1 py-3 rounded-xl text-sm font-semibold text-white text-center transition-all hover:opacity-90" style={{ background: '#8B1A1A' }}>
                Torna al Calendario
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid-bg">
      <Navbar />
      <div className="pt-24 pb-12 px-4 max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Link href="/" className="text-sm text-white/40 hover:text-white/70 transition-colors mb-4 inline-block">
            ← Torna al calendario
          </Link>
          <h1 className="text-3xl font-black text-white mb-2">Richiesta Biglietti</h1>
          <p className="text-white/50">Compila il modulo per richiedere biglietti per i tuoi clienti.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1 - Partita */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black text-white" style={{ background: '#8B1A1A' }}>1</div>
              <div>
                <h2 className="font-bold text-white">Seleziona Partita</h2>
                <p className="text-xs text-white/40">Scegli la partita per cui richiedere il biglietto</p>
              </div>
            </div>

            {loading ? (
              <div className="glass rounded-xl h-24 animate-pulse" />
            ) : matches.length === 0 ? (
              <div className="text-center py-6 text-white/40">Nessuna partita disponibile con biglietti liberi</div>
            ) : (
              <div className="space-y-2">
                {matches.map(m => {
                  const cfg = TEAM_CONFIG[m.team];
                  const available = m.total_tickets - m.tickets_used;
                  const homeTeam = m.is_home ? cfg.label : m.opponent;
                  const awayTeam = m.is_home ? m.opponent : cfg.label;
                  const isSelected = String(m.id) === String(form.match_id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => set('match_id')(String(m.id))}
                      className="w-full text-left rounded-xl p-4 transition-all border"
                      style={{
                        background: isSelected ? cfg.color + '25' : 'rgba(255,255,255,0.03)',
                        borderColor: isSelected ? cfg.color + '70' : 'rgba(255,255,255,0.08)',
                        boxShadow: isSelected ? `0 0 16px ${cfg.color}20` : 'none',
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="w-2 h-2 rounded-full" style={{ background: cfg.colorLight }} />
                            <span className="text-xs text-white/50 font-medium">{cfg.label} — {m.competition}</span>
                          </div>
                          <p className="font-bold text-white text-sm">{homeTeam} <span className="text-white/40">vs</span> {awayTeam}</p>
                          <p className="text-xs text-white/50 mt-0.5">{formatDate(m.date)} · {m.time} · {m.venue}</p>
                        </div>
                        <div className="text-right shrink-0 ml-4">
                          <p className="text-xs font-semibold" style={{ color: available <= 1 ? '#f87171' : '#34d399' }}>
                            {available} liberi
                          </p>
                          <p className="text-xs text-white/30">su {m.total_tickets}</p>
                          {isSelected && (
                            <span className="mt-1 inline-block text-xs px-2 py-0.5 rounded-full text-white font-medium" style={{ background: cfg.color }}>
                              ✓ Selezionata
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {selectedMatch && selectedCfg && (
              <div className="mt-4 p-3 rounded-xl text-xs" style={{ background: selectedCfg.color + '15', borderColor: selectedCfg.color + '40', border: '1px solid' }}>
                <p className="text-white/70">
                  <strong style={{ color: selectedCfg.colorLight }}>Attenzione:</strong> Puoi richiedere massimo 2 biglietti per questa partita.
                  Rimangono <strong style={{ color: selectedCfg.colorLight }}>{availableTickets}</strong> biglietti disponibili (totale: {selectedMatch.total_tickets}).
                </p>
              </div>
            )}
          </div>

          {/* Step 2 - Dati Venditore */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black text-white" style={{ background: '#8B1A1A' }}>2</div>
              <div>
                <h2 className="font-bold text-white">I Tuoi Dati (Venditore)</h2>
                <p className="text-xs text-white/40">Informazioni sul venditore che effettua la richiesta</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField label="Nome" name="seller_name" value={form.seller_name} onChange={set('seller_name')} placeholder="Mario" />
              <InputField label="Cognome" name="seller_surname" value={form.seller_surname} onChange={set('seller_surname')} placeholder="Rossi" />
              <InputField label="Email" name="seller_email" value={form.seller_email} onChange={set('seller_email')} type="email" placeholder="mario.rossi@wurth.it" />
              <InputField label="Codice Venditore" name="seller_code" value={form.seller_code} onChange={set('seller_code')} placeholder="ES: VND-0042" hint="Il tuo codice identificativo Wurth" />
            </div>
          </div>

          {/* Step 3 - Dati Cliente */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black text-white" style={{ background: '#8B1A1A' }}>3</div>
              <div>
                <h2 className="font-bold text-white">Codice Cliente Wurth</h2>
                <p className="text-xs text-white/40">Il codice del cliente che riceverà il biglietto nel gestionale Wurth</p>
              </div>
            </div>
            <InputField
              label="Codice Cliente"
              name="client_code"
              value={form.client_code}
              onChange={set('client_code')}
              placeholder="Es: 510-12345 oppure 511-98765"
              hint="Lo stesso codice cliente non può essere utilizzato per più partite"
            />
            <div className="mt-3 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20">
              <p className="text-xs text-yellow-400/80">
                ⚠️ <strong>Regola:</strong> Ogni codice cliente può essere associato ad una sola partita. Se il codice è già stato utilizzato per un'altra partita, la richiesta verrà bloccata.
              </p>
            </div>
          </div>

          {/* Step 4 - Dati Destinatario */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black text-white" style={{ background: '#8B1A1A' }}>4</div>
              <div>
                <h2 className="font-bold text-white">Dati Destinatario Biglietto</h2>
                <p className="text-xs text-white/40">La persona che riceverà fisicamente il biglietto (necessari per registrazione)</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField label="Nome" name="recipient_name" value={form.recipient_name} onChange={set('recipient_name')} placeholder="Giuseppe" />
              <InputField label="Cognome" name="recipient_surname" value={form.recipient_surname} onChange={set('recipient_surname')} placeholder="Bianchi" />
              <InputField label="Città di Residenza" name="recipient_city" value={form.recipient_city} onChange={set('recipient_city')} placeholder="Milano" />
              <InputField label="Provincia" name="recipient_province" value={form.recipient_province} onChange={set('recipient_province')} placeholder="MI" hint="Sigla provincia (es: TO, MI, GE)" />
              <div className="sm:col-span-2">
                <InputField label="Comune di Nascita" name="recipient_birth_municipality" value={form.recipient_birth_municipality} onChange={set('recipient_birth_municipality')} placeholder="Roma" hint="Comune di nascita del destinatario" />
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="glass rounded-xl p-4 border border-red-500/30 bg-red-500/10">
              <p className="text-sm text-red-400">⚠️ {error}</p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting || !form.match_id || loading}
            className="w-full py-4 rounded-xl font-bold text-white text-base transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #8B1A1A, #c0392b)' }}
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Invio in corso...
              </span>
            ) : (
              'Invia Richiesta Biglietto →'
            )}
          </button>

          <p className="text-center text-xs text-white/30">
            Dopo l&apos;invio la richiesta sarà valutata dall&apos;amministratore Wurth. Riceverai notifica via email.
          </p>
        </form>
      </div>
    </div>
  );
}

export default function RichiestaPage() {
  return (
    <Suspense fallback={<div className="min-h-screen grid-bg flex items-center justify-center"><div className="glass rounded-xl p-8 text-white/40">Caricamento...</div></div>}>
      <RequestFormContent />
    </Suspense>
  );
}
