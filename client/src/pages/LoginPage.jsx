import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ghost, Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { authAPI } from '../api/endpoints';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

const LoginPage = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      return toast.error('Please fill in all fields');
    }

    setLoading(true);
    try {
      const { data } = await authAPI.login(formData);
      // Wait, we generate keys on signup. On login, if user switches device, they need their private key.
      // For this prototype, we'll retrieve whatever private_key is in localstorage.
      // E2E encryption on web is hard across devices without a secure sync mechanism.
      setAuth(data.data.user, data.data.token, null);
      
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (error) {
      const errorData = error.response?.data;
      if (errorData?.errors && errorData.errors.length > 0) {
        // Backend express-validator errors array
        toast.error(errorData.errors[0].message);
      } else {
        toast.error(errorData?.message || 'Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[50%] bg-primary rounded-full blur-[150px] opacity-10 pointer-events-none"></div>

      <div className="w-full max-w-md glass-panel p-8 sm:p-10 rounded-3xl z-10 animate-slide-up">
        <Link to="/" className="inline-flex items-center gap-2 mb-8 hover:opacity-80 transition-opacity">
          <Ghost className="w-8 h-8 text-primary" />
          <span className="text-xl font-bold">GhostChat</span>
        </Link>
        
        <h1 className="text-3xl font-bold mb-2">Welcome back</h1>
        <p className="text-text-muted mb-8">Enter your credentials to access your account.</p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-medium text-text-muted pl-1">Email Address</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-text-muted" />
              </div>
              <input 
                type="email" 
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full bg-dark-bg border border-white/10 rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-white placeholder:text-white/20"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <label className="text-sm font-medium text-text-muted">Password</label>
              <Link to="/forgot-password" className="text-xs text-primary hover:text-primary-light transition-colors">Forgot password?</Link>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-text-muted" />
              </div>
              <input 
                type="password" 
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full bg-dark-bg border border-white/10 rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-white placeholder:text-white/20"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-primary hover:bg-primary-light text-white py-3.5 rounded-xl font-medium transition-all shadow-[0_0_15px_rgba(124,58,237,0.2)] hover:shadow-[0_0_25px_rgba(124,58,237,0.4)] flex items-center justify-center gap-2 mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
              <>Sign In <ArrowRight className="w-5 h-5" /></>
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-sm text-text-muted">
          Don't have an account? <Link to="/signup" className="text-primary hover:text-primary-light font-medium transition-colors">Sign up</Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
