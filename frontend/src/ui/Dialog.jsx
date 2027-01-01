import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className="dialog" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <header className="mb-6 flex items-center justify-between gap-4">
        <h2 className="text-[22px] font-semibold tracking-[-0.02em]">{title}</h2>
        <button className="icon-button" onClick={onClose} aria-label="Close"><X size={20} /></button>
      </header>
      {children}
    </dialog>
  );
}
