import { useEffect, useRef } from 'react';

const BUCKETS = 200;
const COLOURS = { her: '#0f7a5f', you: '#7cc2a5' };

/**
 * One line that is the meter for the whole talk: flat when quiet, dark green
 * when Asha speaks, light green when the person does. Levels are read inside
 * the animation frame, so talking does not re-render React.
 */
export default function Waveline({ getLevel, phase, height = 44 }) {
  const ref = useRef(null);
  const now = useRef({});
  now.current = { getLevel, phase };
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const history = Array.from({ length: BUCKETS }, () => ({ v: 0, who: 'you' }));
    let raf = 0;
    let smooth = 0;
    const resize = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, canvas.clientWidth * ratio);
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    });
    resize.observe(canvas);
    const draw = () => {
      const { getLevel: read, phase: current } = now.current;
      const level = ['speaking', 'hearing', 'listening'].includes(current) ? read() : 0;
      smooth += (level - smooth) * (level > smooth ? 0.55 : 0.12);
      history.push({ v: Math.min(1, smooth), who: current === 'speaking' ? 'her' : 'you' });
      history.shift();
      const width = canvas.clientWidth;
      const mid = height / 2;
      const step = width / BUCKETS;
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = 1;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#c9e9da';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, mid);
      ctx.lineTo(width, mid);
      ctx.stroke();
      ctx.lineWidth = Math.max(1.25, step * 0.62);
      history.forEach(({ v, who }, i) => {
        if (v < 0.03) return;
        ctx.globalAlpha = 0.15 + (i / BUCKETS) * 0.85;
        ctx.strokeStyle = COLOURS[who];
        ctx.beginPath();
        ctx.moveTo(i * step, mid - v * (mid - 3));
        ctx.lineTo(i * step, mid + v * (mid - 3));
        ctx.stroke();
      });
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); resize.disconnect(); };
  }, [height]);
  return <canvas ref={ref} style={{ width: '100%', height }} aria-hidden="true" />;
}
