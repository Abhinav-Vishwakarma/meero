import { redirect } from 'next/navigation';

/**
 * Public demo workspace UI is disabled for the simplified chat-first product.
 * Isolated organizer evaluation remains active at POST /api/v1/challenge/evaluate.
 */
export default function DemoDisabledPage(): never {
  redirect('/sign-in');
}
