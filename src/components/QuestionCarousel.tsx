'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type Item = { id: string };
type Drag = { pointer: number; x: number; y: number; t: number; active: boolean };

/** Swipeable one-card-at-a-time carousel. Drag (mouse or touch), arrow buttons, or ←/→ keys move between cards. */
export default function QuestionCarousel<T extends Item>({ items, render, label, globalKeys = false }: { items: T[]; render: (item: T) => React.ReactNode; label: string; globalKeys?: boolean }) {
 // Track the active card by id so auto-refresh (which prepends new questions) does not jump the reader to another card.
 const [activeId, setActiveId] = useState<string | null>(null);
 const [dx, setDx] = useState(0);
 const [dragging, setDragging] = useState(false);
 const viewport = useRef<HTMLDivElement>(null);
 const drag = useRef<Drag | null>(null);
 const suppressClick = useRef(false);
 const found = items.findIndex(item => item.id === activeId);
 const index = found === -1 ? 0 : found;
 const go = (next: number) => { const clamped = Math.max(0, Math.min(items.length - 1, next)); setActiveId(items[clamped]?.id ?? null); };
 // Presenter mode: arrow keys (and clicker Page Up/Down, Space) work anywhere, not only when the carousel has focus.
 const keys = useRef({ index, go });
 useEffect(() => { keys.current = { index, go }; });
 useEffect(() => {
  if (!globalKeys) return;
  const onKey = (e: KeyboardEvent) => {
   const target = e.target as HTMLElement | null;
   if (e.altKey || e.ctrlKey || e.metaKey || target?.closest('input, textarea, select, [contenteditable="true"]')) return;
   const { index: i, go: move } = keys.current;
   if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); move(i + 1); }
   else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); move(i - 1); }
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
 }, [globalKeys]);

 function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
  if (e.button !== 0 || items.length < 2) return;
  drag.current = { pointer: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), active: false };
 }
 function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
  const d = drag.current; if (!d || d.pointer !== e.pointerId) return;
  const moveX = e.clientX - d.x, moveY = e.clientY - d.y;
  if (!d.active) {
   if (Math.abs(moveX) < 8 && Math.abs(moveY) < 8) return;
   // Vertical gesture: let the page scroll instead.
   if (Math.abs(moveY) > Math.abs(moveX)) { drag.current = null; return; }
   d.active = true; setDragging(true);
   e.currentTarget.setPointerCapture(e.pointerId);
   window.getSelection()?.removeAllRanges();
  }
  // Rubber-band at the first and last card.
  const atEdge = (index === 0 && moveX > 0) || (index === items.length - 1 && moveX < 0);
  setDx(atEdge ? moveX / 3 : moveX);
 }
 function onPointerEnd(e: React.PointerEvent<HTMLDivElement>) {
  const d = drag.current; drag.current = null;
  if (!d || d.pointer !== e.pointerId || !d.active) return;
  const moveX = e.clientX - d.x;
  const width = viewport.current?.clientWidth ?? 400;
  const fast = Math.abs(moveX) / Math.max(1, performance.now() - d.t) > 0.5;
  if ((moveX < -width * 0.18 || (fast && moveX < -30)) && index < items.length - 1) go(index + 1);
  else if ((moveX > width * 0.18 || (fast && moveX > 30)) && index > 0) go(index - 1);
  setDx(0); setDragging(false);
  suppressClick.current = true; setTimeout(() => { suppressClick.current = false; }, 0);
 }
 function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
  if (globalKeys || e.target !== e.currentTarget) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
 }

 return <div className="qh-carousel" role="region" aria-roledescription="carousel" aria-label={label}>
  <div ref={viewport} className={`qh-carousel__viewport ${dragging ? 'is-dragging' : ''}`} tabIndex={0} aria-label={`${label}. Use left and right arrow keys to move between questions.`}
   onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}
   onClickCapture={e => { if (suppressClick.current) { e.preventDefault(); e.stopPropagation(); } }} onKeyDown={onKeyDown} onDragStart={e => e.preventDefault()}>
   <div className="qh-carousel__track" style={{ transform: `translateX(calc(${index} * -1 * (var(--qh-slide) + var(--qh-slide-gap)) + ${dx}px))` }}>
    {items.map((item, i) => <div className={`qh-carousel__slide ${i === index ? 'is-active' : ''}`} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${items.length}`} aria-hidden={i !== index} inert={i !== index} key={item.id}>{render(item)}</div>)}
   </div>
  </div>
  <div className="qh-carousel__controls">
   <button className="qh-icon-button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous question"><ChevronLeft size={18}/></button>
   <div className="qh-carousel__progress" aria-hidden="true"><span style={{ width: `${((index + 1) / Math.max(1, items.length)) * 100}%` }}/></div>
   <span className="qh-carousel__count" aria-live="polite">{index + 1} / {items.length}</span>
   <button className="qh-icon-button" onClick={() => go(index + 1)} disabled={index >= items.length - 1} aria-label="Next question"><ChevronRight size={18}/></button>
  </div>
  {items.length > 1 && index === 0 && <p className="qh-carousel__hint">Drag or swipe the card to see the next question</p>}
 </div>;
}
