'use client';

import { useState, useEffect } from 'react';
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
  score_home: number | null;
  score_away: number | null;
  is_played: number;
  total_tickets: number;
  tickets_used: number;
  tickets_approved: number;
}

const TEAM_CONFIG = {
  torino: {
    label: 'Torino FC',
    abbr: 'TOR',
    color: '#8B1A1A',
    colorLight: '#e74c3c',
    glow: 'rgba(139,26,26,0.5)',
    badge: 'bg-red-900/20 text-red-400 border border-red-900/40',
    accent: '#c0392b',
  },
  genoa: {
    label: 'Genoa CFC',
    abbr: 'GEN',
    color: '#003087',
    colorLight: '#4a90d9',
    glow: 'rgba(0,48,135,0.5)',
    badge: 'bg-blue-900/20 text-blue-400 border border-blue-900/40',
    accent: '#CC0000',
  },
};

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('it-IT', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}

function isNextMatch(match: Match, allMatches: Match[]): boolean {
  if (match.is_played) return false;
  const upcomingSameTeam = allMatches.filter(m => m.team === match.team && !m.is_played);
  if (!upcomingSameTeam.length) return false;
  const next = upcomingSameTeam.sort((a, b) => a.date.localeCompare(b.date))[0];
  return next.id === match.id;
}

