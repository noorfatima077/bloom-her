import { Link } from 'react-router-dom';
import { ArrowLeft, Flower2 } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-violet-600 mb-3 ml-1"
        >
          <ArrowLeft size={16} /> Back to home
        </Link>

        <div className="glass w-full p-8">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="neu-icon mb-3">
              <Flower2 size={22} />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-gradient">Bloom Her</h1>
            <p className="text-sm text-muted">Grow Your Business, Smarter.</p>
          </div>

          <h2 className="text-lg font-semibold">{title}</h2>
          {subtitle && <p className="text-sm text-muted mt-1">{subtitle}</p>}

          <div className="mt-5">{children}</div>
        </div>
      </div>
    </div>
  );
}