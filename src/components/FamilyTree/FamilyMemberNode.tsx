import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { User, Crown } from 'lucide-react';
import type { FamilyMember, FamilyRelationship } from '@/types/database';
import { cn } from '@/lib/utils';

interface FamilyMemberNodeData {
  member: FamilyMember;
  relationship: FamilyRelationship | null;
  onSelect: (member: FamilyMember) => void;
  isAdmin: boolean;
  isConnectionMode?: boolean;
  isSelected?: boolean;
}

function FamilyMemberNode({ data, selected }: { data: FamilyMemberNodeData; selected?: boolean }) {
  const { member, relationship, onSelect, isAdmin, isConnectionMode, isSelected } = data;
  const isMale = member.gender === 'male';
  const isFemale = member.gender === 'female';

  return (
    <>
      {/* Connection handles - only visible in admin mode */}
      {isAdmin && (
        <>
          <Handle 
            type="source" 
            position={Position.Top} 
            id="top" 
            style={{ top: -6, background: '#3b82f6' }}
            className="!w-3 !h-3 !border-2 !border-white"
          />
          <Handle 
            type="source" 
            position={Position.Bottom} 
            id="bottom" 
            style={{ bottom: -6, background: '#3b82f6' }}
            className="!w-3 !h-3 !border-2 !border-white"
          />
          <Handle 
            type="source" 
            position={Position.Left} 
            id="left" 
            style={{ left: -6, background: '#3b82f6' }}
            className="!w-3 !h-3 !border-2 !border-white"
          />
          <Handle 
            type="source" 
            position={Position.Right} 
            id="right" 
            style={{ right: -6, background: '#3b82f6' }}
            className="!w-3 !h-3 !border-2 !border-white"
          />
          
          {/* Target handles - same positions but as targets */}
          <Handle 
            type="target" 
            position={Position.Top} 
            id="top-target" 
            style={{ top: -6, background: '#3b82f6' }}
            className="!w-3 !h-3 !border-2 !border-white !opacity-0 hover:!opacity-100"
          />
          <Handle 
            type="target" 
            position={Position.Bottom} 
            id="bottom-target" 
            style={{ bottom: -6, background: '#3b82f6' }}
            className="!w-3 !h-3 !border-2 !border-white !opacity-0 hover:!opacity-100"
          />
          <Handle 
            type="target" 
            position={Position.Left} 
            id="left-target" 
            style={{ left: -6, background: '#3b82f6' }}
            className="!w-3 !h-3 !border-2 !border-white !opacity-0 hover:!opacity-100"
          />
          <Handle 
            type="target" 
            position={Position.Right} 
            id="right-target" 
            style={{ right: -6, background: '#3b82f6' }}
            className="!w-3 !h-3 !border-2 !border-white !opacity-0 hover:!opacity-100"
          />
        </>
      )}
      
      {/* Hidden handles for view mode - needed for edges to connect but invisible */}
      {!isAdmin && (
        <>
          <Handle type="source" position={Position.Top} id="top" className="!opacity-0 !pointer-events-none" />
          <Handle type="source" position={Position.Bottom} id="bottom" className="!opacity-0 !pointer-events-none" />
          <Handle type="source" position={Position.Left} id="left" className="!opacity-0 !pointer-events-none" />
          <Handle type="source" position={Position.Right} id="right" className="!opacity-0 !pointer-events-none" />
          <Handle type="target" position={Position.Top} id="top-target" className="!opacity-0 !pointer-events-none" />
          <Handle type="target" position={Position.Bottom} id="bottom-target" className="!opacity-0 !pointer-events-none" />
          <Handle type="target" position={Position.Left} id="left-target" className="!opacity-0 !pointer-events-none" />
          <Handle type="target" position={Position.Right} id="right-target" className="!opacity-0 !pointer-events-none" />
        </>
      )}
      
      <div
        onClick={() => onSelect(member)}
        className={cn(
          'relative p-4 rounded-xl bg-card border-2 shadow-md transition-all duration-200 cursor-pointer min-w-[160px]',
          'hover:shadow-lg hover:scale-105',
          selected && 'ring-2 ring-primary ring-offset-2',
          isConnectionMode && 'ring-2 ring-blue-400 ring-offset-2 animate-pulse',
          isSelected && 'ring-4 ring-green-500 ring-offset-2',
          isMale && 'border-blue-400 hover:border-blue-600',
          isFemale && 'border-pink-400 hover:border-pink-600',
          !isMale && !isFemale && 'border-slate-300 hover:border-slate-500',
         
        )}
      >
        {member.is_main && (
          <div className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 flex items-center justify-center shadow-md">
            <Crown className="w-3 h-3 text-white" /> 
          </div>
        )}

        <div className="flex flex-col items-center gap-3">
          <div
            className={cn(
              'w-20 h-20 rounded-full flex items-center justify-center overflow-hidden',
              isMale && 'bg-blue-100',
              isFemale && 'bg-pink-100',
              !isMale && !isFemale && 'bg-slate-100'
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
                  'w-8 h-8',
                  isMale && 'text-blue-600',
                  isFemale && 'text-pink-600',
                  !isMale && !isFemale && 'text-slate-600'
                )}
              />
            )}
          </div>

          <div className="text-center">
            <p className="font-semibold text-card-foreground text-sm leading-tight">
              {member.name}
            </p>
            {/* {relationship && (
              <p className="text-sm text-primary font-medium mt-1">
                {relationship.label}
              </p>
            )}
            {member.birth_date && (
              <p className="text-sm text-muted-foreground mt-1">
                {new Date(member.birth_date).getFullYear()}
              </p>
            )} */}
          </div>
        </div>
      </div>
    </>
  );
}

export default memo(FamilyMemberNode);