import React, { useState, useEffect } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, PhoneCall, Utensils, User, LogOut, LogIn, CalendarDays } from 'lucide-react'
import { logout } from '../services/api'

function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [user, setUser] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()

  const [cartCount, setCartCount] = useState(0)
  const [isDark, setIsDark] = useState(localStorage.getItem('ashana_theme') === 'dark')

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    localStorage.setItem('ashana_theme', nextDark ? 'dark' : 'light');
  };

  useEffect(() => {
    const updateCartCount = () => {
      const cart = JSON.parse(localStorage.getItem('ashana_cart') || '[]');
      const count = cart.reduce((sum, item) => sum + item.quantity, 0);
      setCartCount(count);
    };
    updateCartCount();

    window.addEventListener('storage', updateCartCount);
    window.addEventListener('cartUpdated', updateCartCount);
    return () => {
      window.removeEventListener('storage', updateCartCount);
      window.removeEventListener('cartUpdated', updateCartCount);
    };
  }, [location]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setScrolled(true)
      } else {
        setScrolled(false)
      }
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Sync user state on path changes
  useEffect(() => {
    setIsOpen(false)
    const userStr = localStorage.getItem('ashana_user')
    if (userStr) {
      setUser(JSON.parse(userStr))
    } else {
      setUser(null)
    }
  }, [location])

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Menu', path: '/menu' },
    { name: 'Gallery', path: '/gallery' },
    { name: 'Reviews', path: '/reviews' },
    { name: 'Contact', path: '/contact' },
  ]

  return (
    <header 
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled 
          ? 'bg-stone-900/95 text-stone-100 shadow-lg backdrop-blur-md py-3 border-b border-stone-800' 
          : 'bg-stone-50/90 text-stone-900 dark:bg-stone-900/95 dark:text-stone-100 shadow-sm backdrop-blur-md py-4 border-b border-stone-200/50 dark:border-stone-800'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className={`p-2 rounded-xl transition-colors duration-300 ${
              scrolled ? 'bg-brand-500 text-white' : 'bg-brand-100 text-brand-600 group-hover:bg-brand-500 group-hover:text-white'
            }`}>
              <Utensils className="h-6 w-6" />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-2xl font-bold tracking-wide transition-colors duration-300">
                Ashana
              </span>
              <span className={`text-[10px] tracking-[0.25em] uppercase font-bold -mt-1 transition-colors duration-300 ${
                scrolled ? 'text-brand-400' : 'text-stone-500'
              }`}>
                Restaurant
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-1 lg:space-x-2">
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-semibold tracking-wide transition-all duration-200 ${
                    isActive
                      ? scrolled 
                        ? 'bg-brand-600 text-white shadow-md shadow-brand-900/20' 
                        : 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
                      : scrolled
                        ? 'text-stone-300 hover:text-white hover:bg-stone-800'
                        : 'text-stone-600 hover:text-brand-600 hover:bg-brand-50'
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}
          </nav>

          {/* Reservation & Session Buttons */}
          <div className="hidden lg:flex items-center gap-4">
            {/* Cart Button */}
            <Link 
              to="/cart" 
              className={`relative p-2 rounded-xl transition ${
                scrolled ? 'text-stone-300 hover:text-white' : 'text-stone-600 hover:text-brand-600 hover:bg-brand-50 dark:text-stone-300 dark:hover:bg-stone-805'
              }`}
              title="View Shopping Cart"
            >
              <svg className="h-5.5 w-5.5 animate-pulse-slow" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute top-0 right-0 bg-brand-500 text-white font-extrabold text-[9px] h-4 w-4 rounded-full flex items-center justify-center border-2 border-white dark:border-stone-950 animate-bounce">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-xl transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500/40 ${
                scrolled ? 'text-stone-300 hover:text-white' : 'text-stone-600 hover:text-brand-600 hover:bg-brand-50 dark:text-stone-300 dark:hover:bg-stone-805'
              }`}
              title={isDark ? "Activate Light Theme" : "Activate Dark Theme"}
            >
              {isDark ? (
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
                </svg>
              ) : (
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>

            {user ? (
              <>
                <NavLink
                  to={user.role === 'admin' ? '/admin' : '/dashboard'}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-sm font-semibold tracking-wide transition-all duration-200 ${
                      isActive
                        ? scrolled ? 'bg-brand-600 text-white shadow-md shadow-brand-900/20' : 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
                        : scrolled ? 'text-stone-300 hover:text-white hover:bg-stone-850' : 'text-stone-600 hover:text-brand-600 hover:bg-brand-50'
                    }`
                  }
                >
                  {user.role === 'admin' ? 'Admin Panel' : 'My Dashboard'}
                </NavLink>
                <Link
                  to="/reserve"
                  className={`flex items-center gap-1.5 px-4.5 py-2 rounded-full text-sm font-bold tracking-wide transition-all duration-300 ${
                    scrolled
                      ? 'bg-brand-500 text-white hover:bg-brand-650 shadow-md shadow-brand-900/20'
                      : 'bg-stone-900 text-stone-100 hover:bg-stone-800'
                  }`}
                >
                  <CalendarDays className="h-4 w-4" />
                  <span>Book Table</span>
                </Link>
                <button
                  onClick={logout}
                  className={`flex items-center gap-1 px-3 py-2 rounded-full text-sm font-semibold tracking-wide border cursor-pointer transition-all duration-300 ${
                    scrolled
                      ? 'border-stone-700 text-stone-350 hover:bg-stone-800 hover:text-white'
                      : 'border-stone-300 text-stone-600 hover:bg-stone-100'
                  }`}
                  title="Logout Session"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-sm font-semibold tracking-wide transition-all duration-200 ${
                      isActive
                        ? scrolled ? 'bg-brand-600 text-white shadow-md shadow-brand-900/20' : 'bg-brand-500 text-white shadow-md shadow-brand-500/20'
                        : scrolled ? 'text-stone-300 hover:text-white hover:bg-stone-850' : 'text-stone-600 hover:text-brand-600 hover:bg-brand-50'
                    }`
                  }
                >
                  Login
                </NavLink>
                <Link
                  to="/reserve"
                  className={`flex items-center gap-1.5 px-4.5 py-2 rounded-full text-sm font-bold tracking-wide transition-all duration-300 ${
                    scrolled
                      ? 'bg-brand-500 text-white hover:bg-brand-650'
                      : 'bg-stone-900 text-stone-100 hover:bg-stone-800'
                  }`}
                >
                  <CalendarDays className="h-4 w-4" />
                  <span>Book Table</span>
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <div className="flex md:hidden items-center gap-1.5">
            {/* Cart Button */}
            <Link 
              to="/cart" 
              className={`relative p-2 rounded-xl transition ${
                scrolled ? 'text-stone-300 hover:text-white' : 'text-stone-600 hover:text-brand-600 dark:text-stone-300'
              }`}
            >
              <svg className="h-5.5 w-5.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute top-0 right-0 bg-brand-500 text-white font-extrabold text-[9px] h-4 w-4 rounded-full flex items-center justify-center border-2 border-white dark:border-stone-900">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-xl transition focus:outline-none focus:ring-2 focus:ring-brand-500/40 ${
                scrolled ? 'text-stone-300 hover:text-white' : 'text-stone-600 hover:text-brand-600 dark:text-stone-300'
              }`}
            >
              {isDark ? (
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
                </svg>
              ) : (
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              )}
            </button>

            <button
              onClick={() => setIsOpen(!isOpen)}
              type="button"
              className={`p-2 rounded-lg focus:outline-none transition-colors duration-200 ${
                scrolled 
                  ? 'text-stone-300 hover:text-white hover:bg-stone-800' 
                  : 'text-stone-600 hover:text-brand-600 hover:bg-brand-50'
              }`}
              aria-label="Toggle menu"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
          
        </div>
      </div>

      {/* Mobile Sidebar Navigation Drawer */}
      <div 
        className={`fixed inset-0 top-[69px] z-40 bg-stone-900/40 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsOpen(false)}
      >
        <div 
          className={`absolute top-0 right-0 w-80 bg-white h-screen shadow-2xl p-6 transition-transform duration-300 transform ${
            isOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-col space-y-6">
            <div className="border-b border-stone-100 pb-4">
              <h3 className="font-serif text-xl font-bold text-stone-800">Menu Sections</h3>
              <p className="text-xs text-stone-400 mt-1">Explore our delicious menu offerings</p>
            </div>
            
            <nav className="flex flex-col space-y-2">
              {navLinks.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) =>
                    `flex items-center px-4 py-3 rounded-xl text-base font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/20'
                        : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                    }`
                  }
                >
                  {link.name}
                </NavLink>
              ))}
            </nav>

            <div className="pt-6 border-t border-stone-100 flex flex-col gap-3">
              {user ? (
                <>
                  <Link
                    to={user.role === 'admin' ? '/admin' : '/dashboard'}
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-850 font-bold transition-colors duration-200"
                  >
                    <User className="h-4.5 w-4.5" />
                    <span>{user.role === 'admin' ? 'Admin Panel' : 'My Dashboard'}</span>
                  </Link>
                  <Link
                    to="/reserve"
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold transition-colors duration-200 shadow-md shadow-brand-500/10"
                  >
                    <CalendarDays className="h-4.5 w-4.5" />
                    <span>Book Table</span>
                  </Link>
                  <button
                    onClick={logout}
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-stone-300 hover:bg-stone-50 text-stone-600 font-semibold cursor-pointer transition-colors duration-200"
                  >
                    <LogOut className="h-4.5 w-4.5" />
                    <span>Logout Session</span>
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-stone-105 hover:bg-stone-200 text-stone-850 font-bold transition-colors duration-200"
                  >
                    <LogIn className="h-4.5 w-4.5" />
                    <span>Login</span>
                  </Link>
                  <Link
                    to="/reserve"
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold transition-colors duration-200"
                  >
                    <CalendarDays className="h-4.5 w-4.5" />
                    <span>Book Table</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Navbar
