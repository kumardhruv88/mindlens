import { useEffect, useRef } from 'react';

const LAYERS = [
  { y: 0.50, color: '#CFE7E7', length: 1.1, speed: 0.10 },
  { y: 0.60, color: '#9FD2D1', length: 1.6, speed: -0.14 },
  { y: 0.71, color: '#4DA5A8', length: 2.1, speed: 0.19 },
  { y: 0.83, color: '#0F4A52', length: 1.4, speed: -0.09 },
];

/** A water surface that breathes slowly at rest and moves with whoever is speaking. */
export default function Water({ getLevel, phase = 'idle', depth = 1, sunX = 0.5 }) {
  const canvas = useRef(null);
  const live = useRef({});
  live.current = { getLevel, phase };

  useEffect(() => {
    const element = canvas.current;
    const draw = element.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const line = (y) => 1 - (1 - y) * depth; // a smaller depth lowers the waterline
    let frame;
    let level = 0;
    let sun = 0;
    let width = 0;
    let height = 0;

    const paint = (now) => {
      const t = still ? 0 : now / 1000;
      const { getLevel: read, phase: current } = live.current;
      level += ((read?.() ?? 0) - level) * 0.12;
      const yours = current === 'hearing' || current === 'listening';
      sun += ((yours ? 1 : current === 'idle' ? 0.55 : 0.25) - sun) * 0.04;
      const breath = Math.sin((t * 2 * Math.PI) / 10) * 0.5 + 0.5; // six breaths a minute

      draw.clearRect(0, 0, width, height);
      const radius = Math.min(width, height) * (0.17 + (yours ? level * 0.05 : 0));
      draw.fillStyle = '#F5B041';
      draw.beginPath();
      draw.arc(width * sunX, height * line(0.62 - sun * 0.25), radius, 0, Math.PI * 2);
      draw.fill();

      LAYERS.forEach((layer, i) => {
        const amplitude = height * (0.012 + breath * 0.012 + level * (0.05 + i * 0.012));
        draw.fillStyle = layer.color;
        draw.beginPath();
        draw.moveTo(0, height);
        for (let x = 0; x <= width + 8; x += 8) {
          const p = (x / Math.max(width, 480)) * Math.PI * 2 * layer.length;
          const y = Math.sin(p + t * layer.speed * 6 + i) + 0.4 * Math.sin(p * 2.3 - t * layer.speed * 9);
          draw.lineTo(x, height * line(layer.y) + y * amplitude);
        }
        draw.lineTo(width, height);
        draw.fill();
      });
      if (!still) frame = requestAnimationFrame(paint);
    };

    const resize = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = element.clientWidth;
      height = element.clientHeight;
      element.width = width * ratio;
      element.height = height * ratio;
      draw.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (still) paint(0);
    });
    resize.observe(element);
    if (!still) frame = requestAnimationFrame(paint);
    return () => { cancelAnimationFrame(frame); resize.disconnect(); };
  }, [depth, sunX]);

  return <canvas ref={canvas} className="water" aria-hidden="true" />;
}
