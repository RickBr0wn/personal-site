import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { damp } from '@/lib/world/feel'
import { game } from '@/lib/world/gameState'

/**
 * Drives a diorama that changes while the player stands at it. Calls `apply`
 * with 0 (nobody here) to 1 (player here), eased, and only while it's moving.
 */
export function useVisitBlend(id: string, apply: (blend: number) => void) {
  const blend = useRef(0)
  const applied = useRef(-1)

  useFrame((_, delta) => {
    const target = game.get().level === id ? 1 : 0
    blend.current += (target - blend.current) * damp(3.5, Math.min(delta, 1 / 20))
    if (Math.abs(target - blend.current) < 0.001) blend.current = target
    if (blend.current === applied.current) return
    applied.current = blend.current
    apply(blend.current)
  })
}
