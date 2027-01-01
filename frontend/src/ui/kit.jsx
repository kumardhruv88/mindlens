import { cn } from '../lib/cn';

/** A speech bubble with a face. Asha's mark. */
export function Mark({ className, strokeWidth = 1.9 }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 4.2c4.7 0 8.200 3.100 8.200 7.300s-3.500 7.300-8.200 7.300c-.9 0-1.800-.1-2.600-.35L5.200 20.700l.85-3.900C4.600 15.500 3.800 13.600 3.800 11.500c0-4.200 3.500-7.300 8.200-7.300Z" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
      <circle cx="9.5" cy="10.400" r="1.150" fill="currentColor" />
      <circle cx="14.500" cy="10.400" r="1.150" fill="currentColor" />
      <path d="M9.200 13.500c1.500 1.400 4.100 1.400 5.600 0" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

export const Wordmark = ({ className }) => (
  <span className={cn('text-leaf inline-flex items-center gap-1.5 whitespace-nowrap', className)}>
    <Mark className="h-[1.6em] w-[1.6em] shrink-0" />
    <span className="text-[1em] leading-none tracking-[-0.02em]"><span className="font-medium">Mind</span><span className="font-bold">Lens</span></span>
  </span>
);

/** Asha is an AI, so she gets the mark, not a face. */
export const AshaAvatar = ({ size = 32, className }) => (
  <span className={cn('bg-leaf inline-flex shrink-0 items-center justify-center rounded-full text-white', className)} style={{ width: size, height: size }} aria-hidden="true">
    <Mark className="h-[64%] w-[64%]" strokeWidth={2.2} />
  </span>
);

const AVATAR_TONES = ['bg-pale text-forest', 'bg-leaf text-white', 'bg-mid text-forest', 'bg-ice text-leaf', 'bg-forest text-white'];

/** Initials, tinted by name so one person keeps one colour. */
export function Avatar({ name = '', size = 40, className }) {
  const clean = name.trim();
  const initials = clean.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0].toUpperCase()).join('') || 'Y';
  let hash = 0;
  for (const ch of clean) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', AVATAR_TONES[hash % AVATAR_TONES.length], className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }} aria-hidden="true">{initials}</span>
  );
}

export const Card = ({ as: Tag = 'section', className, children, ...rest }) => <Tag className={cn('bg-canvas rounded-card', className)} {...rest}>{children}</Tag>;
/** The pale inner panel that white pieces sit on. */
export const Panel = ({ className, children }) => <div className={cn('bg-frost rounded-panel', className)}>{children}</div>;

/** Small label above a heading. */
export const Chip = ({ icon, children, className }) => (
  <span className={cn('bg-ice text-ink inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] leading-none font-medium', className)}>
    <span className="text-leaf inline-flex">{icon ?? <Mark className="h-3.5 w-3.5" strokeWidth={2.2} />}</span>{children}
  </span>
);

const VARIANTS = {
  primary: 'bg-leaf hover:bg-leaf-deep shadow-cta text-white',
  soft: 'bg-pale text-ink hover:bg-[#b4dfcb]',
  outline: 'border-line text-ink hover:border-leaf hover:text-leaf border bg-white',
  danger: 'bg-rose text-white hover:bg-[#a92c32]',
};
const SIZES = { sm: 'min-h-10 px-4 text-[13px]', md: 'min-h-11 px-5 text-[14px]', lg: 'min-h-12 px-6 text-[15px]' };
/** A class string rather than a component, so links and buttons can share it. */
export const btn = (variant = 'primary', size = 'md') => cn(
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-[background-color,color,box-shadow,transform] active:translate-y-px disabled:pointer-events-none disabled:opacity-40',
  SIZES[size], VARIANTS[variant]);

/** A thick arc over a thin track, with children in the middle. */
export function Ring({ value, size = 120, stroke = 12, className, children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const common = { cx: size / 2, cy: size / 2, r, fill: 'none' };
  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle {...common} stroke="var(--color-pale)" strokeWidth={stroke * 0.32} />
        {value > 0 && <circle {...common} stroke="var(--color-leaf)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(Math.min(100, value) / 100) * c} ${c}`} />}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

/** Opening card of every inner page. */
export const PageHead = ({ chip, icon, title, lead, children, as = 'section' }) => (
  <Card as={as} className="px-5 py-10 sm:px-10 sm:py-14">
    {chip && <Chip icon={icon}>{chip}</Chip>}
    <h1 className="text-ink mt-5 max-w-[20ch] text-[38px] leading-[1.06] font-medium tracking-[-0.035em] text-balance sm:text-[52px]">{title}</h1>
    {lead && <p className="text-ink-2 mt-5 max-w-[58ch] text-[15.5px] leading-[1.65]">{lead}</p>}
    {children}
  </Card>
);

export const Section = ({ title, note, className, children, ...rest }) => (
  <Card className={cn('flex flex-col gap-5 p-5 sm:p-8', className)} {...rest}>
    {title && <div>
      <h2 className="text-ink text-[22px] leading-tight font-semibold tracking-[-0.02em]">{title}</h2>
      {note && <p className="text-ink-2 mt-1.5 max-w-[62ch] text-[14px] leading-relaxed">{note}</p>}
    </div>}
    {children}
  </Card>
);
