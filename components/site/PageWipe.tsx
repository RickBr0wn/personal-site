'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { flushSync } from 'react-dom'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from 'react'
import { useWorldMode } from '@/context/WorldModeContext'
import { play } from '@/lib/sound'

/**
 * Goes to `href` behind a diagonal wipe. `world` asks for the 3D world to be on or off at the
 * destination; the switch happens inside the same transition, so the wipe reveals it too.
 */
type WipeNavigate = (href: string, options?: { world?: boolean }) => void

/** The side the new page comes in from. Read by the ::view-transition rules in globals.css. */
type WipeFrom = 'right' | 'left' | 'bottom' | 'top'

/**
 * Where each screen sits on the site's map; y grows downwards. Wipes come from the direction of
 * travel, so going right on the map brings the new page in from the right, and going back
 * reverses it. Title ⇄ Projects, the most common trip, is a clean left/right pair.
 *
 *   [ Arcade ]
 *       ⇅
 *   [ Title ] ⇄ [ Projects ] ⇄ [ About ]
 *       ⇅
 *   [ 3D world ]
 */
const MAP: Record<string, { x: number; y: number }> = {
  '/': { x: 0, y: 0 },
  '/dev': { x: 1, y: 0 },
  '/about': { x: 2, y: 0 },
  '/arcade': { x: 0, y: -1 },
}
const WORLD = { x: 0, y: 1 }

function place(path: string, inWorld: boolean) {
  // The world only exists on the title route; elsewhere the flag is ignored.
  if (path === '/' && inWorld) return WORLD
  return MAP[path] ?? MAP['/']
}

/** Up/down wins over left/right, so any trip into or out of the world reads as vertical. */
function wipeFrom(from: { x: number; y: number }, to: { x: number; y: number }): WipeFrom {
  if (to.y > from.y) return 'bottom'
  if (to.y < from.y) return 'top'
  return to.x < from.x ? 'left' : 'right'
}

const PageWipeContext = createContext<WipeNavigate>(() => {})

// Chrome aborts a view transition whose update takes too long, so give up a little sooner.
const ROUTE_TIMEOUT_MS = 3000

/**
 * The volt stripe on the wipe's leading edge. Page snapshots can't carry extra paint, so this is
 * a real element added just before the browser takes its "after" picture. Its own
 * view-transition-name puts it on a layer above both pages, and its clip-path animation (started
 * in step with the wipe) keeps it on the edge. It sits outside React's tree and is removed afterwards.
 */
function addEdgeStripe() {
  const stripe = document.createElement('div')
  stripe.className = 'page-wipe-edge'
  stripe.setAttribute('aria-hidden', 'true')
  document.body.appendChild(stripe)
  return stripe
}

/**
 * Page transitions use the browser's View Transitions API: it freezes a screenshot of the
 * old page, lets the route change underneath, then animates between the two pictures
 * (see the ::view-transition rules in globals.css). Browsers without it, or visitors who
 * prefer reduced motion, get a plain navigation.
 */
export function PageWipeProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { is3D, toggle, motionReduced } = useWorldMode()
  const pathnameRef = useRef(pathname)
  const is3DRef = useRef(is3D)
  const pending = useRef<{ href: string; done: () => void } | null>(null)
  const running = useRef(false)

  // The new route has committed to the DOM: let the browser take its "after" picture.
  useEffect(() => {
    pathnameRef.current = pathname
    if (pending.current?.href === pathname) pending.current.done()
  }, [pathname])

  useEffect(() => {
    is3DRef.current = is3D
  }, [is3D])

  const canWipe = useCallback(
    () => !motionReduced && !running.current && typeof document.startViewTransition === 'function',
    [motionReduced],
  )

  /**
   * Runs `go` inside a wipe. If `href` is a different page, the "after" picture waits until
   * that route has rendered; otherwise `go` is a plain state change and is committed at once.
   * `href` can be a function, read after `go` runs, for when the destination isn't known yet.
   */
  const wipe = useCallback((href: string | (() => string), from: WipeFrom, go: () => void) => {
    const samePage = typeof href === 'string' && pathnameRef.current === href
    running.current = true
    play('whoosh')
    // Set before the transition starts: the browser reads it when it builds the animation.
    document.documentElement.dataset.wipe = from
    let stripe: HTMLDivElement | null = null
    const transition = document.startViewTransition(
      () =>
        new Promise<void>(resolve => {
          if (samePage) {
            flushSync(go)
            stripe = addEdgeStripe()
            resolve()
            return
          }
          const timer = setTimeout(() => done(), ROUTE_TIMEOUT_MS)
          const done = () => {
            clearTimeout(timer)
            pending.current = null
            stripe = addEdgeStripe()
            resolve()
          }
          go()
          const target = typeof href === 'string' ? href : href()
          // Already showing it (another back press got there first): nothing to wait for.
          if (target === pathnameRef.current) done()
          else pending.current = { href: target, done }
        }),
    )
    transition.ready.then(
      () => stripe?.classList.add('is-running'),
      () => {},
    )
    transition.finished.finally(() => {
      stripe?.remove()
      delete document.documentElement.dataset.wipe
      running.current = false
    })
  }, [])

  const navigate = useCallback<WipeNavigate>(
    (href, options) => {
      const fromWorld = is3DRef.current
      const toWorld = options?.world ?? fromWorld
      const go = () => {
        if (toWorld !== fromWorld) toggle()
        if (pathnameRef.current !== href) router.push(href)
      }
      if (!canWipe()) return go()
      wipe(href, wipeFrom(place(pathnameRef.current, fromWorld), place(href, toWorld)), go)
    },
    [canWipe, wipe, router, toggle],
  )

  /*
   * Back and forward buttons. Next listens for popstate and swaps the page straight away, which
   * would happen before the browser takes its "before" picture. So we hear the event first
   * (capture phase), hold it back from Next, start the wipe, and only hand Next a copy of the
   * event once the old page has been captured. Skipped when the browser already animated the
   * navigation itself (Safari's swipe-back) or only the query or hash changed.
   */
  useEffect(() => {
    const replayed = new WeakSet<Event>()
    const onPopState = (e: PopStateEvent) => {
      if (replayed.has(e)) return
      if (window.location.pathname === pathnameRef.current || e.hasUAVisualTransition || !canWipe()) return
      e.stopImmediatePropagation()
      const from = wipeFrom(
        place(pathnameRef.current, is3DRef.current),
        place(window.location.pathname, is3DRef.current),
      )
      wipe(() => window.location.pathname, from, () => {
        // Current state, not e.state: a quick second back press may have moved history on since.
        const copy = new PopStateEvent('popstate', { state: window.history.state })
        replayed.add(copy)
        window.dispatchEvent(copy)
      })
    }
    window.addEventListener('popstate', onPopState, { capture: true })
    return () => window.removeEventListener('popstate', onPopState, { capture: true })
  }, [canWipe, wipe])

  return <PageWipeContext.Provider value={navigate}>{children}</PageWipeContext.Provider>
}

export function usePageWipe() {
  return useContext(PageWipeContext)
}

/** A next/link that wipes to its page. Modified clicks (new tab, etc.) behave as normal. */
export function WipeLink({ href, onClick, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const navigate = usePageWipe()

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(href)
  }

  return <Link href={href} onClick={handleClick} {...props} />
}
