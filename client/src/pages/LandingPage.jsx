import React from 'react';
import { Link } from 'react-router-dom';
import { Ghost, Shield, Zap, Sparkles } from 'lucide-react';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-dark-bg text-text-primary flex flex-col relative overflow-hidden">
      {/* Background glowing orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary rounded-full blur-[150px] opacity-20 pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-accent-ghost rounded-full blur-[120px] opacity-20 pointer-events-none"></div>

      {/* Navbar */}
      <nav className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <Ghost className="w-8 h-8 text-primary" />
          <span className="text-xl font-bold tracking-tight">GhostChat</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-text-muted hover:text-white transition-colors font-medium">
            Log In
          </Link>
          <Link to="/signup" className="bg-primary hover:bg-primary-light text-white px-5 py-2.5 rounded-full font-medium transition-all shadow-lg hover:shadow-primary/25">
            Sign Up
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex items-center justify-center flex-col px-6 text-center z-10 mt-12 mb-20 animate-fade-in">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-dark-surface/80 border border-white/5 backdrop-blur-md mb-8">
          <Sparkles className="w-4 h-4 text-accent-green" />
          <span className="text-sm font-medium text-text-muted">Now with Signal-style encryption</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 max-w-4xl leading-tight">
          Private, fast, and <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent-ghost">
            completely yours.
          </span>
        </h1>
        
        <p className="text-lg md:text-xl text-text-muted max-w-2xl mb-10 leading-relaxed">
          The next generation chat platform for those who value privacy, speed, and aesthetics. Features Ghost Mode, E2E encryption, and real-time delivery tracking.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
          <Link to="/signup" className="w-full sm:w-auto bg-primary hover:bg-primary-light text-white px-8 py-4 rounded-full font-medium transition-all shadow-[0_0_20px_rgba(124,58,237,0.3)] hover:shadow-[0_0_30px_rgba(124,58,237,0.5)] flex items-center justify-center gap-2">
            Start Chatting <Ghost className="w-5 h-5" />
          </Link>
        </div>
      </main>

      {/* Features Grid */}
      <section className="w-full max-w-7xl mx-auto px-6 py-20 z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-panel p-8 rounded-2xl hover:bg-dark-surface transition-colors cursor-default">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-6">
              <Shield className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold mb-3">True E2E Encryption</h3>
            <p className="text-text-muted leading-relaxed">Server only sees encrypted ciphertext. Your private keys never leave your device.</p>
          </div>
          
          <div className="glass-panel p-8 rounded-2xl hover:bg-dark-surface transition-colors cursor-default">
            <div className="w-12 h-12 bg-accent-ghost/10 rounded-full flex items-center justify-center mb-6">
              <Ghost className="w-6 h-6 text-accent-ghost" />
            </div>
            <h3 className="text-xl font-semibold mb-3">Ghost Mode</h3>
            <p className="text-text-muted leading-relaxed">Vanish without a trace. Ephemeral messages route directly without DB persistence.</p>
          </div>
          
          <div className="glass-panel p-8 rounded-2xl hover:bg-dark-surface transition-colors cursor-default">
            <div className="w-12 h-12 bg-accent-green/10 rounded-full flex items-center justify-center mb-6">
              <Zap className="w-6 h-6 text-accent-green" />
            </div>
            <h3 className="text-xl font-semibold mb-3">Lightning Fast</h3>
            <p className="text-text-muted leading-relaxed">Powered by Socket.io for instant delivery, real-time typing indicators, and read receipts.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
