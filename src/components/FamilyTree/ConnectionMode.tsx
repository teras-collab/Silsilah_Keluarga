import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { FamilyRelationship } from '@/types/database';

interface ConnectionModeProps {
  isActive: boolean;
  relationshipId: string | null;
  relationships: FamilyRelationship[];
  onToggle: () => void;
  onRelationshipChange: (id: string) => void;
}

export default function ConnectionMode({
  isActive,
  relationshipId,
  relationships,
  onToggle,
  onRelationshipChange,
}: ConnectionModeProps) {
  return (
    <Card className="w-80">
      <CardHeader>
        <CardTitle className="text-lg">Mode Hubungkan</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Jenis Hubungan (Opsional)</Label>
          <Select value={relationshipId || ''} onValueChange={onRelationshipChange}>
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
        </div>

        <Button
          onClick={onToggle}
          variant={isActive ? 'destructive' : 'default'}
          className="w-full"
        >
          {isActive ? 'Batal Hubungkan' : 'Aktifkan Mode'}
        </Button>

        <div className="text-xs text-muted-foreground space-y-1">
          <p className="font-semibold">Cara menggunakan:</p>
          <ul className="list-disc pl-4 space-y-1">
            <li>Drag dari titik koneksi → ke member lain</li>
            <li>Atau klik member pertama → klik member kedua</li>
            <li>Untuk hapus garis: Klik pada garis</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
