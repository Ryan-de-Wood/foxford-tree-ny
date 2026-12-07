import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface Props {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

export default function Accordion({ title, children, defaultOpen }: Props) {
  const [open, setOpen] = useState(!!defaultOpen);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!contentRef.current) return;
    if (open) {
      contentRef.current.style.maxHeight = `${contentRef.current.scrollHeight}px`;
    } else {
      contentRef.current.style.maxHeight = '0px';
    }
  }, [open]);

  return (
    <div className="accordion-item">
      <button
        className="accordion-trigger"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={`accordion-content-${title}`}
      >
        <span>{title}</span>
        <ChevronDown
          size={20}
          style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform var(--transition)' }}
          aria-hidden
        />
      </button>
      <div
        ref={contentRef}
        id={`accordion-content-${title}`}
        className={`accordion-content ${open ? 'open' : ''}`}
        aria-hidden={!open}
        style={{ maxHeight: open ? undefined : '0px', overflow: 'hidden', transition: 'max-height var(--transition)' }}
      >
        {children}
      </div>
    </div>
  );
}
