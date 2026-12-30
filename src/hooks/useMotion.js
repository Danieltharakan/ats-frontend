import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';
import AOS from 'aos';

export const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Tags page content for AOS (staggered) and re-initialises AOS when new content renders.
export function useAosTagging(ref) {
  const { pathname } = useLocation();
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let frame;
    const tag = () => {
      let changed = false;
      root.querySelectorAll('.page-head, .stat, .card, .table-wrap, .toolbar').forEach((el, i) => {
        if (el.hasAttribute('data-aos') || el.closest('.modal')) return;
        el.setAttribute('data-aos', el.classList.contains('stat') ? 'zoom-in-up' : 'fade-up');
        el.setAttribute('data-aos-delay', String(Math.min(i, 8) * 60));
        changed = true;
      });
      if (changed) AOS.refreshHard();
    };
    const mo = new MutationObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(tag); });
    mo.observe(root, { childList: true, subtree: true });
    tag();
    return () => { mo.disconnect(); cancelAnimationFrame(frame); };
  }, [pathname, ref]);
}

// Sidebar links slide in once; main area eases in on each route change.
export function useShellMotion(sidebarRef, mainRef) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (reduced() || !sidebarRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.brand-plate', { opacity: 0, y: -12, duration: 0.6, ease: 'power3.out' });
      gsap.from('.sidebar nav a', { opacity: 0, x: -16, duration: 0.45, stagger: 0.04, delay: 0.15, ease: 'power2.out' });
    }, sidebarRef);
    return () => ctx.revert();
  }, [sidebarRef]);
  useEffect(() => {
    if (reduced() || !mainRef.current) return;
    gsap.fromTo(mainRef.current, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', clearProps: 'transform' });
  }, [pathname, mainRef]);
}

// Counts a number up from 0 when it appears.
export function useCountUp(value) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const target = Number(value) || 0;
    if (reduced()) { el.textContent = target; return; }
    const o = { v: 0 };
    const tw = gsap.to(o, { v: target, duration: 1.1, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v); } });
    return () => tw.kill();
  }, [value]);
  return ref;
}
