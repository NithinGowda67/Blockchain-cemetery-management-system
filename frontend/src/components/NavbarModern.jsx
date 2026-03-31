import { Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { FaEthereum, FaWallet, FaUserShield, FaBars, FaTimes, FaTree } from 'react-icons/fa';
import { useWeb3 } from '../context/Web3Context';
import '../styles/modern.css';

const NavbarModern = () => {
  const { account, isConnecting, connectWallet, disconnectWallet, formatAddress, chainId, contract } = useWeb3();
  const location = useLocation();
  const [isAdmin, setIsAdmin] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (contract && account) {
        try {
          const adminStatus = await contract.isAdmin(account);
          setIsAdmin(adminStatus);
        } catch (error) {
          console.error('Error checking admin status:', error);
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
    };
    checkAdminStatus();
  }, [contract, account]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isActive = (path) => location.pathname === path;

  return (
    <nav className={`fixed w-full z-50 transition-all duration-300 ${scrolled ? 'bg-white/95 backdrop-blur-md shadow-md py-2' : 'bg-transparent py-4'}`}>
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className={`p-2 rounded-lg transition-colors ${scrolled ? 'bg-primary-50 text-primary-700' : 'bg-white/10 text-white'}`}>
              <FaTree className="text-2xl" />
            </div>
            <div>
              <span className={`text-xl font-serif font-bold ${scrolled ? 'text-gray-900' : 'text-white'}`}>
                BlockCemetery
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            <NavLink to="/" label="Home" active={isActive('/')} scrolled={scrolled} />
            <NavLink to="/graveyards" label="Sanctums" active={isActive('/graveyards')} scrolled={scrolled} />
            <NavLink to="/search" label="Search" active={isActive('/search')} scrolled={scrolled} />

            {account && (
              <>
                <NavLink to="/my-graves" label="My Deeds" active={isActive('/my-graves')} scrolled={scrolled} />
                {isAdmin && (
                  <NavLink
                    to="/admin"
                    label={<span className="flex items-center gap-2"><FaUserShield /> Admin</span>}
                    active={isActive('/admin')}
                    scrolled={scrolled}
                  />
                )}
              </>
            )}
          </div>

          {/* Wallet Connection */}
          <div className="hidden md:flex items-center gap-4">
            {account ? (
              <div className="flex items-center gap-3">
                <div className={`px-4 py-2 rounded-full font-mono text-sm border ${
                  scrolled
                    ? 'bg-gray-50 border-gray-200 text-gray-700'
                    : 'bg-white/10 border-white/20 text-white'
                }`}>
                  {formatAddress(account)}
                </div>
                <button
                  onClick={disconnectWallet}
                  className={`text-sm font-medium hover:underline ${scrolled ? 'text-gray-500' : 'text-white/80'}`}
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={connectWallet}
                disabled={isConnecting}
                className={`btn-modern flex items-center gap-2 ${
                  scrolled
                    ? 'bg-primary-600 text-white shadow-md hover:bg-primary-700'
                    : 'bg-white text-primary-900 hover:bg-gray-100'
                }`}
              >
                <FaWallet />
                <span>{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
              </button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className={`md:hidden p-2 ${scrolled ? 'text-gray-900' : 'text-white'}`}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <FaTimes size={24} /> : <FaBars size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 shadow-xl absolute w-full">
          <div className="px-6 py-4 space-y-2">
            <MobileNavLink to="/" label="Home" onClick={() => setMobileMenuOpen(false)} />
            <MobileNavLink to="/graveyards" label="Sanctums" onClick={() => setMobileMenuOpen(false)} />
            {account && <MobileNavLink to="/my-graves" label="My Deeds" onClick={() => setMobileMenuOpen(false)} />}
          </div>
        </div>
      )}
    </nav>
  );
};

const NavLink = ({ to, label, active, scrolled }) => (
  <Link
    to={to}
    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
      active
        ? (scrolled ? 'bg-primary-50 text-primary-700' : 'bg-white/20 text-white')
        : (scrolled ? 'text-gray-600 hover:bg-gray-50' : 'text-white/80 hover:bg-white/10 hover:text-white')
    }`}
  >
    {label}
  </Link>
);

const MobileNavLink = ({ to, label, onClick }) => (
  <Link to={to} onClick={onClick} className="block px-4 py-3 rounded-lg text-gray-600 hover:bg-gray-50 hover:text-primary-600 font-medium">
    {label}
  </Link>
);

export default NavbarModern;
