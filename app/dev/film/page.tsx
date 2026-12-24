import { notFound } from 'next/navigation';
import FilmClient from './film-client';

/*
 * Film mode: a grown company in the real 3D city, with the camera on rails and a record button, for making trailers.
 * Like /dev/world it plays against a copy of the engine in the browser: no sign-in, no database.
 * It exists on your own machine and on preview deployments. On the live site this page does not exist.
 */
export const dynamic = 'force-dynamic';

export default function FilmPage() {
  if (process.env.VERCEL_ENV === 'production') notFound();
  return <FilmClient />;
}
