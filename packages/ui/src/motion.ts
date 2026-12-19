/**
 * Centralized Motion presets matching docs/design/DESIGN_SYSTEM.md.
 * Micro: 120–180ms | Component: 180–250ms | Page: 250–350ms
 */
export const MEERO_MOTION = {
  duration: {
    micro: 0.15,
    component: 0.22,
    page: 0.3,
  },
  ease: [0.2, 0, 0, 1] as const,
} as const;
