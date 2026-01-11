import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { CalendarIcon, Camera, Loader2, User } from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { z } from 'zod';
import type { FamilyMember, FamilyRelationship } from '@/types/database';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

const memberSchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(100, 'Nama maksimal 100 karakter'),
  gender: z.enum(['male', 'female'], { required_error: 'Jenis kelamin wajib diisi' }),
  birth_date: z.date({ required_error: 'Tanggal lahir wajib diisi' }),
  death_date: z.any().optional(),
  relationship_id: z.string().trim().nullable().optional(),
  father_id: z.string().nullable().optional(),
  mother_id: z.string().nullable().optional(),
  spouse_id: z.string().nullable().optional(),
  related_member_id: z.string().nullable().optional(),
  photo_url: z.string().nullable().optional(),
  is_main: z.boolean().optional(),
});

interface MemberFormModalProps {
  member: FamilyMember | null;
  allMembers: FamilyMember[];
  relationships: FamilyRelationship[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<FamilyMember, 'id' | 'created_at' | 'updated_at'>) => Promise<FamilyMember | null>;
  onUpdate: (id: string, data: Partial<FamilyMember>) => Promise<FamilyMember | null>;
}

export default function MemberFormModal({
  member,
  allMembers,
  relationships,
  isOpen,
  onClose,
  onSave,
  onUpdate,
}: MemberFormModalProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [name, setName] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | null>(null);
  const [birthDate, setBirthDate] = useState<Date | undefined>(undefined);
  const [calendarMonth, setCalendarMonth] = useState<Date | undefined>(undefined);
  const [deathDate, setDeathDate] = useState<Date | undefined>(undefined);
  const [deathCalendarMonth, setDeathCalendarMonth] = useState<Date | undefined>(undefined);
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const [isMain, setIsMain] = useState(false);
  const [relationshipId, setRelationshipId] = useState<string>('');
  const [status, setStatus] = useState<'alive' | 'deceased'>('alive');
  const [fatherId, setFatherId] = useState<string>('');
  const [motherId, setMotherId] = useState<string>('');
  const [spouseId, setSpouseId] = useState<string>('');
  const [relatedMemberId, setRelatedMemberId] = useState<string>('');
  
  const currentYear = new Date().getFullYear();
  const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();

  const isEditing = !!member;
  const mainMember = allMembers.find((m) => m.is_main);

  const resetForm = () => {
    setName('');
    setGender(null);
    setBirthDate(undefined);
    setPhotoUrl('');
    setPhotoFile(null);
    setPhotoPreview('');
    setIsMain(false);
    setRelationshipId('');
    setDeathDate(undefined);
    setDeathCalendarMonth(undefined);
    setStatus('alive');
    setFatherId('');
    setMotherId('');
    setSpouseId('');
    setRelatedMemberId(null);
    setErrors({});
  };

  useEffect(() => {
    if (member) {
      setName(member.name);
      setGender(member.gender as 'male' | 'female' | null);
      const date = member.birth_date ? new Date(member.birth_date) : undefined;
      setBirthDate(date);
      setCalendarMonth(date);
      const death = member.death_date ? new Date(member.death_date) : undefined;
      setDeathDate(death);
      setDeathCalendarMonth(death);
      setStatus(member.death_date ? 'deceased' : 'alive');
      setPhotoUrl(member.photo_url || '');
      setPhotoPreview(member.photo_url ? `${import.meta.env.VITE_BASE_URL || 'http://localhost:5000'}${member.photo_url}` : '');
      setPhotoFile(null);
      setIsMain(member.is_main);
      setRelationshipId(member.relationship_id || '');
      setFatherId(member.father_id || '');
      setMotherId(member.mother_id || '');
      setSpouseId(member.spouse_id || '');
      setRelatedMemberId(member.related_member_id || '');
    } else {
      resetForm();
    }
  }, [member, isOpen]);

  useEffect(() => {
    if (!relationshipId || !mainMember || relatedMemberId) return;
    if (mainMember.id === member?.id) return;
    setRelatedMemberId(mainMember.id);
  }, [relationshipId, mainMember, relatedMemberId, member]);

  // Check if there's already a main member
  const existingMainMember = allMembers.find(m => m.is_main && m.id !== member?.id);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (250KB max)
    if (file.size > 250 * 1024) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Ukuran file maksimal 250KB',
      });
      return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'File harus berupa gambar',
      });
      return;
    }

    setPhotoFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const uploadPhoto = async (): Promise<string | null> => {
    if (!photoFile) return photoUrl;

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append('photo', photoFile);

      const token = localStorage.getItem('auth_token');
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Gagal upload foto');
      }

      const data = await response.json();
      return data.url;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Gagal upload foto';
      console.error('Upload error:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: message,
      });
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    console.log('Form submit started');

    const data = {
      name,
      gender,
      birth_date: birthDate,
      death_date: status === 'deceased' ? deathDate || null : null,
      relationship_id: relationshipId || '',
      father_id: fatherId || null,
      mother_id: motherId || null,
      spouse_id: spouseId || null,
      related_member_id: relatedMemberId || null,
      photo_url: photoUrl || null,
      is_main: isMain,
    };

    try {
      memberSchema.parse(data);
      console.log('Validation passed');
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            newErrors[err.path[0] as string] = err.message;
          }
        });
        console.error('Validation errors:', newErrors);
        setErrors(newErrors);
        return;
      }
    }
  

    setIsSubmitting(true);

    // Upload photo if new file selected
    let finalPhotoUrl = photoUrl;
    if (photoFile) {
      const uploadedUrl = await uploadPhoto();
      if (uploadedUrl) {
        finalPhotoUrl = uploadedUrl;
      } else {
        setIsSubmitting(false);
        return; // Stop if upload failed
      }
    }

    const submitData = {
      name: name.trim(),
      gender,
      birth_date: birthDate ? format(birthDate, 'yyyy-MM-dd') : null,
      death_date: status === 'deceased' && deathDate ? format(deathDate, 'yyyy-MM-dd') : null,
      photo_url: finalPhotoUrl?.trim() || null,
      is_main: isMain,
      father_id: fatherId || null,
      mother_id: motherId || null,
      spouse_id: spouseId || null,
      relationship_id: relationshipId || null,
      related_member_id: relatedMemberId || null,
      position_x: member?.position_x ?? Math.random() * 400,
      position_y: member?.position_y ?? Math.random() * 300,
    };

 

    let result;
    try {
      if (isEditing && member) {
        console.log('Updating member:', member.id);
        result = await onUpdate(member.id, submitData);
      } else {
        console.log('Creating new member');
        result = await onSave(submitData);
      }
      console.log('Result:', result);
    } catch (error) {
      console.error('Submit error:', error);
    }

    setIsSubmitting(false);

    if (result) {
      onClose();
      resetForm();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Anggota Keluarga' : 'Tambah Anggota Keluarga'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Photo Upload */}
          <div className="flex flex-col items-center gap-3">
            <Label htmlFor="photo-upload" className="sr-only">
              Upload Foto
            </Label>
            <label htmlFor="photo-upload" className="relative cursor-pointer">
              <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border border-border bg-muted/40">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Preview foto"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div className="absolute -bottom-2 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-border bg-background shadow-sm">
                <Camera className="h-3 w-3 text-muted-foreground" />
              </div>
            </label>
            <Input
              id="photo-upload"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={isUploading}
              className="hidden"
            />
            <p className="text-xs text-muted-foreground">
              Maksimal ukuran file: 250KB. Format: JPG, PNG, GIF, WebP
            </p>
            {isUploading && (
              <p className="text-sm text-blue-600">Mengupload foto...</p>
            )}
            {errors.photo_url && (
              <p className="text-sm text-destructive">{errors.photo_url}</p>
            )}
          </div>

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="name">Nama Lengkap *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masukkan nama lengkap"
              className={errors.name ? 'border-destructive' : ''}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name}</p>
            )}
          </div>

          {/* Gender */}
          <div className="space-y-2">
            <Label>Jenis Kelamin *</Label>
            <Select
              value={gender || ''}
              onValueChange={(val) => setGender(val as 'male' | 'female')}
            >
              <SelectTrigger>
                <SelectValue placeholder="Pilih jenis kelamin" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Laki-laki</SelectItem>
                <SelectItem value="female">Perempuan</SelectItem>
          </SelectContent>
        </Select>
        {errors.gender && (
          <p className="text-sm text-destructive">{errors.gender}</p>
        )}
      </div>

          {/* Parents */}
          <div className="space-y-2">
            <Label>Orang Tua</Label>
            <div className="grid grid-cols-2 gap-2">
              <Select
                value={fatherId || 'none'}
                onValueChange={(val) => setFatherId(val === 'none' ? '' : val)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Ayah" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">-- Ayah --</SelectItem>
                  {allMembers
                    .filter((m) => m.id !== member?.id && m.gender === 'male')
                    .map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <Select
                value={motherId || 'none'}
                onValueChange={(val) => setMotherId(val === 'none' ? '' : val)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Ibu" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">-- Ibu --</SelectItem>
                  {allMembers
                    .filter((m) => m.id !== member?.id && m.gender === 'female')
                    .map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Spouse */}
          <div className="space-y-2">
            <Label>Pasangan</Label>
            <Select
              value={spouseId || 'none'}
              onValueChange={(val) => setSpouseId(val === 'none' ? '' : val)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Suami/Istri" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">-- Pasangan --</SelectItem>
                {allMembers
                  .filter((m) => m.id !== member?.id && (!gender || m.gender !== gender))
                  .map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          {/* Birth Date */}
          <div className="space-y-2">
            <Label>Tanggal Lahir *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !birthDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {birthDate
                    ? format(birthDate, 'dd MMMM yyyy', { locale: id })
                    : 'Pilih tanggal'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <div className="p-3 pointer-events-auto">
                  <div className="mb-3 flex items-center gap-2">
                    <Label className="text-sm whitespace-nowrap">Tahun:</Label>
                    <Select
                      value={birthDate ? String(birthDate.getFullYear()) : ''}
                      onValueChange={(val) => {
                        const y = Number(val);
                        if (!y) return;
                        const m = birthDate ? birthDate.getMonth() : 0;
                        const maxD = daysInMonth(y, m);
                        const d = birthDate ? Math.min(birthDate.getDate(), maxD) : 1;
                        const newDate = new Date(y, m, d);
                        setBirthDate(newDate);
                        setCalendarMonth(newDate);
                      }}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue placeholder="Pilih" />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: currentYear - 1899 }).map((_, i) => {
                          const y = currentYear - i;
                          return (
                            <SelectItem key={y} value={String(y)}>
                              {y}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                  <Calendar
                    mode="single"
                    selected={birthDate}
                    month={calendarMonth}
                    onMonthChange={setCalendarMonth}
                    onSelect={setBirthDate}
                    disabled={(date) => date > new Date()}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </div>
              </PopoverContent>
            </Popover>
            {errors.birth_date && (
              <p className="text-sm text-destructive">{errors.birth_date}</p>
            )}
          </div>

          {/* Status */}
          <div className="space-y-2">
            <Label>Status</Label>
            <Select
              value={status}
              onValueChange={(val) => {
                const nextStatus = val as 'alive' | 'deceased';
                setStatus(nextStatus);
                if (nextStatus === 'alive') {
                  setDeathDate(undefined);
                  setDeathCalendarMonth(undefined);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Pilih status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="alive">Hidup</SelectItem>
                <SelectItem value="deceased">Wafat</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Death Date */}
          {status === 'deceased' && (
            <div className="space-y-2">
              <Label>Tanggal Wafat</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !deathDate && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {deathDate
                      ? format(deathDate, 'dd MMMM yyyy', { locale: id })
                      : 'Pilih tanggal'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <div className="p-3 pointer-events-auto">
                    <div className="mb-3 flex items-center gap-2">
                      <Label className="text-sm whitespace-nowrap">Tahun:</Label>
                      <Select
                        value={deathDate ? String(deathDate.getFullYear()) : ''}
                        onValueChange={(val) => {
                          const y = Number(val);
                          if (!y) return;
                          const m = deathDate ? deathDate.getMonth() : 0;
                          const maxD = daysInMonth(y, m);
                          const d = deathDate ? Math.min(deathDate.getDate(), maxD) : 1;
                          const newDate = new Date(y, m, d);
                          setDeathDate(newDate);
                          setDeathCalendarMonth(newDate);
                        }}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue placeholder="Pilih" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: currentYear - 1899 }).map((_, i) => {
                            const y = currentYear - i;
                            return (
                              <SelectItem key={y} value={String(y)}>
                                {y}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                    <Calendar
                      mode="single"
                      selected={deathDate}
                      month={deathCalendarMonth}
                      onMonthChange={setDeathCalendarMonth}
                      onSelect={setDeathDate}
                      disabled={(date) => date > new Date()}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          )}

          {/* Relationship Type & Related Member */}
          <div className="space-y-2">
            <Label>Hubungan Keluarga </Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="space-y-2">
                <Select
                  value={relationshipId}
                  onValueChange={(val) => {
                    setRelationshipId(val);
                    setRelatedMemberId('');
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih jenis hubungan" />
                  </SelectTrigger>
                  <SelectContent>
                    {relationships.map((rel) => (
                      <SelectItem key={rel.id} value={rel.id}>
                        {rel.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.relationship_id && (
                  <p className="text-sm text-destructive">{errors.relationship_id}</p>
                )}
              </div>
              <div className="space-y-2">
                <Select
                  value={relatedMemberId || 'none'}
                  onValueChange={(val) => setRelatedMemberId(val === 'none' ? '' : val)}
                  disabled={!relationshipId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih anggota terkait" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">-- Pilih Anggota --</SelectItem>
                    {allMembers
                      
                      .map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {errors.related_member_id && (
                  <p className="text-sm text-destructive">{errors.related_member_id}</p>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Pilih jenis hubungan dan anggota terkait, contoh "Suami dari Ayu".
            </p>
          </div>

       

          {/* Actions */}
          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : isEditing ? (
                'Update'
              ) : (
                'Simpan'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
