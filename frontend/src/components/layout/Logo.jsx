import { Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

const css = `
@keyframes logo-sheen {
  0% { transform: translateX(-120%) skewX(-12deg); }
  100% { transform: translateX(420%) skewX(-12deg); }
}
@keyframes logo-pulse-x {
  0%, 100% { transform: scaleX(0.2); opacity: 0.45; }
  50% { transform: scaleX(1); opacity: 1; }
}
`;

export default function Logo({ loading }) {
  return (
    <>
    <style>{css}</style>    
      <div className="mx-auto flex flex-col max-w-6xl sm:flex-row items-center justify-center  sm:gap-3 px-4 py-4">
        <span className="relative grid size-10 shrink-0 place-items-center">
          <span className="absolute inset-0 rounded-full bg-primary/40 motion-safe:animate-ping [animation-duration:2.5s]" />
          <span className="relative grid size-10 place-items-center rounded-full bg-primary/80 text-background">
            <Zap className="size-5 motion-safe:animate-pulse" fill="currentColor" aria-hidden="true" />
          </span>
        </span>
        <h1 className="relative inline-block text-4xl font-semibold tracking-tight sm:text-5xl">
          Aceleradores
          <span
            aria-hidden="true"
            className={cn(
                'mt-px block h-0.5 w-full origin-center rounded-full bg-primary/20',
                {'bg-primary/80 motion-safe:animate-[logo-pulse-x_1.6s_ease-in-out_infinite]': loading > 0}
            )}
          />
        </h1>
      </div>
    </>

  );
}