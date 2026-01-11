import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Trash2, Plus, Edit2, Loader2 } from 'lucide-react';
import type { FamilyRelationship } from '@/types/database';
import { useFamilyData } from '@/hooks/useFamilyTreeData';
import { relationshipsAPI } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export default function RelationshipsManager() {
  const { relationships, fetchRelationships } = useFamilyData();
  const [localRelationships, setLocalRelationships] = useState<FamilyRelationship[]>(relationships);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedRelationship, setSelectedRelationship] = useState<FamilyRelationship | null>(null);
  const [type, setType] = useState('');
  const [label, setLabel] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    const load = async () => {
      if (typeof fetchRelationships === 'function') {
        try {
          await fetchRelationships();
        } catch (e) {
          console.error('fetchRelationships failed', e);
        }
      } else {
        // fallback to calling API directly
        try {
          const data = await relationshipsAPI.getAll();
          setLocalRelationships(data);
        } catch (e) {
          console.error('relationshipsAPI.getAll failed', e);
        }
      }
    };

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setLocalRelationships(relationships);
  }, [relationships]);

  const handleOpenDialog = (relationship?: FamilyRelationship) => {
    if (relationship) {
      setSelectedRelationship(relationship);
      setType(relationship.type);
      setLabel(relationship.label);
    } else {
      setSelectedRelationship(null);
      setType('');
      setLabel('');
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setSelectedRelationship(null);
    setType('');
    setLabel('');
  };

  const handleSubmit = async () => {
    if (!type.trim() || !label.trim()) return;

    setIsLoading(true);
    try {
      if (selectedRelationship) {
        // Update existing
        const updated = await relationshipsAPI.update(selectedRelationship.id, { type, label });
        setLocalRelationships(prev => prev.map(r => (r.id === updated.id ? updated : r)));
        toast({ title: 'Berhasil', description: 'Hubungan diperbarui' });
      } else {
        // Create new
        const created = await relationshipsAPI.create({ type, label });
        setLocalRelationships(prev => [created, ...prev]);
        toast({ title: 'Berhasil', description: 'Hubungan baru ditambahkan' });
      }
      handleCloseDialog();
      if (typeof fetchRelationships === 'function') await fetchRelationships();
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedRelationship) return;

    setIsLoading(true);
    try {
      await relationshipsAPI.delete(selectedRelationship.id);
      setLocalRelationships(prev => prev.filter(r => r.id !== selectedRelationship.id));
      setIsDeleteDialogOpen(false);
      toast({ title: 'Berhasil', description: 'Hubungan dihapus' });
      if (typeof fetchRelationships === 'function') await fetchRelationships();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Master Data Hubungan Keluarga</h2>
        <Button onClick={() => handleOpenDialog()} className="gap-2">
          <Plus className="w-4 h-4" />
          Tambah Hubungan
        </Button>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tipe</TableHead>
              <TableHead>Label</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
              {localRelationships.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                  Tidak ada data hubungan
                </TableCell>
              </TableRow>
            ) : (
              localRelationships.map((rel) => (
                <TableRow key={rel.id}>
                  <TableCell className="font-mono text-sm">{rel.type}</TableCell>
                  <TableCell>{rel.label}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDialog(rel)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedRelationship(rel);
                          setIsDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Dialog Add/Edit */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {selectedRelationship ? 'Edit Hubungan' : 'Tambah Hubungan Baru'}
            </DialogTitle>
            <DialogDescription>
              {selectedRelationship
                ? 'Ubah informasi jenis hubungan keluarga'
                : 'Buat jenis hubungan keluarga baru'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="type">Tipe (code)</Label>
              <Input
                id="type"
                placeholder="e.g., ayah, ibu, anak"
                value={type}
                onChange={(e) => setType(e.target.value)}
                disabled={isLoading || !!selectedRelationship}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="label">Label (nama tampilan)</Label>
              <Input
                id="label"
                placeholder="e.g., Ayah, Ibu, Anak"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="flex gap-3 justify-end mt-6">
            <Button
              variant="outline"
              onClick={handleCloseDialog}
              disabled={isLoading}
            >
              Batal
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isLoading || !type.trim() || !label.trim()}
            >
              {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {selectedRelationship ? 'Perbarui' : 'Tambah'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Hubungan?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda yakin ingin menghapus jenis hubungan "{selectedRelationship?.label}"?
              Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel disabled={isLoading}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Hapus
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
