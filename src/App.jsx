import { useEffect, useRef } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useOSStore } from './store/useOSStore'
import { useWindowStore } from './store/useWindowStore'
import Desktop from './components/os/Desktop'
import BootScreen from './components/os/BootScreen'
import LockScreen from './components/os/LockScreen'

function App() {
  const stage = useOSStore((s) => s.stage)
  const openWindow = useWindowStore((s) => s.openWindow)
  const focusWindow = useWindowStore((s) => s.focusWindow)
  const navigate = useNavigate()
  const location = useLocation()
  const locationRef = useRef(location)

  useEffect(() => {
    locationRef.current = location
  }, [location])

  // Sync route changes with window focus
  useEffect(() => {
    const pathname = location.pathname
    const appId = pathname.match(/^\/app\/([^/]+)/)?.[1]
    if (appId) {
      const label = location.state?.label || appId.charAt(0).toUpperCase() + appId.slice(1)
      const windowId = openWindow(appId, label)
      focusWindow(windowId)
    } else if (pathname === '/') {
      return
    }
  }, [location.pathname, location.state, openWindow, focusWindow])

  useEffect(() => {
    const unsubscribe = useWindowStore.subscribe(state => {
      const activeWindow = state.windows.find(w => w.id === state.activeWindowId)
      const appId = activeWindow?.appId
      const pathname = locationRef.current.pathname
      const currentAppId = pathname.match(/^\/app\/([^/]+)/)?.[1]
      const nextPath = appId
        ? currentAppId === appId
          ? pathname
          : `/app/${appId}`
        : '/'

      if (nextPath !== pathname) {
        navigate(nextPath)
      }
    })
    return unsubscribe
  }, [navigate])

  // When a window is closed, if it was the active window, we need to focus another window
  // We'll handle this in the window store or here? Let's do in store: when closing a window, if it's active, focus another.
  // We'll assume the store already handles that.

  return (
    <>
      <AnimatePresence>
        {stage === 'boot' && <BootScreen key="boot" />}
        {stage === 'lock' && <LockScreen key="lock" />}
      </AnimatePresence>

      {stage === 'desktop' && (
        <Routes>
          {/* Default route - show desktop */}
          <Route path="/" element={<Desktop />} />
          {/* App routes - these will be handled by the useEffect above to open/focus window */}
          {/* We don't need to render anything here because the Desktop is always rendered and windows are managed by WindowManager */}
          {/* But we need to have these routes so that the URL can be /app/* */}
          <Route path="/app/*" element={<Desktop />} />
          {/* Redirect unknown routes to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </>
  )
}

export default App