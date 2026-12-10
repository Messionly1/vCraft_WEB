import { useEffect } from 'react';
import { startAmbience, stopAmbience } from '../lib/ambience';
import { playFanSound, useSoundSetting } from '../lib/fanSound';
import { cn } from './cn';

/**
 * Corner switch for every sound of the site (fan rustle, walk chimes, village soundscape).
 * Off by default. When it was left on, the soundscape waits for the first tap or key press,
 * because browsers block sound that starts by itself.
 */
export function SoundToggle() {
  const [on, toggle] = useSoundSetting();

  useEffect(() => {
    if (!on) {
      stopAmbience();
      return;
    }
    const start = () => startAmbience();
    window.addEventListener('pointerdown', start, { once: true });
    window.addEventListener('keydown', start, { once: true });
    return () => {
      window.removeEventListener('pointerdown', start);
      window.removeEventListener('keydown', start);
    };
  }, [on]);

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label="Âm thanh làng nghề"
      title={on ? 'Tắt âm thanh làng nghề' : 'Bật âm thanh làng nghề'}
      onClick={() => {
        toggle();
        if (!on) {
          // This click is the gesture browsers ask for.
          startAmbience();
          window.setTimeout(() => playFanSound('open'), 0);
        }
      }}
      className={cn(
        'group fixed bottom-4 left-4 z-40 [body:has([data-dock-bar])_&]:bottom-[5.5rem] lg:[body:has([data-dock-bar])_&]:bottom-4 inline-flex min-h-touch min-w-touch items-center gap-2 rounded-pill border px-3 text-sm font-medium shadow-raised backdrop-blur transition-colors duration-fast print:hidden',
        on
          ? 'border-brand-dark bg-brand-dark/95 text-paper-light'
          : 'border-paper-edge bg-paper-light/95 text-ink hover:border-brand',
      )}
    >
      <span aria-hidden="true" className="flex h-5 items-end gap-[3px]">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              'w-[3px] rounded-full bg-current',
              on ? 'vc-sound-bar' : 'h-1.5 opacity-60',
            )}
            style={on ? { animationDelay: `${i * 0.17}s` } : undefined}
          />
        ))}
      </span>
      <span className="max-sm:sr-only">Âm thanh làng</span>
    </button>
  );
}
