import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mountain, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollTo = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled ? 'bg-white/90 backdrop-blur-xl shadow-soft border-b border-border/50' : 'bg-transparent'
    }`}>
      <div className="max-w-7xl mx-auto px-4 lg:px-8">
        <div className="flex items-center justify-between h-16 lg:h-20">
          <Link to="/" className="flex items-center gap-2">
            <Mountain className={`w-6 h-6 ${scrolled ? 'text-primary' : 'text-white'}`} />
            <span className={`font-heading font-bold text-xl ${scrolled ? 'text-primary' : 'text-white'}`}>
              GUIDER-LANKA
            </span>
          </Link>

          <div className={`hidden lg:flex items-center gap-8 ${scrolled ? 'text-dark' : 'text-white'}`}>
            <button onClick={() => scrollTo('home')} className="text-sm font-medium hover:text-accent transition-colors">Home</button>
            <button onClick={() => scrollTo('how-it-works')} className="text-sm font-medium hover:text-accent transition-colors">How It Works</button>
            <button onClick={() => scrollTo('destinations')} className="text-sm font-medium hover:text-accent transition-colors">Destinations</button>
            <button onClick={() => scrollTo('faq')} className="text-sm font-medium hover:text-accent transition-colors">FAQ</button>
          </div>

          <div className="hidden lg:flex items-center gap-3">
            <Link to="/register/guide">
              <Button className="bg-primary hover:bg-primary-dark text-white rounded-full px-5">
                Register as Guide
              </Button>
            </Link>
            <Link to="/register/agency">
              <Button className="bg-accent hover:bg-accent-dark text-dark rounded-full px-5">
                Register as Agency
              </Button>
            </Link>
          </div>

          <button className="lg:hidden" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X className={`w-6 h-6 ${scrolled ? 'text-dark' : 'text-white'}`} /> : <Menu className={`w-6 h-6 ${scrolled ? 'text-dark' : 'text-white'}`} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-border p-4 space-y-3 shadow-lg">
          <button onClick={() => scrollTo('home')} className="block w-full text-left text-sm font-medium text-dark py-2">Home</button>
          <button onClick={() => scrollTo('how-it-works')} className="block w-full text-left text-sm font-medium text-dark py-2">How It Works</button>
          <button onClick={() => scrollTo('destinations')} className="block w-full text-left text-sm font-medium text-dark py-2">Destinations</button>
          <button onClick={() => scrollTo('faq')} className="block w-full text-left text-sm font-medium text-dark py-2">FAQ</button>
          <hr className="border-border" />
          <Link to="/register/guide" onClick={() => setMobileOpen(false)} className="block text-sm font-medium text-primary py-2">Register as Guide</Link>
          <Link to="/register/agency" onClick={() => setMobileOpen(false)} className="block text-sm font-medium text-accent py-2">Register as Agency</Link>
        </div>
      )}
    </nav>
  );
}
