'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navbar() {
  const pathname = usePathname();

  const links = [
    { href: '/', label: 'Calendario' },
    { href: '/richiesta', label: 'Richiedi Biglietti' },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/8">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex items-center gap-1">
            <span className="text-xl font-black tracking-tight" style={{ color: '#e74c3c' }}>W</span>
            <span className="text-xl font-black tracking-tight text-white/90">URTH</span>
            <span className="mx-2 text-white/20">|</span>
            <span className="text-sm font-semibold text-white/60 tracking-wider uppercase">Tickets</span>
          </div>
          <div className="flex gap-1">
            <span className="w-3 h-3 rounded-sm" style={{ background: '#8B1A1A' }} />
            <span className="w-3 h-3 rounded-sm" style={{ background: '#003087' }} />
          </div>
        </Link>

        {/* Links */}
        <div className="flex items-center gap-1">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                pathname === href
                  ? 'bg-white/10 text-white'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              {label}
            </Link>
          ))}
          <Link
            href="/admin"
            className="ml-2 px-4 py-2 rounded-lg text-sm font-medium text-white/40 hover:text-white/70 hover:bg-white/5 transition-all duration-200 border border-white/10"
          >
            Admin
          </Link>
        </div>
      </div>
    </nav>
  );
}
