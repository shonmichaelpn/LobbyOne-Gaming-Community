import { Link } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  return (
    <header className="navbar">
      <Link
        to="/home"
        className="navbar-logo"
      >
        <span className="navbar-logo-mark" />
        <span>
          LOBBY<span>ONE</span>
        </span>
      </Link>

      <nav className="navbar-links">
        <Link to="/servers">
          Servers
        </Link>

        <Link to="/clans">
          Clans
        </Link>

        <Link to="/players">
          Players
        </Link>

        <Link to="/about">
          About
        </Link>
      </nav>

      <div className="navbar-actions">
        <button className="navbar-profile">
          Profile
        </button>
      </div>
    </header>
  );
}

export default Navbar;