tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
          },
          colors: {
            paper: 'var(--bg-paper)',
            surface: 'var(--bg-surface)',
            ink: 'var(--text-ink)',
            stoneMuted: 'var(--text-muted)',
            borderWarm: 'var(--border-warm)',
            hoverWarm: 'var(--bg-hover)',
            // Organic subject accents (CSS variable driven for crisp light/dark support)
            sage: {
              DEFAULT: 'var(--sage-text)',
              light: 'var(--sage-bg)',
              border: 'var(--sage-border)',
            },
            slateBlue: {
              DEFAULT: 'var(--slate-text)',
              light: 'var(--slate-bg)',
              border: 'var(--slate-border)',
            },
            terracotta: {
              DEFAULT: 'var(--terra-text)',
              light: 'var(--terra-bg)',
              border: 'var(--terra-border)',
            },
          },
          boxShadow: {
            soft: 'var(--shadow-soft)',
            card: 'var(--shadow-card)',
            modal: 'var(--shadow-modal)',
          }
        }
      }
    };

/*************************************************************************
     * 1. SUBJECT CONFIGURATION
     *************************************************************************/
    const CONTENT = window.SITE_CONTENT || window.CONTENT || {};
    const SUBJECTS = CONTENT.subjects || [];
    const DRIVE_PDF_FILES = CONTENT.drivePdfFiles || {};
    const UI = CONTENT.labels || {};
    const SITE = CONTENT.site || {};

    function toTopicId(name) {
      return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }

    const STUDY_MATERIALS = Object.entries(DRIVE_PDF_FILES).flatMap(([subject, records]) =>
      records.trim().split('\n').map(record => {
        const [id, fileName] = record.split('|');
        const partMatch = fileName.match(/^(.*?)\s+part\s+(\d+)$/i);
        const topicName = partMatch ? partMatch[1] : fileName;
        return {
          id,
          subject,
          topic: toTopicId(topicName),
          topicName,
          title: topicName,
          part: partMatch ? `Part ${partMatch[2]}` : '',
          viewUrl: `https://drive.google.com/file/d/${id}/view?usp=sharing`,
          previewUrl: `https://drive.google.com/file/d/${id}/preview`,
          downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
        };
      })
    );

    SUBJECTS.forEach(subject => {
      if (Array.isArray(subject.subdivisions)) {
        let chapterIndex = 0;
        subject.topics = subject.subdivisions.flatMap(subdivision =>
          subdivision.chapters.map(name => ({
            id: toTopicId(name),
            name,
            subdivision: subdivision.name,
            order: chapterIndex++
          }))
        );
      } else {
        subject.topics = [...new Map(
          STUDY_MATERIALS
            .filter(note => note.subject === subject.id)
            .map(note => [note.topic, { id: note.topic, name: note.topicName }])
        ).values()];
      }
    });

    /*************************************************************************
     * ACCENT LOOKUP & APP STATE
     *************************************************************************/
    const ACCENT_MAP = {
      slateBlue:  { bg: 'bg-slateBlue-light',  text: 'text-slateBlue',  border: 'border-slateBlue-border',  dotClass: 'subject-dot-slate' },
      sage:       { bg: 'bg-sage-light',       text: 'text-sage',       border: 'border-sage-border',       dotClass: 'subject-dot-sage' },
      terracotta: { bg: 'bg-terracotta-light', text: 'text-terracotta', border: 'border-terracotta-border', dotClass: 'subject-dot-terracotta' },
    };

    const state = {
      activeSubject: 'all',
      activeTopic: 'all',
      searchQuery: '',
      sortBy: 'part',
      theme: 'dark',
    };

    function applyStaticContent() {
      if (typeof document === 'undefined') return;

      if (SITE.documentTitle) document.title = SITE.documentTitle;

      document.querySelectorAll('[data-content]').forEach(el => {
        const key = el.dataset.content;
        if (SITE[key]) el.textContent = SITE[key];
      });
      document.querySelectorAll('[data-content-link]').forEach(el => {
        const key = el.dataset.contentLink;
        const linkKey = el.dataset.linkKey;
        if (SITE[key]) el.textContent = SITE[key];
        if (linkKey && SITE[linkKey]) el.href = SITE[linkKey];
      });
      document.querySelectorAll('[data-label]').forEach(el => {
        const key = el.dataset.label;
        if (UI[key]) el.textContent = UI[key];
      });
      document.querySelectorAll('[data-label-placeholder]').forEach(el => {
        const key = el.dataset.labelPlaceholder;
        if (UI[key]) el.placeholder = UI[key];
      });
      document.querySelectorAll('[data-creator]').forEach(el => {
        if (SITE.creatorName) el.textContent = SITE.creatorName;
        if (SITE.creatorUrl) el.href = SITE.creatorUrl;
      });
      const mobileMenu = document.getElementById('mobileMenuBtn');
      if (mobileMenu && UI.openMenu) mobileMenu.setAttribute('aria-label', UI.openMenu);
      const closeMenu = document.getElementById('closeSidebarBtn');
      if (closeMenu && UI.closeMenu) closeMenu.setAttribute('aria-label', UI.closeMenu);
    }

    /*************************************************************************
     * THEME TOGGLE (Default: dark, persisted in localStorage)
     *************************************************************************/
    const SUN_ICON = `<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m8.66-10h-1M4.34 12h-1m15.07-6.36l-.7.7M6.34 17.66l-.7.7m12.72 0l-.7-.7M6.34 6.34l-.7-.7M12 8a4 4 0 100 8 4 4 0 000-8z"/></svg>`;
    const MOON_ICON = `<svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>`;

    function applyTheme(theme) {
      const safeTheme = theme === 'dark' ? 'dark' : 'light';
      state.theme = safeTheme;
      document.documentElement.setAttribute('data-theme', safeTheme);
      try {
        localStorage.setItem('dn_theme', safeTheme);
      } catch (_) {}

      const iconHtml = safeTheme === 'dark' ? SUN_ICON : MOON_ICON;
      const labelText = safeTheme === 'dark' ? (UI.lightMode || 'Light Mode') : (UI.darkMode || 'Dark Mode');
      document.querySelectorAll('.theme-icon-slot').forEach(el => (el.innerHTML = iconHtml));
      document.querySelectorAll('.theme-label-slot').forEach(el => (el.textContent = labelText));
    }

    function toggleTheme() {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    }

    function initTheme() {
      let saved = 'dark';
      try {
        const stored = localStorage.getItem('dn_theme');
        if (stored === 'dark' || stored === 'light') saved = stored;
      } catch (_) {}
      applyTheme(saved);
    }

    /*************************************************************************
     * UTILITIES
     *************************************************************************/
    function escapeHtml(str) {
      return String(str || '').replace(/[&<>"']/g, (m) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[m]));
    }

    function formatDate(dateStr) {
      if (!dateStr) return '';
      const d = new Date(dateStr + 'T00:00:00');
      if (Number.isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    function getRecentPdfIds(limit = 4) {
      try {
        const stored = JSON.parse(localStorage.getItem('dn_recent_pdfs') || '[]');
        if (Array.isArray(stored)) {
          return stored.filter(id => STUDY_MATERIALS.some(note => note.id === id)).slice(0, limit);
        }
      } catch (_) {}
      return [];
    }

    function markPdfOpened(id) {
      if (!STUDY_MATERIALS.some(note => note.id === id)) return;
      const recent = getRecentPdfIds(100).filter(recentId => recentId !== id);
      recent.unshift(id);
      try {
        localStorage.setItem('dn_recent_pdfs', JSON.stringify(recent.slice(0, 100)));
      } catch (_) {}
    }

    function getSubject(id) {
      return SUBJECTS.find(s => s.id === id) || null;
    }

    function getTopic(subjectId, topicId) {
      const subj = getSubject(subjectId);
      if (!subj || !subj.topics) return null;
      return subj.topics.find(t => t.id === topicId) || null;
    }

    function getAccent(key) {
      return ACCENT_MAP[key] || ACCENT_MAP.slateBlue;
    }

    /*************************************************************************
     * RENDERING
     *************************************************************************/
    function renderAll() {
      renderSidebar();
      renderHeader();
      renderOverviewCards();
      renderSubTopicPills();
      renderToolbarMode();
      renderNotesList();
    }

    function renderToolbarMode() {
      const heading = document.getElementById('lastOpenedHeading');
      const searchContainer = document.getElementById('searchContainer');
      const sortContainer = document.getElementById('sortContainer');
      const count = document.getElementById('lastOpenedCount');
      const recentIds = getRecentPdfIds(4);
      const toolbar = document.getElementById('contentToolbar');

      if (state.activeSubject === 'all') {
        toolbar.classList.remove('hidden');
        heading.classList.remove('hidden');
        searchContainer.classList.add('hidden');
        sortContainer.classList.add('hidden');
        count.textContent = `${recentIds.length} ${recentIds.length === 1 ? 'PDF' : 'PDFs'}`;
      } else if (state.activeTopic === 'all') {
        toolbar.classList.add('hidden');
        heading.classList.add('hidden');
      } else {
        toolbar.classList.remove('hidden');
        heading.classList.add('hidden');
        searchContainer.classList.remove('hidden');
        sortContainer.classList.remove('hidden');
      }
    }

    function renderSidebar() {
      const navAll = document.getElementById('nav-all');
      document.getElementById('count-all').textContent = STUDY_MATERIALS.length;

      navAll.className = state.activeSubject === 'all'
        ? 'nav-item flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium bg-surface text-ink border border-borderWarm shadow-soft transition'
        : 'nav-item flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-stoneMuted hover:bg-hoverWarm hover:text-ink border border-transparent transition';

      const list = document.getElementById('subjectNavList');
      list.innerHTML = SUBJECTS.map(subj => {
        const acc = getAccent(subj.accent);
        const count = STUDY_MATERIALS.filter(n => n.subject === subj.id).length;
        const isActive = state.activeSubject === subj.id;
        const isTopicAll = isActive && state.activeTopic === 'all';

        const subListHtml = isActive && subj.topics ? `
          <div class="mt-1 ml-5 pl-3 border-l border-borderWarm space-y-0.5">
            ${subj.subdivisions
              ? subj.subdivisions.map(subdivision => `
                <p class="px-2.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-stoneMuted">${escapeHtml(subdivision.name)}</p>
                ${subdivision.chapters.map(chapterName => {
                  const topic = subj.topics.find(t => t.name === chapterName);
                  if (!topic) return '';
                  const tCount = STUDY_MATERIALS.filter(n => n.subject === subj.id && n.topic === topic.id).length;
                  const isTopicActive = state.activeTopic === topic.id;
                  return `
                    <button data-action="select-topic" data-subject="${escapeHtml(subj.id)}" data-topic="${escapeHtml(topic.id)}" class="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      isTopicActive
                        ? `${acc.bg} ${acc.text}`
                        : 'text-stoneMuted hover:bg-hoverWarm hover:text-ink'
                    }">
                      <span class="truncate">${escapeHtml(topic.name)}</span>
                      <span class="text-[10px] opacity-75 ml-2">${tCount}</span>
                    </button>
                  `;
                }).join('')}
              `).join('')
              : subj.topics.map(t => {
                const tCount = STUDY_MATERIALS.filter(n => n.subject === subj.id && n.topic === t.id).length;
                const isTopicActive = state.activeTopic === t.id;
                return `
                  <button data-action="select-topic" data-subject="${escapeHtml(subj.id)}" data-topic="${escapeHtml(t.id)}" class="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    isTopicActive
                      ? `${acc.bg} ${acc.text}`
                      : 'text-stoneMuted hover:bg-hoverWarm hover:text-ink'
                  }">
                    <span class="truncate">${escapeHtml(t.name)}</span>
                    <span class="text-[10px] opacity-75 ml-2">${tCount}</span>
                  </button>
                `;
              }).join('')
            }
          </div>
        ` : '';

        return `
          <div>
            <button data-action="select-subject" data-subject="${escapeHtml(subj.id)}" class="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition border ${
              isTopicAll
                ? 'bg-surface text-ink border-borderWarm shadow-soft'
                : isActive
                  ? 'bg-hoverWarm/60 text-ink border-transparent'
                  : 'border-transparent text-stoneMuted hover:bg-hoverWarm hover:text-ink'
            }">
              <span class="flex items-center gap-2.5 truncate">
                <span class="h-2.5 w-2.5 shrink-0 rounded-full ${acc.dotClass}"></span>
                <span class="truncate">${escapeHtml(subj.name)}</span>
              </span>
              <span class="rounded-full px-2 py-0.5 text-[11px] font-medium ${isActive ? `${acc.bg} ${acc.text}` : 'bg-hoverWarm text-stoneMuted'}">${count}</span>
            </button>
            ${subListHtml}
          </div>
        `;
      }).join('');
    }

    function renderHeader() {
      const bc = document.getElementById('breadcrumbCurrent');
      const title = document.getElementById('viewTitle');
      const subtitle = document.getElementById('viewSubtitle');
      const badge = document.getElementById('viewBadge');
      const backButton = document.getElementById('backButton');
      backButton.classList.toggle('hidden', state.activeSubject === 'all');
      backButton.title = state.activeTopic === 'all' ? (UI.backToAll || 'Back to all subjects') : (UI.backToSubject || 'Back to subject');
      backButton.setAttribute('aria-label', backButton.title);

      if (state.activeSubject === 'all') {
        bc.className = 'text-ink';
        bc.textContent = UI.allSubjects || 'All Subjects';
        title.textContent = SITE.brandName || 'eduNote';
        subtitle.textContent = SITE.defaultQuote || 'You never know what you can do till you try.';
        badge.classList.add('hidden');
      } else {
        const subj = getSubject(state.activeSubject);
        if (!subj) return selectSubject('all');
        const acc = getAccent(subj.accent);
        const topic = state.activeTopic !== 'all' ? getTopic(subj.id, state.activeTopic) : null;
        const count = STUDY_MATERIALS.filter(n => n.subject === subj.id && (state.activeTopic === 'all' || n.topic === state.activeTopic)).length;

        bc.className = topic ? 'inline-flex items-center gap-1.5 text-ink' : 'text-ink';
        bc.innerHTML = topic
          ? `<button data-action="select-subject" data-subject="${escapeHtml(subj.id)}" class="hover:text-ink transition">${escapeHtml(subj.name)}</button>
             <svg class="h-3.5 w-3.5 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
               <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
             </svg>
             <span class="text-ink">${escapeHtml(topic.name)}</span>`
          : escapeHtml(subj.name);
        title.textContent = topic ? topic.name : subj.name;
        subtitle.textContent = topic
          ? `Showing ${subj.name} notes under ${topic.name}.`
          : subj.description;
        badge.textContent = `${count} ${count === 1 ? 'PDF' : 'PDFs'}`;
        badge.className = `inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${acc.bg} ${acc.text} border ${acc.border}`;
      }
    }

    function renderSubTopicPills() {
      const container = document.getElementById('subTopicPills');
      if (state.activeSubject === 'all') {
        container.classList.add('hidden');
        container.innerHTML = '';
        return;
      }
      const subj = getSubject(state.activeSubject);
      if (!subj || !subj.topics || subj.topics.length === 0) {
        container.classList.add('hidden');
        return;
      }
      if (state.activeTopic !== 'all') {
        container.classList.add('hidden');
        container.innerHTML = '';
        return;
      }
      const acc = getAccent(subj.accent);
      const totalCount = STUDY_MATERIALS.filter(n => n.subject === subj.id).length;

      container.classList.remove('hidden');
      container.innerHTML = `
        <div class="chapter-section-heading">
          <div>
            <p class="chapter-section-label">${UI.chapters || 'Chapters'}</p>
            <p class="chapter-section-meta">${totalCount} PDF ${totalCount === 1 ? 'note' : 'notes'} available</p>
          </div>
        </div>
        ${subj.subdivisions.map(subdivision => `
          <section class="chapter-subdivision">
            <h3 class="chapter-subdivision-heading">${escapeHtml(subdivision.name)}</h3>
            <div class="chapter-block-grid">
              ${subdivision.chapters.map(chapterName => {
                const t = subj.topics.find(topic => topic.name === chapterName);
                if (!t) return '';
                const tNotes = STUDY_MATERIALS.filter(n => n.subject === subj.id && n.topic === t.id);
                const tCount = tNotes.length;
                const isActive = state.activeTopic === t.id;
                return `
                  <button
                    type="button"
                    data-action="select-topic"
                    data-subject="${escapeHtml(subj.id)}"
                    data-topic="${escapeHtml(t.id)}"
                    class="chapter-block ${isActive ? 'chapter-block-active' : ''}"
                  >
                    <div class="chapter-block-icon ${acc.bg} ${acc.text} ${acc.border}">
                      <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 13h6M9 17h4" />
                      </svg>
                    </div>
                    <div class="chapter-block-content">
                      <h3>${escapeHtml(t.name)}</h3>
                      <p>${tCount} PDF ${tCount === 1 ? 'note' : 'notes'}</p>
                    </div>
                    <span class="chapter-block-arrow" aria-hidden="true">
                      <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </span>
                  </button>
                `;
              }).join('')}
            </div>
          </section>
        `).join('')}
      `;
    }

    function renderOverviewCards() {
      const container = document.getElementById('subjectOverviewCards');
      if (state.activeSubject !== 'all') {
        container.classList.add('hidden');
        return;
      }
      container.classList.remove('hidden');
      container.innerHTML = SUBJECTS.map(subj => {
        const acc = getAccent(subj.accent);
        const count = STUDY_MATERIALS.filter(n => n.subject === subj.id).length;
        return `
          <button type="button" data-action="select-subject" data-subject="${escapeHtml(subj.id)}" class="group block w-full cursor-pointer rounded-2xl border border-borderWarm bg-surface p-4 text-left shadow-soft transition-all hover:shadow-card hover:-translate-y-0.5">
            <div class="flex items-start justify-between">
              <div class="flex h-10 w-10 items-center justify-center rounded-xl ${acc.bg} ${acc.text} border ${acc.border}">
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
              </div>
              <svg class="h-4 w-4 text-stoneMuted/60 transition group-hover:translate-x-0.5 group-hover:text-ink" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <h3 class="mt-3 text-sm font-semibold text-ink">${escapeHtml(subj.name)}</h3>
            <p class="mt-1 text-xs text-stoneMuted">${count} ${count === 1 ? 'PDF note' : 'PDF notes'}</p>
          </button>
        `;
      }).join('');
    }

    function renderNotesList() {
      const container = document.getElementById('notesContainer');
      if (state.activeSubject !== 'all' && state.activeTopic === 'all') {
        container.classList.add('hidden');
        container.innerHTML = '';
        return;
      }
      container.classList.remove('hidden');
      let filtered = [...STUDY_MATERIALS];

      if (state.activeSubject !== 'all') {
        filtered = filtered.filter(n => n.subject === state.activeSubject);
        if (state.activeTopic !== 'all') {
          filtered = filtered.filter(n => n.topic === state.activeTopic);
        }
      }

      const showingAllNotes = state.activeSubject === 'all' &&
        state.activeTopic === 'all' &&
        !state.searchQuery.trim();
      if (showingAllNotes) {
        const recentIds = getRecentPdfIds(4);
        filtered = recentIds
          .map(id => STUDY_MATERIALS.find(note => note.id === id))
          .filter(Boolean);
      }

      if (state.searchQuery.trim()) {
        const q = state.searchQuery.toLowerCase();
        filtered = filtered.filter(n => {
          const subj = getSubject(n.subject);
          const topic = getTopic(n.subject, n.topic);
          return (
            (n.title || '').toLowerCase().includes(q) ||
            (n.part || '').toLowerCase().includes(q) ||
            (subj ? subj.name.toLowerCase().includes(q) : false) ||
            (topic ? topic.name.toLowerCase().includes(q) : false) ||
            (topic && topic.subdivision ? topic.subdivision.toLowerCase().includes(q) : false)
          );
        });
      }

      filtered.sort((a, b) => {
        if (showingAllNotes) return 0;
        if (state.sortBy === 'part') {
          const subjectCompare = SUBJECTS.findIndex(s => s.id === a.subject) - SUBJECTS.findIndex(s => s.id === b.subject);
          if (subjectCompare !== 0) return subjectCompare;
          const aTopic = getTopic(a.subject, a.topic);
          const bTopic = getTopic(b.subject, b.topic);
          const topicCompare = (aTopic?.order ?? 9999) - (bTopic?.order ?? 9999);
          return topicCompare !== 0
            ? topicCompare
            : a.part.localeCompare(b.part, undefined, { numeric: true });
        }
        if (state.sortBy === 'name') return a.title.localeCompare(b.title, undefined, { numeric: true }) ||
          a.part.localeCompare(b.part, undefined, { numeric: true });
        return 0;
      });

      if (filtered.length === 0) {
        const isEmptyRecentList = state.activeSubject === 'all' &&
          state.activeTopic === 'all' &&
          !state.searchQuery.trim();
        container.innerHTML = `
          <div class="rounded-3xl border border-dashed border-borderWarm bg-surface/60 px-6 py-14 text-center animate-fade-up">
            <div class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-hoverWarm text-stoneMuted">
              <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z" />
              </svg>
            </div>
            <h4 class="text-sm font-semibold text-ink">${isEmptyRecentList ? (UI.noPdfsOpened || 'No PDFs opened yet') : (UI.noMatchingNotes || 'No matching notes found')}</h4>
            <p class="mt-1 text-xs text-stoneMuted max-w-xs mx-auto">${isEmptyRecentList ? (UI.openPdfHint || 'Open a PDF to see it here.') : (UI.noMatchingHint || 'Try searching with another topic or clear your filter.')}</p>
            ${isEmptyRecentList ? '' : `<button data-action="clear-search" class="mt-4 rounded-xl border border-borderWarm bg-surface px-4 py-2 text-xs font-medium text-ink hover:bg-hoverWarm transition">${UI.clearSearch || 'Clear Search'}</button>`}
          </div>
        `;
        return;
      }

      container.innerHTML = filtered.map(note => {
        const subj = getSubject(note.subject);
        const topic = getTopic(note.subject, note.topic);
        const acc = subj ? getAccent(subj.accent) : ACCENT_MAP.slateBlue;
        return `
          <article class="animate-fade-up group flex flex-col gap-3 rounded-2xl border border-borderWarm bg-surface p-4 shadow-soft transition-all hover:shadow-card sm:flex-row sm:items-center sm:justify-between">
            <!-- Left: Icon + Info -->
            <div data-action="preview-note" data-note-id="${escapeHtml(note.id)}" class="flex min-w-0 items-start gap-3.5 sm:items-center cursor-pointer flex-1">
              <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${acc.bg} ${acc.text} border ${acc.border} transition group-hover:scale-[1.03]">
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              <div class="min-w-0 flex-1">
                <h4 class="truncate text-sm font-medium text-ink group-hover:underline underline-offset-2 decoration-ink/30">${escapeHtml(note.title)}</h4>
                <div class="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-stoneMuted">
                  ${state.activeSubject === 'all' && subj ? `
                    <span class="inline-flex items-center gap-1 font-medium ${acc.text}">
                      <span class="h-1.5 w-1.5 rounded-full ${acc.dotClass}"></span>
                      ${escapeHtml(subj.name)}
                    </span>
                    <span class="opacity-40">•</span>
                  ` : ''}
                  ${note.part ? `<span class="rounded-md bg-paper px-2 py-0.5 text-[11px] font-medium text-ink border border-borderWarm">${escapeHtml(note.part)}</span>` : ''}
                </div>
              </div>
            </div>

            <!-- Right: Actions -->
            <div class="flex items-center gap-1.5 self-end sm:self-center shrink-0">
              <button data-action="preview-note" data-note-id="${escapeHtml(note.id)}" class="inline-flex items-center gap-1.5 rounded-xl border border-borderWarm bg-paper px-3 py-1.5 text-xs font-medium text-ink hover:bg-hoverWarm transition" title="${UI.previewPdf || 'Preview PDF'}">
                <svg class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <span>${UI.preview || 'Preview'}</span>
              </button>
              <a href="${escapeHtml(note.viewUrl)}" data-action="open-note" data-note-id="${escapeHtml(note.id)}" target="_blank" rel="noopener noreferrer" class="flex h-8 w-8 items-center justify-center rounded-xl border border-transparent text-stoneMuted hover:border-borderWarm hover:bg-paper hover:text-ink transition" title="${UI.openGoogleDrive || 'Open in Google Drive'}">
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
              <a href="${escapeHtml(note.downloadUrl)}" data-action="open-note" data-note-id="${escapeHtml(note.id)}" target="_blank" rel="noopener noreferrer" class="flex h-8 w-8 items-center justify-center rounded-xl border border-transparent text-stoneMuted hover:border-borderWarm hover:bg-paper hover:text-ink transition" title="${UI.downloadPdf || 'Download PDF'}">
                <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
                </svg>
              </a>
            </div>
          </article>
        `;
      }).join('');
    }

    /*************************************************************************
     * NAVIGATION & PDF PREVIEW MODAL
     *************************************************************************/
    function selectSubject(id) {
      state.activeSubject = id;
      state.activeTopic = 'all';
      if (id === 'all') {
        state.searchQuery = '';
        const searchInput = document.getElementById('searchInput');
        if (searchInput) searchInput.value = '';
        document.getElementById('clearSearchBtn').classList.add('hidden');
      }
      closeMobileSidebar();
      renderAll();
    }

    function selectTopic(subjectId, topicId) {
      state.activeSubject = subjectId;
      state.activeTopic = topicId;
      closeMobileSidebar();
      renderAll();
    }

    function goBack() {
      if (state.activeSubject === 'all') return;
      if (state.activeTopic !== 'all') {
        selectSubject(state.activeSubject);
      } else {
        selectSubject('all');
      }
    }

    function clearSearch() {
      state.searchQuery = '';
      document.getElementById('searchInput').value = '';
      document.getElementById('clearSearchBtn').classList.add('hidden');
      renderNotesList();
    }

    function previewNote(id) {
      const note = STUDY_MATERIALS.find(n => n.id === id);
      if (!note) return;
      markPdfOpened(id);
      if (state.activeSubject === 'all') {
        renderToolbarMode();
        renderNotesList();
      }

      const subj = getSubject(note.subject);
      const acc = subj ? getAccent(subj.accent) : ACCENT_MAP.slateBlue;

      document.getElementById('previewTitle').textContent = note.title;
      document.getElementById('previewMeta').textContent = note.part;

      const badge = document.getElementById('previewSubjectBadge');
      if (subj) {
        badge.textContent = subj.name;
        badge.className = `hidden sm:inline-flex shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${acc.bg} ${acc.text} border ${acc.border}`;
      } else {
        badge.className = 'hidden';
      }

      document.getElementById('previewOpenTabBtn').href = note.viewUrl;
      document.getElementById('previewDownloadBtn').href = note.downloadUrl;
      document.getElementById('missingOpenBtn').href = note.viewUrl;

      const iframe = document.getElementById('previewIframe');
      const notice = document.getElementById('previewMissingNotice');
      const modal = document.getElementById('previewModal');

      modal.classList.remove('hidden');
      modal.classList.add('flex');

      notice.classList.add('hidden');
      notice.classList.remove('flex');
      iframe.classList.remove('hidden');
      iframe.src = note.previewUrl;
    }

    function showMissingNotice() {
      const iframe = document.getElementById('previewIframe');
      const notice = document.getElementById('previewMissingNotice');
      iframe.src = 'about:blank';
      iframe.classList.add('hidden');
      notice.classList.remove('hidden');
      notice.classList.add('flex');
    }

    function closePreviewModal() {
      const modal = document.getElementById('previewModal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      document.getElementById('previewIframe').src = 'about:blank';
    }

    function closeMobileSidebar() {
      document.getElementById('sidebar').classList.add('-translate-x-full');
      document.getElementById('sidebarBackdrop').classList.add('hidden');
    }

    /*************************************************************************
     * EVENTS & BOOTSTRAP
     *************************************************************************/
    document.addEventListener('DOMContentLoaded', () => {
      applyStaticContent();
      const sidebar = document.getElementById('sidebar');
      const backdrop = document.getElementById('sidebarBackdrop');

      document.getElementById('searchInput').addEventListener('input', (event) => {
        state.searchQuery = event.target.value;
        document.getElementById('clearSearchBtn').classList.toggle('hidden', !state.searchQuery);
        renderNotesList();
      });

      document.getElementById('sortSelect').addEventListener('change', (event) => {
        state.sortBy = event.target.value;
        renderNotesList();
      });

      document.addEventListener('click', (event) => {
        const actionElement = event.target.closest('[data-action]');
        if (!actionElement) return;

        const { action, subject, topic, noteId } = actionElement.dataset;
        if (action === 'select-all') selectSubject('all');
        if (action === 'go-back') goBack();
        if (action === 'select-subject') selectSubject(subject);
        if (action === 'select-topic') selectTopic(subject, topic);
        if (action === 'toggle-theme') toggleTheme();
        if (action === 'clear-search') clearSearch();
        if (action === 'close-preview') closePreviewModal();
        if (action === 'preview-note') previewNote(noteId);
        if (action === 'open-note') {
          markPdfOpened(noteId);
          if (state.activeSubject === 'all') {
            renderToolbarMode();
            renderNotesList();
          }
        }
      });

      document.getElementById('mobileMenuBtn').addEventListener('click', () => {
        sidebar.classList.remove('-translate-x-full');
        backdrop.classList.remove('hidden');
      });
      document.getElementById('closeSidebarBtn').addEventListener('click', closeMobileSidebar);
      backdrop.addEventListener('click', closeMobileSidebar);

      window.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closePreviewModal();
      });

      initTheme();
      renderAll();
    });
