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

/**
 * Goes to `href` behind a diagonal wipe. `before` runs inside the same transition,
 * so a state change (like entering the 3D world) is revealed by the wipe too.
 */
type WipeNavigate = (href: string, before?: () => void) => void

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
  const { motionReduced } = useWorldMode()
  const pathnameRef = useRef(pathname)
  const pending = useRef<{ href: string; done: () => void } | null>(null)
  const running = useRef(false)

  // The new route has committed to the DOM: let the browser take its "after" picture.
  useEffect(() => {
    pathnameRef.current = pathname
    if (pending.current?.href === pathname) pending.current.done()
  }, [pathname])

  const canWipe = useCallback(
    () => !motionReduced && !running.current && typeof document.startViewTransition === 'function',
    [motionReduced],
  )

  /**
   * Runs `go` inside a wipe. If `href` is a different page, the "after" picture waits until
   * that route has rendered; otherwise `go` is a plain state change and is committed at once.
   * `href` can be a function, read after `go` runs, for when the destination isn't known yet.
   */
  const wipe = useCallback((href: string | (() => string), go: () => void) => {
    const samePage = typeof href === 'string' && pathnameRef.current === href
    running.current = true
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
      running.current = false
    })
  }, [])

  const navigate = useCallback<WipeNavigate>(
    (href, before) => {
      const go = () => {
        before?.()
        if (pathnameRef.current !== href) router.push(href)
      }
      if (canWipe()) wipe(href, go)
      else go()
    },
    [canWipe, wipe, router],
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
      wipe(() => window.location.pathname, () => {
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
