import type { CSSProperties } from 'react';
import butterflyUrl from '../assets/twf-butterfly.png';

interface Props {
  /** Width in px (height follows the 128/108 aspect ratio). */
  size?: number;
  className?: string;
}

/**
 * The TWF butterfly (cropped from the logo) used as a CSS mask over a gradient,
 * with a wing-flap animation (see .twf-butterfly in index.css).
 */
export function Butterfly({ size = 30, className = '' }: Props) {
  const style: CSSProperties = {
    width: size,
    aspectRatio: '128 / 108',
    background: 'linear-gradient(135deg, #7c6cff, #38d6e8)',
    maskImage: `url(${butterflyUrl})`,
    WebkitMaskImage: `url(${butterflyUrl})`,
    maskSize: 'contain',
    WebkitMaskSize: 'contain',
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
    maskPosition: 'center',
    WebkitMaskPosition: 'center',
  };
  return <div aria-hidden="true" className={`twf-butterfly shrink-0 ${className}`} style={style} />;
}
