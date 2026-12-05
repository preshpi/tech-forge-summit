'use client';
import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Maximize, X } from 'lucide-react';
import QuestionCarousel from '@/components/QuestionCarousel';
import type { AudienceQuestion } from '@/lib/questions/client';

/** Full-screen, stage-ready view of a session's questions. Covers the site header and page chrome; Escape closes it. */
export default function QuestionPresenter({ open, onClose, title, subtitle, questions, page, more, onPage }: {
 open: boolean; onClose: () => void; title: string; subtitle?: string; questions: AudienceQuestion[]; page: number; more: boolean; onPage: (page: number) => void;
}) {
 const dialog = useRef<HTMLDialogElement>(null);
 useEffect(() => {
  const el = dialog.current; if (!el) return;
  if (open && !el.open) el.showModal();
  if (!open && el.open) el.close();
 }, [open]);
 // In browser full screen the first Escape is consumed by the browser, so leaving full screen closes the presenter too.
 useEffect(() => {
  if (!open) return;
  const onChange = () => { if (!document.fullscreenElement) onClose(); };
  document.addEventListener('fullscreenchange', onChange);
  return () => { document.removeEventListener('fullscreenchange', onChange); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); };
 }, [open, onClose]);
 return <dialog ref={dialog} className="qh-present" aria-labelledby="present-title" onClose={onClose}>
  {open && <div className="qh-present__inner">
   <header className="qh-present__bar">
    <div><p className="section-label">Audience questions</p><h2 id="present-title">{title}</h2>{subtitle && <p className="qh-present__subtitle">{subtitle}</p>}</div>
    <div className="qh-present__actions">
     {typeof document !== 'undefined' && document.fullscreenEnabled && <button className="qh-icon-button" aria-label="Full screen" title="Full screen" onClick={() => void dialog.current?.requestFullscreen().catch(() => {})}><Maximize size={18}/></button>}
     <button className="qh-icon-button" aria-label="Close presenter (Esc)" title="Close (Esc)" onClick={onClose}><X size={20}/></button>
    </div>
   </header>
   <div className="qh-present__stage">
    {questions.length
     ? <QuestionCarousel key={page} globalKeys label={`Presenting questions for ${title}`} items={questions} render={q => <article className="qh-question-card qh-present__card"><div className="qh-question-card__head"><span className="qh-avatar" aria-hidden="true">{q.name.slice(0, 1).toUpperCase()}</span><div><strong>{q.name}</strong></div></div><p className="qh-question-body">{q.body}</p>{q.speaker_point && <blockquote className="qh-reference"><span>Referring to</span>{q.speaker_point}</blockquote>}</article>}/>
     : <p className="qh-present__empty">No questions yet. New ones will appear here automatically.</p>}
   </div>
   <footer className="qh-present__foot">
    <span>← → to move · drag to swipe · Esc to close</span>
    {(page > 0 || more) && <div className="qh-present__pages"><button className="qh-button" disabled={page === 0} onClick={() => onPage(page - 1)}><ChevronLeft size={16}/>Newer</button><span>Page {page + 1}</span><button className="qh-button" disabled={!more} onClick={() => onPage(page + 1)}>Older<ChevronRight size={16}/></button></div>}
   </footer>
  </div>}
 </dialog>;
}
