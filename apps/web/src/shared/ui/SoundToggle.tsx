import { useEffect } from 'react';
import { startAmbience, stopAmbience } from '../lib/ambience';
import { playFanSound, soundEnabled, useSoundSetting } from '../lib/fanSound';
import { cn } from './cn';

/**
 * Corner switch for every sound of the site (fan rustle, walk chimes, village background music).
 * Off by default. When it was left on, the soundscape waits for a tap or key press (and keeps
 * waiting until one is allowed to start it), because browsers block sound that starts by itself.
 *
 * `floating` (from sm up) sits in the bottom-left corner and owns the soundscape; `inline`
 * (phones) sits in the header, where a floating pill would cover the page's content.
 */
export function SoundToggle({ placement = 'floating' }: { placement?: 'floating' | 'inline' }) {
  const [on, toggle] = useSoundSetting();
  const floating = placement === 'floating';

  useEffect(() => {
    if (!floating) return;
    if (!on) {
      stopAmbience();
      return;
    }
    // `click` and `keydown` count as the user gesture that allows sound on every browser; a touch
    // `pointerdown` does not (mobile browsers reject play() there). Keep listening until it plays.
    let done = false;
    const stop = () => {
      window.removeEventListener('click', start);
      window.removeEventListener('keydown', start);
    };
    const start = () => {
      // The click that turns sound off also reaches this listener before React removes it.
      if (!soundEnabled()) return;
      void startAmbience().then((playing) => {
        if (playing && !done) {
          done = true;
          stop();
        }
      });
    };
    window.addEventListener('click', start);
    window.addEventListener('keydown', start);
    return () => {
      done = true;
      stop();
    };
  }, [on, floating]);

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
          void startAmbience();
          window.setTimeout(() => playFanSound('open'), 0);
        }
      }}
      className={cn(
        'group min-h-touch min-w-touch items-center justify-center gap-2 rounded-pill text-sm font-medium transition-colors duration-fast print:hidden',
        floating
          ? 'fixed bottom-4 left-4 z-40 hidden border px-3 shadow-raised backdrop-blur sm:inline-flex [body:has([data-dock-bar])_&]:bottom-[5.5rem] lg:[body:has([data-dock-bar])_&]:bottom-4'
          : 'inline-flex sm:hidden',
        !floating
          ? on
            ? 'text-brand-dark'
            : 'text-ink-muted'
          : on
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
      {floating && (
        // Icon only at rest, so the pill covers as little of the page as possible; the label
        // slides out on hover and keyboard focus.
        <span className="-ml-2 max-w-0 overflow-hidden whitespace-nowrap opacity-0 motion-safe:transition-all motion-safe:duration-base group-hover:ml-0 group-hover:max-w-[8rem] group-hover:opacity-100 group-focus-visible:ml-0 group-focus-visible:max-w-[8rem] group-focus-visible:opacity-100">
          Âm thanh làng
        </span>
      )}
    </button>
  );
}
