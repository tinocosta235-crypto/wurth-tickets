'use client';

import { useState, useEffect, useCallback } from 'react';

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
  score_home: number | null;
  score_away: number | null;
  total_tickets: number;
  tickets_used: number;
  tickets_approved: number;
}

interface Request {
  id: number;
  match_id: number;
  team: 'torino' | 'genoa';
  opponent: string;
  date: string;
  time: string;
  is_home: number;
  venue: string;
  seller_name: string;
  seller_surname: string;
  seller_email: string;
  seller_code: string;
  client_code: string;
  recipient_name: string;
  recipient_surname: string;
  recipient_city: string;
  recipient_province: string;
  recipient_birth_municipality: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_notes: string | null;
  created_at: string;
}

const TEAM_CONFIG = {
  torino: { label: 'Torino FC', color: '#8B1A1A', colorLight: '#e74c3c', accent: '#c0392b' },
  genoa:  { label: 'Genoa CFC', color: '#003087', colorLight: '#4a90d9', accent: '#CC0000' },
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'In Attesa',
  approved: 'Approvata',
  rejected: 'Rifiutata',
};

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

function formatDateTime(str: string) {
  const d = new Date(str);
  return d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<'requests' | 'matches'>('requests');
  const [requests, setRequests] = useState<Request[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterTeam, setFilterTeam] = useState<string>('all');
  const [loadingData, setLoadingData] = useState(false);

  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [noteModal, setNoteModal] = useState<{ id: number; status: 'approved' | 'rejected' } | null>(null);
  const [noteText, setNoteText] = useState('');

  // Match score modal
  const [scoreModal, setScoreModal] = useState<Match | null>(null);
  const [scoreHome, setScoreHome] = useState('');
  const [scoreAway, setScoreAway] = useState('');

  // New match modal
  const [showNewMatch, setShowNewMatch] = useState(false);
  const [newMatch, setNewMatch] = useState({
    team: 'torino', opponent: '', date: '', time: '15:00', venue: '', is_home: '1', competition: 'Serie A', total_tickets: '4'
  });

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setAuthed(true);
    } else {
      const d = await res.json();
      setAuthError(d.error || 'Password errata');
    }
    setAuthLoading(false);
  }

  const loadRequests = useCallback(async () => {
    setLoadingData(true);
    const params = new URLSearchParams();
    if (filterStatus !== 'all') params.set('status', filterStatus);
    if (filterTeam !== 'all') params.set('team', filterTeam);
    const res = await fetch(`/api/admin/requests?${params}`);
    const d = await res.json();
    setRequests(d.requests || []);
    setLoadingData(false);
  }, [filterStatus, filterTeam]);

  const loadMatches = useCallback(async () => {
    setLoadingData(true);
    const res = await fetch('/api/matches');
    const d = await res.json();
    setMatches(d.matches || []);
    setLoadingData(false);
  }, []);

  useEffect(() => {
    if (authed) {
      loadRequests();
      loadMatches();
    }
  }, [authed, loadRequests, loadMatches]);

  useEffect(() => {
    if (authed && tab === 'requests') loadRequests();
  }, [filterStatus, filterTeam, authed, tab, loadRequests]);

  async function updateStatus(id: number, status: 'approved' | 'rejected' | 'pending', notes?: string) {
    setActionLoading(id);
    const res = await fetch(`/api/admin/requests/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, admin_notes: notes || null }),
    });
    const d = await res.json();
    if (!res.ok) {
      alert(d.error || 'Errore aggiornamento');
    } else {
      await loadRequests();
      await loadMatches();
    }
    setActionLoading(null);
    setNoteModal(null);
    setNoteText('');
  }

  async function deleteRequest(id: number) {
    if (!confirm('Eliminare questa richiesta?')) return;
    await fetch(`/api/admin/requests/${id}`, { method: 'DELETE' });
    await loadRequests();
  }

  async function updateScore() {
    if (!scoreModal) return;
    const res = await fetch(`/api/admin/matches/${scoreModal.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        score_home: parseInt(scoreHome),
        score_away: parseInt(scoreAway),
        is_played: 1,
      }),
    });
    if (res.ok) {
      await loadMatches();
      setScoreModal(null);
    }
  }

  async function createMatch() {
    const res = await fetch('/api/admin/matches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newMatch, is_home: newMatch.is_home === '1' ? 1 : 0, total_tickets: parseInt(newMatch.total_tickets) }),
    });
    if (res.ok) {
      await loadMatches();
      setShowNewMatch(false);
      setNewMatch({ team: 'torino', opponent: '', date: '', time: '15:00', venue: '', is_home: '1', competition: 'Serie A', total_tickets: '4' });
    }
  }

  async function deleteMatch(id: number) {
    if (!confirm('Eliminare questa partita e tutte le sue richieste?')) return;
    await fetch(`/api/admin/matches/${id}`, { method: 'DELETE' });
    await loadMatches();
    await loadRequests();
  }

  // Auth screen
  if (!authed) {
    return (
      <div className="min-h-screen grid-bg flex items-center justify-center px-4" style={{ background: '#080810' }}>
        <div className="glass rounded-3xl p-8 w-full max-w-sm" style={{ borderColor: 'rgba(139,26,26,0.3)', boxShadow: '0 0 40px rgba(139,26,26,0.1)' }}>
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'linear-gradient(135deg, #8B1A1A, #c0392b)' }}>
              <span className="text-2xl font-black text-white">W</span>
            </div>
            <h1 className="text-xl font-black text-white">Accesso Admin</h1>
            <p className="text-white/40 text-sm mt-1">Pannello di Controllo Wurth Tickets</p>
          </div>
          <form onSubmit={login} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="input-dark w-full px-4 py-3 rounded-xl text-sm"
                placeholder="••••••••"
                autoFocus
              />
            </div>
            {authError && <p className="text-sm text-red-400">{authError}</p>}
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl font-bold text-white transition-all hover:opacity-90 disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, #8B1A1A, #c0392b)' }}
            >
              {authLoading ? 'Accesso...' : 'Accedi →'}
            </button>
          </form>
          <p className="text-center text-xs text-white/20 mt-4">Password default: wurth2025</p>
        </div>
      </div>
    );
  }

  // Stats
  const pendingCount = requests.filter(r => r.status === 'pending').length;
  const approvedCount = requests.filter(r => r.status === 'approved').length;
  const rejectedCount = requests.filter(r => r.status === 'rejected').length;

  return (
    <div className="min-h-screen grid-bg" style={{ background: '#080810' }}>
      {/* Header */}
      <div className="glass border-b border-white/8 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-white text-sm" style={{ background: '#8B1A1A' }}>W</div>
            <span className="font-bold text-white">Admin Panel</span>
            <span className="text-white/30 text-xs hidden sm:block">— Wurth Tickets</span>
          </div>
          <div className="flex items-center gap-3">
            {pendingCount > 0 && (
              <span className="badge-pending text-xs px-2 py-1 rounded-full font-bold">{pendingCount} in attesa</span>
            )}
            <a href="/" className="text-white/40 hover:text-white/70 text-sm transition-colors">← Sito</a>
            <button onClick={() => setAuthed(false)} className="text-white/40 hover:text-white/70 text-sm transition-colors">Esci</button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Totali', value: requests.length, color: 'white' },
            { label: 'In Attesa', value: pendingCount, color: '#fbbf24' },
            { label: 'Approvate', value: approvedCount, color: '#34d399' },
            { label: 'Rifiutate', value: rejectedCount, color: '#f87171' },
          ].map(s => (
            <div key={s.label} className="glass rounded-xl p-4">
              <p className="text-2xl font-black" style={{ color: s.color }}>{s.value}</p>
              <p className="text-xs text-white/40 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 glass rounded-xl p-1 w-fit mb-6">
          {(['requests', 'matches'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${tab === t ? 'text-white' : 'text-white/50 hover:text-white/80'}`}
              style={tab === t ? { background: '#8B1A1A' } : {}}
            >
              {t === 'requests' ? 'Richieste Biglietti' : 'Gestione Partite'}
            </button>
          ))}
        </div>

        {/* Requests Tab */}
        {tab === 'requests' && (
          <div>
            {/* Filters */}
            <div className="flex flex-wrap gap-3 mb-5">
              <div className="flex gap-1 glass rounded-xl p-1">
                {[['all', 'Tutti'], ['pending', 'In Attesa'], ['approved', 'Approvati'], ['rejected', 'Rifiutati']].map(([v, l]) => (
                  <button
                    key={v}
                    onClick={() => setFilterStatus(v)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${filterStatus === v ? 'text-white bg-white/15' : 'text-white/40 hover:text-white/70'}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <div className="flex gap-1 glass rounded-xl p-1">
                {[['all', 'Entrambe'], ['torino', 'Torino'], ['genoa', 'Genoa']].map(([v, l]) => (
                  <button
                    key={v}
                    onClick={() => setFilterTeam(v)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${filterTeam === v ? 'text-white bg-white/15' : 'text-white/40 hover:text-white/70'}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {loadingData ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => <div key={i} className="glass rounded-xl h-24 animate-pulse" />)}
              </div>
            ) : requests.length === 0 ? (
              <div className="glass rounded-2xl p-12 text-center text-white/40">Nessuna richiesta trovata</div>
            ) : (
              <div className="space-y-3">
                {requests.map(r => {
                  const cfg = TEAM_CONFIG[r.team];
                  const homeTeam = r.is_home ? cfg.label : r.opponent;
                  const awayTeam = r.is_home ? r.opponent : cfg.label;
                  return (
                    <div
                      key={r.id}
                      className="glass rounded-xl p-4 border"
                      style={{ borderColor: r.status === 'approved' ? 'rgba(52,211,153,0.2)' : r.status === 'rejected' ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.08)' }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        {/* Left info */}
                        <div className="space-y-2 flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-bold badge-${r.status}`}>
                              {STATUS_LABELS[r.status]}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: cfg.color + '30', color: cfg.colorLight }}>
                              {cfg.label}
                            </span>
                            <span className="text-xs text-white/40">#{r.id} · {formatDateTime(r.created_at)}</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
                            <div>
                              <p className="text-xs text-white/40 font-semibold uppercase tracking-wider mb-1">Partita</p>
                              <p className="text-sm font-bold text-white">{homeTeam} vs {awayTeam}</p>
                              <p className="text-xs text-white/50">{formatDate(r.date)} · {r.time}</p>
                            </div>
                            <div>
                              <p className="text-xs text-white/40 font-semibold uppercase tracking-wider mb-1">Venditore</p>
                              <p className="text-sm font-semibold text-white">{r.seller_name} {r.seller_surname}</p>
                              <p className="text-xs text-white/50">{r.seller_email}</p>
                              <p className="text-xs text-white/40">Cod: {r.seller_code} · Cliente: <span className="font-mono text-white/60">{r.client_code}</span></p>
                            </div>
                            <div>
                              <p className="text-xs text-white/40 font-semibold uppercase tracking-wider mb-1">Destinatario</p>
                              <p className="text-sm font-semibold text-white">{r.recipient_name} {r.recipient_surname}</p>
                              <p className="text-xs text-white/50">{r.recipient_city} ({r.recipient_province})</p>
                              <p className="text-xs text-white/40">Nato a: {r.recipient_birth_municipality}</p>
                            </div>
                          </div>
                          {r.admin_notes && (
                            <p className="text-xs text-white/40 italic mt-1">Note: {r.admin_notes}</p>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col gap-2 shrink-0">
                          {r.status === 'pending' && (
                            <>
                              <button
                                onClick={() => { setNoteModal({ id: r.id, status: 'approved' }); setNoteText(''); }}
                                disabled={actionLoading === r.id}
                                className="px-4 py-2 rounded-lg text-xs font-bold text-white transition-all hover:opacity-90 disabled:opacity-50"
                                style={{ background: '#059669' }}
                              >
                                ✓ Approva
                              </button>
                              <button
                                onClick={() => { setNoteModal({ id: r.id, status: 'rejected' }); setNoteText(''); }}
                                disabled={actionLoading === r.id}
                                className="px-4 py-2 rounded-lg text-xs font-bold text-white transition-all hover:opacity-90 disabled:opacity-50"
                                style={{ background: '#dc2626' }}
                              >
                                ✗ Rifiuta
                              </button>
                            </>
                          )}
                          {r.status !== 'pending' && (
                            <button
                              onClick={() => updateStatus(r.id, 'pending')}
                              className="px-4 py-2 rounded-lg text-xs font-semibold glass border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-all"
                            >
                              ↩ Ripristina
                            </button>
                          )}
                          <button
                            onClick={() => deleteRequest(r.id)}
                            className="px-4 py-2 rounded-lg text-xs text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          >
                            Elimina
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Matches Tab */}
        {tab === 'matches' && (
          <div>
            <div className="flex justify-end mb-4">
              <button
                onClick={() => setShowNewMatch(true)}
                className="px-4 py-2 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90"
                style={{ background: '#8B1A1A' }}
              >
                + Aggiungi Partita
              </button>
            </div>

            {loadingData ? (
              <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="glass rounded-xl h-20 animate-pulse" />)}</div>
            ) : (
              <div className="space-y-3">
                {matches.map(m => {
                  const cfg = TEAM_CONFIG[m.team];
                  const homeTeam = m.is_home ? cfg.label : m.opponent;
                  const awayTeam = m.is_home ? m.opponent : cfg.label;
                  return (
                    <div key={m.id} className="glass rounded-xl p-4">
                      <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-4">
                          <div className="w-2 h-2 rounded-full" style={{ background: cfg.colorLight }} />
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs text-white/40">{cfg.label}</span>
                              <span className="text-xs text-white/20">·</span>
                              <span className="text-xs text-white/40">{m.competition}</span>
                              {m.is_played && <span className="text-xs px-1.5 py-0.5 rounded bg-white/10 text-white/40">CONCLUSA</span>}
                            </div>
                            <p className="font-bold text-white text-sm">
                              {homeTeam}
                              {m.is_played && m.score_home !== null && (
                                <span className="text-white/60 font-normal"> {m.score_home} — {m.score_away} </span>
                              )}
                              {!m.is_played && <span className="text-white/40 font-normal"> vs </span>}
                              {awayTeam}
                            </p>
                            <p className="text-xs text-white/40">{formatDate(m.date)} · {m.time} · {m.venue}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right text-xs">
                            <p className="text-white/60"><span className="font-bold text-white">{m.tickets_used}</span>/{m.total_tickets} richiesti</p>
                            <p className="text-white/40"><span className="font-bold text-green-400">{m.tickets_approved}</span> approvati</p>
                          </div>
                          {!m.is_played && (
                            <button
                              onClick={() => { setScoreModal(m); setScoreHome(''); setScoreAway(''); }}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold glass border border-white/10 text-white/60 hover:text-white hover:bg-white/10 transition-all"
                            >
                              Inserisci Risultato
                            </button>
                          )}
                          <button
                            onClick={() => deleteMatch(m.id)}
                            className="px-3 py-1.5 rounded-lg text-xs text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          >
                            Elimina
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Note/Approval Modal */}
      {noteModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="glass rounded-2xl p-6 w-full max-w-md" style={{ borderColor: noteModal.status === 'approved' ? 'rgba(52,211,153,0.3)' : 'rgba(239,68,68,0.3)' }}>
            <h3 className="font-bold text-white text-lg mb-1">
              {noteModal.status === 'approved' ? '✓ Approva Richiesta' : '✗ Rifiuta Richiesta'}
            </h3>
            <p className="text-white/50 text-sm mb-4">Aggiungi un commento opzionale (visibile nell&apos;archivio)</p>
            <textarea
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              placeholder="Nota opzionale..."
              rows={3}
              className="input-dark w-full px-4 py-3 rounded-xl text-sm resize-none mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={() => { setNoteModal(null); setNoteText(''); }}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold glass border border-white/10 text-white/60 hover:text-white transition-all"
              >
                Annulla
              </button>
              <button
                onClick={() => updateStatus(noteModal.id, noteModal.status, noteText)}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90"
                style={{ background: noteModal.status === 'approved' ? '#059669' : '#dc2626' }}
              >
                {noteModal.status === 'approved' ? 'Approva' : 'Rifiuta'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Score Modal */}
      {scoreModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="glass rounded-2xl p-6 w-full max-w-sm">
            <h3 className="font-bold text-white text-lg mb-1">Inserisci Risultato</h3>
            <p className="text-white/50 text-sm mb-4">
              {scoreModal.is_home ? TEAM_CONFIG[scoreModal.team].label : scoreModal.opponent} vs {scoreModal.is_home ? scoreModal.opponent : TEAM_CONFIG[scoreModal.team].label}
            </p>
            <div className="flex items-center gap-4 mb-6">
              <div className="flex-1">
                <label className="block text-xs text-white/50 mb-1.5">Casa</label>
                <input
                  type="number"
                  min="0"
                  value={scoreHome}
                  onChange={e => setScoreHome(e.target.value)}
                  className="input-dark w-full px-4 py-3 rounded-xl text-2xl font-black text-center"
                />
              </div>
              <span className="text-white/30 text-xl font-bold">—</span>
              <div className="flex-1">
                <label className="block text-xs text-white/50 mb-1.5">Ospite</label>
                <input
                  type="number"
                  min="0"
                  value={scoreAway}
                  onChange={e => setScoreAway(e.target.value)}
                  className="input-dark w-full px-4 py-3 rounded-xl text-2xl font-black text-center"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setScoreModal(null)}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold glass border border-white/10 text-white/60 hover:text-white transition-all"
              >
                Annulla
              </button>
              <button
                onClick={updateScore}
                disabled={scoreHome === '' || scoreAway === ''}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white hover:opacity-90 disabled:opacity-40 transition-all"
                style={{ background: '#8B1A1A' }}
              >
                Salva Risultato
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Match Modal */}
      {showNewMatch && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="glass rounded-2xl p-6 w-full max-w-lg max-h-screen overflow-y-auto">
            <h3 className="font-bold text-white text-lg mb-4">Aggiungi Nuova Partita</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-white/50 uppercase tracking-wider mb-1.5">Squadra</label>
                  <select value={newMatch.team} onChange={e => setNewMatch(p => ({ ...p, team: e.target.value }))} className="input-dark w-full px-4 py-3 rounded-xl text-sm">
                    <option value="torino">Torino FC</option>
                    <option value="genoa">Genoa CFC</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-white/50 uppercase tracking-wider mb-1.5">Casa/Trasferta</label>
                  <select value={newMatch.is_home} onChange={e => setNewMatch(p => ({ ...p, is_home: e.target.value }))} className="input-dark w-full px-4 py-3 rounded-xl text-sm">
                    <option value="1">Casa</option>
                    <option value="0">Trasferta</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-white/50 uppercase tracking-wider mb-1.5">Avversario</label>
                <input type="text" value={newMatch.opponent} onChange={e => setNewMatch(p => ({ ...p, opponent: e.target.value }))} placeholder="Es: Juventus" className="input-dark w-full px-4 py-3 rounded-xl text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-white/50 uppercase tracking-wider mb-1.5">Data</label>
                  <input type="date" value={newMatch.date} onChange={e => setNewMatch(p => ({ ...p, date: e.target.value }))} className="input-dark w-full px-4 py-3 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-white/50 uppercase tracking-wider mb-1.5">Orario</label>
                  <input type="time" value={newMatch.time} onChange={e => setNewMatch(p => ({ ...p, time: e.target.value }))} className="input-dark w-full px-4 py-3 rounded-xl text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-white/50 uppercase tracking-wider mb-1.5">Stadio</label>
                <input type="text" value={newMatch.venue} onChange={e => setNewMatch(p => ({ ...p, venue: e.target.value }))} placeholder="Es: Stadio Olimpico Grande Torino" className="input-dark w-full px-4 py-3 rounded-xl text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-white/50 uppercase tracking-wider mb-1.5">Competizione</label>
                  <input type="text" value={newMatch.competition} onChange={e => setNewMatch(p => ({ ...p, competition: e.target.value }))} className="input-dark w-full px-4 py-3 rounded-xl text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-white/50 uppercase tracking-wider mb-1.5">Biglietti Totali</label>
                  <input type="number" min="1" max="20" value={newMatch.total_tickets} onChange={e => setNewMatch(p => ({ ...p, total_tickets: e.target.value }))} className="input-dark w-full px-4 py-3 rounded-xl text-sm" />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowNewMatch(false)}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold glass border border-white/10 text-white/60 hover:text-white transition-all"
              >
                Annulla
              </button>
              <button
                onClick={createMatch}
                disabled={!newMatch.opponent || !newMatch.date || !newMatch.venue}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white hover:opacity-90 disabled:opacity-40 transition-all"
                style={{ background: '#8B1A1A' }}
              >
                Aggiungi Partita
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
