import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PenSquare,
  Search,
  Settings,
  Tag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import Avatar from '../common/Avatar';
import BrandLogo from '../common/BrandLogo';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 8);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setMobileOpen(false);
      }
      if (
        event.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        !document.activeElement?.isContentEditable
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    if (trimmed) {
      navigate(`/?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/');
    }
  };

  const handleLogout = () => {
    setMenuOpen(false);
    setMobileOpen(false);
    logout();
    navigate('/');
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <header className={`navbar ${scrolled ? 'navbar-scrolled' : ''}`}>
      <div className="container navbar-inner">
        <div className="navbar-left">
          <Link to="/" onClick={closeMobile} aria-label="Hashnode home">
            <BrandLogo />
          </Link>

          <nav className="nav-links" aria-label="Primary navigation">
            <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Home
            </NavLink>
            <NavLink to="/tags" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Tags
            </NavLink>
            {isAuthenticated && (
              <NavLink
                to="/dashboard"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Dashboard
              </NavLink>
            )}
          </nav>
        </div>

        <form className="nav-search-form" role="search" onSubmit={handleSearch}>
          <Search size={15} className="nav-search-icon" aria-hidden="true" />
          <label htmlFor="navbar-search" className="sr-only">
            Search posts
          </label>
          <input
            ref={searchInputRef}
            id="navbar-search"
            type="search"
            className="nav-search-input"
            placeholder="Search articles…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {!searchQuery && (
            <kbd className="nav-search-kbd" aria-hidden="true">
              /
            </kbd>
          )}
        </form>

        <div className="navbar-right">
          {isAuthenticated ? (
            <>
              <Link to="/editor/new" className="btn btn-primary btn-sm">
                <PenSquare size={15} aria-hidden="true" />
                Write
              </Link>

              <div className="user-menu-wrapper" ref={dropdownRef}>
                <button
                  type="button"
                  className="user-avatar-btn"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                >
                  <Avatar name={user?.name} src={user?.avatarUrl} size="sm" />
                  <span className="user-avatar-name">{user?.name}</span>
                  <ChevronDown size={14} aria-hidden="true" style={{ color: 'var(--color-text-muted)' }} />
                </button>

                {menuOpen && (
                  <div className="user-dropdown" role="menu">
                    <div className="user-dropdown-header">
                      <div className="user-dropdown-name">{user?.name}</div>
                      <div className="user-dropdown-email">{user?.email}</div>
                    </div>
                    <Link
                      to="/dashboard"
                      className="dropdown-item"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                    >
                      <LayoutDashboard size={15} aria-hidden="true" />
                      Dashboard
                    </Link>
                    <Link
                      to="/editor/new"
                      className="dropdown-item"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                    >
                      <PenSquare size={15} aria-hidden="true" />
                      New Article
                    </Link>
                    <Link
                      to={`/profile/${user?._id || user?.id}`}
                      className="dropdown-item"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                    >
                      <UserIcon size={15} aria-hidden="true" />
                      Public Profile
                    </Link>
                    <Link
                      to="/settings"
                      className="dropdown-item"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Settings size={15} aria-hidden="true" />
                      Settings
                    </Link>
                    <div className="dropdown-divider" role="separator" />
                    <button
                      type="button"
                      className="dropdown-item dropdown-item-danger"
                      role="menuitem"
                      onClick={handleLogout}
                    >
                      <LogOut size={15} aria-hidden="true" />
                      Log out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-toggle"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
      </div>

      <div className={`mobile-drawer ${mobileOpen ? 'mobile-drawer-open' : ''}`}>
        <form role="search" onSubmit={handleSearch} className="mobile-drawer-search">
          <label htmlFor="mobile-search" className="sr-only">
            Search articles
          </label>
          <input
            id="mobile-search"
            type="search"
            className="form-input"
            placeholder="Search articles…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            Go
          </button>
        </form>

        <nav className="mobile-drawer-links" aria-label="Mobile navigation">
          <NavLink to="/" end className="nav-link" onClick={closeMobile}>
            <Home size={16} aria-hidden="true" />
            Home
          </NavLink>
          <NavLink to="/tags" className="nav-link" onClick={closeMobile}>
            <Tag size={16} aria-hidden="true" />
            Tags
          </NavLink>
          {isAuthenticated ? (
            <>
              <NavLink to="/dashboard" className="nav-link" onClick={closeMobile}>
                <LayoutDashboard size={16} aria-hidden="true" />
                Dashboard
              </NavLink>
              <NavLink to="/editor/new" className="nav-link" onClick={closeMobile}>
                <PenSquare size={16} aria-hidden="true" />
                Write a post
              </NavLink>
              <NavLink
                to={`/profile/${user?._id || user?.id}`}
                className="nav-link"
                onClick={closeMobile}
              >
                <UserIcon size={16} aria-hidden="true" />
                Public Profile
              </NavLink>
              <NavLink to="/settings" className="nav-link" onClick={closeMobile}>
                <Settings size={16} aria-hidden="true" />
                Settings
              </NavLink>
              <div className="mobile-drawer-auth">
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={handleLogout}
                >
                  <LogOut size={15} aria-hidden="true" />
                  Log out
                </button>
              </div>
            </>
          ) : (
            <div className="mobile-drawer-auth">
              <Link to="/login" className="btn btn-secondary btn-sm" onClick={closeMobile}>
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={closeMobile}>
                Get started
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
