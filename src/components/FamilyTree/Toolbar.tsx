import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { LogIn, LogOut, TreesIcon, Share2, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

interface ToolbarProps {
  mainMemberName?: string;
}

export default function Toolbar({ mainMemberName }: ToolbarProps) {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({
      title: 'Link disalin!',
      description: 'Link silsilah keluarga telah disalin ke clipboard',
    });
  };

  const handleGoToAdmin = () => {
    navigate('/admin');
  };

  return (
    <div className="absolute top-4 left-4 right-4 z-10 flex justify-between items-center">
      <div className="flex items-center gap-3">
        <div className="glass px-4 py-2 rounded-xl flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
            <TreesIcon className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-foreground leading-tight">
              {mainMemberName ? `Silsilah ${mainMemberName}` : 'Silsilah Keluarga'}
            </h1>
            <p className="text-xs text-muted-foreground">
              Mode Pengunjung
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleShare}
          className="glass"
        >
          <Share2 className="h-4 w-4 mr-2" />
          Bagikan
        </Button>

        {isAdmin && (
          <Button
            onClick={handleGoToAdmin}
            size="sm"
            className="gradient-primary text-primary-foreground shadow-glow"
          >
            <Settings className="h-4 w-4 mr-2" />
            Admin Panel
          </Button>
        )}

        {user ? (
          <Button
            variant="outline"
            size="sm"
            onClick={signOut}
            className="glass"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Keluar
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/auth')}
            className="glass"
          >
            <LogIn className="h-4 w-4 mr-2" />
            Masuk
          </Button>
        )}
      </div>
    </div>
  );
}