function MatchCard({ match, allMatches }: { match: Match; allMatches: Match[] }) {
  const cfg = TEAM_CONFIG[match.team];
  const isNext = isNextMatch(match, allMatches);
  const availableTickets = match.total_tickets - match.tickets_used;
  const homeTeam = match.is_home ? cfg.label : match.opponent;
  const awayTeam = match.is_home ? match.opponent : cfg.label;
  const homeScore = match.is_home ? match.score_home : match.score_away;
  const awayScore = match.is_home ? match.score_away : match.score_home;

  return (
    <div
      className="ticket-card glass glass-hover rounded-xl p-4 relative"
      style={isNext ? { boxShadow: `0 0 24px ${cfg.glow}`, borderColor: cfg.color + '60' } : {}}
    >
      {isNext && (
        <div className="absolute -top-2.5 left-4">
          <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white" style={{ background: cfg.color }}>
            PROSSIMA
          </span>
        </div>
      )}

      <div className="flex items-center justify-between mb-3">
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cfg.badge}`}>{match.competition}</span>
        {match.is_played ? (
          <span className="text-xs text-white/30 font-medium">CONCLUSA</span>
        ) : (
          <span className="text-xs font-mono" style={{ color: cfg.colorLight }}>{match.time}</span>
        )}
      </div>

      <div className="flex items-center gap-3 mb-3">
        <div className="flex-1 text-right">
          <p className="text-sm font-bold text-white leading-tight truncate">{homeTeam}</p>
        </div>
        {match.is_played ? (
          <div className="flex items-center gap-1 shrink-0">
            <span className="score-box w-8 h-8 flex items-center justify-center rounded text-sm font-black text-white">{homeScore ?? '-'}</span>
            <span className="text-white/30 text-xs">—</span>
            <span className="score-box w-8 h-8 flex items-center justify-center rounded text-sm font-black text-white">{awayScore ?? '-'}</span>
          </div>
        ) : (
          <div className="shrink-0"><span className="text-white/40 text-xs font-medium">VS</span></div>
        )}
        <div className="flex-1 text-left">
          <p className="text-sm font-bold text-white leading-tight truncate">{awayTeam}</p>
        </div>
      </div>

      <div className="space-y-1 mb-3">
        <p className="text-xs text-white/50">📅 {formatDate(match.date)}</p>
        <p className="text-xs text-white/40 truncate">📍 {match.venue}</p>
      </div>

      {!match.is_played && (
        <div className="flex items-center justify-between pt-3 border-t border-white/5">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: match.total_tickets }).map((_, i) => (
              <div
                key={i}
                className="w-4 h-6 rounded-sm border"
                style={{
                  background: i < match.tickets_used
                    ? (i < match.tickets_approved ? cfg.color : 'rgba(245,158,11,0.4)')
                    : 'rgba(255,255,255,0.05)',
                  borderColor: i < match.tickets_used
                    ? (i < match.tickets_approved ? cfg.colorLight : 'rgba(245,158,11,0.6)')
                    : 'rgba(255,255,255,0.1)',
                }}
              />
            ))}
            <span className="text-xs text-white/40 ml-1">{availableTickets}/{match.total_tickets} liberi</span>
          </div>
          {availableTickets > 0 && (
            <Link
              href={`/richiesta?match=${match.id}`}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg transition-all hover:opacity-90"
              style={{ background: cfg.color, color: 'white' }}
            >
              Richiedi
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function TeamSection({ team, matches, allMatches }: { team: 'torino' | 'genoa'; matches: Match[]; allMatches: Match[] }) {
  const cfg = TEAM_CONFIG[team];
  const [tab, setTab] = useState<'upcoming' | 'played'>('upcoming');
  const upcoming = matches.filter(m => !m.is_played).sort((a, b) => a.date.localeCompare(b.date));
  const played = matches.filter(m => m.is_played).sort((a, b) => b.date.localeCompare(a.date));
  const displayed = tab === 'upcoming' ? upcoming : played;

  const wins = played.filter(m => {
    const myScore = m.is_home ? m.score_home : m.score_away;
    const oppScore = m.is_home ? m.score_away : m.score_home;
    return (myScore ?? 0) > (oppScore ?? 0);
  }).length;
  const draws = played.filter(m => m.score_home !== null && m.score_home === m.score_away).length;
  const losses = played.length - wins - draws;
  const goalsFor = played.reduce((acc, m) => acc + (m.is_home ? (m.score_home ?? 0) : (m.score_away ?? 0)), 0);
  const goalsAgainst = played.reduce((acc, m) => acc + (m.is_home ? (m.score_away ?? 0) : (m.score_home ?? 0)), 0);

  return (
    <div className="space-y-4">
      <div className="glass rounded-2xl p-5" style={{ borderColor: cfg.color + '40' }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-black tracking-tight" style={{ color: cfg.colorLight }}>{cfg.label}</h2>
            <p className="text-xs text-white/40 mt-0.5">Serie A 2025/26</p>
          </div>
          <div className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-white text-lg"
            style={{ background: `linear-gradient(135deg, ${cfg.color}, ${cfg.accent})` }}>
            {cfg.abbr}
          </div>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {[
            { label: 'PG', value: played.length, color: 'white' },
            { label: 'V', value: wins, color: '#34d399' },
            { label: 'N', value: draws, color: '#fbbf24' },
            { label: 'P', value: losses, color: '#f87171' },
            { label: 'GF/GS', value: `${goalsFor}/${goalsAgainst}`, color: cfg.colorLight },
          ].map(s => (
            <div key={s.label} className="text-center p-2 rounded-lg bg-white/5">
              <p className="text-lg font-black" style={{ color: s.color }}>{s.value}</p>
              <p className="text-xs text-white/40 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-1 glass rounded-xl p-1">
        {(['upcoming', 'played'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${tab === t ? 'text-white' : 'text-white/40 hover:text-white/70'}`}
            style={tab === t ? { background: cfg.color } : {}}
          >
            {t === 'upcoming' ? `Prossime (${upcoming.length})` : `Risultati (${played.length})`}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {displayed.length === 0 && (
          <div className="glass rounded-xl p-6 text-center text-white/40 text-sm">Nessuna partita disponibile</div>
        )}
        {displayed.map(m => <MatchCard key={m.id} match={m} allMatches={allMatches} />)}
      </div>
    </div>
  );
}

