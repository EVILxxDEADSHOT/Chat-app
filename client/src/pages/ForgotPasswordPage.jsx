import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ghost, Mail, Lock, Key, ArrowRight, Loader2, ArrowLeft, ShieldCheck } from 'lucide-react';
import { authAPI } from '../api/endpoints';
import toast from 'react-hot-toast';

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    uniqueId: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.email || !formData.uniqueId || !formData.newPassword) {
      return toast.error('Please fill in all fields');
    }

    if (formData.newPassword.length < 6) {
      return toast.error('Password must be at least 6 characters');
    }

    if (formData.newPassword !== formData.confirmPassword) {
      return toast.error('Passwords do not match');
    }

    setLoading(true);
    try {
      const { data } = await authAPI.resetPassword({
        email: formData.email,
        uniqueId: formData.uniqueId,
        newPassword: formData.newPassword,
      });
      
      toast.success(data.message || 'Password reset successfully!');
      setSuccess(true);
    } catch (error) {
      const msg = error.response?.data?.message || 'Failed to reset password';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-[-15%] left-[-15%] w-[45%] h-[45%] bg-accent-ghost rounded-full blur-[150px] opacity-10 pointer-events-none"></div>

      <div className="w-full max-w-md glass-panel p-8 sm:p-10 rounded-3xl z-10 animate-slide-up">
        <Link to="/login" className="inline-flex items-center gap-2 mb-8 hover:opacity-80 transition-opacity text-text-muted text-sm">
          <ArrowLeft className="w-4 h-4" /> Back to Login
        </Link>

        <div className="flex items-center gap-2 mb-4">
          <Ghost className="w-8 h-8 text-primary" />
          <span className="text-xl font-bold">GhostChat</span>
        </div>
        
        <h1 className="text-3xl font-bold mb-2">Reset Password</h1>

        {success ? (
          <div className="animate-fade-in">
            <div className="bg-accent-green/10 border border-accent-green/20 rounded-xl p-6 mb-6 text-center">
              <ShieldCheck className="w-10 h-10 text-accent-green mx-auto mb-3" />
              <h3 className="text-white font-semibold mb-2">Password Reset Successful!</h3>
              <p className="text-text-muted text-sm">Your password has been updated. You can now log in with your new password.</p>
            </div>
            <button
              onClick={() => navigate('/login')}
              className="w-full bg-primary hover:bg-primary-light text-white py-3.5 rounded-xl font-medium transition-all flex items-center justify-center gap-2"
            >
              Go to Login <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <>
            <p className="text-text-muted mb-4 text-sm">
              Enter your email and Unique ID to verify your identity, then set a new password.
            </p>

            <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 mb-6 flex items-start gap-3">
              <Key className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <p className="text-xs text-primary-light leading-relaxed">
                Your <strong>Unique ID</strong> was shown on your dashboard after signup (e.g. <code className="bg-white/10 px-1 rounded">GC-XXXX-XXXX</code>). It's your identity proof.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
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
                <label className="text-sm font-medium text-text-muted pl-1">Your Unique ID</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Key className="h-5 w-5 text-text-muted" />
                  </div>
                  <input 
                    type="text" 
                    name="uniqueId"
                    value={formData.uniqueId}
                    onChange={handleChange}
                    className="w-full bg-dark-bg border border-white/10 rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-white placeholder:text-white/20 font-mono"
                    placeholder="GC-XXXX-XXXX"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-text-muted pl-1">New Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-text-muted" />
                  </div>
                  <input 
                    type="password" 
                    name="newPassword"
                    value={formData.newPassword}
                    onChange={handleChange}
                    className="w-full bg-dark-bg border border-white/10 rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-white placeholder:text-white/20"
                    placeholder="At least 6 characters"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-text-muted pl-1">Confirm Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-text-muted" />
                  </div>
                  <input 
                    type="password" 
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="w-full bg-dark-bg border border-white/10 rounded-xl py-3 pl-11 pr-4 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-white placeholder:text-white/20"
                    placeholder="Re-enter your new password"
                  />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-primary hover:bg-primary-light text-white py-3.5 rounded-xl font-medium transition-all shadow-[0_0_15px_rgba(124,58,237,0.2)] hover:shadow-[0_0_25px_rgba(124,58,237,0.4)] flex items-center justify-center gap-2 mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                  <>Reset Password <ArrowRight className="w-5 h-5" /></>
                )}
              </button>
            </form>
          </>
        )}

        <p className="mt-8 text-center text-sm text-text-muted">
          Remember your password? <Link to="/login" className="text-primary hover:text-primary-light font-medium transition-colors">Log in</Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
