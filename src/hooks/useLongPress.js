import { useCallback, useRef } from 'react'

const LONG_PRESS_MS = 1000
const LONG_PRESS_START_MS = 400
const LONG_PRESS_MOVE_TOLERANCE = 10

export function useLongPress({ onLongPress, onStart, onCancel, startDelay = LONG_PRESS_START_MS }, delay = LONG_PRESS_MS) {
  const timer = useRef(null)
  const startTimer = useRef(null)
  const origin = useRef(null)
  const target = useRef(null)
  const fired = useRef(false)

  const clear = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
    if (startTimer.current !== null) {
      window.clearTimeout(startTimer.current)
      startTimer.current = null
    }
    origin.current = null
  }, [])

  const onPointerDown = useCallback((event) => {
    if (event.button !== 0) return
    clear()
    fired.current = false
    target.current = event.currentTarget
    origin.current = { x: event.clientX, y: event.clientY }
    startTimer.current = window.setTimeout(() => {
      startTimer.current = null
      if (target.current) onStart?.(target.current)
    }, startDelay)
    timer.current = window.setTimeout(() => {
      timer.current = null
      fired.current = true
      if (target.current) onLongPress(target.current)
    }, delay)
  }, [clear, delay, onLongPress, onStart, startDelay])

  const cancel = useCallback(() => {
    clear()
    target.current = null
    if (!fired.current) onCancel?.()
  }, [clear, onCancel])

  const onPointerMove = useCallback((event) => {
    if (!origin.current) return
    if (Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > LONG_PRESS_MOVE_TOLERANCE) cancel()
  }, [cancel])

  const onClickCapture = useCallback((event) => {
    if (!fired.current) return
    fired.current = false
    if (event.detail === 0) return
    event.preventDefault()
    event.stopPropagation()
  }, [])

  const onContextMenu = useCallback((event) => {
    if (timer.current !== null || fired.current) event.preventDefault()
  }, [])

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onClickCapture,
    onContextMenu,
  }
}
