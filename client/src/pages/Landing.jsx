import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Flower2 } from 'lucide-react';
import useAuth from '../hooks/useAuth';

// Background photo: put it at client/public/landing-hero.jpg.
// If the file is missing, the page simply keeps the normal soft background.
const HERO_SRC = '/landing-hero.jpg';

export default function Landing() {
  const { user, loading } = useAuth();
  const loggedIn = !loading && user;
  const [heroFailed, setHeroFailed] = useState(false);

  return (
    <main className="relative isolate min-h-screen flex items-center justify-center px-5 py-10 overflow-hidden">
      {/* Background photo with a soft wash so it stays calm and the text stays readable */}
      {!heroFailed && (
        <>
          <img
            src={HERO_SRC}
            alt=""
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-[#f1ebf6]/60" />
        </>
      )}

      {/* Everything in front is centered */}
      <div className="glass w-full max-w-xl px-8 py-14 text-center">
        <div className="neu-icon mx-auto mb-6" style={{ width: '4rem', height: '4rem' }}>
          <Flower2 size={30} />
        </div>

        <h1 className="text-5xl sm:text-6xl font-semibold tracking-tight text-gradient pb-1">Bloom Her</h1>

        <p className="mt-5 text-xl sm:text-2xl font-medium">Grow Your Business, Smarter.</p>

        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
          {loggedIn ? (
            <Link to="/dashboard" className="btn-primary inline-block px-8 py-3 text-base text-center w-full sm:w-auto">
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-primary inline-block px-8 py-3 text-base text-center w-full sm:w-auto">
                Log in
              </Link>
              <Link to="/register" className="btn-soft inline-block px-8 py-3 text-base text-center w-full sm:w-auto">
                Create an account
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}