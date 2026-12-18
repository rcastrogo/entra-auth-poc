import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';

function RouteFallback() {
  return (
    <div className="grid min-h-80 w-full place-items-center">
      <div className="text-center">
        <span className="relative grid size-10 shrink-0 place-items-center">
          <span className="absolute inset-0 rounded-full bg-primary/40 motion-safe:animate-ping [animation-duration:2.5s]" />
          <span className="relative grid size-10 place-items-center rounded-full bg-primary/80 text-background">
            <LoaderCircle className="size-5 motion-safe:animate-spin" fill="none" aria-hidden="true" />
          </span>
        </span>      
      </div>
    </div>
  );
}

// React Router v7 navigates inside startTransition, so an already-visible Suspense
// keeps the old UI instead of showing its fallback. Keying by pathname forces a new
// boundary per route, which does show the fallback while the lazy page loads.
export default function RouteOutlet() {
  const { pathname } = useLocation();
  return (
    <Suspense key={pathname} fallback={<RouteFallback />}>
      <Outlet />
    </Suspense>
  );
}
