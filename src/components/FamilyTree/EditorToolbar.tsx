import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { Plus, ArrowLeft, Share2, Check, Clock, TreesIcon, Undo2, Redo2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

interface EditorToolbarProps {
  onAddMember: () => void;
  onBack: () => void;
  hasUnsavedChanges: boolean;
  lastSavedAt: Date | null;
  mainMemberName?: string;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
}

export default function EditorToolbar({
  onAddMember,
  onBack,
  hasUnsavedChanges,
  lastSavedAt,
  mainMemberName,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
}: EditorToolbarProps) {
  const { toast } = useToast();

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href.replace('/admin/editor', '/viewer'));
    toast({
      title: 'Link disalin!',
      description: 'Link silsilah keluarga telah disalin ke clipboard',
    });
  };

  return (
    <div className="absolute top-4 left-4 right-4 z-10 flex justify-between items-center">
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={onBack}
          className="glass"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Kembali
        </Button>
        
        <div className="glass px-4 py-2 rounded-xl flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
            <TreesIcon className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-foreground leading-tight">
              {mainMemberName ? `Silsilah ${mainMemberName}` : 'Silsilah Baru'}
            </h1>
            <p className="text-xs text-muted-foreground">Mode Editor</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Undo/Redo buttons */}
        <Button
          size="icon"
          variant="outline"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo posisi (Ctrl+Z)"
          className="glass"
        >
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo posisi (Ctrl+Y)"
          className="glass"
        >
          <Redo2 className="h-4 w-4" />
        </Button>

        {/* Save Status Indicator */}
        <div className="glass px-3 py-2 rounded-lg flex items-center gap-2">
          {hasUnsavedChanges ? (
            <>
              <Clock className="h-4 w-4 text-amber-500 animate-pulse" />
              <span className="text-sm text-amber-500">Menyimpan...</span>
            </>
          ) : lastSavedAt ? (
            <>
              <Check className="h-4 w-4 text-green-500" />
              <span className="text-sm text-muted-foreground">
                Tersimpan {format(lastSavedAt, 'HH:mm', { locale: localeId })}
              </span>
            </>
          ) : (
            <>
              <Check className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Tersimpan</span>
            </>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleShare}
          className="glass"
        >
          <Share2 className="h-4 w-4 mr-2" />
          Bagikan
        </Button>

        {/* Connection mode removed per request */}

        <Button
          onClick={onAddMember}
          size="sm"
          className="gradient-primary text-primary-foreground shadow-glow"
        >
          <Plus className="h-4 w-4 mr-2" />
          Tambah Anggota
        </Button>
      </div>
    </div>
  );
}
