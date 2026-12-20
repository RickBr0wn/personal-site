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

  const navigate = useCallback<WipeNavigate>(
    (href, before) => {
      const samePage = pathnameRef.current === href
      const go = () => {
        before?.()
        if (!samePage) router.push(href)
      }

      if (motionReduced || running.current || !document.startViewTransition) {
        go()
        return
      }

      running.current = true
      let stripe: HTMLDivElement | null = null
      const transition = document.startViewTransition(
        () =>
          new Promise<void>(resolve => {
            if (samePage) {
              // Nothing to wait for: commit the state change now, before the "after" picture.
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
            pending.current = { href, done }
            go()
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
    },
    [motionReduced, router],
  )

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
