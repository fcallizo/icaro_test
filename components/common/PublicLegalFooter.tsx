import Link from 'next/link';
import { getTodayInMadrid } from '@/lib/date-time';

export function PublicLegalFooter() {
  return (
    <footer className="public-legal-footer">
      <span>© {getTodayInMadrid().slice(0, 4)} Ícaro Studio</span>
      <nav aria-label="Información legal">
        <Link href="/aviso-legal">Aviso legal</Link>
        <Link href="/privacidad">Privacidad</Link>
      </nav>
    </footer>
  );
}