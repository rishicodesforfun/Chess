import '@testing-library/jest-dom/vitest'

// jsdom has no layout/viewport observers; browser tests cover their real behaviour.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }),
})
class ViewportObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.IntersectionObserver = ViewportObserver as unknown as typeof IntersectionObserver
globalThis.ResizeObserver = ViewportObserver as unknown as typeof ResizeObserver
