import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, Search, User, LogOut, Package, Car, FileSpreadsheet, Wallet } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile } from '../types';
import { cn } from '../lib/utils';

import { auth, logout } from '../lib/firebase';

interface NavbarProps {
  user: UserProfile;
}

export default function Navbar({ user }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { name: 'Estoque', path: '/', icon: Car },
    { name: 'Busca Global', path: '/search', icon: Search },
    { name: 'Meus Lançamentos', path: '/cash', icon: Wallet },
    { name: 'Listas', path: '/excel', icon: FileSpreadsheet },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className="bg-surface border-b border-border-main sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center shadow-lg shadow-primary/20">
                <Package className="text-white w-6 h-6" />
              </div>
              <span className="text-xl font-bold text-primary tracking-tighter uppercase">Meu Ferro Velho</span>
            </Link>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-1">
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center space-x-2",
                  location.pathname === item.path
                    ? "text-primary bg-primary/10 border-r-4 border-primary"
                    : "text-text-secondary hover:text-primary hover:bg-gray-50"
                )}
              >
                <item.icon className="w-4 h-4" />
                <span className="uppercase tracking-widest text-[11px]">{item.name}</span>
              </Link>
            ))}
            <div className="h-6 w-[1px] bg-border-main mx-4" />
            <div className="flex items-center space-x-3 pr-4 border-r border-border-main mr-4 text-text-secondary">
              <span className="text-xs font-bold uppercase tracking-widest">{user.displayName.split(' ')[0]}</span>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-2 text-text-secondary hover:text-red-500 transition-colors uppercase tracking-widest text-[11px] font-bold"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair</span>
            </button>
          </div>

          {/* Mobile menu button (Three dots / Menu) */}
          <div className="md:hidden flex items-center space-x-4">
            <Link to="/search" className="text-gray-600 p-2">
              <Search className="w-6 h-6" />
            </Link>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-gray-600 hover:text-orange-500 p-2 focus:outline-none"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 md:hidden"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-64 bg-surface shadow-2xl z-50 md:hidden p-6 border-l border-border-main"
            >
              <div className="flex justify-between items-center mb-8">
                <span className="font-bold text-primary text-xs uppercase tracking-widest">Menu de Operações</span>
                <button onClick={() => setIsOpen(false)} className="text-text-secondary hover:text-primary transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex flex-col space-y-2">
                {menuItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      "flex items-center space-x-4 p-4 rounded-xl text-xs font-bold uppercase tracking-widest transition-all",
                      location.pathname === item.path
                        ? "text-primary bg-primary/10 border-r-4 border-primary"
                        : "text-text-secondary hover:bg-gray-50 hover:text-primary"
                    )}
                  >
                    <item.icon className="w-5 h-5" />
                    <span>{item.name}</span>
                  </Link>
                ))}
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-4 p-4 rounded-xl text-xs font-bold uppercase tracking-widest text-status-sold hover:bg-status-sold/5 transition-all mt-8 border border-transparent hover:border-status-sold/10"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Sair do Sistema</span>
                </button>
              </div>
              
              <div className="absolute bottom-10 left-6 right-6 flex items-center space-x-3 p-4 bg-gray-50 border border-border-main rounded-2xl">
                <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white font-bold shadow-lg shadow-primary/20">
                  {user.displayName.charAt(0)}
                </div>
                <div className="flex-1 truncate">
                  <p className="text-[10px] font-bold text-text-main truncate uppercase tracking-tight">{user.displayName}</p>
                  <p className="text-[9px] text-text-secondary truncate font-mono">{user.email}</p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </nav>
  );
}
