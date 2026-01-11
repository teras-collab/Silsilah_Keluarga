export type AppRole = 'admin' | 'user';

export interface Profile {
  id: string;
  user_id: string;
  email: string;
  created_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
}

export interface FamilyList {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  birth_date: string | null;
  death_date: string | null;
  gender: 'male' | 'female' | null;
  photo_url: string | null;
  family_list_id: string | null;
  is_main: boolean;
  father_id?: string | null;
  mother_id?: string | null;
  spouse_id?: string | null;
  relationship_id: string | null;
  related_member_id?: string | null;
  position_x: number;
  position_y: number;
  created_at: string;
  updated_at: string;
  father?: { id: string; name: string } | null;
  mother?: { id: string; name: string } | null;
  spouse?: { id: string; name: string } | null;
  childrens?: { id: string; name: string }[];
  siblings?: { id: string; name: string }[];
  grandFather?: { id: string; name: string }[];
  grandMother?: { id: string; name: string }[];
}

export interface FamilyRelationship {
  id: string;
  type: string; // 'ayah', 'ibu', 'anak', 'istri', 'suami', 'kakak', 'adik', etc
  label: string; // Display name like 'Ayah', 'Ibu', 'Anak', etc
  created_at: string;
}

export interface FamilyConnection {
  id: string;
  family_list_id: string;
  member_id: string;
  related_member_id: string;
  relationship_id: string | null;
  source_handle: string | null;
  target_handle: string | null;
  position_x: number;
  position_y: number;
  created_at: string;
  updated_at: string;
}

export interface FamilyMemberWithRelations extends FamilyMember {
  connections?: FamilyConnection[];
}
