/* ══════════════════════════════════════════════════════════════
   GSAP — ANIMAÇÕES DE ENTRADA DAS SEÇÕES
 
   Padrão usado:
   1. fromTo: define estado inicial e final explicitamente
   2. scrollTrigger: ativa quando o elemento entra na viewport
   3. stagger: delay escalonado entre elementos filhos
   4. Easing power3.out: começa rápido, desacelera suave
 
   ScrollTrigger.batch: anima vários elementos de uma vez
   quando entram na viewport — mais eficiente que um observer
   por elemento.
══════════════════════════════════════════════════════════════ */
gsap.registerPlugin(ScrollTrigger);
 
/* ── Amenidades: texto da esquerda ── */
gsap.fromTo('#amenidades-text .badge, #amenidades-text .section-title, #amenidades-text .amenidades-desc, #amenidades-text .amenidades-highlights, #amenidades-text > div:last-child',
  { opacity: 0, y: 36 },
  {
    opacity: 1, y: 0,
    duration: 0.8, ease: 'power3.out',
    stagger: 0.1,
    scrollTrigger: {
      trigger: '#amenidades',
      start: 'top 75%',
      toggleActions: 'play none none none',
    }
  }
);
 
/* Número grande decorativo: conta de 0 até 8 */
ScrollTrigger.create({
  trigger: '#amenidades',
  start: 'top 80%',
  once: true,
  onEnter() {
    const el = document.querySelector('.amenidades-count');
    if (!el) return;
    gsap.fromTo({ v: 0 }, { v: 8 }, {
      duration: 1.5, ease: 'power2.out',
      onUpdate() { el.textContent = Math.round(this.targets()[0].v) + '+'; }
    });
  }
});
 
/* ── Amenidades: cards da direita (stagger em cascata) ── */
gsap.utils.toArray('.amenidade-card').forEach((card, i) => {
  gsap.to(card, {
    opacity: 1, y: 0,
    duration: 0.7, ease: 'power3.out',
    delay: i * 0.08,
    scrollTrigger: {
      trigger: '#amenidades-grid',
      start: 'top 80%',
      toggleActions: 'play none none none',
    }
  });
});
 
/* ── Blog: header ── */
gsap.fromTo('#blog-header > div, #blog-header > div.blog-header-right',
  { opacity: 0, y: 28 },
  {
    opacity: 1, y: 0,
    duration: 0.8, ease: 'power3.out',
    stagger: 0.15,
    scrollTrigger: { trigger: '#blog', start: 'top 80%', toggleActions: 'play none none none' }
  }
);
 
/* ── Blog: cards do bento entram em sequência
      com leve diferença de escala (zoom in) para profundidade ── */
gsap.utils.toArray('.blog-card').forEach((card, i) => {
  gsap.to(card, {
    opacity: 1, y: 0, scale: 1,
    duration: 0.75, ease: 'power3.out',
    delay: i * 0.1,
    scrollTrigger: {
      trigger: card.closest('.bento-grid, .bento-grid-2'),
      start: 'top 82%',
      toggleActions: 'play none none none',
    }
  });
});