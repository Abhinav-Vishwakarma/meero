import { describe, expect, it } from 'vitest';
import { MEERO_MOTION } from './motion.js';

describe('@meero/ui motion tokens', () => {
  it('defines durations matching Meero design system ranges', () => {
    expect(MEERO_MOTION.duration.micro).toBeGreaterThanOrEqual(0.12);
    expect(MEERO_MOTION.duration.micro).toBeLessThanOrEqual(0.18);
    expect(MEERO_MOTION.duration.component).toBeGreaterThanOrEqual(0.18);
    expect(MEERO_MOTION.duration.component).toBeLessThanOrEqual(0.25);
    expect(MEERO_MOTION.duration.page).toBeGreaterThanOrEqual(0.25);
    expect(MEERO_MOTION.duration.page).toBeLessThanOrEqual(0.35);
  });
});
