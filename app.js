/**
 * ============================================================================
 * 365 DAYS — Main Application Controller
 * ============================================================================
 */

(function () {
  const state = {
    currentView: 'home',
    currentChapterIndex: 0,
    lightboxIndex: 0
  };

  // DOM Elements
  const landingScreen = document.getElementById('landing-screen');
  const openStoryBtn = document.getElementById('open-story-btn');
  const mainApp = document.getElementById('main-app');

  const navButtons = document.querySelectorAll('[data-nav]');
  const mobileToggle = document.getElementById('mobile-menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const pageViews = document.querySelectorAll('.page-view');

  // Novel Elements
  const chapterSelect = document.getElementById('chapter-select');
  const bookPage = document.getElementById('book-page');
  const chapterBadge = document.getElementById('chapter-badge');
  const chapterDate = document.getElementById('chapter-date');
  const chapterTitle = document.getElementById('chapter-title');
  const chapterBody = document.getElementById('chapter-body');
  const pageNumber = document.getElementById('page-number');
  const prevChapterBtn = document.getElementById('prev-chapter-btn');
  const nextChapterBtn = document.getElementById('next-chapter-btn');

  // Memories & Lightbox Elements
  const memoriesGrid = document.getElementById('memories-grid');
  const lightboxModal = document.getElementById('lightbox-modal');
  const lightboxBackdrop = document.getElementById('lightbox-backdrop');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxDate = document.getElementById('lightbox-date');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxDesc = document.getElementById('lightbox-desc');

  /* ========================================================================
     1. LANDING SCREEN -> MAIN APP
  ======================================================================== */
  function openOurStory() {
    if (window.AudioController) {
      window.AudioController.unlock();
    }

    landingScreen.classList.add('is-leaving');
    mainApp.classList.remove('is-hidden');
    mainApp.setAttribute('aria-hidden', 'false');

    requestAnimationFrame(() => {
      mainApp.classList.add('is-visible');
    });

    setTimeout(() => {
      landingScreen.classList.remove('is-active');
      landingScreen.classList.add('is-hidden');
    }, 900);

    navigateTo('home');
  }

  /* ========================================================================
     2. NAVIGATION & MUSIC RULES
  ======================================================================== */
  function navigateTo(viewName) {
    if (!viewName) return;
    state.currentView = viewName;

    // Update active view
    pageViews.forEach((view) => {
      const isTarget = view.id === `view-${viewName}`;
      view.classList.toggle('is-active', isTarget);
    });

    // Update active nav buttons (desktop & mobile)
    document.querySelectorAll('.nav-link').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.nav === viewName);
    });

    // Close mobile menu if open
    if (mobileNav && mobileToggle) {
      mobileNav.classList.remove('is-open');
      mobileToggle.classList.remove('is-open');
      mobileToggle.setAttribute('aria-expanded', 'false');
    }

    // Trigger music rules according to active feature
    if (window.AudioController) {
      if (viewName === 'novel') {
        window.AudioController.switchToTrack('novel');
      } else if (viewName === 'memories') {
        window.AudioController.switchToTrack('memories');
      }
    }

    // Re-trigger polaroid reveal when entering memories
    if (viewName === 'memories') {
      revealVisiblePolaroids();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ========================================================================
     3. OUR NOVEL (DIGITAL BOOK)
  ======================================================================== */
  function initNovel() {
    const chapters = window.NOVEL_CHAPTERS || [];
    if (!chapters.length || !chapterSelect) return;

    chapterSelect.innerHTML = '';
    chapters.forEach((ch, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `${ch.badge} — ${ch.title}`;
      chapterSelect.appendChild(opt);
    });

    chapterSelect.addEventListener('change', (e) => {
      const targetIdx = parseInt(e.target.value, 10);
      const direction = targetIdx >= state.currentChapterIndex ? 'next' : 'prev';
      renderChapter(targetIdx, direction);
    });

    prevChapterBtn.addEventListener('click', () => {
      if (state.currentChapterIndex > 0) {
        renderChapter(state.currentChapterIndex - 1, 'prev');
      }
    });

    nextChapterBtn.addEventListener('click', () => {
      if (state.currentChapterIndex < chapters.length - 1) {
        renderChapter(state.currentChapterIndex + 1, 'next');
      }
    });

    renderChapter(0);
  }

  function renderChapter(index, direction) {
    const chapters = window.NOVEL_CHAPTERS || [];
    if (index < 0 || index >= chapters.length) return;

    state.currentChapterIndex = index;
    const chapter = chapters[index];

    if (chapterSelect) {
      chapterSelect.value = String(index);
    }

    // Book page-turn animation
    if (bookPage && direction) {
      bookPage.classList.remove('is-turning-next', 'is-turning-prev');
      // Force reflow so animation replays cleanly
      void bookPage.offsetWidth;
      bookPage.classList.add(direction === 'next' ? 'is-turning-next' : 'is-turning-prev');
    }

    chapterBadge.textContent = chapter.badge;
    chapterDate.textContent = chapter.date || '';
    chapterTitle.textContent = chapter.title;
    pageNumber.textContent = `Page ${index + 1} of ${chapters.length}`;

    // Render paragraphs safely
    chapterBody.innerHTML = '';
    (chapter.paragraphs || []).forEach((text) => {
      const p = document.createElement('p');
      p.textContent = text;
      chapterBody.appendChild(p);
    });

    if (chapter.quote) {
      const quoteBox = document.createElement('blockquote');
      quoteBox.className = 'chapter-quote';
      (chapter.quote.lines || []).forEach((line) => {
        const lineEl = document.createElement('span');
        lineEl.className = 'chapter-quote-line';
        lineEl.textContent = line;
        quoteBox.appendChild(lineEl);
      });
      if (chapter.quote.author) {
        const authorEl = document.createElement('cite');
        authorEl.className = 'chapter-quote-author';
        authorEl.textContent = chapter.quote.author;
        quoteBox.appendChild(authorEl);
      }
      chapterBody.appendChild(quoteBox);
    }

    if (chapter.placeholderNote) {
      const note = document.createElement('div');
      note.className = 'chapter-placeholder-note';
      note.textContent = chapter.placeholderNote;
      chapterBody.appendChild(note);
    }

    prevChapterBtn.disabled = index === 0;
    nextChapterBtn.disabled = index === chapters.length - 1;
  }

  /* ========================================================================
     4. OUR MEMORIES (POLAROID GALLERY & LIGHTBOX)
  ======================================================================== */
  const POLAROID_TILTS = [-2.2, 1.8, -1.4, 2.3, -1.9, 1.5];

  function initMemories() {
    const memories = window.MEMORIES_DATA || [];
    if (!memoriesGrid) return;

    memoriesGrid.innerHTML = '';

    memories.forEach((item, idx) => {
      const card = document.createElement('article');
      card.className = 'polaroid-card';
      card.style.setProperty('--tilt', `${POLAROID_TILTS[idx % POLAROID_TILTS.length]}deg`);
      card.style.transitionDelay = `${(idx % 6) * 70}ms`;
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `Lihat foto: ${item.caption}`);

      const tape = document.createElement('div');
      tape.className = 'polaroid-tape';
      tape.setAttribute('aria-hidden', 'true');

      const frame = document.createElement('div');
      frame.className = 'polaroid-frame';

      const img = document.createElement('img');
      img.src = item.image;
      img.alt = item.caption;
      img.loading = 'lazy';

      img.addEventListener('error', () => {
        frame.innerHTML = `
          <div class="polaroid-fallback">
            <span>♡</span>
            <small>Tambahkan foto:<br>${item.image}</small>
          </div>
        `;
      });

      frame.appendChild(img);

      const captionWrap = document.createElement('div');
      captionWrap.className = 'polaroid-caption-wrap';
      captionWrap.innerHTML = `
        <h3 class="polaroid-caption">${escapeHtml(item.caption)}</h3>
      `;

      card.appendChild(tape);
      card.appendChild(frame);
      card.appendChild(captionWrap);

      card.addEventListener('click', () => openLightbox(idx));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(idx);
        }
      });

      memoriesGrid.appendChild(card);
    });

    setupPolaroidObserver();
  }

  function setupPolaroidObserver() {
    const cards = document.querySelectorAll('.polaroid-card');
    if (!('IntersectionObserver' in window)) {
      cards.forEach((c) => c.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    cards.forEach((card) => observer.observe(card));
  }

  function revealVisiblePolaroids() {
    const cards = document.querySelectorAll('.polaroid-card');
    cards.forEach((card, i) => {
      const rect = card.getBoundingClientRect();
      if (rect.top < window.innerHeight + 120) {
        setTimeout(() => {
          card.classList.add('is-visible');
        }, Math.min(i, 8) * 60);
      }
    });
  }

  function openLightbox(index) {
    const memories = window.MEMORIES_DATA || [];
    if (!memories.length || !lightboxModal) return;

    state.lightboxIndex = (index + memories.length) % memories.length;
    const item = memories[state.lightboxIndex];

    lightboxImg.style.display = 'block';
    lightboxImg.onerror = () => {
      lightboxImg.style.display = 'none';
    };
    lightboxImg.src = item.image;
    lightboxImg.alt = item.caption;
    lightboxDate.textContent = item.date
      ? `${item.date} • ${state.lightboxIndex + 1} / ${memories.length}`
      : `${state.lightboxIndex + 1} / ${memories.length}`;
    lightboxCaption.textContent = item.caption;
    lightboxDesc.textContent = item.description || '';

    lightboxModal.classList.remove('is-hidden');
    requestAnimationFrame(() => {
      lightboxModal.classList.add('is-open');
    });
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lightboxModal) return;
    lightboxModal.classList.remove('is-open');
    setTimeout(() => {
      lightboxModal.classList.add('is-hidden');
    }, 300);
    document.body.style.overflow = '';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ========================================================================
     5. EVENT BINDINGS & INIT
  ======================================================================== */
  function bindEvents() {
    if (openStoryBtn) {
      openStoryBtn.addEventListener('click', openOurStory);
    }

    navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        navigateTo(btn.dataset.nav);
      });
    });

    if (mobileToggle && mobileNav) {
      mobileToggle.addEventListener('click', () => {
        const isOpen = mobileNav.classList.toggle('is-open');
        mobileToggle.classList.toggle('is-open', isOpen);
        mobileToggle.setAttribute('aria-expanded', String(isOpen));
      });
    }

    if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
    if (lightboxBackdrop) lightboxBackdrop.addEventListener('click', closeLightbox);
    if (lightboxPrev) {
      lightboxPrev.addEventListener('click', () => openLightbox(state.lightboxIndex - 1));
    }
    if (lightboxNext) {
      lightboxNext.addEventListener('click', () => openLightbox(state.lightboxIndex + 1));
    }

    document.addEventListener('keydown', (e) => {
      if (lightboxModal && !lightboxModal.classList.contains('is-hidden')) {
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') openLightbox(state.lightboxIndex - 1);
        if (e.key === 'ArrowRight') openLightbox(state.lightboxIndex + 1);
      }
    });

    // Touch swipe support for Lightbox on mobile
    if (lightboxModal) {
      let touchStartX = 0;
      lightboxModal.addEventListener(
        'touchstart',
        (e) => {
          touchStartX = e.changedTouches[0].screenX;
        },
        { passive: true }
      );
      lightboxModal.addEventListener(
        'touchend',
        (e) => {
          const touchEndX = e.changedTouches[0].screenX;
          const diff = touchStartX - touchEndX;
          if (Math.abs(diff) > 45) {
            if (diff > 0) {
              openLightbox(state.lightboxIndex + 1);
            } else {
              openLightbox(state.lightboxIndex - 1);
            }
          }
        },
        { passive: true }
      );
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    initNovel();
    initMemories();
  });
})();
