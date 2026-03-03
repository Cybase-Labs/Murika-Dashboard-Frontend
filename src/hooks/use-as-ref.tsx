import * as React from "react"

/**
 * Returns a ref that is immediately updated with the latest value on every render.
 * Useful for keeping callbacks fresh without adding them to dependency arrays.
 */
export function useAsRef<T>(value: T) {
  const ref = React.useRef(value)
  
  // Update the ref each render so it always holds the latest value
  ref.current = value
  
  return ref
}