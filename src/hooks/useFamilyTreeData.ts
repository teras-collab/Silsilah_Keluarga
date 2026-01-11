import { useState, useEffect, useCallback } from 'react';
import { membersAPI, relationshipsAPI, connectionsAPI } from '@/lib/api';
import axios from 'axios';
import type { FamilyMember, FamilyRelationship, FamilyConnection } from '@/types/database';
import { useToast } from './use-toast';

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    return (error.response?.data as { error?: string } | undefined)?.error || fallback;
  }
  if (error instanceof Error) {
    return error.message || fallback;
  }
  return fallback;
};

export function useFamilyData(familyListId?: string | null) {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [relationships, setRelationships] = useState<FamilyRelationship[]>([]);
  const [connections, setConnections] = useState<FamilyConnection[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const fetchMembers = useCallback(async () => {
    if (!familyListId) {
      setMembers([]);
      return;
    }
    
    try {
      setIsLoading(true);
      // Use a public axios client for viewer reads so unauthenticated users
      // can access the viewer without being redirected on 401.
      const publicClient = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });
      const { data } = await publicClient.get(`/members`, { params: { family_list_id: familyListId } });
      // membersAPI returns the array directly; keep same shape
      const dataMembers = data;
      setMembers(dataMembers);
    } catch (error: unknown) {
      console.error('Error fetching members:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: getErrorMessage(error, 'Gagal memuat data anggota keluarga'),
      });
    } finally {
      setIsLoading(false);
    }
  }, [familyListId, toast]);

  const fetchRelationships = useCallback(async () => {
    try {
      const publicClient = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });
      const { data } = await publicClient.get('/relationships');
      setRelationships(data);
    } catch (error: unknown) {
      console.error('Error fetching relationships:', error);
    }
  }, []);

  const fetchConnections = useCallback(async () => {
    if (!familyListId) {
      setConnections([]);
      return;
    }
    
    try {
      const publicClient = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });
      const { data } = await publicClient.get(`/connections?family_list_id=${familyListId}`);
      setConnections(data);
    } catch (error: unknown) {
      console.error('Error fetching connections:', error);
    }
  }, [familyListId]);

  useEffect(() => {
    fetchMembers();
    fetchRelationships();
    fetchConnections();
  }, [fetchMembers, fetchRelationships, fetchConnections]);

  const addMember = async (memberData: Omit<FamilyMember, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const newMember = await membersAPI.create({
        ...memberData,
        family_list_id: familyListId,
      });
      setMembers(prev => [...prev, newMember]);
      await fetchMembers();
      toast({
        title: 'Berhasil',
        description: 'Anggota keluarga berhasil ditambahkan',
      });
      return newMember;
    } catch (error: unknown) {
      console.error('Error adding member:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: getErrorMessage(error, 'Gagal menambahkan anggota keluarga'),
      });
      return null;
    }
  };

  const updateMember = async (id: string, updates: Partial<FamilyMember>) => {
    try {
      const updated = await membersAPI.update(id, updates);
      setMembers(prev => prev.map(m => m.id === id ? updated : m));
      await fetchMembers();
      toast({
        title: 'Berhasil',
        description: 'Data anggota berhasil diperbarui',
      });
      return updated;
    } catch (error: unknown) {
      console.error('Error updating member:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: getErrorMessage(error, 'Gagal memperbarui data anggota'),
      });
      return null;
    }
  };

  const updateMemberPosition = async (id: string, x: number, y: number) => {
    try {
      await membersAPI.update(id, { position_x: x, position_y: y });
      setMembers(prev => prev.map(m => 
        m.id === id ? { ...m, position_x: x, position_y: y } : m
      ));
      return true;
    } catch (error: unknown) {
      console.error('Error updating position:', error);
      return false;
    }
  };

  const deleteMember = async (id: string) => {
    const memberToDelete = members.find(member => member.id === id);
    if (memberToDelete?.is_main && members.length > 1) {
      toast({
        variant: 'destructive',
        title: 'Tidak diizinkan',
        description: 'Aktor utama tidak bisa dihapus jika anggota lebih dari satu.',
      });
      return false;
    }

    try {
      await membersAPI.delete(id);
      setMembers(prev => prev.filter(m => m.id !== id));
      toast({
        title: 'Berhasil',
        description: 'Anggota keluarga berhasil dihapus',
      });
      return true;
    } catch (error: unknown) {
      console.error('Error deleting member:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: getErrorMessage(error, 'Gagal menghapus anggota keluarga'),
      });
      return false;
    }
  };

  const addConnection = async (connectionData: Omit<FamilyConnection, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const newConnection = await connectionsAPI.create({
        ...connectionData,
        family_list_id: familyListId,
      });
      setConnections(prev => [...prev, newConnection]);
   
      return newConnection;
    } catch (error: unknown) {
      console.error('Error adding connection:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: getErrorMessage(error, 'Gagal menambahkan hubungan'),
      });
      return null;
    }
  };

  const deleteConnection = async (id: string) => {
    try {
      await connectionsAPI.delete(id);
      setConnections(prev => prev.filter(c => c.id !== id));
     
      return true;
    } catch (error: unknown) {
      console.error('Error deleting connection:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: getErrorMessage(error, 'Gagal menghapus hubungan'),
      });
      return false;
    }
  };

  return {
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
    refetch: fetchMembers,
    fetchRelationships,
  };
}
