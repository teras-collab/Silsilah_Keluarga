import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import { familyListsAPI } from '@/lib/api';
import type { FamilyList } from '@/types/database';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Eye,
  Edit,
  Trash2,
  Loader2,
  Users,
  Plus,
} from 'lucide-react';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';

export default function Admin() {
  const navigate = useNavigate();
  const { toast } = useToast();
  type FamilyListWithCount = FamilyList & { member_count?: number };
  const [familyLists, setFamilyLists] = useState<FamilyListWithCount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingList, setDeletingList] = useState<FamilyListWithCount | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const fetchFamilyLists = async () => {
      try {
        const lists = await familyListsAPI.getAll();
        setFamilyLists(lists);
      } catch (error) {
        console.error('Error fetching family lists:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Gagal memuat daftar keluarga',
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchFamilyLists();
  }, [toast]);

  const handleCreateNew = async () => {
    // Open modal dialog instead of using native prompt
    setIsCreateOpen(true);
  };

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleConfirmCreate = async () => {
    const name = newListName.trim();
    if (!name) return;

    setIsCreating(true);
    try {
      const newList = await familyListsAPI.create(name);
      setFamilyLists(prev => [newList, ...prev]);
      setIsCreateOpen(false);
      setNewListName('');
      navigate(`/admin/editor?list=${newList.id}`);
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Gagal membuat daftar keluarga',
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleViewDiagram = (listId: string) => {
    navigate(`/viewer?list=${listId}`);
  };

  const handleEditDiagram = (listId: string) => {
    navigate(`/admin/editor?list=${listId}`);
  };

  const handleDeleteClick = (list: FamilyListWithCount) => {
    setDeletingList(list);
    setIsDeleteOpen(true);
  };

  // Edit list (metadata) modal
  const [editList, setEditList] = useState<FamilyListWithCount | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const handleOpenEdit = (list: FamilyListWithCount) => {
    setEditList(list);
    setEditName(list.name);
    setIsEditOpen(true);
  };

  const handleConfirmEdit = async () => {
    if (!editList) return;
    const name = editName.trim();
    if (!name) return;

    setIsEditing(true);
    try {
      const updated = await familyListsAPI.update(editList.id, name);
      setFamilyLists((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      setIsEditOpen(false);
      setEditList(null);
      setEditName('');
      toast({ title: 'Berhasil', description: 'Daftar keluarga diperbarui' });
    } catch (error) {
      console.error('Error updating list:', error);
      toast({ variant: 'destructive', title: 'Error', description: 'Gagal memperbarui daftar keluarga' });
    } finally {
      setIsEditing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingList) return;

    setIsDeleting(true);

    try {
      await familyListsAPI.delete(deletingList.id);
      setFamilyLists(prev => prev.filter(list => list.id !== deletingList.id));
      
      toast({
        title: 'Berhasil',
        description: 'Daftar keluarga berhasil dihapus',
      });
    } catch (error) {
      console.error('Error deleting family list:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Gagal menghapus daftar keluarga',
      });
    } finally {
      setIsDeleting(false);
      setIsDeleteOpen(false);
      setDeletingList(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="text-muted-foreground">Memuat...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Admin - Silsilah Keluarga</title>
        <meta name="description" content="Halaman administrasi silsilah keluarga" />
      </Helmet>

      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold tracking-tight">
            Daftar Silsilah Keluarga
          </h2>
          <Button onClick={handleCreateNew} className="gradient-primary text-primary-foreground">
            <Plus className="h-4 w-4 mr-2" />
            Buat Silsilah Baru
          </Button>
        </div>

        {familyLists.length === 0 ? (
          <div className="glass rounded-xl p-12 text-center">
            <Users className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Belum Ada Daftar Keluarga
            </h3>
            <p className="text-muted-foreground mb-6">
              Mulai dengan membuat daftar keluarga pertama
            </p>
            <Button onClick={handleCreateNew} className="gradient-primary text-primary-foreground">
              <Plus className="h-4 w-4 mr-2" />
              Buat Daftar Baru
            </Button>
          </div>
        ) : (
          <div className="glass rounded-xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">#</TableHead>
                  <TableHead>Nama Daftar</TableHead>
                  <TableHead>Terakhir Diubah</TableHead>
                  <TableHead className="text-center">Jumlah Anggota</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {familyLists.map((list, index) => (
                  <TableRow key={list.id}>
                    <TableCell className="font-medium text-muted-foreground">
                      {index + 1}
                    </TableCell>
                    <TableCell>
                      <span className="font-medium text-foreground">
                        {list.name}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(list.updated_at), 'd MMM yyyy, HH:mm', { locale: localeId })}
                    </TableCell>
                    <TableCell className="text-center font-medium text-foreground text-slate-100"><span className='bg-blue-600 rounded-sm px-2 py-1'>{list.member_count ?? 0}</span></TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewDiagram(list.id)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleOpenEdit(list)}
                          className="outline"
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleEditDiagram(list.id)}
                          className="gradient-primary text-primary-foreground"
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Edit Diagram
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteClick(list)}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                       
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus Daftar Keluarga?</AlertDialogTitle>
              <AlertDialogDescription>
                Anda akan menghapus daftar "{deletingList?.name}" beserta semua anggota keluarga di dalamnya.
                <br />
                <br />
                <span className="font-semibold text-destructive">
                  Tindakan ini tidak dapat dibatalkan.
                </span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="bg-destructive hover:bg-destructive/90"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Menghapus...
                  </>
                ) : (
                  'Hapus'
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Create New List Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Buat Daftar Keluarga Baru</DialogTitle>
            <DialogDescription>Masukkan nama daftar keluarga yang akan dibuat.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-list-name">Nama Daftar</Label>
              <Input
                id="new-list-name"
                placeholder="Contoh: Keluarga Budi"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                disabled={isCreating}
              />
            </div>
          </div>

          <div className="flex gap-3 justify-end mt-6">
            <Button variant="outline" onClick={() => setIsCreateOpen(false)} disabled={isCreating}>
              Batal
            </Button>
            <Button onClick={handleConfirmCreate} disabled={isCreating || !newListName.trim()}>
              {isCreating ? 'Membuat...' : 'Buat'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* Edit List Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Daftar Keluarga</DialogTitle>
            <DialogDescription>Ubah nama daftar keluarga.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-list-name">Nama Daftar</Label>
              <Input
                id="edit-list-name"
                placeholder="Nama daftar"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                disabled={isEditing}
              />
            </div>
          </div>

          <div className="flex gap-3 justify-end mt-6">
            <Button variant="outline" onClick={() => setIsEditOpen(false)} disabled={isEditing}>
              Batal
            </Button>
            <Button onClick={handleConfirmEdit} disabled={isEditing || !editName.trim()}>
              {isEditing ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
