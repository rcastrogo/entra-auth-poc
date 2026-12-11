import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';
import { LogIn, LogOut } from 'lucide-react';

export default function AuthToggle({ className }) {
  const { user } = useAuth();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleClick = () => {
    if (user) {
      logout();
    } else {
      navigate('/login');
    }
  };

  const label = user ? 'Cerrar sesión' : 'Iniciar sesión';

  return (
    <button
      type="button"
      onClick={handleClick}
      title={label}
      aria-label={label}
      aria-pressed={!!user}
      className={cn(
        'relative grid size-9 place-items-center rounded-full border bg-card text-card-foreground',
        'transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring',
        className,
      )}
    >
      <LogIn
        className={cn(
          'absolute size-4 transition-all duration-300',
          !user ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0',
        )}
      />
      <LogOut
        className={cn(
          'absolute size-4 transition-all duration-300',
          user ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0',
        )}
      />
    </button>
  );
}
