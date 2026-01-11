import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { User, Calendar, Crown, Edit, Trash2 } from 'lucide-react';
import type { FamilyMember, FamilyConnection, FamilyRelationship } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

interface MemberDetailModalProps {
  member: FamilyMember | null;
  allMembers: FamilyMember[];
  isOpen: boolean;
  onClose: () => void;
  connections?: FamilyConnection[];
  relationships?: FamilyRelationship[];
  onEdit?: (member: FamilyMember) => void;
  onDelete?: (member: FamilyMember) => void;
}

export default function MemberDetailModal({
  member,
  allMembers,
  isOpen,
  onClose,
  connections = [],
  relationships = [],
  onEdit,
  onDelete,
}: MemberDetailModalProps) {
  const { isAdmin } = useAuth();

  if (!member) return null;

  console.log(member)

  const isMale = member.gender === 'male';
  const isFemale = member.gender === 'female';
  const isMainProtected = member.is_main && allMembers.length > 1;
  const hasGrandParents = (member.grandFather && member.grandFather.length > 0) || (member.grandMother && member.grandMother.length > 0);
  const hasParents = Boolean(member.father || member.mother);
  const hasSpouse = Boolean(member.spouse);
  const hasSiblings = Boolean(member.siblings && member.siblings.length > 0);
  const hasChildren = Boolean(member.childrens && member.childrens.length > 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {member.is_main && (
              <Crown className="w-5 h-5 text-primary" />
            )}
            Detail Anggota Keluarga
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Avatar & Name */}
          <div className="flex flex-col items-center gap-4">
            <div
              className={cn(
                'w-32 h-32 rounded-full flex items-center justify-center overflow-hidden border-4',
                isMale && 'border-male/30 bg-male/10',
                isFemale && 'border-female/30 bg-female/10',
                !isMale && !isFemale && 'border-border bg-muted'
              )}
            >
              {member.photo_url ? (
                <img
                  src={`${import.meta.env.VITE_BASE_URL || 'http://localhost:5000'}${member.photo_url}`}
                  alt={member.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User
                  className={cn(
                    'w-12 h-12',
                    isMale && 'text-male',
                    isFemale && 'text-female',
                    !isMale && !isFemale && 'text-muted-foreground'
                  )}
                />
              )}
            </div>

            <div className="text-center">
              <h3 className="text-xl font-bold text-foreground">
                {member.name}
              </h3>
              {member.is_main && (
                <span className="text-xs px-2 py-1 rounded-full gradient-primary text-primary-foreground inline-block mt-1">
                  Saya
                </span>
              )}
            </div>
          </div>

          {/* Info Grid */}
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-border/60 p-3">
              <div className="flex items-center gap-3">
                <User className={cn(
                  'w-4 h-4 text-muted-foreground',
                  member.gender && isMale && 'text-male',
                  member.gender && isFemale && 'text-female'
                )} />
                <div>
                  <p className="text-[11px] text-muted-foreground">Jenis Kelamin</p>
                  <p className="text-sm font-semibold text-foreground">
                    {member.gender ? (isMale ? 'Laki-laki' : 'Perempuan') : '-'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <User className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-[11px] text-muted-foreground">Status</p>
                  <p className="text-sm font-semibold text-foreground">
                    {member.death_date ? 'Wafat' : 'Hidup'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-lg border border-border/60 p-3">
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-[11px] text-muted-foreground">Tanggal Lahir</p>
                  <p className="text-sm font-semibold text-foreground">
                    {member.birth_date
                      ? format(new Date(member.birth_date), 'dd MMMM yyyy', { locale: id })
                      : '-'}
                  </p>
                </div>
              </div>
              {member.death_date && (
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <div>
                  <p className="text-[11px] text-muted-foreground">Tanggal Wafat</p>
                  <p className="text-sm font-semibold text-foreground">
                    {member.death_date
                      ? format(new Date(member.death_date), 'dd MMMM yyyy', { locale: id })
                      : '-'}
                  </p>
                </div>
              </div>
              )}
            </div>
          </div>

          {/* Relationships */}
          <div className="space-y-2">
            <h4 className="font-semibold text-foreground text-sm">Hubungan Keluarga</h4>
            <div className="rounded-lg border border-border/60 p-3 text-sm">
              {member.related_member_id ? (
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <span className="rounded-md border border-border/60 bg-muted/30 px-2 py-1">
                    {relationships.find(r => r.id === member.relationship_id)?.label || 'Tidak diketahui'}
                  </span>
                  {member.related_member_id && (
                    <div className='self-center '> <span className='me-2'>dari</span> <span className="rounded-md border border-border/60 bg-muted/30 px-2 py-1">{allMembers.find(m => m.id === member.related_member_id)?.name || '-'}</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">Belum ada relasi.</p>
              )}
            </div>
          </div>

          {/* Family Lists */}
          {(hasGrandParents || hasParents || hasSpouse || hasSiblings || hasChildren) && (
            <div className="space-y-2">
              <h4 className="font-semibold text-foreground text-sm">Daftar Hubungan Keluarga</h4>
              <div className="space-y-3 rounded-lg border border-border/60 p-3 text-sm">
                {hasGrandParents && (
                  <div className="grid gap-1">
                    <p className="text-xs text-muted-foreground">Kakek & Nenek</p>
                    <div className="flex flex-wrap gap-2">
                      {member.grandFather && member.grandFather.length > 0 && (
                        <span className="rounded-md border border-border/60 bg-muted/30 px-2 py-1 text-xs">
                          Kakek: {member.grandFather.map((gf) => gf.name).join(', ')}
                        </span>
                      )}
                      {member.grandMother && member.grandMother.length > 0 && (
                        <span className="rounded-md border border-border/60 bg-muted/30 px-2 py-1 text-xs">
                          Nenek: {member.grandMother.map((gm) => gm.name).join(', ')}
                        </span>
                      )}
                    </div>
                  </div>
                )}
                {hasParents && (
                  <div className="grid gap-1">
                    <p className="text-xs text-muted-foreground">Orang tua</p>
                    <div className="flex flex-wrap gap-2">
                      {member.father?.name && (
                        <span className="rounded-md border border-border/60 bg-muted/30 px-2 py-1 text-xs">
                          Ayah: {member.father.name}
                        </span>
                      )}
                      {member.mother?.name && (
                        <span className="rounded-md border border-border/60 bg-muted/30 px-2 py-1 text-xs">
                          Ibu: {member.mother.name}
                        </span>
                      )}
                    </div>
                  </div>
                )}
                {hasSpouse && (
                  <div className="grid gap-1">
                    <p className="text-xs text-muted-foreground">Pasangan</p>
                    <span className="rounded-md border border-border/60 bg-muted/30 px-2 py-1 text-xs w-fit">
                      {member.gender !== 'male' ? 'Suami' : 'Istri'}: {member.spouse?.name}
                    </span>
                  </div>
                )}
                {hasSiblings && (
                  <div className="grid gap-1">
                    <p className="text-xs text-muted-foreground">Saudara Kandung</p>
                    <div className="flex flex-wrap gap-2">
                      {member.siblings?.map((sibling) => (
                        <span
                          key={sibling.id}
                          className="rounded-md border border-border/60 bg-muted/30 px-2 py-1 text-xs"
                        >
                          {sibling.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {hasChildren && (
                  <div className="grid gap-1">
                    <p className="text-xs text-muted-foreground">Anak</p>
                    <div className="flex flex-wrap gap-2">
                      {member.childrens?.map((child) => (
                        <span
                          key={child.id}
                          className="rounded-md border border-border/60 bg-muted/30 px-2 py-1 text-xs"
                        >
                          {child.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Admin Actions */}
          {isAdmin && onEdit && onDelete && (
            <div className="flex gap-2 pt-4 border-t border-border">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => onEdit(member)}
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                disabled={isMainProtected}
                onClick={() => {
                  if (!isMainProtected) {
                    onDelete(member);
                  }
                }}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Hapus
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
