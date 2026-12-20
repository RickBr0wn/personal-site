import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import type { Group } from 'three'
import { triggerRadius, type ProjectNodeData } from '../worldConfig'
import { game, useGame } from '@/lib/world/gameState'
import { feel } from '@/lib/world/feel'
import { useProximityTrigger } from './useProximityTrigger'
import PillLabel from './PillLabel'
import Beacon from './Beacon'

interface DioramaHeroPropProps {
  node: ProjectNodeData
  characterRef: React.RefObject<Group | null>
  onWalkTo: (pos: THREE.Vector3) => void
  labelHeight?: number
  children: React.ReactNode
}

/**
 * Renders inside an already-positioned DioramaBase (local origin, not node.position):
 * proximity/walk-to still use the node's absolute world position since the character is
 * never nested under a diorama's transform.
 */
export default function DioramaHeroProp({
  node,
  characterRef,
  onWalkTo,
  labelHeight = 2.4,
  children,
}: DioramaHeroPropProps) {
  const nodePos = useMemo(() => new THREE.Vector3(...node.position), [node.position])
  const isNear = useProximityTrigger(nodePos, characterRef, triggerRadius(node))
  const explored = useGame(s => s.explored.includes(node.id))

  // Entering range opens this level's card and points the camera at it.
  useEffect(() => {
    if (!isNear) return
    game.enterLevel(node.id)
    game.explore(node.id)
    feel.focus = { x: nodePos.x, z: nodePos.z }
    return () => {
      game.leaveLevel(node.id)
      if (feel.focus?.x === nodePos.x && feel.focus?.z === nodePos.z) feel.focus = null
    }
  }, [isNear, node.id, nodePos])

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    onWalkTo(nodePos.clone())
  }

  return (
    <group onClick={handleClick}>
      {children}
      <Beacon id={node.id} active={isNear} explored={explored} />
      <PillLabel position={[0, labelHeight, 0]} text={node.label} active={isNear} />
    </group>
  )
}
