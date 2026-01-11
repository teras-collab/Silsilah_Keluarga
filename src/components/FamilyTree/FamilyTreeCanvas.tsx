import { useCallback, useEffect, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  Node,
  Edge,
  BackgroundVariant,
  Connection,
  ConnectionLineType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import FamilyMemberNode from './FamilyMemberNode';
import type { FamilyMember, FamilyConnection, FamilyRelationship } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';

const nodeTypes = {
  familyMember: FamilyMemberNode,
};

export default function FamilyTreeCanvas({
  members,
  connections,
  relationships,
  onSelectMember,
  onPositionChange,
  connectionMode,
  onCreateConnection,
  onDeleteConnection,
}: {
  members: FamilyMember[];
  connections: FamilyConnection[];
  relationships: FamilyRelationship[];
  onSelectMember: (m: FamilyMember) => void;
  onPositionChange?: (id: string, x: number, y: number) => void;
  connectionMode?: {
    isActive: boolean;
    selectedMemberId: string | null;
    relationshipId: string | null;
  };
  onCreateConnection?: (fromId: string, toId: string, relationshipId: string, sourceHandle?: string | null, targetHandle?: string | null) => void;
  onDeleteConnection?: (connectionId: string) => void;
}) {
  const { isAdmin } = useAuth();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Build nodes from members
  useEffect(() => {
    const newNodes: Node[] = members.map((member) => {
      // Find relationship label for this member
      const relationship = relationships.find(r => r.id === member.relationship_id);
      
      return {
        id: member.id,
        type: 'familyMember',
        position: { x: member.position_x, y: member.position_y },
        data: {
          member,
          relationship: relationship || null,
          onSelect: (m: FamilyMember) => {
          if (connectionMode?.isActive && connectionMode.relationshipId) {
            if (!connectionMode.selectedMemberId) {
              // First click - select source member
              if (onCreateConnection) {
                onCreateConnection(m.id, '', connectionMode.relationshipId);
              }
            } else if (connectionMode.selectedMemberId !== m.id) {
              // Second click - create connection
              if (onCreateConnection) {
                onCreateConnection(connectionMode.selectedMemberId, m.id, connectionMode.relationshipId);
              }
            }
          } else {
            // Normal click - show details
            onSelectMember(m);
          }
        },
        isAdmin,
        isConnectionMode: connectionMode?.isActive,
        isSelected: connectionMode?.selectedMemberId === member.id,
      },
      draggable: isAdmin,
    };
  });

    setNodes(newNodes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [members, isAdmin, connectionMode, relationships]);

  // Build edges from connections
  useEffect(() => {
    const newEdges: Edge[] = connections.map((conn) => {
      return {
        id: conn.id,
        source: conn.member_id,
        target: conn.related_member_id,
        sourceHandle: conn.source_handle || null,
        targetHandle: conn.target_handle || null,
        type: 'step', // use orthogonal (right-angle) lines instead of curved
        animated: false,
        style: { 
          stroke: '#000', 
          strokeWidth: 2,
          cursor: 'pointer'
        },
        interactionWidth: 20, // Make edges easier to click/select
      };
    });

    setEdges(newEdges);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connections, relationships]);

  // Handle node position changes
  const handleNodesChange = useCallback(
    (changes: Parameters<typeof onNodesChange>[0]) => {
      onNodesChange(changes);
    },
    [onNodesChange]
  );

  // Handle node drag stop - only update position when drag is finished
  const handleNodeDragStop = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      if (!onPositionChange) return;

      // Snap-to-alignment: if this node is within a small threshold of another node's
      // x or y coordinate, snap it to that coordinate so edges appear straight.
      const SNAP_THRESHOLD = 20; // pixels
      let snappedX = node.position.x;
      let snappedY = node.position.y;

      // Find closest x/y among other nodes
      let closestXDelta = SNAP_THRESHOLD + 1;
      let closestYDelta = SNAP_THRESHOLD + 1;
      for (const other of nodes) {
        if (other.id === node.id) continue;
        const ox = other.position.x;
        const oy = other.position.y;
        const dx = Math.abs(ox - snappedX);
        const dy = Math.abs(oy - snappedY);
        if (dx <= SNAP_THRESHOLD && dx < closestXDelta) {
          closestXDelta = dx;
          snappedX = ox;
        }
        if (dy <= SNAP_THRESHOLD && dy < closestYDelta) {
          closestYDelta = dy;
          snappedY = oy;
        }
      }

      // Update visual node position immediately
      setNodes((nds) =>
        nds.map((n) => (n.id === node.id ? { ...n, position: { x: snappedX, y: snappedY } } : n))
      );

      // Persist position
      onPositionChange(node.id, snappedX, snappedY);
    },
    [onPositionChange, nodes, setNodes]
  );

  // Handle manual edge creation (drag from handle to handle)
  const handleConnect = useCallback((connection: Connection) => {
    if (!isAdmin) {
      return;
    }
    // Create connection - use relationship from ConnectionMode if available, otherwise null
    const relationshipId = connectionMode?.relationshipId || null;
    console.log('Creating connection:', connection.source, '->', connection.target, 'relationship:', relationshipId);
    console.log('Handles:', connection.sourceHandle, '->', connection.targetHandle);
    if (onCreateConnection && connection.source && connection.target) {
      // Pass sourceHandle and targetHandle info
      onCreateConnection(
        connection.source, 
        connection.target, 
        relationshipId || '', 
        connection.sourceHandle || null,
        connection.targetHandle || null
      );
    }
  }, [isAdmin, connectionMode, onCreateConnection]);

  // Handle edge click to delete
  const handleEdgeClick = useCallback(
    (_event: React.MouseEvent, edge: Edge) => {
      if (!isAdmin) return;
        if (onDeleteConnection) {
          onDeleteConnection(edge.id);
        }
    },
    [isAdmin, onDeleteConnection]
  );

  // Handle edge reconnect
  const handleReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      if (!isAdmin) return;

      // Delete old connection and create new one
      if (onDeleteConnection && onCreateConnection) {
        onDeleteConnection(oldEdge.id);
        const relationshipId = connectionMode?.relationshipId || null;
        if (newConnection.source && newConnection.target) {
          onCreateConnection(
            newConnection.source,
            newConnection.target,
            relationshipId || '',
            newConnection.sourceHandle || null,
            newConnection.targetHandle || null
          );
        }
      }
    },
    [isAdmin, connectionMode, onCreateConnection, onDeleteConnection]
  );

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={handleNodeDragStop}
        onConnect={handleConnect}
        onEdgeClick={handleEdgeClick}
        onReconnect={handleReconnect}
        nodeTypes={nodeTypes}
        fitView
        edgesReconnectable={isAdmin}
        reconnectRadius={20}
        defaultEdgeOptions={{
          type: 'step',
          style: { strokeWidth: 2, stroke: '#000' },
        }}
        connectionLineStyle={{ stroke: '#000', strokeWidth: 2 }}
        connectionLineType={ConnectionLineType.Step}
      >
        <Background variant={BackgroundVariant.Dots} />
        <Controls />
       
      </ReactFlow>
    </div>
  );
}
