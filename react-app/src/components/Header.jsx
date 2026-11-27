
import { NavLink, Link } from 'react-router-dom';
import './Header.css';


const navigation = [
  { to: '/', label: 'Home', end: true },
  { to: '/projects', label: 'Projects' },
  { to: '/listening-room', label: 'Listening Room' },
  { to: '/about', label: 'About' },
];


export default function Header() {
  function closeMobileMenu(event) {
    event.currentTarget
      .closest('details')
      ?.removeAttribute('open');
  }

  return (
    <header>
      <div className="page-container">
        <Link
          to="/"
          className="logo"
          aria-label="Nishuville home"
        >
          <img
            src="/assets/nishuville-logo.svg"
            alt=""
            width="96"
            height="96"
          />
        </Link>

        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className="sound-nav"
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <details className="mobile-menu">
          <summary>Menu</summary>

          <nav aria-label="Mobile navigation">
            {navigation.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={closeMobileMenu}
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}
