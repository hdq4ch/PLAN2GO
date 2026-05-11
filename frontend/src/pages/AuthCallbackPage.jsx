import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const token = searchParams.get('token');
    if (token) {
      sessionStorage.setItem('accessToken', token);
      // Fetch user profile after storing token
      import('../services/api').then(({ default: api }) => {
        api.get('/auth/me').then(({ data }) => {
          toast.success(`Welcome, ${data.data.name}! ✈️`);
          navigate('/dashboard', { replace: true });
        }).catch(() => {
          sessionStorage.removeItem('accessToken');
          toast.error('Authentication failed');
          navigate('/login', { replace: true });
        });
      });
    } else {
      toast.error('OAuth failed. Please try again.');
      navigate('/login', { replace: true });
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      <p className="text-slate-400 animate-pulse">Completing sign-in...</p>
    </div>
  );
}
