// src/components/Header.jsx
import { useState, useRef, useEffect } from "react";
import { Film, User, Menu, LogOut, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../state/AuthContext";

/**
 * Props (all optional; Links will handle navigation if not provided):
 * onBookNow?: () => void;
 * onRewards?: () => void;
 * onLogin?: () => void;     // navigate to /login
 * onMovies?: () => void;    // navigate to /movies
 * onProfile?: () => void;   // navigate to /profile
 */
export function Header({ onBookNow, onRewards, onLogin, onMovies, onProfile }) {
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const accountRef = useRef(null);

  // Auth state
  const { user, signOut } = useAuth();

  // Close account dropdown when clicking outside
  useEffect(() => {
    function onClick(e) {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    }
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, []);

  async function handleLogout() {
    try {
      await signOut();
      setAccountOpen(false);
      setMobileOpen(false);
    } catch (e) {
      console.error(e);
      alert("Failed to log out. Please try again.");
    }
  }

  // Small helpers: use passed handlers or fall back to <Link> paths
  const RewardsButton = ({ className = "" }) =>
    onRewards ? (
      <button
        onClick={onRewards}
        className={`px-4 py-2 rounded-lg text-foreground hover:text-[#83C3BE] hover:bg-[#83C3BE]/10 transition-all duration-200 ${className}`}
      >
        Rewards
      </button>
    ) : (
      <Link
        to="/rewards"
        className={`px-4 py-2 rounded-lg text-foreground hover:text-[#83C3BE] hover:bg-[#83C3BE]/10 transition-all duration-200 ${className}`}
      >
        Rewards
      </Link>
    );

  const MoviesButton = ({ className = "" }) =>
    onMovies ? (
      <button
        onClick={onMovies}
        className={`px-4 py-2 rounded-lg text-foreground hover:text-[#83C3BE] hover:bg-[#83C3BE]/10 transition-all duration-200 ${className}`}
      >
        Movies
      </button>
    ) : (
      <Link
        to="/movies"
        className={`px-4 py-2 rounded-lg text-foreground hover:text-[#83C3BE] hover:bg-[#83C3BE]/10 transition-all duration-200 ${className}`}
      >
        Movies
      </Link>
    );

  const LoginButton = ({ className = "" }) =>
    onLogin ? (
      <button
        className={`w-full text-left px-3 py-2 hover:bg-accent hover:text-accent-foreground ${className}`}
        onClick={() => {
          setAccountOpen(false);
          onLogin();
        }}
      >
        Login / Register
      </button>
    ) : (
      <Link
        to="/login"
        className={`block w-full text-left px-3 py-2 hover:bg-accent hover:text-accent-foreground ${className}`}
        onClick={() => setAccountOpen(false)}
      >
        Login / Register
      </Link>
    );

  const ProfileButton = ({ className = "" }) =>
    onProfile ? (
      <button
        className={`w-full text-left px-3 py-2 hover:bg-accent hover:text-accent-foreground flex items-center gap-2 ${className}`}
        onClick={() => {
          setAccountOpen(false);
          onProfile();
        }}
      >
        <User className="h-4 w-4" />
        My Profile
      </button>
    ) : (
      <Link
        to="/profile"
        className={`block w-full text-left px-3 py-2 hover:bg-accent hover:text-accent-foreground flex items-center gap-2 ${className}`}
        onClick={() => setAccountOpen(false)}
      >
        <User className="h-4 w-4" />
        My Profile
      </Link>
    );

  return (
    <header className="bg-background/95 backdrop-blur-md border-b border-border/50 sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-6 py-5">
        <div className="grid grid-cols-3 items-center gap-4">
          {/* Logo - Left */}
          <div className="flex items-center gap-2">
            <Link to="/" className="w-10 h-10 bg-[#83C3BE] rounded-lg flex items-center justify-center shadow-sm">
              <Film className="h-6 w-6 text-white" />
            </Link>
            <Link to="/" className="text-2xl font-bold bg-gradient-to-r from-[#83C3BE] to-[#83C3BE]/70 bg-clip-text text-transparent">
             CineRevive
            </Link>
          </div>

          {/* Navigation - Center */}
          <nav className="hidden md:flex justify-center items-center gap-1">
            <Link
              to="/"
              className="px-4 py-2 rounded-lg text-foreground hover:text-[#83C3BE] hover:bg-[#83C3BE]/10 transition-all duration-200"
            >
              Home
            </Link>

            <MoviesButton />
            <RewardsButton />

            {/* Example extra link */}
            <a
              href="#"
              className="px-4 py-2 rounded-lg text-foreground hover:text-[#83C3BE] hover:bg-[#83C3BE]/10 transition-all duration-200"
            >
              About
            </a>
          </nav>

          {/* Right actions */}
          <div className="flex items-center justify-end gap-3">
            {/* Account dropdown (desktop) */}
            <div className="relative hidden md:block" ref={accountRef}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setAccountOpen((v) => !v);
                }}
                className="inline-flex items-center gap-2 border rounded-md px-3 py-2 shadow-sm hover:shadow-md transition-all duration-200"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
              >
                <User className="h-4 w-4" />
                <span>{user ? (user.displayName || user.email || "Account") : "Account"}</span>
              </button>

              {accountOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-md border bg-popover text-popover-foreground shadow-md overflow-hidden"
                  role="menu"
                >
                  {user ? (
                    <>
                      {/* NEW: My Bookings */}
                      <Link
                        to="/bookings"
                        className="block w-full text-left px-3 py-2 hover:bg-accent hover:text-accent-foreground flex items-center gap-2"
                        onClick={() => setAccountOpen(false)}
                        role="menuitem"
                      >
                        <Ticket className="h-4 w-4" />
                        My Bookings
                      </Link>

                      <ProfileButton />

                      <div className="h-px bg-border/60" />

                      <button
                        className="w-full text-left px-3 py-2 hover:bg-accent hover:text-accent-foreground flex items-center gap-2 text-red-600"
                        onClick={handleLogout}
                        role="menuitem"
                      >
                        <LogOut className="h-4 w-4" />
                        Logout
                      </button>
                    </>
                  ) : (
                    <LoginButton />
                  )}
                </div>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden rounded-md p-2 hover:bg-[#83C3BE]/10"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle Menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mobile nav drawer */}
        {mobileOpen && (
          <div className="md:hidden mt-4 rounded-md border bg-card text-card-foreground shadow-sm">
            <div className="flex flex-col p-2">
              <Link
                to="/"
                className="px-3 py-2 rounded-md hover:bg-[#83C3BE]/10 hover:text-[#83C3BE]"
                onClick={() => setMobileOpen(false)}
              >
                Home
              </Link>

              {onMovies ? (
                <button
                  className="px-3 py-2 text-left rounded-md hover:bg-[#83C3BE]/10 hover:text-[#83C3BE]"
                  onClick={() => {
                    setMobileOpen(false);
                    onMovies();
                  }}
                >
                  Movies
                </button>
              ) : (
                <Link
                  to="/movies"
                  className="px-3 py-2 rounded-md hover:bg-[#83C3BE]/10 hover:text-[#83C3BE]"
                  onClick={() => setMobileOpen(false)}
                >
                  Movies
                </Link>
              )}

              {onRewards ? (
                <button
                  className="px-3 py-2 text-left rounded-md hover:bg-[#83C3BE]/10 hover:text-[#83C3BE]"
                  onClick={() => {
                    setMobileOpen(false);
                    onRewards();
                  }}
                >
                  Rewards
                </button>
              ) : (
                <Link
                  to="/rewards"
                  className="px-3 py-2 rounded-md hover:bg-[#83C3BE]/10 hover:text-[#83C3BE]"
                  onClick={() => setMobileOpen(false)}
                >
                  Rewards
                </Link>
              )}

              <a
                href="#"
                className="px-3 py-2 rounded-md hover:bg-[#83C3BE]/10 hover:text-[#83C3BE]"
                onClick={() => setMobileOpen(false)}
              >
                About
              </a>

              <div className="h-px bg-border/60 my-2" />

              {user ? (
                <>
                  {/* NEW: My Bookings (mobile) */}
                  <Link
                    to="/bookings"
                    className="px-3 py-2 rounded-md hover:bg-[#83C3BE]/10 hover:text-[#83C3BE]"
                    onClick={() => setMobileOpen(false)}
                  >
                    My Bookings
                  </Link>

                  {onProfile ? (
                    <button
                      className="px-3 py-2 text-left rounded-md hover:bg-[#83C3BE]/10 hover:text-[#83C3BE]"
                      onClick={() => {
                        setMobileOpen(false);
                        onProfile();
                      }}
                    >
                      My Profile
                    </button>
                  ) : (
                    <Link
                      to="/profile"
                      className="px-3 py-2 rounded-md hover:bg-[#83C3BE]/10 hover:text-[#83C3BE]"
                      onClick={() => setMobileOpen(false)}
                    >
                      My Profile
                    </Link>
                  )}

                  <button
                    className="px-3 py-2 text-left rounded-md hover:bg-[#83C3BE]/10 text-red-600"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </>
              ) : onLogin ? (
                <button
                  className="px-3 py-2 text-left rounded-md hover:bg-[#83C3BE]/10 hover:text-[#83C3BE]"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogin();
                  }}
                >
                  Login / Register
                </button>
              ) : (
                <Link
                  to="/login"
                  className="px-3 py-2 rounded-md hover:bg-[#83C3BE]/10 hover:text-[#83C3BE]"
                  onClick={() => setMobileOpen(false)}
                >
                  Login / Register
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
