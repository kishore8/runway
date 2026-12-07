import { redirect } from 'next/navigation';

/** The rebuilt game lived here while it was being built; it is now the game at /play. */
export default function V2() {
  redirect('/play');
}
