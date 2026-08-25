import { Link } from "react-router-dom";
import "./Welcome.css";

function Welcome() {
  return (
    <div className="welcome-page">
      {/* ================= NAVBAR ================= */}
      <header className="welcome-header">
        <nav className="welcome-navbar">
          <div className="welcome-brand">
            <div className="welcome-brand-mark" />

            <span className="welcome-brand-text">
              LOBBY<span>ONE</span>
            </span>
          </div>

          <div className="welcome-nav-links">
            <a href="#">Servers</a>
            <a href="#">Clans</a>
            <a href="#">Players</a>
            <a href="#">About</a>
          </div>

          <div className="welcome-nav-actions">
            <Link
              to="/login"
              className="welcome-login-button"
            >
              Log In
            </Link>

            <Link
              to="/register"
              className="welcome-register-button"
            >
              Register
            </Link>
          </div>
        </nav>
      </header>

      {/* ================= HERO ================= */}
      <main>
        <section className="welcome-hero">
          {/* Ambient glow orbs */}
          <div className="welcome-orb welcome-orb-purple" />
          <div className="welcome-orb welcome-orb-cyan" />
          <div className="welcome-orb welcome-orb-pink" />

          {/* Perspective grid */}
          <div className="welcome-grid-floor" />

          {/* Scanlines */}
          <div className="welcome-scanline" />

          <div className="welcome-hero-content">
            {/* Online players */}
            <div className="welcome-online-badge">
              <span className="welcome-status-dot" />

              <span>
                14,382 players online right now
              </span>
            </div>

            {/* Heading */}
            <h1 className="welcome-title">
              CONNECT.
              <br />

              <span>COMPETE.</span>

              <br />

              CONQUER.
            </h1>

            {/* Description */}
            <p className="welcome-description">
              Find your squad, join a clan, and battle
              across every server that matters. LobbyOne
              is where competitive players build their crew.
            </p>

            {/* CTA buttons */}
            <div className="welcome-cta">
              <Link to="/register" className="welcome-primary-button">
                GET STARTED
              </Link>

              <Link to="/login" className="welcome-outline-button">
                SIGN IN
              </Link>
            </div>

            {/* Stats */}
            <div className="welcome-stats">
              <div className="welcome-stat">
                <div className="welcome-stat-number">
                  2.1K
                </div>

                <div className="welcome-stat-label">
                  SERVERS
                </div>
              </div>

              <div className="welcome-stat welcome-stat-middle">
                <div className="welcome-stat-number">
                  640
                </div>

                <div className="welcome-stat-label">
                  CLANS
                </div>
              </div>

              <div className="welcome-stat">
                <div className="welcome-stat-number">
                  89K
                </div>

                <div className="welcome-stat-label">
                  PLAYERS
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="welcome-footer">
        <div className="welcome-footer-inner">
          <div className="welcome-footer-brand">
            <div className="welcome-footer-mark" />

            <span>
              LOBBY<span>ONE</span>
            </span>
          </div>

          <div className="welcome-footer-links">
            <a href="#">About</a>
            <a href="#">Contact</a>
            <a href="#">Privacy</a>
          </div>

          <div className="welcome-copyright">
            © 2026 LobbyOne. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Welcome;
