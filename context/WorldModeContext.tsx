'use client'

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, ReactNode } from 'react'

type WorldModeContextType = {
  is3D: boolean
  toggle: () => void
  motionReduced: boolean
}

const WorldModeContext = createContext<WorldModeContextType>({
  is3D: false,
  toggle: () => {},
  motionReduced: false,
})

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

export function WorldModeProvider({ children }: { children: ReactNode }) {
  const [is3D, setIs3D] = useState(false)
  // Follows the OS setting live; false on the server and during hydration.
  const motionReduced = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  )

  // Restore the saved mode once, after hydration: reading storage during render would make
  // the server and client HTML differ. With reduced motion the site always opens on the still
  // title screen, so the world only starts when it's asked for.
  useEffect(() => {
    if (window.matchMedia(REDUCED_MOTION).matches) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off sync from storage after hydration
    if (localStorage.getItem('rick-world-mode') === '3d') setIs3D(true)
  }, [])

  // Stable between renders, so consumers can list it as a dependency.
  const toggle = useCallback(() => {
    setIs3D(prev => {
      const next = !prev
      localStorage.setItem('rick-world-mode', next ? '3d' : 'flat')
      return next
    })
  }, [])

  return (
    <WorldModeContext.Provider value={{ is3D, toggle, motionReduced }}>
      {children}
    </WorldModeContext.Provider>
  )
}

export function useWorldMode() {
  return useContext(WorldModeContext)
}
