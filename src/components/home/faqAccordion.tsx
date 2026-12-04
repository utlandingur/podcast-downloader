'use client';
import { useId, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

type Item = { question: string; answer: string };

/** One question open at a time; the first starts open. */
export const FaqAccordion = ({ items }: { items: Item[] }) => {
  const [open, setOpen] = useState(0);
  const baseId = useId();

  return (
    <div className="flex flex-col border-t border-line">
      {items.map((item, index) => {
        const isOpen = open === index;
        const panelId = `${baseId}-panel-${index}`;
        const buttonId = `${baseId}-button-${index}`;
        return (
          <div key={item.question} className="border-b border-line">
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? -1 : index)}
                className="flex min-h-11 w-full items-center justify-between gap-4 py-5 text-left text-[17px] font-medium text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
              >
                {item.question}
                {isOpen ? (
                  <Minus aria-hidden="true" className="h-5 w-5 shrink-0 text-ink-subtle" />
                ) : (
                  <Plus aria-hidden="true" className="h-5 w-5 shrink-0 text-ink-subtle" />
                )}
              </button>
            </h3>
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
            >
              <p className="mb-5 leading-relaxed text-ink-muted">{item.answer}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
