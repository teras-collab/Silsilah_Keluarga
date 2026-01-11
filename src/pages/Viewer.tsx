import { useState, useCallback, useMemo, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  FamilyTreeCanvas,
  MemberDetailModal,
} from '@/components/FamilyTree';
import { useFamilyData } from '@/hooks/useFamilyTreeData';
import type { FamilyMember } from '@/types/database';
import { Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Viewer() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const listId = searchParams.get('list');
  const { members, connections, relationships, isLoading } = useFamilyData(listId);

  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const handleSelectMember = useCallback((member: FamilyMember) => {
    setSelectedMember(member);
    setIsDetailOpen(true);
  }, []);

  // Read-only view - no position changes for visitors
  const handlePositionChange = useCallback(() => {}, []);

  // Get main member info for display
  const mainMember = useMemo(() => {
    return members.find(m => m.is_main) || members[0] || null;
  }, [members]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-muted-foreground">Memuat silsilah keluarga...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Silsilah Keluarga - {mainMember?.name || 'Viewer'}</title>
        <meta
          name="description"
          content="Visualisasi diagram silsilah keluarga"
        />
      </Helmet>

      <div className="h-screen w-screen overflow-hidden bg-background relative">
        <div className="absolute top-4 left-4 z-10">
          {isAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/admin')}
              className="glass"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Kembali ke Admin
            </Button>
          )}
        </div>

        <FamilyTreeCanvas
          members={members}
          connections={connections}
          relationships={relationships}
          onSelectMember={handleSelectMember}
          onPositionChange={handlePositionChange}
        />

        <MemberDetailModal
          member={selectedMember}
          allMembers={members}
          connections={connections}
          relationships={relationships}
          isOpen={isDetailOpen}
          onClose={() => setIsDetailOpen(false)}
        />
      </div>
    </>
  );
}
