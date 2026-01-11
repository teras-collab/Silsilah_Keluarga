import { useState, useCallback, useMemo, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { familyListsAPI, membersAPI } from '@/lib/api';
import {
  FamilyTreeCanvas,
  MemberDetailModal,
  MemberFormModal,
  DeleteConfirmDialog,
} from '@/components/FamilyTree';
import EditorToolbar from '@/components/FamilyTree/EditorToolbar';
import { useFamilyData } from '@/hooks/useFamilyTreeData';
import type { FamilyMember, FamilyList } from '@/types/database';
import { Loader2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export default function Editor() {
  const { user, isAdmin, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [familyLists, setFamilyLists] = useState<FamilyList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string | null>(
    searchParams.get('list') || null
  );
  const [newListName, setNewListName] = useState('');
  const [isLoadingLists, setIsLoadingLists] = useState(true);

  const {
    members,
    relationships,
    connections,
    isLoading,
    addMember,
    updateMember,
    updateMemberPosition,
    deleteMember,
    addConnection,
    deleteConnection,
    refetch,
  } = useFamilyData(selectedListId);

  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);
  const [editingMember, setEditingMember] = useState<FamilyMember | null>(null);
  const [deletingMember, setDeletingMember] = useState<FamilyMember | null>(null);
  
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  // Connection mode removed — keep onConnect (drag) behavior only
  // Fetch family lists
  useEffect(() => {
    const loadFamilyLists = async () => {
      try {
        setIsLoadingLists(true);
        const lists = await familyListsAPI.getAll();
        setFamilyLists(lists);
        
        // Get list ID from URL or use first list
        const urlListId = searchParams.get('list');
        if (urlListId && lists.find(l => l.id === urlListId)) {
          setSelectedListId(urlListId);
        } else if (lists.length > 0 && !selectedListId) {
          const firstListId = lists[0].id;
          setSelectedListId(firstListId);
          setSearchParams({ list: firstListId }, { replace: true });
        }
      } catch (error) {
        console.error('Error loading family lists:', error);
      } finally {
        setIsLoadingLists(false);
      }
    };
    loadFamilyLists();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update URL when list changes manually (not from initial load)
  const handleListChange = (listId: string) => {
    setSelectedListId(listId);
    setSearchParams({ list: listId }, { replace: true });
  };

  // Position history for undo/redo
  type PositionHistory = { id: string; x: number; y: number }[];
  const [positionHistory, setPositionHistory] = useState<PositionHistory[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isUndoRedoing, setIsUndoRedoing] = useState(false);

  // Initialize position history when members are loaded
  useEffect(() => {
    if (members.length > 0 && positionHistory.length === 0) {
      const initialPositions: PositionHistory = members.map(m => ({
        id: m.id,
        x: m.position_x,
        y: m.position_y,
      }));
      setPositionHistory([initialPositions]);
      setHistoryIndex(0);
    }
  }, [members, positionHistory.length]);

  // Get main member for display
  const mainMember = useMemo(() => {
    return members.find(m => m.is_main) || members[0] || null;
  }, [members]);

  // Auto-position algorithm - place new members at diagram center
  const calculateAutoPosition = (newMemberData: Omit<FamilyMember, 'id' | 'created_at' | 'updated_at'>, allMembers: FamilyMember[]): { x: number; y: number } => {
    // Place new member at center coordinates in the flow canvas (0,0 is typically center)
    return { x: 0, y: 0 };
  };

  // Save position to history
  const savePositionHistory = useCallback(() => {
    const currentPositions: PositionHistory = members.map(m => ({
      id: m.id,
      x: m.position_x,
      y: m.position_y,
    }));
    
    // Remove any future history if we're in the middle
    const newHistory = positionHistory.slice(0, historyIndex + 1);
    newHistory.push(currentPositions);
    setPositionHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [members, positionHistory, historyIndex]);

  // Undo/Redo handlers - define early for useEffect
  const handleUndo = useCallback(async () => {
    if (historyIndex > 0) {
      setIsUndoRedoing(true);
      const newIndex = historyIndex - 1;
      const positions = positionHistory[newIndex];
      
      // Batch update all positions to avoid race conditions
      try {
        await Promise.all(
          positions.map(pos => membersAPI.update(pos.id, { position_x: pos.x, position_y: pos.y }))
        );
        // Reload members to get updated positions
        await refetch();
        setHistoryIndex(newIndex);
        setLastSavedAt(new Date());
      } catch (error) {
        console.error('Error during undo:', error);
      } finally {
        setIsUndoRedoing(false);
      }
    }
  }, [historyIndex, positionHistory, refetch]);

  const handleRedo = useCallback(async () => {
    if (historyIndex < positionHistory.length - 1) {
      setIsUndoRedoing(true);
      const newIndex = historyIndex + 1;
      const positions = positionHistory[newIndex];
      
      // Batch update all positions to avoid race conditions
      try {
        await Promise.all(
          positions.map(pos => membersAPI.update(pos.id, { position_x: pos.x, position_y: pos.y }))
        );
        // Reload members to get updated positions
        await refetch();
        setHistoryIndex(newIndex);
        setLastSavedAt(new Date());
      } catch (error) {
        console.error('Error during redo:', error);
      } finally {
        setIsUndoRedoing(false);
      }
    }
  }, [historyIndex, positionHistory, refetch]);

  // Auth protection
  useEffect(() => {
    if (!authLoading && (!user || !isAdmin)) {
      navigate('/auth');
    }
  }, [user, isAdmin, authLoading, navigate]);

  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo]);

  const handleSelectMember = useCallback((member: FamilyMember) => {
    setSelectedMember(member);
    setIsDetailOpen(true);
  }, []);

  const handlePositionChange = useCallback(
    async (id: string, x: number, y: number) => {
      // Don't save history if we're in undo/redo operation
      if (!isUndoRedoing && positionHistory.length > 0) {
        savePositionHistory();
      }
      
      setHasUnsavedChanges(true);
      const success = await updateMemberPosition(id, x, y);
      if (success) {
        setHasUnsavedChanges(false);
        setLastSavedAt(new Date());
      }
    },
    [updateMemberPosition, savePositionHistory, positionHistory.length, isUndoRedoing]
  );

  const handleAddMember = () => {
    if (!selectedListId) {
      alert('Pilih atau buat daftar keluarga terlebih dahulu');
      return;
    }
    setEditingMember(null);
    setIsFormOpen(true);
  };

  const handleEditMember = (member: FamilyMember) => {
    setIsDetailOpen(false);
    setEditingMember(member);
    setIsFormOpen(true);
  };

  const handleDeleteMember = (member: FamilyMember) => {
    setIsDetailOpen(false);
    setDeletingMember(member);
    setIsDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (deletingMember) {
      await deleteMember(deletingMember.id);
      setDeletingMember(null);
      setIsDeleteOpen(false);
      setLastSavedAt(new Date());
    }
  };

  const handleSaveMember = async (member: Omit<FamilyMember, 'id' | 'created_at' | 'updated_at'>) => {
    // If creating a new family tree (no mainMemberId) and this is the first member,
    // automatically set it as the main member
    const memberToSave = {
      ...member,
       is_main: members.length === 0 ? true : false,
    };

    const result = await addMember(memberToSave);
    if (result) {
      setLastSavedAt(new Date());
      
      // Auto-position new members
      const { x, y } = calculateAutoPosition(memberToSave, members);
      await updateMemberPosition(result.id, x, y);
      savePositionHistory();
    }
    return result;
  };

  const handleUpdateMember = async (id: string, updates: Partial<FamilyMember>) => {
    const result = await updateMember(id, updates);
    if (result) {
      setLastSavedAt(new Date());
    }
    return result;
  };

  // connection toggle removed

  const handleCreateConnection = async (
    fromId: string,
    toId: string,
    relationshipId?: string,
    sourceHandle?: string | null,
    targetHandle?: string | null
  ) => {
    // Only create when both endpoints exist (drag-to-connect)
    if (fromId && toId && selectedListId) {
      const result = await addConnection({
        family_list_id: selectedListId,
        member_id: fromId,
        related_member_id: toId,
        relationship_id: relationshipId || null,
        source_handle: sourceHandle || null,
        target_handle: targetHandle || null,
        position_x: 0,
        position_y: 0,
      });

      if (result) {
        setLastSavedAt(new Date());
      }
    }
  };

  const handleBackToAdmin = () => {
    navigate('/admin');
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-muted-foreground">Memuat editor...</p>
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return null;
  }

  return (
    <>
      <Helmet>
        <title>Editor Silsilah - {mainMember?.name || 'Baru'}</title>
        <meta name="description" content="Editor diagram silsilah keluarga" />
      </Helmet>

      <div className="h-screen w-screen overflow-hidden bg-background relative">
        

        <EditorToolbar
          onAddMember={handleAddMember}
          onBack={handleBackToAdmin}
          hasUnsavedChanges={hasUnsavedChanges}
          lastSavedAt={lastSavedAt}
          mainMemberName={mainMember?.name}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={historyIndex > 0}
          canRedo={historyIndex < positionHistory.length - 1}
        />

        {/* Connection mode removed */}

        <FamilyTreeCanvas
          members={members}
          connections={connections}
          relationships={relationships}
          onSelectMember={handleSelectMember}
          onPositionChange={handlePositionChange}
          
          onCreateConnection={handleCreateConnection}
          onDeleteConnection={deleteConnection}
        />

        <MemberDetailModal
          member={selectedMember}
          allMembers={members}
          connections={connections}
          relationships={relationships}
          isOpen={isDetailOpen}
          onClose={() => setIsDetailOpen(false)}
          onEdit={handleEditMember}
          onDelete={handleDeleteMember}
        />

        <MemberFormModal
          member={editingMember}
          allMembers={members}
          relationships={relationships}
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false);
            setEditingMember(null);
          }}
          onSave={handleSaveMember}
          onUpdate={handleUpdateMember}
        />

        <DeleteConfirmDialog
          member={deletingMember}
          isOpen={isDeleteOpen}
          onClose={() => {
            setIsDeleteOpen(false);
            setDeletingMember(null);
          }}
          onConfirm={handleConfirmDelete}
        />
      </div>
    </>
  );
}