export default function HomePage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTeam, setActiveTeam] = useState<'both' | 'torino' | 'genoa'>('both');

  useEffect(() => {
    fetch('/api/matches')
      .then(r => r.json())
      .then(d => { setMatches(d.matches || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const torinoMatches = matches.filter(m => m.team === 'torino');
  const genoaMatches = matches.filter(m => m.team === 'genoa');
  const nextTorino = torinoMatches.filter(m => !m.is_played).sort((a, b) => a.date.localeCompare(b.date))[0];
  const nextGenoa = genoaMatches.filter(m => !m.is_played).sort((a, b) => a.date.localeCompare(b.date))[0];

  return (
    <div className="min-h-screen grid-bg">
      <Navbar />
      <div className="pt-24 pb-8 px-4 max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-xs text-white/60 font-medium mb-4 border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse-slow" />
            Serie A 2025/26 — Stagione in corso
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white mb-3 tracking-tight">
            Calendario Partite
          </h1>
          <p className="text-white/50 text-lg">Wurth — Gestione biglietti Torino FC &amp; Genoa CFC</p>
        </div>

        {/* Next matches hero */}
        {!loading && (nextTorino || nextGenoa) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
            {([{ match: nextTorino, team: 'torino' as const }, { match: nextGenoa, team: 'genoa' as const }]).map(({ match, team }) => {
              if (!match) return null;
              const cfg = TEAM_CONFIG[team];
              const available = match.total_tickets - match.tickets_used;
              return (
                <div key={team} className="glass rounded-2xl p-5 relative overflow-hidden"
                  style={{ borderColor: cfg.color + '50', boxShadow: `0 0 30px ${cfg.color}20` }}>
                  <div className="absolute inset-0 opacity-10" style={{ background: `radial-gradient(ellipse at top left, ${cfg.color}, transparent 60%)` }} />
                  <div className="relative">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: cfg.colorLight }}>
                        Prossima — {cfg.label}
                      </span>
                      <span className="text-xs text-white/40">{match.competition}</span>
                    </div>
                    <p className="text-xl font-black text-white mt-2">
                      {match.is_home ? `${cfg.label}` : match.opponent}
                      <span className="text-white/40 font-normal"> vs </span>
                      {match.is_home ? match.opponent : cfg.label}
                    </p>
                    <p className="text-sm text-white/50 mt-1">📅 {formatDate(match.date)} · {match.time}</p>
                    <p className="text-xs text-white/40 mt-0.5">📍 {match.venue}</p>
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-white/5">
                      <span className="text-sm text-white/50">{available}/{match.total_tickets} biglietti disponibili</span>
                      <Link
                        href={`/richiesta?match=${match.id}`}
                        className="px-4 py-2 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90"
                        style={{ background: `linear-gradient(135deg, ${cfg.color}, ${cfg.accent})` }}
                      >
                        Richiedi Biglietto →
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Team filter */}
        <div className="flex justify-center mb-8">
          <div className="flex gap-1 glass rounded-xl p-1 w-fit">
            {(['both', 'torino', 'genoa'] as const).map(t => (
              <button
                key={t}
                onClick={() => setActiveTeam(t)}
                className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTeam === t ? 'text-white' : 'text-white/50 hover:text-white/80'}`}
                style={activeTeam === t ? { background: t === 'torino' ? '#8B1A1A' : t === 'genoa' ? '#003087' : 'rgba(255,255,255,0.12)' } : {}}
              >
                {t === 'both' ? 'Entrambe' : t === 'torino' ? 'Torino FC' : 'Genoa CFC'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {[0, 1].map(i => (
              <div key={i} className="space-y-3">
                {[...Array(4)].map((_, j) => <div key={j} className="glass rounded-xl h-36 animate-pulse" />)}
              </div>
            ))}
          </div>
        ) : (
          <div className={`grid gap-8 ${activeTeam === 'both' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 max-w-xl mx-auto'}`}>
            {(activeTeam === 'both' || activeTeam === 'torino') && (
              <TeamSection team="torino" matches={torinoMatches} allMatches={matches} />
            )}
            {(activeTeam === 'both' || activeTeam === 'genoa') && (
              <TeamSection team="genoa" matches={genoaMatches} allMatches={matches} />
            )}
          </div>
        )}
      </div>

      <footer className="mt-16 py-8 border-t border-white/5 text-center">
        <p className="text-white/20 text-sm">© 2025 Wurth Italia — Piattaforma Gestione Biglietti</p>
      </footer>
    </div>
  );
}
