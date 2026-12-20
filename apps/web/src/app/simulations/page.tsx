import { redirect } from 'next/navigation';

/**
 * Simulation Lab UI is disabled for the simplified chat-first product.
 * Automated paired-case tests and simulation-only execution remain active.
 */
export default function SimulationsDisabledPage(): never {
  redirect('/assistant');
}
