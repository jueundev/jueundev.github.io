/* Life in Beta 티스토리 스킨(tistory-skin a035ca6)의 script.js 를 Jekyll 판으로 옮긴 것. 바꾼 곳은 'Jekyll 판' 주석과 SKIN_BASE 두 곳뿐이다. */
/* ===================================
   Life in Beta - Tistory Skin Script
   =================================== */

(function () {
  'use strict';

  // === 테마 ===
  const themeToggle = document.getElementById('themeToggle');
  const html = document.documentElement;
  const safeStorage = {
    get: function(key) {
      try { return window.localStorage ? window.localStorage.getItem(key) : null; }
      catch (e) { return null; }
    },
    set: function(key, value) {
      try {
        if (window.localStorage) window.localStorage.setItem(key, value);
      } catch (e) {}
    },
    sessionGet: function(key) {
      try { return window.sessionStorage ? window.sessionStorage.getItem(key) : null; }
      catch (e) { return null; }
    },
    sessionSet: function(key, value) {
      try {
        if (window.sessionStorage) window.sessionStorage.setItem(key, value);
      } catch (e) {}
    }
  };

  // OS 다크모드 자동 감지 (저장된 테마가 없을 때)
  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const savedTheme = safeStorage.get('theme') || (prefersDark ? 'dark' : 'light');
  html.setAttribute('data-theme', savedTheme);

  function syncHljsTheme(theme) {
    var light = document.getElementById('hljs-light');
    var dark = document.getElementById('hljs-dark');
    if (light) light.disabled = (theme === 'dark');
    if (dark) dark.disabled = (theme === 'light');
  }
  syncHljsTheme(savedTheme);

  themeToggle?.addEventListener('click', () => {
    const current = html.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    safeStorage.set('theme', next);
    syncHljsTheme(next);
    document.dispatchEvent(new CustomEvent('themeChanged'));
  });

  // === 사이드바 ===
  const sidebarToggle = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const body = document.body;

  function openSidebar() {
    sidebar?.classList.add('open');
    sidebarOverlay?.classList.add('visible');
    body.classList.add('sidebar-open');
  }

  function closeSidebar() {
    sidebar?.classList.remove('open');
    sidebarOverlay?.classList.remove('visible');
    body.classList.remove('sidebar-open');
  }

  sidebarToggle?.addEventListener('click', () => {
    sidebar?.classList.contains('open') ? closeSidebar() : openSidebar();
  });

  sidebarOverlay?.addEventListener('click', closeSidebar);

  // ESC로 닫기
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeSidebar();
      closeSearch();
    }
  });

  // === 검색 ===
  const searchBtn = document.getElementById('searchBtn');
  const searchOverlay = document.getElementById('searchOverlay');
  const searchClose = document.getElementById('searchClose');
  const searchInput = document.querySelector('.search-input');

  function openSearch() {
    searchOverlay?.classList.add('open');
    setTimeout(() => searchInput?.focus(), 100);
  }

  function closeSearch() {
    searchOverlay?.classList.remove('open');
  }

  searchBtn?.addEventListener('click', openSearch);
  searchClose?.addEventListener('click', closeSearch);

  // === 읽기 진행바 ===
  const readingProgress = document.getElementById('readingProgress');

  function updateProgress() {
    if (!readingProgress) return;
    const postBody = document.getElementById('postBody');
    if (!postBody) {
      readingProgress.style.width = '0%';
      return;
    }
    const scrollTop = window.scrollY;
    const docHeight = document.body.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    readingProgress.style.width = Math.min(pct, 100) + '%';
  }

  // === 스크롤 탑 ===
  const scrollTopBtn = document.getElementById('scrollTop');

  var siteHeader = document.getElementById('siteHeader');
  function handleScroll() {
    updateProgress();
    if (scrollTopBtn) {
      scrollTopBtn.classList.toggle('visible', window.scrollY > 400);
    }
    if (siteHeader) {
      siteHeader.classList.toggle('scrolled', window.scrollY > 10);
    }
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  scrollTopBtn?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // === 목차 (TOC) 자동 생성 ===
  // - 데스크톱(≥1348px): 우측 여백에 따라오는 고정 패널 (본문과 겹치지 않음, 진행바 + 접기)
  // - 태블릿(701~1347px): 본문 상단 스티키 카드
  // - 모바일(≤700px): 플로팅 "목차" 버튼 + 바텀 시트
  function buildTOC() {
    const postBody = document.getElementById('postBody');
    const toc = document.getElementById('toc');
    const tocWrapper = document.getElementById('tocWrapper');
    if (!postBody || !toc || !tocWrapper) return;
    if (tocWrapper.dataset.enhanced === 'true') return;
    tocWrapper.dataset.enhanced = 'true';

    const headings = Array.from(postBody.querySelectorAll('h2, h3, h4')).filter(function(h) {
      return !h.closest('.another_category') && !h.closest('.tt_box_namecard');
    });
    if (headings.length < 2) return;

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const WIDE_MQ = window.matchMedia ? window.matchMedia('(min-width: 1348px)') : null;
    const headerOffset = 90;

    let sheet = null;
    let backdrop = null;
    let fab = null;
    let sheetLinks = [];
    let activeIdx = -1;

    headings.forEach((h, i) => {
      if (!h.id) {
        const base = (h.textContent || '')
          .trim()
          .toLowerCase()
          .replace(/[^\w가-힣\s-]/g, '')
          .replace(/\s+/g, '-')
          .slice(0, 48);
        h.id = base ? 'heading-' + base + '-' + i : 'heading-' + i;
      }
    });

    tocWrapper.classList.add('visible');
    toc.setAttribute('aria-label', '본문 목차');

    function setActive(idx) {
      if (idx === activeIdx) return;
      activeIdx = idx;
      toc.querySelectorAll('a').forEach(function(link, i) {
        link.classList.toggle('active', i === idx);
      });
      sheetLinks.forEach(function(link, i) {
        link.classList.toggle('active', i === idx);
      });
      if (idx >= 0 && WIDE_MQ && WIDE_MQ.matches) {
        const link = toc.querySelectorAll('a')[idx];
        const box = tocWrapper.getBoundingClientRect();
        const lr = link.getBoundingClientRect();
        if (lr.top < box.top + 32 || lr.bottom > box.bottom - 16) {
          link.scrollIntoView({ block: 'nearest' });
        }
      }
    }

    function closeSheet() {
      sheet.classList.remove('open');
      backdrop.classList.remove('open');
      document.body.classList.remove('toc-sheet-open');
    }

    function gotoHeading(h, link) {
      if (link) link.classList.add('active');
      setActive(headings.indexOf(h));
      if (history.replaceState) history.replaceState(null, '', '#' + h.id);
      h.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      if (sheet && sheet.classList.contains('open')) closeSheet();
      h.classList.remove('heading-flash');
      void h.offsetWidth;
      h.classList.add('heading-flash');
    }

    function makeLink(h) {
      const a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent;
      a.className = h.tagName === 'H3' ? 'toc-h3' : h.tagName === 'H4' ? 'toc-h4' : '';
      a.dataset.target = h.id;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        gotoHeading(h, a);
      });
      return a;
    }

    // --- 목차 헤더: 개수 / 맨 처음으로 / 접기 ---
    const tocTitle = tocWrapper.querySelector('.toc-title');
    if (tocTitle && !tocTitle.querySelector('.toc-tools')) {
      tocTitle.classList.add('with-tools');
      tocTitle.innerHTML = '<span class="toc-label">목차</span>';

      const tools = document.createElement('div');
      tools.className = 'toc-tools';

      const count = document.createElement('span');
      count.className = 'toc-count';
      count.textContent = headings.length;

      const topBtn = document.createElement('button');
      topBtn.type = 'button';
      topBtn.className = 'toc-top';
      topBtn.setAttribute('aria-label', '본문 처음으로');
      topBtn.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<polyline points="17 11 12 6 7 11"/><polyline points="17 18 12 13 7 18"/>' +
        '</svg>';
      topBtn.addEventListener('click', function() {
        postBody.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      });

      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'toc-toggle';
      toggle.setAttribute('aria-label', '목차 접기');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.innerHTML =
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<polyline points="6 15 12 9 18 15"/>' +
        '</svg>';
      toggle.addEventListener('click', function() {
        const collapsed = tocWrapper.classList.toggle('collapsed');
        toggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        toggle.setAttribute('aria-label', collapsed ? '목차 펼치기' : '목차 접기');
      });

      tools.appendChild(count);
      tools.appendChild(topBtn);
      tools.appendChild(toggle);
      tocTitle.appendChild(tools);
    }

    // --- 본문 목록 (데스크톱/태블릿 패널) ---
    headings.forEach((h) => toc.appendChild(makeLink(h)));

    // --- 읽기 진행 막대 ---
    const progress = document.createElement('div');
    progress.className = 'toc-progress';
    tocWrapper.appendChild(progress);

    // --- 모바일: 플로팅 버튼 + 바텀 시트 ---
    function buildMobileUI() {
      sheet = document.createElement('div');
      sheet.className = 'toc-sheet';
      sheet.setAttribute('role', 'dialog');
      sheet.setAttribute('aria-label', '본문 목차');

      const header = document.createElement('div');
      header.className = 'toc-sheet-header';
      header.innerHTML =
        '<span class="sheet-label">목차</span>' +
        '<span class="sheet-count"></span>' +
        '<button type="button" class="sheet-close" aria-label="목차 닫기">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' +
            '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>' +
          '</svg>' +
        '</button>';
      header.querySelector('.sheet-count').textContent = headings.length;

      const body = document.createElement('div');
      body.className = 'toc-sheet-body';
      const list = document.createElement('nav');
      list.className = 'toc';
      list.setAttribute('aria-label', '본문 목차');
      headings.forEach((h) => list.appendChild(makeLink(h)));
      sheetLinks = Array.from(list.querySelectorAll('a'));
      body.appendChild(list);

      sheet.appendChild(header);
      sheet.appendChild(body);

      backdrop = document.createElement('div');
      backdrop.className = 'toc-sheet-backdrop';

      fab = document.createElement('button');
      fab.type = 'button';
      fab.className = 'toc-fab';
      fab.setAttribute('aria-label', '목차 열기');
      fab.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
          '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>' +
          '<line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>' +
        '</svg>' +
        '<span>목차</span>';

      document.body.appendChild(backdrop);
      document.body.appendChild(sheet);
      document.body.appendChild(fab);

      function openSheet() {
        sheet.classList.add('open');
        backdrop.classList.add('open');
        document.body.classList.add('toc-sheet-open');
        fab.classList.remove('show');
      }
      fab.addEventListener('click', openSheet);
      backdrop.addEventListener('click', closeSheet);
      header.querySelector('.sheet-close').addEventListener('click', closeSheet);
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') closeSheet();
      });
    }
    buildMobileUI();

    // 모바일/태블릿 → 데스크톱 전환 시 시트 자동 닫기
    if (window.matchMedia) {
      const mobMQ = window.matchMedia('(max-width: 1347px)');
      const onMQChange = (e) => { if (!e.matches) closeSheet(); };
      if (typeof mobMQ.addEventListener === 'function') {
        mobMQ.addEventListener('change', onMQChange);
      } else if (typeof mobMQ.addListener === 'function') {
        mobMQ.addListener(onMQChange);
      }
    }

    // --- 스크롤 + 리사이즈 동작 ---
    let postTop = 0;

    function update() {
      const rect = postBody.getBoundingClientRect();
      const vh = window.innerHeight || 1;

      const progressDone = Math.max(0, headerOffset - rect.top);
      const progressTotal = Math.max(1, postBody.offsetHeight - vh);
      progress.style.transform = 'scaleY(' + Math.min(1, progressDone / progressTotal) + ')';

      let idx = -1;
      for (let i = headings.length - 1; i >= 0; i--) {
        if (headings[i].getBoundingClientRect().top <= headerOffset) { idx = i; break; }
      }
      if (idx === -1 && (window.scrollY + vh >= document.documentElement.scrollHeight - 60)) {
        idx = headings.length - 1;
      }
      setActive(idx);

      if (WIDE_MQ && WIDE_MQ.matches) {
        if (!tocWrapper.classList.contains('collapsed')) {
          tocWrapper.classList.toggle('toc-hidden', window.scrollY < postTop - 160);
        } else {
          tocWrapper.classList.remove('toc-hidden');
        }
      }

      if (fab) {
        const expected = window.scrollY > 260 && !(sheet && sheet.classList.contains('open'));
        fab.classList.toggle('show', expected);
      }
    }

    function measure() {
      postTop = postBody.getBoundingClientRect().top + window.scrollY;
      update();
    }

    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function() {
        ticking = false;
        update();
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    measure();
  }

  // === 글 읽기 보조 기능 ===
  function initPostReadingTools() {
    const postBody = document.getElementById('postBody');
    if (!postBody || postBody.dataset.readingTools === 'true') return;
    postBody.dataset.readingTools = 'true';

    // 읽는 시간: 코드 블록은 본문 글자 수에서 빼고 줄 수로 따로 센다
    // (본문은 한글 500자, 영문 200단어를 1분으로, 코드는 한 줄에 3초로 잡는다)
    const proseRoot = postBody.cloneNode(true);
    proseRoot.querySelectorAll('pre, script, style').forEach(function(el) { el.remove(); });
    const prose = proseRoot.textContent || '';
    const hangul = (prose.match(/[가-힣]/g) || []).length;
    const latinWords = (prose.match(/[A-Za-z][A-Za-z0-9_.-]*/g) || []).length;
    let codeLines = 0;
    postBody.querySelectorAll('pre').forEach(function(pre) {
      // 코드 블록 꾸미기가 먼저 돌면 줄마다 .code-line으로 나뉘고 줄바꿈 문자가 사라진다
      const marked = pre.querySelectorAll('.code-line').length;
      codeLines += marked || (pre.textContent || '').split('\n').filter(function(line) { return line.trim(); }).length;
    });
    const minutes = Math.max(1, Math.round(hangul / 500 + latinWords / 200 + codeLines * 0.05));
    const stats = document.querySelector('.post-stats');
    if (stats && !stats.querySelector('.reading-time')) {
      const item = document.createElement('span');
      item.className = 'reading-time';
      item.textContent = minutes + '분 읽기';
      stats.insertBefore(item, stats.firstChild);
    }

    // 빈 줄용 문단(<p>&nbsp;</p>)은 간격만 남기도록 표시한다 (style.css .post-body p.is-blank)
    Array.from(postBody.querySelectorAll('p')).forEach(function(p) {
      if (p.querySelector('img, iframe, video, figure, input, button')) return;
      if ((p.textContent || '').replace(/[\s\u00a0\u200b]/g, '') === '') p.classList.add('is-blank');
    });

    // 표: 좁은 화면에서 넓은 표가 본문 밖으로 넘치지 않도록 가로 스크롤 영역으로 감싼다
    Array.from(postBody.querySelectorAll('table')).forEach(function(table) {
      if (table.closest('.table-scroll') || table.closest('.another_category')) return;
      if (table.parentElement && table.parentElement.closest('table')) return; // 표 안의 표는 그대로
      const wrap = document.createElement('div');
      wrap.className = 'table-scroll';
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    });

    Array.from(postBody.querySelectorAll('h2, h3')).forEach(function(heading) {
      if (heading.querySelector('.heading-anchor')) return;
      if (!heading.id) return;
      heading.classList.add('has-heading-anchor');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'heading-anchor';
      btn.setAttribute('aria-label', '이 제목 링크 복사');
      btn.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
          '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>' +
          '<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>' +
        '</svg>';
      btn.addEventListener('click', function() {
        const url = window.location.origin + window.location.pathname + '#' + heading.id;
        function done() { showToast('제목 링크가 복사되었습니다.', 1800); }
        function fallback() {
          const input = document.createElement('input');
          input.value = url;
          document.body.appendChild(input);
          input.select();
          document.execCommand('copy');
          input.remove();
          done();
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done).catch(fallback);
        } else {
          fallback();
        }
      });
      heading.appendChild(btn);
    });
  }

  // === 코드 하이라이트 + 복사 버튼 + 줄바꿈 토글 + 라인넘버 ===
  function initHighlight() {
    if (typeof hljs === 'undefined') return;
    hljs.configure({ ignoreUnescapedHTML: true });
    document.querySelectorAll('pre code').forEach(block => {
      if (block.dataset.enhanced === 'true') return;
      hljs.highlightElement(block);

      const pre = block.closest('pre');
      if (!pre || pre.querySelector('.code-toolbar')) return;
      pre.classList.add('code-block');
      block.dataset.enhanced = 'true';

      // 원본 텍스트 저장 (복사용)
      const rawText = block.textContent;

      // 언어 감지
      const classes = block.className.split(/\s+/);
      const langClass = classes.find(c => c.startsWith('language-')) ||
        classes.find(c => c.startsWith('lang-'));
      const lang = langClass ? langClass.replace(/^language-|^lang-/, '') :
        (block.result && block.result.language ? block.result.language : 'code');

      // 상단 toolbar (dots + 언어 + 복사)
      const toolbar = document.createElement('div');
      toolbar.className = 'code-toolbar';
      toolbar.innerHTML =
        '<div class="code-dots"><span class="code-dot red"></span><span class="code-dot yellow"></span><span class="code-dot green"></span></div>' +
        '<span class="code-lang-tag">' + lang + '</span>' +
        '<div class="code-actions"></div>';

      const actions = toolbar.querySelector('.code-actions');

      // 줄바꿈 토글
      const wrapBtn = document.createElement('button');
      wrapBtn.type = 'button';
      wrapBtn.className = 'code-wrap-btn';
      wrapBtn.textContent = 'Wrap';
      wrapBtn.setAttribute('aria-label', '코드 줄바꿈 전환');
      wrapBtn.setAttribute('aria-pressed', 'false');
      wrapBtn.addEventListener('click', () => {
        const isWrapped = pre.classList.toggle('is-wrapped');
        wrapBtn.classList.toggle('active', isWrapped);
        wrapBtn.setAttribute('aria-pressed', isWrapped ? 'true' : 'false');
      });

      // 복사 버튼
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'code-copy-btn';
      btn.textContent = 'Copy';
      btn.setAttribute('aria-label', '코드 복사');

      function fallbackCopy(text) {
        const input = document.createElement('textarea');
        input.value = text;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.left = '-9999px';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
      }

      btn.addEventListener('click', async () => {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(rawText);
          } else {
            fallbackCopy(rawText);
          }
          btn.textContent = 'Copied!';
          btn.classList.add('copied');
          setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 2000);
        } catch (e) {
          fallbackCopy(rawText);
          btn.textContent = 'Copied!';
          btn.classList.add('copied');
          setTimeout(() => { btn.textContent = 'Copy'; btn.classList.remove('copied'); }, 2000);
        }
      });
      actions.appendChild(wrapBtn);
      actions.appendChild(btn);
      pre.insertBefore(toolbar, pre.firstChild);

      // 라인넘버: 코드 내용을 줄 단위로 span.code-line 래핑
      // highlight.js의 여러 줄에 걸친 <span>을 안전하게 분할
      var codeHtml = block.innerHTML;
      var codeLines = codeHtml.split('\n');
      if (codeLines.length > 1 && codeLines[codeLines.length - 1].trim() === '') codeLines.pop();
      var openTags = []; // 현재 열린 span 태그 스택
      block.innerHTML = codeLines.map(function(ln) {
        // 이전 줄에서 열려있던 태그를 앞에 다시 열기
        var prefix = openTags.join('');
        // 이 줄의 열기/닫기 태그를 추적
        var tagRe = /<\/?span[^>]*>/gi;
        var m;
        while ((m = tagRe.exec(ln)) !== null) {
          if (m[0].charAt(1) === '/') { openTags.pop(); }
          else { openTags.push(m[0]); }
        }
        // 열린 태그가 남아있으면 줄 끝에서 닫기
        var suffix = '';
        for (var t = openTags.length - 1; t >= 0; t--) suffix += '</span>';
        return '<span class="code-line">' + prefix + (ln || ' ') + suffix + '</span>';
      }).join('');
    });
  }

  // === 링크 복사 ===
  window.copyLink = function () {
    function fallbackCopy() {
      const input = document.createElement('input');
      input.value = window.location.href;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      showToast('링크가 복사되었습니다!');
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(window.location.href).then(() => {
        showToast('링크가 복사되었습니다!');
      }).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  };

  // === 토스트 알림 ===
  function showToast(msg, duration) {
    var dur = (typeof duration === 'number') ? duration : 2500;
    var existing = document.querySelector('.toast');
    if (existing) existing.remove();

    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    toast.style.cssText =
      'position:fixed;bottom:80px;right:24px;' +
      'background:var(--text-primary);color:var(--bg-primary);' +
      'padding:10px 20px;border-radius:8px;font-size:14px;font-weight:500;' +
      'z-index:99999;opacity:0;transition:all 0.25s ease;' +
      'white-space:nowrap;transform:translateY(10px);' +
      'box-shadow:0 4px 16px rgba(0,0,0,0.18);';
    document.body.appendChild(toast);

    requestAnimationFrame(function() {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });

    setTimeout(function() {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(function() { if (toast.parentNode) toast.remove(); }, 250);
    }, dur);
  }

  // === 현재 페이지 네비게이션 활성화 ===
  function setActiveNav() {
    const currentPath = window.location.pathname;
    document.querySelectorAll('.nav-link, .sidebar-link').forEach(link => {
      const href = link.getAttribute('href') || '';
      // href에서 도메인 제거 후 path만 비교
      const linkPath = href.replace(/^https?:\/\/[^/]+/, '') || '/';
      if (linkPath === '/') {
        // 홈 링크는 정확히 '/'일 때만 active
        if (currentPath === '/') link.classList.add('active');
      } else if (currentPath.startsWith(linkPath)) {
        link.classList.add('active');
      }
    });
  }

  // === 이미지 lazy load 폴백 ===
  function initLazyLoad() {
    if ('loading' in HTMLImageElement.prototype) return;
    const images = document.querySelectorAll('img[loading="lazy"]');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src || img.src;
          observer.unobserve(img);
        }
      });
    });
    images.forEach(img => observer.observe(img));
  }

  // === 외부 링크 새 탭 ===
  function initExternalLinks() {
    const postBody = document.getElementById('postBody');
    if (!postBody) return;
    postBody.querySelectorAll('a[href]').forEach(a => {
      if (!a.href.includes(location.hostname)) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
    });
  }

  // === 방명록 등록 버튼 ===
  // T.config 기반 로그인 판별 (서버 세션과 일치)
  function isTistoryLoggedIn() {
    return (typeof T !== 'undefined' && T.config &&
      (T.config.IS_LOGIN === true || (T.config.ROLE && T.config.ROLE !== 'guest')));
  }

  function initGuestbook() {
    var gbForm = document.querySelector('.guestbook-form');
    if (!gbForm) return;

    // 로그인 사용자: name/password 필드의 name 속성 제거
    // addComment 내부 password.trim() 검증 우회
    function setupGbForm() {
      if (!isTistoryLoggedIn()) return;
      var f = document.querySelector('.guestbook-form');
      if (!f) return;
      var nameInput = f.querySelector('input[name="name"]');
      var pwInput = f.querySelector('input[name="password"]');
      if (nameInput) nameInput.removeAttribute('name');
      if (pwInput) pwInput.removeAttribute('name');
      var meta = f.querySelector('.guestbook-form-meta');
      if (meta) meta.style.display = 'none';
    }

    setupGbForm();

    // 이벤트 위임 — document에 한 번만 등록 (방명록 재등록 후도 동작)
    if (!document._gbDelegated) {
      document._gbDelegated = true;
      document.addEventListener('click', function (e) {
        var btn = e.target.closest('.gb-submit');
        if (!btn) return;
        // 등록 후 DOM이 갱신될 수 있으므로 매번 폼 재초기화
        setupGbForm();
        if (typeof addComment === 'function') {
          addComment(btn, 0);
        }
      });
    }
  }

  // === 댓글 등록 버튼 ===
  // AJAX 제출 후 티스토리가 #entry{id}Comment DOM을 통째로 교체하므로
  // 이벤트 위임 방식 사용 (document에서 .comment-submit 클릭 감지)
  // MutationObserver로 DOM 교체 후 폼 필드 재초기화
  function initComments() {
    // 1) 폼 필드 초기화 (로그인 시 name/password name 속성 제거)
    function initCommentForm() {
      if (!isTistoryLoggedIn()) return;
      var commentSection = document.querySelector('.comments-section');
      if (!commentSection) return;
      var form = commentSection.querySelector('form');
      if (!form) return;
      var nameInput = form.querySelector('input[name="name"]');
      var pwInput = form.querySelector('input[name="password"]');
      if (nameInput) nameInput.removeAttribute('name');
      if (pwInput) pwInput.removeAttribute('name');
      var meta = form.querySelector('.comment-form-meta');
      if (meta) meta.style.display = 'none';
    }

    // 2) URL / form action에서 entryId 추출
    function getEntryId(btn) {
      var match = location.pathname.match(/\/(\d+)/);
      if (match) return match[1];
      var form = btn ? btn.closest('form') : null;
      if (form && form.action) {
        var am = form.action.match(/\/comment\/add\/(\d+)/);
        if (am) return am[1];
      }
      return '';
    }

    // 3) 최초 폼 초기화
    initCommentForm();

    // 4) 이벤트 위임 — document에 한 번만 등록 (AJAX 교체 후도 동작)
    if (!document._commentDelegated) {
      document._commentDelegated = true;
      document.addEventListener('click', function (e) {
        var btn = e.target.closest('.comment-submit');
        if (!btn) return;
        if (typeof addComment !== 'function') return;
        // 빈 댓글 검사 — "Argument 정보가 유효하지 않습니다" 오류 방지
        var form = btn.closest('form') || btn.closest('.comment-form');
        if (form) {
          var ta = form.querySelector('textarea[name="comment"]');
          if (ta && !ta.value.trim()) {
            ta.focus();
            showToast('댓글 내용을 입력해주세요.');
            return;
          }
        }
        var entryId = getEntryId(btn);
        if (entryId) addComment(btn, entryId);
      });
    }

    // 5) AJAX DOM 교체 감지 — 교체 후 폼 재초기화
    // syncCommentCount는 별도 MutationObserver(.comments-list)가 담당
    // subtree 감시 중 textContent 변경이 재발화를 유발하므로 여기선 제거
    var commentSection = document.querySelector('.comments-section');
    if (commentSection && !commentSection._ajaxObserver) {
      commentSection._ajaxObserver = true;
      var ajaxObs = new MutationObserver(function (mutations) {
        // childList 변경(댓글 추가/삭제)만 처리, attribute/characterData 무시
        var hasChildChange = mutations.some(function(m) { return m.type === 'childList'; });
        if (!hasChildChange) return;
        initCommentForm();
        initInlineCommentActions();
      });
      ajaxObs.observe(commentSection, { childList: true, subtree: true });
    }
  }

  // === 댓글 수 동기화 (AJAX 갱신 후 raw 치환자 제거) ===
  // 서버가 정상 렌더링한 숫자는 건드리지 않고,
  // 댓글 수 업데이트 — DOM 기준으로 항상 동기화
  function syncCommentCount() {
    var countEl = document.querySelector('.comment-count');
    if (!countEl) return;
    function update() {
      var items = document.querySelectorAll('.comment-item:not(.comment-reply)');
      var replies = document.querySelectorAll('.comment-item.comment-reply');
      countEl.textContent = items.length + replies.length;
    }
    update();
    // 댓글 동적 로드 후에도 업데이트 — 중복 등록 방지
    var list = document.querySelector('.comments-list');
    if (list && !list._countObserver) {
      list._countObserver = true;
      new MutationObserver(function(mutations) {
        var hasChildChange = mutations.some(function(m) { return m.type === 'childList'; });
        if (hasChildChange) update();
      }).observe(list, { childList: true, subtree: true });
    }
  }

  // === 댓글 인라인 액션 ===
  function initInlineCommentActions() {
    // DOM id에서 숫자 ID 추출
    function getIdFromParent(btn, closestSelector) {
      var parent = btn.closest(closestSelector);
      if (parent && parent.id) {
        var m = parent.id.match(/(\d+)$/);
        if (m) return m[1];
      }
      return '';
    }

    // CSRF 토큰 추출
    function getCsrf() {
      var meta = document.querySelector('meta[name="csrf-token"], meta[name="_csrf"]');
      return meta ? meta.content : '';
    }

    // 인라인 답글 폼 토글 (본문 댓글 전용)
    function toggleReplyForm(commentItem, parentId) {
      var existing = commentItem.querySelector('.inline-reply-form');
      if (existing) { existing.remove(); return; }

      var form = document.createElement('div');
      form.className = 'inline-reply-form';
      var isLoggedIn = isTistoryLoggedIn();
      form.innerHTML =
        (!isLoggedIn
          ? '<div class="inline-reply-meta">' +
              '<input type="text" class="inline-reply-name gb-input" placeholder="이름">' +
              '<input type="password" class="inline-reply-pw gb-input" placeholder="비밀번호">' +
            '</div>'
          : '') +
        '<textarea class="inline-reply-textarea" placeholder="답글을 입력하세요..." rows="3"></textarea>' +
        '<div class="inline-reply-actions">' +
          '<label class="gb-secret"><input type="checkbox" class="inline-reply-secret"> 비밀글</label>' +
          '<div style="display:flex;gap:8px">' +
            '<button class="inline-reply-submit">등록</button>' +
            '<button class="inline-reply-cancel">취소</button>' +
          '</div>' +
        '</div>';

      form.querySelector('.inline-reply-cancel').onclick = function() { form.remove(); };
      form.querySelector('.inline-reply-submit').onclick = function() {
        var text = form.querySelector('.inline-reply-textarea').value.trim();
        if (!text) return;
        var nameEl = form.querySelector('.inline-reply-name');
        var pwEl = form.querySelector('.inline-reply-pw');
        var secretEl = form.querySelector('.inline-reply-secret');
        if (!isLoggedIn && nameEl && !nameEl.value.trim()) { nameEl.focus(); return; }

        var csrf = getCsrf();
        var fd = new FormData();
        fd.append('mode', 'commit');
        fd.append('comment', text);
        fd.append('secret', secretEl && secretEl.checked ? '1' : '0');
        fd.append('password', pwEl ? pwEl.value : '');
        fd.append('oldPassword', '');
        if (nameEl) fd.append('name', nameEl.value.trim());
        fd.append('homepage', 'https://');
        fd.append('guestbookWrittenPage', '-1');
        if (csrf) fd.append('_csrf', csrf);

        fetch('/comment/comment/' + parentId, {
          method: 'POST', body: fd, credentials: 'include'
        }).then(function(r) {
          if (r.ok || r.redirected) { form.remove(); location.reload(); }
          else { showToast('답글 등록에 실패했습니다.'); }
        }).catch(function() { showToast('답글 등록에 실패했습니다.'); });
      };

      commentItem.appendChild(form);
      form.querySelector('.inline-reply-textarea').focus();
    }

    // === 답글 버튼 (본문 댓글) — 인라인 폼 ===
    document.querySelectorAll('.comment-reply-btn').forEach(function(btn) {
      if (btn.dataset.actionBound) return;
      var commentItem = btn.closest('.comment-item');
      var parentId = getIdFromParent(btn, '.comment-item');
      if (!parentId || !commentItem) return;
      btn.dataset.actionBound = '1';
      btn.removeAttribute('onclick');
      btn.onclick = function(e) {
        e.preventDefault();
        toggleReplyForm(commentItem, parentId);
      };
    });

    // === 댓글 삭제/수정 버튼 — 티스토리 원본 onclick 팝업 사용 ===
    // removeAttribute('onclick')하지 않고 원본 그대로 둠
    document.querySelectorAll('.comment-delete-btn, .comment-modify-btn').forEach(function(btn) {
      if (btn.dataset.actionBound) return;
      btn.dataset.actionBound = '1';
      // 티스토리 기본 팝업 동작 유지 — onclick 그대로
    });

    // === 방명록 버튼 — 티스토리 원본 팝업 사용 ===
    // gb-reply-btn, gb-modify-btn, gb-delete-btn 모두 원본 onclick 유지
    document.querySelectorAll('.gb-reply-btn, .gb-modify-btn, .gb-delete-btn').forEach(function(btn) {
      if (btn.dataset.actionBound) return;
      btn.dataset.actionBound = '1';
      // 티스토리 기본 팝업 동작 유지 — onclick 그대로
    });
  }

  // === 비밀댓글 스타일 처리 ===
  function styleSecretComments() {
    var badge = '<span class="secret-badge"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>비밀글</span>';
    document.querySelectorAll('.comment-body').forEach(function (el) {
      var text = el.textContent.trim();
      if (text.includes('비밀댓글') || text.includes('비밀방명록') || text.includes('비밀글')) {
        var item = el.closest('.comment-item');
        if (!item) return;
        item.classList.add('is-secret');
        // 날짜 옆에 배지 추가
        var dateEl = item.querySelector('.comment-date');
        if (dateEl && !item.querySelector('.secret-badge')) {
          dateEl.insertAdjacentHTML('afterend', badge);
        }
      }
    });
  }

  // === 카테고리 DOM 재구성 ===
  // 티스토리 [##_category_##]는 table 기반 구형 트리를 렌더링함
  // 이를 깔끔한 nav 구조로 재구성
  function rebuildCategory() {
    const container = document.querySelector('.sidebar-category');
    if (!container) return;
    // Jekyll 판: 사이드바 트리와 상단 메뉴를 빌드할 때 미리 만들어 둔다 (_includes/sidebar.html)
    if (container.querySelector('.category-nav')) return;

    const items = [];

    // 최상위 분류 전체보기 (id="category_0")
    const rootTable = container.querySelector('#category_0');
    if (rootTable) {
      const div = rootTable.querySelector('[id^="text_"]');
      const td = rootTable.querySelector('.branch3');
      const onclick = td?.getAttribute('onclick') || '';
      const href = onclick.match(/href='([^']+)'/)?.[1] || '/category';
      const text = div ? div.childNodes[0]?.textContent?.trim() : '전체';
      const cnt = div?.querySelector('.c_cnt')?.textContent?.trim() || '';
      items.push({ href, text, cnt, children: [], isRoot: true });
    }

    // 1단계 카테고리: id="category_숫자" (단, _children div 제외)
    // id에 숫자만 있는 table 태그만 선택
    container.querySelectorAll('table[id^="category_"]').forEach(tbl => {
      if (tbl.id === 'category_0') return;
      const catId = tbl.id.replace('category_', '');
      if (!/^\d+$/.test(catId)) return; // 순수 숫자 id만

      const td = tbl.querySelector('.branch3');
      const onclick = td?.getAttribute('onclick') || '';
      const href = onclick.match(/href='([^']+)'/)?.[1] || '';
      const div = tbl.querySelector(`#text_${catId}`);
      const text = div ? div.childNodes[0]?.textContent?.trim() : '';
      const cnt = div?.querySelector('.c_cnt')?.textContent?.trim() || '';
      if (!text) return;

      // 2단계: id="category_숫자_children" div 안의 직접 자식 table들
      const childDiv = container.querySelector('#category_' + catId + '_children');
      const children = [];
      if (childDiv) {
        Array.from(childDiv.children).forEach(sub => {
          if (sub.tagName !== 'TABLE') return;
          const subDiv = sub.querySelector('[id^="text_"]');
          const subText = subDiv ? subDiv.childNodes[0]?.textContent?.trim() : '';
          const subCnt = subDiv?.querySelector('.c_cnt')?.textContent?.trim() || '';
          // onclick은 내부 중첩 table에 있음
          const innerTable = sub.querySelector('table[onclick]');
          const subOnclick = innerTable?.getAttribute('onclick') || sub.querySelector('td[onclick]')?.getAttribute('onclick') || '';
          const subHref = subOnclick.match(/href='([^']+)'/)?.[1] || '';
          if (subText) children.push({ href: subHref, text: subText, cnt: subCnt });
        });
      }

      items.push({ href, text, cnt, children });
    });

    // 2단계: 새 nav 구조 생성
    const nav = document.createElement('nav');
    nav.className = 'category-nav';

    items.forEach(item => {
      const a = document.createElement('a');
      a.href = item.href;
      a.className = 'sidebar-link category-link' + (item.isRoot ? ' category-root' : '');

      const span = document.createElement('span');
      span.className = 'category-name';
      span.textContent = item.text;

      const cntSpan = document.createElement('span');
      cntSpan.className = 'category-count';
      cntSpan.textContent = item.cnt;

      a.appendChild(span);
      a.appendChild(cntSpan);
      nav.appendChild(a);

      // 서브카테고리
      if (item.children.length > 0) {
        const sub = document.createElement('div');
        sub.className = 'category-sub';
        item.children.forEach(child => {
          const ca = document.createElement('a');
          ca.href = child.href;
          ca.className = 'sidebar-link category-link category-child';

          const cs = document.createElement('span');
          cs.className = 'category-name';
          cs.textContent = child.text;

          const cc = document.createElement('span');
          cc.className = 'category-count';
          cc.textContent = child.cnt;

          ca.appendChild(cs);
          ca.appendChild(cc);
          sub.appendChild(ca);
        });
        nav.appendChild(sub);
      }
    });

    // 3단계: 기존 table 구조 교체
    container.innerHTML = '';
    container.appendChild(nav);

    // 4단계: 상단 nav에 1단계 카테고리 자동 삽입 (홈 제외)
    const mainNav = document.getElementById('mainNav');
    if (mainNav) {
      items.forEach(item => {
        if (item.isRoot) return; // "전체보기" 제외
        const a = document.createElement('a');
        a.href = item.href;
        a.className = 'nav-link';
        a.textContent = item.text;
        mainNav.appendChild(a);
      });
    }
  }

  // === 관리메뉴를 헤더로 이동 + 로그인 감지 ===
  // 티스토리가 body 끝에 .menu_toolbar를 주입하므로, 즉시 + observer 양쪽으로 처리
  function relocateToolbar() {
    const headerRight = document.querySelector('.header-right');
    if (!headerRight) return;

    function moveToolbar() {
      const toolbar = document.querySelector('body > .menu_toolbar, body > div.menu_toolbar');
      if (toolbar && !toolbar.closest('.header-right')) {
        headerRight.appendChild(toolbar);
        return true;
      }
      return false;
    }

    // 즉시 시도
    if (moveToolbar()) return;

    // body에 자식이 추가될 때 감시 (관리메뉴가 나중에 주입될 수 있음)
    const obs = new MutationObserver(() => {
      if (moveToolbar()) obs.disconnect();
    });
    obs.observe(document.body, { childList: true });
    // 10초 후 감시 중단
    setTimeout(() => obs.disconnect(), 10000);
  }

  // === 비밀 방명록 표기 변환 ===
  function styleSecretGuestbook() {
    var badge = '<span class="secret-badge"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>비밀글</span>';
    document.querySelectorAll('.gb-body').forEach(function (el) {
      var text = el.textContent.trim();
      if (text.includes('비밀댓글') || text.includes('비밀방명록') || text.includes('비밀글')) {
        var container = el.closest('.gb-item') || el.closest('.gb-reply');
        if (!container) return;
        container.classList.add('is-secret');
        // 날짜 옆에 배지 추가
        var dateEl = container.querySelector('.gb-date');
        if (dateEl && !container.querySelector('.secret-badge')) {
          dateEl.insertAdjacentHTML('afterend', badge);
        }
      }
    });
  }

  // === 공감/공유 버튼 — 원본 버튼을 post-share로 이동 ===
  function relocatePostButtons() {
    var postShare = document.querySelector('.post-share');
    var postBtn = document.querySelector('.container_postbtn');
    if (!postShare || !postBtn) return;
    postShare.appendChild(postBtn);

    // 티스토리 기본 CSS가 .layer_post { height: 14px } 등을 설정함
    // CSS !important로 못 이기는 경우 → 인라인 style로 직접 강제
    function fixLayerHeight() {
      ['tistorySnsLayer', 'tistoryEtcLayer'].forEach(function(id) {
        var layer = document.getElementById(id);
        if (!layer) return;
        // 인라인으로 height: auto 강제 (CSS 규칙 덮어쓰기)
        layer.style.setProperty('height', 'auto', 'important');
        layer.style.setProperty('overflow', 'visible', 'important');
        layer.style.setProperty('max-height', 'none', 'important');
      });
    }

    // 즉시 시도 + 버튼 클릭 시마다 재시도
    fixLayerHeight();
    postShare.addEventListener('click', function() {
      setTimeout(fixLayerHeight, 0);
      setTimeout(fixLayerHeight, 50);
      setTimeout(fixLayerHeight, 300);
    });

    // MutationObserver로 인라인 style 변경 감지 → 즉시 재고정
    var layerObs = new MutationObserver(function(mutations) {
      mutations.forEach(function(m) {
        if (m.type === 'attributes' && m.attributeName === 'style') {
          var el = m.target;
          if (el.id === 'tistorySnsLayer' || el.id === 'tistoryEtcLayer') {
            // 티스토리 JS가 height를 덮어쓰면 다시 강제
            if (el.style.height !== 'auto') {
              el.style.setProperty('height', 'auto', 'important');
              el.style.setProperty('overflow', 'visible', 'important');
              el.style.setProperty('max-height', 'none', 'important');
            }
          }
        }
      });
    });
    ['tistorySnsLayer', 'tistoryEtcLayer'].forEach(function(id) {
      var layer = document.getElementById(id);
      if (layer) layerObs.observe(layer, { attributes: true, attributeFilter: ['style'] });
    });
    // 레이어가 나중에 DOM에 추가될 수도 있음
    if (!document.getElementById('tistorySnsLayer')) {
      var bodyObs = new MutationObserver(function() {
        ['tistorySnsLayer', 'tistoryEtcLayer'].forEach(function(id) {
          var layer = document.getElementById(id);
          if (layer && !layer._obsAttached) {
            layer._obsAttached = true;
            layerObs.observe(layer, { attributes: true, attributeFilter: ['style'] });
          }
        });
      });
      bodyObs.observe(document.body, { childList: true, subtree: true });
      setTimeout(function() { bodyObs.disconnect(); }, 10000);
    }
  }

  // === 카테고리 다른 글을 이전/다음글 아래로 이동 ===
  function moveAnotherCategory() {
    var another = document.querySelector('.another_category');
    var nav = document.querySelector('.post-navigation');
    if (!another || !nav) return;
    nav.parentNode.insertBefore(another, nav.nextSibling);
  }

  // === post-list 통합 (s_article_rep 반복으로 생긴 다중 래퍼 정리) ===
  function consolidatePostList() {
    var lists = document.querySelectorAll('.post-list');
    if (lists.length <= 1) return;
    var first = lists[0];
    for (var i = 1; i < lists.length; i++) {
      while (lists[i].firstChild) first.appendChild(lists[i].firstChild);
      lists[i].remove();
    }
    // 중복 pagination도 하나만 남김
    var pags = document.querySelectorAll('.pagination');
    for (var j = 1; j < pags.length; j++) pags[j].remove();
  }

  // === 카테고리, 태그, 검색 목록 머리글 ===
  // [##_page_title_##]가 "'학습' 카테고리의 글 목록"처럼 나오므로 따옴표 안의 이름을 쓴다.
  // 글 수는 사이드바 카테고리 트리(rebuildCategory)의 개수를 그대로 가져온다.
  function initListHeader() {
    var LABELS = {
      'tt-body-category': '카테고리',
      'tt-body-tag': '태그',
      'tt-body-search': '검색 결과',
      'tt-body-archive': '보관함'
    };
    var label = LABELS[document.body.id];
    var list = document.querySelector('.post-list');
    if (!label || !list || document.querySelector('.list-header')) return;

    var m = document.title.match(/'(.+?)'/);
    var name = m ? m[1] : document.title;

    var count = '';
    if (document.body.id === 'tt-body-category') {
      var here = decodeURIComponent(location.pathname).replace(/\/$/, '');
      document.querySelectorAll('.sidebar .category-link').forEach(function(a) {
        try {
          var path = decodeURIComponent(new URL(a.href, location.href).pathname).replace(/\/$/, '');
          var cnt = a.querySelector('.category-count');
          if (path === here && cnt) count = cnt.textContent.replace(/[()]/g, '').trim();
        } catch (e) {}
      });
    }

    var header = document.createElement('header');
    header.className = 'list-header';
    var labelEl = document.createElement('span');
    labelEl.className = 'list-header-label';
    labelEl.textContent = label;
    var title = document.createElement('h1');
    title.className = 'list-header-title';
    title.textContent = name;
    if (count) {
      var countEl = document.createElement('span');
      countEl.className = 'list-header-count';
      countEl.textContent = count + '개의 글';
      title.appendChild(countEl);
    }
    header.appendChild(labelEl);
    header.appendChild(title);
    list.parentNode.insertBefore(header, list);
  }

  // === 푸터 연도 ===
  function initFooterYear() {
    var year = String(new Date().getFullYear());
    document.querySelectorAll('.footer-year').forEach(function(el) { el.textContent = year; });
  }

  // === 빈 요소 숨김 ===
  function hideEmptyElements() {
    // 빈 페이지네이션
    document.querySelectorAll('.pagination').forEach(p => {
      if (!p.querySelector('a') && !p.querySelector('span.on')) {
        p.style.display = 'none';
      }
    });
    // 빈 이전/다음 글 네비게이션 — 글이 여러 개면 자동으로 채워짐
    // 현재 글이 1개뿐이라 비어있는 것은 정상
    document.querySelectorAll('.post-navigation').forEach(nav => {
      const links = nav.querySelectorAll('a');
      if (links.length === 0) nav.style.display = 'none';
    });
    // 빈 태그
    document.querySelectorAll('.post-tags').forEach(tags => {
      if (!tags.querySelector('a')) tags.style.display = 'none';
    });
    // 빈 공유 영역과 구분선 정리
    document.querySelectorAll('.post-share').forEach(share => {
      // 공유 영역 앞뒤의 불필요한 hr 제거
      let prev = share.previousElementSibling;
      while (prev && prev.tagName === 'HR') { prev.style.display = 'none'; prev = prev.previousElementSibling; }
    });
    // 댓글 섹션 내부 불필요한 hr 제거
    document.querySelectorAll('.comments-section hr').forEach(hr => hr.style.display = 'none');
  }

  // === 홈 히어로: 시네마틱 군중 애니메이션 ===
  // 성능 메모: 예전에는 Lottie 30개를 매 프레임 그려서 데스크톱에서도 20fps 아래로 떨어졌다.
  //  - 캐릭터는 종류별로 한 명씩만 등장한다 (중복 없음, 데스크톱 16명)
  //  - Lottie는 직접 프레임을 넘긴다. 팔다리는 레이어별 12~30fps, 이동은 transform으로 매 프레임
  //  - 배너가 화면 밖에 있으면 루프를 멈춘다
  function initHomeHero() {
    var hero = document.getElementById('heroIllustration');
    if (!hero) return;

    // 히어로는 홈에서만 보인다. 카테고리, 태그, 검색 목록은 initListHeader()가 머리글을 대신 붙인다.
    var isHome = !document.body.id || document.body.id === 'tt-body-index';
    if (!isHome || document.querySelector('.post-detail') || document.querySelector('.guestbook')) {
      var heroWrapper = document.getElementById('homeHero');
      if (heroWrapper) heroWrapper.remove();
      return;
    }

    var skinBase = '';
    var scriptEls = document.querySelectorAll('script[src*="/skin/images/script.js"]');
    for (var si = 0; si < scriptEls.length; si++) {
      var scriptSrc = scriptEls[si].src || '';
      var sm = scriptSrc.match(/(https?:\/\/[^/]+\/tistory\/\d+\/skin\/)/);
      if (sm) { skinBase = sm[1]; break; }
    }
    var imgBase = window.SKIN_BASE || (skinBase ? skinBase + 'images/' : './images/');

    // 캐릭터별 그림 영역: [가로/세로 비율, 머리 위치, 발 위치] (애니메이션 높이 대비 비율)
    // Lottie 파일마다 캔버스 안에서 캐릭터가 차지하는 크기가 달라서, 이 값으로 키와 발 높이를 맞춘다.
    var CHAR_BOX = {
      1:  [1,     0.100, 0.905],
      2:  [1,     0.200, 0.805],
      3:  [1,     0.040, 0.950],
      4:  [1,     0.135, 0.885],
      5:  [1,     0.050, 0.970],
      6:  [0.7,   0.035, 0.960],
      7:  [1.778, 0.136, 0.829],
      9:  [1,     0.110, 0.890],
      10: [0.559, 0.060, 0.970],
      11: [1.778, 0.100, 0.856],
      12: [1,     0.070, 0.975],
      14: [1,     0.050, 0.965],
      15: [1,     0.090, 0.975],
      17: [0.462, 0.190, 0.930],
      18: [1,     0.130, 0.895],
      22: [1,     0.080, 0.895]
    };
    var FACING_LEFT = [5, 7, 8, 9, 14, 15];
    var ME_ID = 1;
    // 8(강아지), 20(새) 제외
    var CROWD_IDS = [2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 17, 18, 22];
    for (var s1 = CROWD_IDS.length - 1; s1 > 0; s1--) {
      var r1 = Math.floor(Math.random() * (s1 + 1));
      var t1 = CROWD_IDS[s1]; CROWD_IDS[s1] = CROWD_IDS[r1]; CROWD_IDS[r1] = t1;
    }

    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    var screenW = window.innerWidth;
    // 터치 기기 감지 (pointer: coarse) — 해상도 무관하게 태블릿/모바일 감지
    var isTouchDevice = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    var isMobile = isTouchDevice && screenW < 768;
    var isTablet = isTouchDevice && screenW >= 768;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 레이어: hf = 캐릭터 키(px), head = 배너 바닥에서 머리 꼭대기까지 높이(px)
    // 배너 아래로 내려간 하체는 overflow:hidden 으로 잘린다
    var layers = isMobile ? [
      { count: 4, hf: 470, head: 300, speed: [1.00, 1.30], z: 20, shade: 1.00, fps: 15 }
    ] : isTablet ? [
      { count: 4, hf: 560, head: 360, speed: [1.20, 1.50], z: 10, shade: 0.85, fps: 12 },
      { count: 4, hf: 680, head: 440, speed: [1.90, 2.30], z: 30, shade: 1.00, fps: 15 }
    ] : [
      { count: 5, hf: 600, head: 340, speed: [1.20, 1.50], z: 10, shade: 0.80, fps: 12 },
      { count: 6, hf: 690, head: 400, speed: [1.60, 1.90], z: 20, shade: 0.90, fps: 15 },
      { count: 5, hf: 780, head: 460, speed: [2.10, 2.50], z: 30, shade: 1.00, fps: 15 }
    ];
    // 데스크톱 창을 좁혀서 배너 높이가 줄어든 경우 비율대로 축소
    var heightScale = isMobile ? 1 : Math.min(1, (hero.offsetHeight || 520) / 520);

    var meLayer = Math.min(1, layers.length - 1);
    var meSlot = Math.floor(Math.random() * layers[meLayer].count);
    var crowdIdx = 0;
    var vw = hero.offsetWidth;
    var walkers = [];

    layers.forEach(function (layer, li) {
      for (var i = 0; i < layer.count; i++) {
        var isMe = (li === meLayer && i === meSlot);
        var id = isMe ? ME_ID : CROWD_IDS[crowdIdx++ % CROWD_IDS.length];
        var box = CHAR_BOX[id] || [1, 0.05, 0.95];
        var hf = layer.hf * heightScale;
        var head = layer.head * heightScale;
        var h = hf / (box[2] - box[1]);
        var w = h * box[0];
        var bottom = (head - hf) - h * (1 - box[2]);

        var dir = Math.random() > 0.5 ? 1 : -1;
        var facingLeft = FACING_LEFT.indexOf(id) !== -1;
        var needFlip = dir > 0 ? facingLeft : !facingLeft;

        var div = document.createElement('div');
        div.className = isMe ? 'hero-walker hero-me' : 'hero-walker hero-crowd';
        div.style.position = 'absolute';
        div.style.width = w.toFixed(0) + 'px';
        div.style.height = h.toFixed(0) + 'px';
        div.style.bottom = bottom.toFixed(0) + 'px';
        div.style.zIndex = layer.z + i + (isMe ? 5 : 0);
        div.style.willChange = 'transform';
        div.dataset.shade = String(layer.shade);
        if (!isMe) {
          var br = (isDark ? 0.6 : 0.5) * layer.shade;
          div.style.filter = 'grayscale(1) brightness(' + br.toFixed(2) + ')';
        }

        var container = document.createElement('div');
        container.style.cssText = 'width:100%;height:100%;display:block';
        if (needFlip) container.style.transform = 'scaleX(-1)';
        div.appendChild(container);
        hero.appendChild(div);

        // 레이어 안에서 겹치지 않게 고르게 배치
        var startX = (i + 0.15 + Math.random() * 0.7) / layer.count * (vw + w) - w;
        var fps = isMe ? 30 : layer.fps;
        var wk = {
          el: div, x: startX, dir: dir, w: w,
          speed: layer.speed[0] + Math.random() * (layer.speed[1] - layer.speed[0]),
          anim: null, ready: false,
          animSpeed: isMe ? 1 : 0.7 + Math.random() * 0.6,
          frame: 0, lastFrame: -1,
          interval: 1000 / fps, acc: Math.random() * (1000 / fps),
          bouncePhase: Math.random() * Math.PI * 2,
          bounceAmp: 1.5 + Math.random() * 2,
          bounceFreq: 0.0015 + Math.random() * 0.0015,
          bounceT: Math.random() * Math.PI * 2
        };
        walkers.push(wk);
        div.style.transform = 'translate3d(' + startX.toFixed(1) + 'px,0,0)';

        // 모바일/태블릿: 순차 지연 로드로 동시 로드 방지
        var delay = (isMobile || isTablet) ? walkers.length * 150 : 0;
        (function (wkr, cont, src, d2, wait) {
          setTimeout(function () {
            var settings = { container: cont, renderer: 'svg', loop: true, autoplay: false, path: src };
            if (isMobile || isTablet) {
              settings.renderer = 'canvas';
              settings.rendererSettings = { clearCanvas: true, dpr: Math.min(window.devicePixelRatio || 1, 1.5) };
            }
            var anim = lottie.loadAnimation(settings);
            anim.addEventListener('DOMLoaded', function () {
              wkr.ready = true;
              wkr.frame = Math.random() * (anim.totalFrames || 1);
              anim.goToAndStop(Math.floor(wkr.frame), true);
              d2.classList.add('loaded');
            });
            setTimeout(function () { d2.classList.add('loaded'); }, 3000);
            wkr.anim = anim;
          }, wait);
        })(wk, container, imgBase + 'hero_crowd_' + id + '.json', div, delay);
      }
    });

    // --- 중앙 문구 ---
    var tagline = document.createElement('div');
    tagline.className = 'hero-tagline';
    tagline.innerHTML = '<h2>Life In Beta</h2><p>Always shipping, never finished.</p>';
    hero.appendChild(tagline);

    // --- 하단 물결 (2겹) --- fill은 CSS 변수로 처리 (테마 토글 시 자동 반영)
    // viewBox 2880 = 화면 2배, translateX(-50%) 이동으로 정확히 1주기 루프
    var waveDiv = document.createElement('div');
    waveDiv.className = 'hero-wave';
    waveDiv.innerHTML =
      '<svg class="hero-wave-back" viewBox="0 0 2880 100" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
      '<path class="wave-path-back" d="M0,50 C240,90 480,10 720,50 C960,90 1200,10 1440,50 C1680,90 1920,10 2160,50 C2400,90 2640,10 2880,50 L2880,100 L0,100 Z"/>' +
      '</svg>' +
      '<svg class="hero-wave-front" viewBox="0 0 2880 100" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
      '<path class="wave-path-front" d="M0,60 C200,85 400,35 600,60 C800,85 1000,35 1200,60 C1320,73 1380,55 1440,60 C1640,85 1840,35 2040,60 C2240,85 2440,35 2640,60 C2760,73 2820,55 2880,60 L2880,100 L0,100 Z"/>' +
      '</svg>';
    hero.appendChild(waveDiv);

    // 움직임 줄이기 설정(Windows '애니메이션 효과' 끔, 원격 데스크톱 접속 등)이어도 멈추지 않는다.
    // 예전에는 첫 프레임에서 세웠더니 그런 PC에서 캐릭터가 서 있기만 했다. 대신 절반 속도로 걷고 위아래로 흔들지 않는다
    var motionScale = reduceMotion ? 0.5 : 1;

    // --- 이동 + 프레임 루프 ---
    var running = false;
    var rafId = 0;
    var lastTime = 0;
    function tick(ts) {
      if (!running) { rafId = 0; return; }
      if (!lastTime) lastTime = ts;
      var dt = Math.min(ts - lastTime, 50);
      lastTime = ts;
      var step = dt / 16.67;
      for (var i = 0; i < walkers.length; i++) {
        var wk = walkers[i];
        wk.x += wk.speed * wk.dir * step * motionScale;
        if (wk.dir > 0 && wk.x > vw + 50) wk.x = -wk.w - 20;
        else if (wk.dir < 0 && wk.x < -wk.w - 50) wk.x = vw + 20;
        wk.bounceT += wk.bounceFreq * dt;
        var by = reduceMotion ? 0 : Math.sin(wk.bounceT + wk.bouncePhase) * wk.bounceAmp;
        wk.el.style.transform = 'translate3d(' + wk.x.toFixed(1) + 'px,' + by.toFixed(1) + 'px,0)';

        if (!wk.ready) continue;
        var anim = wk.anim;
        wk.frame = (wk.frame + dt / 1000 * anim.frameRate * wk.animSpeed * motionScale) % anim.totalFrames;
        wk.acc += dt;
        if (wk.acc < wk.interval) continue;
        wk.acc %= wk.interval;
        if (wk.x > vw || wk.x + wk.w < 0) continue; // 화면 밖이면 그리지 않음
        var f = Math.floor(wk.frame);
        if (f !== wk.lastFrame) { wk.lastFrame = f; anim.goToAndStop(f, true); }
      }
      rafId = requestAnimationFrame(tick);
    }
    function start() {
      if (running) return;
      running = true;
      lastTime = 0;
      rafId = requestAnimationFrame(tick);
    }
    function stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) start(); else stop();
      }).observe(hero);
    } else {
      start();
    }
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { vw = hero.offsetWidth; }, 150);
    });
  }

  // === 빈 글 목록 표시 ===
  function showEmptyState() {
    // 글 상세 페이지에서는 빈 상태 표시 안 함
    if (document.querySelector('.post-detail')) return;

    var emptyHTML =
      '<div class="empty-posts">' +
        '<div class="empty-posts-icon">' +
          '<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">' +
            '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>' +
            '<polyline points="14 2 14 8 20 8"/>' +
            '<line x1="16" y1="13" x2="8" y2="13"/>' +
            '<line x1="16" y1="17" x2="8" y2="17"/>' +
            '<polyline points="10 9 9 9 8 9"/>' +
          '</svg>' +
        '</div>' +
        '<h3>아직 작성된 글이 없습니다</h3>' +
        '<p>첫 번째 글이 발행되면 여기에 표시됩니다</p>' +
      '</div>';

    var postList = document.querySelector('.post-list');
    if (postList) {
      if (postList.querySelectorAll('.post-card').length === 0) {
        postList.innerHTML = emptyHTML;
      }
      return;
    }

    // post-list가 아예 없는 카테고리 페이지 (s_article_rep 미렌더링)
    if (location.pathname.indexOf('/category/') === 0 && !document.querySelector('.guestbook')) {
      var cw = document.querySelector('.content-wrapper');
      if (cw && cw.textContent.trim() === '') {
        var div = document.createElement('div');
        div.className = 'post-list';
        div.innerHTML = emptyHTML;
        cw.appendChild(div);
      }
    }
  }

  // === 홈/목록 카드 보강 ===
  function enhanceHomeCards() {
    var cards = document.querySelectorAll('.post-card');
    if (!cards.length) return;

    var now = new Date();
    now.setHours(0, 0, 0, 0);

    function relativeDate(raw) {
      var m = String(raw || '').match(/(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/);
      if (!m) return raw;
      var d = new Date(+m[1], +m[2] - 1, +m[3]);
      var days = Math.round((now - d) / 86400000);
      if (days === 0) return '오늘';
      if (days === 1) return '어제';
      if (days < 7) return days + '일 전';
      if (days < 30) return Math.floor(days / 7) + '주 전';
      return raw;
    }

    cards.forEach(function(card, idx) {
      if (idx === 0) card.classList.add('post-feature');

      var dateEl = card.querySelector('.post-date');
      if (dateEl && dateEl.textContent) {
        // 날짜를 "3일 전"으로 바꾸기 전에 연도를 남겨 둔다 (initHomeLayout의 연도 구분에 쓴다)
        var ym = dateEl.textContent.match(/(\d{4})\./);
        if (ym) card.setAttribute('data-year', ym[1]);
        dateEl.textContent = relativeDate(dateEl.textContent);
      }

      var cm = card.querySelector('.post-comment');
      if (cm) {
        var n = parseInt((cm.textContent || '').replace(/[^0-9]/g, ''), 10);
        if (!(n > 0)) cm.classList.add('is-zero');
      }
    });
  }

  // === 카테고리 색 ===
  // 1단계 카테고리 이름으로 색을 정한다. 목록에 없는 이름은 이름 해시로 팔레트에서 고른다.
  var CAT_COLORS = { '프로젝트': '#8b5cf6', '개발': '#3182f6', '회고': '#f59e0b', '학습': '#10b981' };
  var CAT_PALETTE = ['#ec4899', '#06b6d4', '#84cc16', '#f97316'];
  var CAT_ICONS = {
    '프로젝트': '<path d="M4 20h16a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-7.5L10 4H4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1z"/>',
    '개발': '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    '회고': '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    '학습': '<path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"/>'
  };
  var DEFAULT_ICON = '<line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>';

  function topCategory(name) {
    return String(name || '').split('/')[0].trim();
  }
  function catColor(name) {
    var top = topCategory(name);
    if (CAT_COLORS[top]) return CAT_COLORS[top];
    var h = 0;
    for (var i = 0; i < top.length; i++) h = (h * 31 + top.charCodeAt(i)) >>> 0;
    return CAT_PALETTE[h % CAT_PALETTE.length];
  }
  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, function(c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // === 홈: 최신 글 하나 + 카테고리 칸 + 연도별 타임라인 ===
  // 카테고리, 태그, 검색 목록과 홈 2페이지부터는 최신 글 칸 없이 타임라인만 쓴다.
  function initHomeLayout() {
    var list = document.querySelector('.post-list');
    if (!list || list.classList.contains('is-timeline')) return;
    var cards = Array.prototype.filter.call(list.children, function(el) {
      return el.classList && el.classList.contains('post-card');
    });
    if (!cards.length) return;

    cards.forEach(function(card) {
      var cat = card.querySelector('.post-category');
      card.style.setProperty('--cat', catColor(cat ? cat.textContent : ''));
    });

    var isHome = document.body.id === 'tt-body-index';
    var firstPage = !/[?&]page=(?!1(&|$))\d+/.test(location.search);
    var feature = isHome && firstPage ? cards[0] : null;
    cards.forEach(function(c) { if (c !== feature) c.classList.remove('post-feature'); });

    list.classList.add('is-timeline');
    var lastYear = null;
    cards.forEach(function(card) {
      if (card === feature) return;
      card.classList.add('timeline-item');
      var y = card.getAttribute('data-year');
      if (y && y !== lastYear) {
        var head = document.createElement('div');
        head.className = 'timeline-year';
        head.innerHTML = '<span>' + escapeHTML(y) + '</span>';
        list.insertBefore(head, card);
        lastYear = y;
      }
    });

    if (!feature) return;

    var label = document.createElement('div');
    label.className = 'home-eyebrow';
    label.textContent = '최신 글';
    list.insertBefore(label, feature);

    var branches = buildCategoryTiles();
    var after = feature.nextSibling;
    if (branches) list.insertBefore(branches, after);

    var head = document.createElement('div');
    head.className = 'home-section-head';
    head.innerHTML = '<h2>지난 글</h2>';
    list.insertBefore(head, after);
    if (cards.length === 1) head.remove();
  }

  // 사이드바 카테고리 트리(rebuildCategory 결과)를 읽어서 홈 카테고리 칸을 만든다.
  function buildCategoryTiles() {
    var nav = document.querySelector('.sidebar .category-nav');
    if (!nav) return null;
    var total = '';
    var tops = [];
    Array.prototype.forEach.call(nav.children, function(el) {
      if (!el.classList.contains('category-link')) return;
      var name = (el.querySelector('.category-name') || {}).textContent || '';
      var cnt = ((el.querySelector('.category-count') || {}).textContent || '').replace(/[()]/g, '').trim();
      if (el.classList.contains('category-root')) { total = cnt; return; }
      var subs = [];
      var next = el.nextElementSibling;
      if (next && next.classList.contains('category-sub')) {
        next.querySelectorAll('.category-link').forEach(function(s) {
          subs.push({
            href: s.getAttribute('href'),
            name: (s.querySelector('.category-name') || {}).textContent || '',
            cnt: ((s.querySelector('.category-count') || {}).textContent || '').replace(/[()]/g, '').trim()
          });
        });
      }
      tops.push({ href: el.getAttribute('href'), name: name.trim(), cnt: cnt, subs: subs });
    });
    if (!tops.length) return null;

    var section = document.createElement('section');
    section.className = 'home-branches';
    var html = '<div class="home-section-head"><h2>카테고리</h2>' +
      (total ? '<span class="home-section-meta">전체 ' + escapeHTML(total) + '개</span>' : '') + '</div>' +
      '<div class="branch-grid">';
    tops.forEach(function(t) {
      var icon = CAT_ICONS[t.name] || DEFAULT_ICON;
      var empty = !(parseInt(t.cnt, 10) > 0);
      html += '<div class="branch-tile' + (empty ? ' is-empty' : '') + '" style="--cat:' + catColor(t.name) + '">' +
        '<a class="branch-main" href="' + escapeHTML(t.href) + '">' +
          '<span class="branch-icon"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + icon + '</svg></span>' +
          '<span class="branch-text">' +
            '<span class="branch-name">' + escapeHTML(t.name) + '</span>' +
            '<span class="branch-count"><b>' + escapeHTML(t.cnt || '0') + '</b>개의 글</span>' +
          '</span>' +
        '</a>';
      if (t.subs.length) {
        html += '<div class="branch-subs">';
        t.subs.forEach(function(s) {
          html += '<a href="' + escapeHTML(s.href) + '"' + (parseInt(s.cnt, 10) > 0 ? '' : ' class="is-empty"') + '>' +
            escapeHTML(s.name) + '<i>' + escapeHTML(s.cnt || '0') + '</i></a>';
        });
        html += '</div>';
      }
      html += '</div>';
    });
    html += '</div>';
    section.innerHTML = html;
    return section;
  }

  // === 글 상세: 카테고리 색 표지, 글 번호, 리드 문단 ===
  function initPostCover() {
    var detail = document.querySelector('.post-detail');
    var header = detail && detail.querySelector('.post-header');
    if (!header || header.classList.contains('lb-cover')) return;

    var badge = header.querySelector('.post-category-badge');
    var catText = badge ? badge.textContent.trim() : '';
    detail.style.setProperty('--cat', catColor(catText));
    header.classList.add('lb-cover');

    // "학습/Java"를 "학습 / Java"처럼 나눠 보여 준다
    if (badge && catText.indexOf('/') > -1) {
      badge.innerHTML = catText.split('/').map(function(p) { return escapeHTML(p.trim()); })
        .join('<i class="crumb-sep" aria-hidden="true">/</i>');
    }

    var meta = header.querySelector('.post-header-meta');
    var m = location.pathname.match(/^\/(\d+)(\/|$)/);
    if (meta && m) {
      var num = document.createElement('span');
      num.className = 'post-number';
      num.textContent = '#' + m[1];
      meta.appendChild(num);
    }

    // 첫 소제목 앞에 있는 첫 글 문단을 리드 문단으로 키운다
    var body = document.getElementById('postBody');
    if (!body) return;
    // h2 없이 h3로 단락을 나눈 글은 h3에 단락 번호를 붙인다
    if (!body.querySelector('h2') && body.querySelectorAll('h3').length >= 2) body.classList.add('sections-h3');
    var firstHeading = body.querySelector('h2, h3');
    var ps = body.querySelectorAll('p');
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i];
      if (firstHeading && (firstHeading.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
      if (p.classList.contains('is-blank') || p.closest('blockquote, table, figure, li')) continue;
      if (p.querySelector('img, iframe, video')) continue;
      if ((p.textContent || '').trim().length < 20) continue;
      p.classList.add('lb-lead');
      break;
    }
  }

  // === 초기화 ===
  // script.js는 </body> 직전에 위치하므로 DOM이 이미 준비됨
  // rebuildCategory는 즉시 실행 (DOMContentLoaded 불필요)
  rebuildCategory();
  // T.config 기반 로그인 감지 (toolbar 주입 전에도 동작)
  if (isTistoryLoggedIn()) document.body.classList.add('logged-in');
  relocateToolbar();

  function initAll() {
    buildTOC();
    initHighlight();
    initPostReadingTools();
    setActiveNav();
    initLazyLoad();
    initExternalLinks();
    initGuestbook();
    initComments();
    syncCommentCount();
    styleSecretGuestbook();
    styleSecretComments();
    initInlineCommentActions();
    consolidatePostList();
    initListHeader();
    initFooterYear();
    relocatePostButtons();
    moveAnotherCategory();
    hideEmptyElements();
    initHomeHero();
    initHeroSky();
    showEmptyState();
    initCardAnimations();
    enhanceHomeCards();
    initHomeLayout();
    initPostCover();
    initHeaderStatus();
    initLightbox();
    initShareButtons();
    initWelcomeMessage();
    initRecentSearches();
    initThemeTransition();
    initCardTooltip();
  }

  // 헤더 날씨/시간 위젯 — 히어로와 무관하게 모든 페이지에서 동작
  function initHeaderStatus() {
    var ICONS = { clear:'☀️', cloudy:'☁️', rain:'🌧️', snow:'❄️', thunder:'⛈️', fog:'🌫️' };
    var LABELS = { clear:'맑음', cloudy:'흐림', rain:'비', snow:'눈', thunder:'천둥번개', fog:'안개' };
    function render() {
      try {
        // 위젯은 실제 날씨(API)만 표시 — 수동 선택값(heroWeather)은 무시
        var w = safeStorage.get('realWeather') || 'clear';
        var icon = ICONS[w] || '🌤️';
        var label = LABELS[w] || '';
        var now = new Date();
        var hh = now.getHours(), mm = now.getMinutes(), ss = now.getSeconds();
        var ampm = hh < 12 ? '오전' : '오후';
        var h12 = hh % 12 || 12;
        var timeStr = ampm + ' ' + h12 + ':' + (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
        // 헤더 위젯
        var wEl = document.getElementById('headerStatusWeather');
        var tEl = document.getElementById('headerStatusTime');
        if (wEl) wEl.textContent = icon + '\u202F' + label;
        if (tEl) tEl.textContent = timeStr;
        // 사이드바 위젯 (모바일)
        var swEl = document.getElementById('sidebarStatusWeather');
        var stEl = document.getElementById('sidebarStatusTime');
        if (swEl) swEl.textContent = icon + '\u202F' + label;
        if (stEl) stEl.textContent = timeStr;
      } catch(e) {}
    }
    render();
    setInterval(render, 1000);
    document.addEventListener('heroWeatherChanged', render);
  }

  // === 실제 날씨 조회 (헤더/사이드바 위젯용) ===
  function initHeroSky() {
    var illus = document.getElementById('heroIllustration');
    if (!illus) return;

    // 하늘: 흰색 많이 섞인 밝고 연한 파스텔 톤
    var SKY = [
      { h:  0, top: '#1a1a2a', bot: '#2a2a40' }, // 자정
      { h:  4, top: '#1e1e30', bot: '#2e2e48' }, // 새벽
      { h:  5, top: '#3a2848', bot: '#8a6878' }, // 일출 전
      { h:  6, top: '#e8c0a0', bot: '#f8e0c0' }, // 일출 (연한 살구)
      { h:  7, top: '#e8c8a8', bot: '#f8e8cc' }, // 이른 아침
      { h:  8, top: '#c8dce8', bot: '#eaf4f8' }, // 아침 (연한 하늘)
      { h: 10, top: '#b8d0e0', bot: '#e0eff8' }, // 오전
      { h: 13, top: '#a8c8dc', bot: '#d8ecf8' }, // 낮 (밝고 연한 파랑)
      { h: 16, top: '#b8d0e0', bot: '#e0eff8' }, // 오후
      { h: 17, top: '#e0c090', bot: '#f8ddb0' }, // 해질녘 (연한 황금)
      { h: 18, top: '#d89878', bot: '#f0c8a0' }, // 일몰 (연한 주황)
      { h: 19, top: '#906880', bot: '#c09098' }, // 황혼 (연한 보라핑크)
      { h: 20, top: '#282038', bot: '#382848' }, // 저녁
      { h: 22, top: '#1a1a2a', bot: '#2a2a40' }, // 밤
    ];

    function hexToRgb(hex) {
      return [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16)];
    }
    function lerp(a,b,t) { return Math.round(a+(b-a)*t); }
    function lerpColor(c1,c2,t) {
      var a=hexToRgb(c1), b=hexToRgb(c2);
      return 'rgb('+lerp(a[0],b[0],t)+','+lerp(a[1],b[1],t)+','+lerp(a[2],b[2],t)+')';
    }

    function getSkyColors(h) {
      var prev=SKY[0], next=SKY[SKY.length-1];
      for (var i=0;i<SKY.length-1;i++) {
        if (h>=SKY[i].h && h<SKY[i+1].h) { prev=SKY[i]; next=SKY[i+1]; break; }
      }
      if (h>=SKY[SKY.length-1].h) { prev=SKY[SKY.length-1]; next=SKY[0]; }
      var span=(next.h-prev.h+24)%24||1;
      var t=Math.max(0,Math.min(1,((h-prev.h+24)%24)/span));
      return { top: lerpColor(prev.top,next.top,t), bot: lerpColor(prev.bot,next.bot,t) };
    }

    function getSunState(h) {
      var rise=5.5, set=19.5;
      if (h<rise||h>set) return null;
      var progress=(h-rise)/(set-rise);
      var arc=Math.sin(progress*Math.PI);
      var x=10+progress*80;
      var y=85-arc*75;
      var warmth=1-arc;
      var r=255, g=Math.round(190+(1-warmth)*65);
      var b=Math.round(warmth<0.5?warmth*2*60:60-(warmth-0.5)*2*60);
      var opacity=arc<0.05?arc/0.05*0.95:arc>0.95?(1-arc)/0.05*0.95:0.95;
      var size=Math.round(48+arc*14);
      return {x:x,y:y,r:r,g:g,b:b,opacity:opacity,size:size,progress:progress,arc:arc};
    }

    // 배경 div — z-index:0 (가장 뒤)
    var skyEl = document.createElement('div');
    skyEl.id = 'heroSkyBg';
    skyEl.style.cssText = 'position:absolute;inset:0;z-index:0;pointer-events:none;';
    illus.insertBefore(skyEl, illus.firstChild);

    // 태양 div — z-index:1 (배경 바로 위, 캐릭터 뒤)
    var sunEl = document.createElement('div');
    sunEl.id = 'heroSun';
    sunEl.style.cssText = 'position:absolute;border-radius:50%;z-index:1;pointer-events:none;';
    illus.insertBefore(sunEl, skyEl.nextSibling);

    // 드래그 오버레이 — z-index:999, 완전 투명, illus 전체 커버
    // 태양이 캐릭터 뒤에 있어도 오버레이로 드래그 가능
    var dragOverlay = document.createElement('div');
    dragOverlay.id = 'heroSkyDragOverlay';
    dragOverlay.style.cssText = 'position:absolute;inset:0;z-index:999;cursor:grab;touch-action:none;user-select:none;opacity:0;';
    dragOverlay.title = '드래그해서 시간대 변경';
    illus.appendChild(dragOverlay);

    var overrideH = null;
    var isDragging = false;

    function applyState(h) {
      var colors = getSkyColors(h);
      var isDarkMode = document.documentElement.getAttribute('data-theme') === 'dark';
      function dimColor(col, amount) {
        var m = col.match(/\d+/g);
        if (!m) return col;
        return 'rgb('+Math.round(m[0]*amount)+','+Math.round(m[1]*amount)+','+Math.round(m[2]*amount)+')';
      }
      var top = isDarkMode ? dimColor(colors.top, 0.65) : colors.top;
      var bot = isDarkMode ? dimColor(colors.bot, 0.75) : colors.bot;

      // 날씨별 하늘 tint 오버레이
      var weatherTint = '';
      var ww = currentWeather;
      if (ww === 'cloudy')  weatherTint = ',linear-gradient(to bottom,rgba(140,145,155,0.38) 0%,rgba(140,145,155,0.18) 30%,rgba(0,0,0,0) 60%)';
      if (ww === 'rain')    weatherTint = ',linear-gradient(to bottom,rgba(60,80,110,0.45) 0%,rgba(60,80,110,0.22) 30%,rgba(0,0,0,0) 60%)';
      if (ww === 'thunder') weatherTint = ',linear-gradient(to bottom,rgba(30,20,60,0.55) 0%,rgba(30,20,60,0.28) 30%,rgba(0,0,0,0) 60%)';
      if (ww === 'snow')    weatherTint = ',linear-gradient(to bottom,rgba(200,210,225,0.35) 0%,rgba(200,210,225,0.15) 30%,rgba(0,0,0,0) 60%)';
      if (ww === 'fog')     weatherTint = ',linear-gradient(to bottom,rgba(210,215,220,0.55) 0%,rgba(210,215,220,0.40) 50%,rgba(210,215,220,0.15) 100%)';

      skyEl.style.background =
        'linear-gradient(to bottom,'+top+' 0%,'+bot+' 30%,rgba(255,255,255,0.7) 60%,rgba(255,255,255,1) 100%)'+weatherTint;

      var sun = getSunState(h);
      if (!sun) { sunEl.style.opacity='0'; applyCharLighting(null); return; }
      var s = sun.size;
      sunEl.style.width  = s+'px';
      sunEl.style.height = s+'px';
      sunEl.style.left   = 'calc('+sun.x+'% - '+(s/2)+'px)';
      sunEl.style.top    = 'calc('+sun.y+'% - '+(s/2)+'px)';
      // 날씨별 태양 흐리게
      var sunOpacityMult = 1.0;
      if (ww === 'cloudy')  sunOpacityMult = 0.35;
      if (ww === 'rain')    sunOpacityMult = 0.15;
      if (ww === 'thunder') sunOpacityMult = 0.0;
      if (ww === 'snow')    sunOpacityMult = 0.50;
      if (ww === 'fog')     sunOpacityMult = 0.25;
      sunEl.style.opacity = String(sun.opacity * sunOpacityMult);
      var col='rgb('+sun.r+','+sun.g+','+sun.b+')';
      sunEl.style.background = col;
      sunEl.style.boxShadow =
        '0 0 '+(s*1.0)+'px '+(s*0.5)+'px rgba('+sun.r+','+sun.g+','+sun.b+',0.7),'+
        '0 0 '+(s*3.0)+'px '+(s*1.5)+'px rgba('+sun.r+','+sun.g+','+sun.b+',0.25)';
      applyCharLighting(sun);
    }

    function applyCharLighting(sun) {
      document.querySelectorAll('.hero-walker').forEach(function(w) {
        var isMe = w.classList.contains('hero-me');
        if (isMe) {
          // 주인공: 항상 밝게 빛남, 명암 무시
          w.style.filter = 'brightness(1.15) drop-shadow(0 0 8px rgba(255,220,120,0.5))';
          return;
        }
        // 뒤 레이어일수록 어둡게 (initHomeHero에서 data-shade 지정)
        var shade = parseFloat(w.dataset.shade) || 1;
        if (!sun) {
          w.style.filter = 'grayscale(1) brightness(' + (0.6 * shade).toFixed(2) + ')';
          return;
        }
        var shadowX = sun.x < 50 ? 8 : -8;
        var brightness = (0.45 + sun.arc * 0.60) * shade;
        var shadowAlpha = 0.25 + (1-sun.arc) * 0.55;
        var shadowY = Math.round(4 + (1-sun.arc)*10);
        var shadowBlur = Math.round(6 + (1-sun.arc)*10);
        w.style.filter =
          'grayscale(1) brightness('+brightness.toFixed(2)+') '+
          'drop-shadow('+shadowX+'px '+shadowY+'px '+shadowBlur+'px rgba(0,0,0,'+shadowAlpha.toFixed(2)+'))';
      });
    }

    function xToH(clientX) {
      var rect = illus.getBoundingClientRect();
      var ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      var progress = Math.max(0, Math.min(1, (ratio - 0.10) / 0.80));
      return 5.5 + progress * 14;
    }

    dragOverlay.addEventListener('mousedown', function(e) {
      if (e.button !== 0) return; // 우클릭(버튼2) 무시 — 시간 변경 안 함
      isDragging = true;
      dragOverlay.style.cursor = 'grabbing';
      e.preventDefault();
    });
    dragOverlay.addEventListener('touchstart', function(e) {
      isDragging = true;
      e.preventDefault();
    }, { passive: false });
    dragOverlay.addEventListener('contextmenu', function(e) {
      e.preventDefault(); // 브라우저 기본 메뉴 막기 — illus contextmenu로 위임됨
    });

    document.addEventListener('mousemove', function(e) {
      if (!isDragging) return;
      overrideH = xToH(e.clientX);
      applyState(overrideH);
    });
    document.addEventListener('touchmove', function(e) {
      if (!isDragging) return;
      overrideH = xToH(e.touches[0].clientX);
      applyState(overrideH);
    }, { passive: false });

    document.addEventListener('mouseup', function() {
      if (!isDragging) return;
      isDragging = false;
      dragOverlay.style.cursor = 'grab';
    });
    document.addEventListener('touchend', function() { isDragging = false; });

    function updateSky() {
      try {
        if (isDragging) return;
        var h = overrideH !== null ? overrideH : (function() {
          var now = new Date(); return now.getHours() + now.getMinutes()/60;
        }());
        applyState(h);
      } catch(e) {}
    }

    updateSky();
    setInterval(updateSky, 60000);
    document.addEventListener('themeChanged', updateSky);

    // === 날씨 시스템 ===
    var currentWeather = safeStorage.get('heroWeather') || 'clear';
    var weatherParticles = [];
    var weatherCanvas = null;
    var weatherCtx = null;
    var weatherRAF = null;
    var thunderTimeout = null;
    var flashEl = null;

    var WEATHER_LABELS = {
      auto:    '🌐 현재 날씨',
      clear:   '☀️ 맑음',
      cloudy:  '☁️ 흐림',
      rain:    '🌧 비',
      snow:    '❄️ 눈',
      thunder: '⛈ 천둥번개',
      fog:     '🌫 안개'
    };

    // 태양 시간 메뉴 항목
    var TIME_RESET_KEY = '__time_reset__';

    // Open-Meteo WMO 코드 → heroWeather 매핑
    function wmoToWeather(code) {
      if (code === 0 || code === 1) return 'clear';
      if (code === 2 || code === 3) return 'cloudy';
      if (code >= 45 && code <= 48) return 'fog';
      if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
      if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return 'snow';
      if (code >= 95) return 'thunder';
      return 'clear';
    }

    function fetchRealWeather() {
      try {
        if (!navigator.geolocation) { setWeather('clear'); return; }
        navigator.geolocation.getCurrentPosition(function(pos) {
          try {
            var lat = pos.coords.latitude.toFixed(4);
            var lon = pos.coords.longitude.toFixed(4);
            fetch('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current_weather=true')
              .then(function(r){ return r.json(); })
              .then(function(d){
                try {
                  var code = d && d.current_weather && d.current_weather.weathercode;
                  var w = wmoToWeather(code != null ? code : 0);
                  // 실제 날씨는 별도 저장 (헤더 위젯용)
                  safeStorage.set('realWeather', w);
                  document.dispatchEvent(new CustomEvent('heroWeatherChanged'));
                  setWeather(w);
                } catch(e) { setWeather('clear'); }
              })
              .catch(function(){ setWeather('clear'); });
          } catch(e) { setWeather('clear'); }
        }, function(){ setWeather('clear'); }, { timeout: 8000 });
      } catch(e) { setWeather('clear'); }
    }

    function initWeatherCanvas() {
      if (weatherCanvas) return;
      weatherCanvas = document.createElement('canvas');
      weatherCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none;';
      illus.appendChild(weatherCanvas);
      weatherCtx = weatherCanvas.getContext('2d');
      flashEl = document.createElement('div');
      flashEl.style.cssText = 'position:absolute;inset:0;z-index:4;pointer-events:none;opacity:0;background:rgba(255,255,255,0.9);transition:opacity 0.05s;';
      illus.appendChild(flashEl);
    }

    function resizeWeatherCanvas() {
      if (!weatherCanvas) return;
      weatherCanvas.width = illus.offsetWidth;
      weatherCanvas.height = illus.offsetHeight;
    }

    // 번개 줄기 상태 (thunderFlash 시 생성)
    var lightningBolts = [];

    // 구름 파티클
    var clouds = [];

    function spawnClouds(weather) {
      clouds = [];
      if (!weatherCanvas) return;
      var W = weatherCanvas.width, H = weatherCanvas.height;
      var count = 0, alpha = 0.0, dark = false;
      if (weather === 'clear')   { count = 3;  alpha = 0.32; dark = false; }
      if (weather === 'cloudy')  { count = 6;  alpha = 0.72; dark = false; }
      if (weather === 'rain')    { count = 5;  alpha = 0.82; dark = true;  }
      if (weather === 'thunder') { count = 4;  alpha = 0.90; dark = true;  }
      if (weather === 'snow')    { count = 5;  alpha = 0.62; dark = false; }
      if (weather === 'fog')     { count = 4;  alpha = 0.42; dark = false; }
      for (var i = 0; i < count; i++) {
        // rain/thunder: 구름이 화면 가득 넓게 덮음
        var isStorm = (weather === 'rain' || weather === 'thunder');
        clouds.push({
          x: Math.random() * W * 1.5 - W * 0.25,
          y: isStorm
            ? H * (0.00 + Math.random() * 0.08)          // 더 높이, 좁은 범위
            : H * (0.01 + Math.random() * 0.13),
          w: isStorm
            ? W * (0.55 + Math.random() * 0.45)          // 매우 넓게 (55~100%)
            : W * (0.28 + Math.random() * 0.32),
          h: isStorm
            ? 70 + Math.random() * 55                    // 높이도 크게
            : 55 + Math.random() * 45,
          speed: isStorm
            ? 0.05 + Math.random() * 0.08                // 느리게 이동
            : 0.08 + Math.random() * 0.14,
          alpha: alpha * (0.78 + Math.random() * 0.22),
          dark: dark,
          seed: Math.random() * 100
        });
      }
    }

    // 간단한 seeded pseudo-random (각 구름마다 다른 모양)
    function seededRand(seed, n) {
      var x = Math.sin(seed + n * 127.1) * 43758.5453;
      return x - Math.floor(x);
    }

    function drawCloud(ctx, x, y, w, h, alpha, dark, seed) {
      ctx.save();
      ctx.globalAlpha = alpha;
      var rx = w / 2;
      seed = seed || 0;

      // blur: 구름 높이에 비례 (너무 크면 번지므로 cap)
      var blurPx = Math.min(Math.round(h * 0.45), 28);
      ctx.filter = 'blur(' + blurPx + 'px)';

      // 9개 bump: 중앙 1개 + 좌우 각 2개 + 상단 봉우리 2개 + 하단 평탄화 2개
      // seed로 각 bump의 크기/위치를 미세하게 변형 → 구름마다 다른 실루엣
      var bumps = [
        // 중앙 몸통
        { dx: 0,                              dy: 0,          r: rx * (0.46 + seededRand(seed,0)*0.10) },
        // 오른쪽
        { dx:  rx * (0.36 + seededRand(seed,1)*0.12), dy:-h*(0.10+seededRand(seed,2)*0.12), r: rx*(0.32+seededRand(seed,3)*0.10) },
        { dx:  rx * (0.62 + seededRand(seed,4)*0.12), dy: h*(0.04+seededRand(seed,5)*0.06), r: rx*(0.26+seededRand(seed,6)*0.08) },
        // 왼쪽
        { dx: -rx * (0.34 + seededRand(seed,7)*0.12), dy:-h*(0.09+seededRand(seed,8)*0.12), r: rx*(0.30+seededRand(seed,9)*0.10) },
        { dx: -rx * (0.60 + seededRand(seed,10)*0.12),dy: h*(0.04+seededRand(seed,11)*0.06),r: rx*(0.24+seededRand(seed,12)*0.08) },
        // 상단 봉우리 (구름 윗부분 울퉁불퉁)
        { dx:  rx * (0.15 + seededRand(seed,13)*0.10), dy:-h*(0.22+seededRand(seed,14)*0.10), r: rx*(0.22+seededRand(seed,15)*0.08) },
        { dx: -rx * (0.12 + seededRand(seed,16)*0.10), dy:-h*(0.20+seededRand(seed,17)*0.10), r: rx*(0.20+seededRand(seed,18)*0.08) },
        // 하단 평탄 (구름 밑면 넓고 평평하게)
        { dx:  rx * 0.28, dy: h * 0.14, r: rx * 0.38 },
        { dx: -rx * 0.28, dy: h * 0.14, r: rx * 0.35 },
      ];

      var inner  = dark ? 'rgba(105,110,130,1)'   : 'rgba(250,252,255,1)';
      var mid    = dark ? 'rgba(88,93,112,0.55)'  : 'rgba(235,242,255,0.50)';
      var outer  = dark ? 'rgba(70,75,95,0)'      : 'rgba(215,228,248,0)';

      bumps.forEach(function(b) {
        var bx = x + b.dx, by = y + b.dy;
        var g = ctx.createRadialGradient(bx, by, 0, bx, by, b.r);
        g.addColorStop(0,    inner);
        g.addColorStop(0.55, mid);
        g.addColorStop(1,    outer);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, b.r, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.filter = 'none';
      ctx.restore();
    }

    // 구름 모양은 스폰할 때 정해지고 위치만 움직이므로, blur까지 적용한 그림을 구름마다 한 번만 그려 두고
    // 프레임마다 drawImage로 옮겨 찍는다. (예전에는 프레임마다 blur 필터를 건 원 9개를 새로 그렸다)
    // 안쪽에서 globalAlpha와 source-over를 그대로 쓰므로 합성 결과는 직접 그릴 때와 같다.
    function cloudSprite(c) {
      if (c.sprite !== undefined) return c.sprite;
      var rx = c.w / 2;
      var blurPx = Math.min(Math.round(c.h * 0.45), 28);
      // bump 바깥 끝: 가로 1.1rx, 세로 위 0.32h + 0.56rx 안쪽. blur 번짐(약 3배)을 더해 여유를 둔다.
      var halfW = Math.ceil(rx * 1.15 + blurPx * 3);
      var halfH = Math.ceil(c.h * 0.35 + rx * 0.6 + blurPx * 3);
      if (halfW < 1 || halfH < 1) { c.sprite = null; return null; }
      var cv = document.createElement('canvas');
      cv.width = halfW * 2;
      cv.height = halfH * 2;
      var sctx = cv.getContext('2d');
      if (!sctx) { c.sprite = null; return null; }
      drawCloud(sctx, halfW, halfH, c.w, c.h, c.alpha, c.dark, c.seed);
      c.sprite = { canvas: cv, halfW: halfW, halfH: halfH };
      return c.sprite;
    }

    function spawnParticles(weather) {
      weatherParticles = [];
      if (!weatherCanvas) return;
      var W = weatherCanvas.width, H = weatherCanvas.height;
      if (weather === 'rain') {
        // 더 많고 굵은 빗줄기
        for (var i=0;i<220;i++) weatherParticles.push({
          x: Math.random()*W, y: Math.random()*H,
          vx: -2.5, vy: 18+Math.random()*10,
          len: 18+Math.random()*14, alpha: 0.55+Math.random()*0.35,
          width: 0.8+Math.random()*0.8
        });
      } else if (weather === 'snow') {
        for (var i=0;i<80;i++) weatherParticles.push({
          x: Math.random()*W, y: Math.random()*H,
          vx: -0.3+Math.random()*0.6, vy: 0.8+Math.random()*1.2,
          r: 2+Math.random()*3, alpha: 0.6+Math.random()*0.4,
          wobble: Math.random()*Math.PI*2, wobbleSpeed: 0.02+Math.random()*0.02
        });
      } else if (weather === 'thunder') {
        // 천둥: 비도 함께
        for (var i=0;i<180;i++) weatherParticles.push({
          x: Math.random()*W, y: Math.random()*H,
          vx: -3, vy: 20+Math.random()*12,
          len: 20+Math.random()*12, alpha: 0.5+Math.random()*0.3,
          width: 1+Math.random()*0.8
        });
      }
    }

    // 번개 줄기 생성 (지그재그)
    function spawnLightning(W, H) {
      var x = W * (0.2 + Math.random()*0.6);
      var pts = [{x:x, y:0}];
      var cy = 0;
      while (cy < H*0.75) {
        cy += 30+Math.random()*40;
        x += (Math.random()-0.5)*80;
        pts.push({x:x, y:cy});
      }
      lightningBolts.push({ pts:pts, alpha:1.0, life:8 });
    }

    function drawWeather() {
      try {
      if (!weatherCtx || !weatherCanvas) return;
      var W = weatherCanvas.width, H = weatherCanvas.height;
      weatherCtx.clearRect(0,0,W,H);
      var w = currentWeather;

      if (w === 'fog') {
        var grad = weatherCtx.createLinearGradient(0,0,0,H);
        grad.addColorStop(0,'rgba(200,205,215,0.0)');
        grad.addColorStop(0.3,'rgba(200,205,215,0.38)');
        grad.addColorStop(1,'rgba(210,215,220,0.60)');
        weatherCtx.fillStyle = grad;
        weatherCtx.fillRect(0,0,W,H);
      } else if (w === 'cloudy') {
        var grad2 = weatherCtx.createLinearGradient(0,0,0,H*0.5);
        grad2.addColorStop(0,'rgba(160,165,175,0.32)');
        grad2.addColorStop(1,'rgba(160,165,175,0.0)');
        weatherCtx.fillStyle = grad2;
        weatherCtx.fillRect(0,0,W,H*0.5);
      }

      // 구름 이동 + 그리기 (맑음 포함)
      if (clouds.length > 0) {
        weatherCtx.globalAlpha = 1; // 구름 그림 안에 알파가 이미 들어 있다
        clouds.forEach(function(c) {
          c.x += c.speed;
          if (c.x - c.w/2 > W * 1.1) c.x = -c.w * 0.6;
          var sp = cloudSprite(c);
          if (sp) weatherCtx.drawImage(sp.canvas, c.x - sp.halfW, c.y - sp.halfH);
          else drawCloud(weatherCtx, c.x, c.y, c.w, c.h, c.alpha, c.dark, c.seed);
        });
      }

      if (w === 'rain' || w === 'thunder') {
        weatherParticles.forEach(function(p) {
          p.x += p.vx; p.y += p.vy;
          if (p.y > H) { p.y = -p.len; p.x = Math.random()*W; }
          if (p.x < 0) p.x = W;
          weatherCtx.globalAlpha = p.alpha;
          weatherCtx.strokeStyle = 'rgba(174,214,241,0.9)';
          weatherCtx.lineWidth = p.width || 1;
          weatherCtx.beginPath();
          weatherCtx.moveTo(p.x, p.y);
          weatherCtx.lineTo(p.x+p.vx*(p.len/p.vy), p.y-p.len);
          weatherCtx.stroke();
        });
        weatherCtx.globalAlpha = 1;

        // 번개 줄기 그리기 — 외곽 glow → 코어 순서로 3겹
        lightningBolts = lightningBolts.filter(function(b) { return b.life > 0; });
        lightningBolts.forEach(function(b) {
          b.life--;
          b.alpha = b.life / 8;
          var pts = b.pts;
          function drawBolt(color, width, blur) {
            weatherCtx.globalAlpha = b.alpha;
            weatherCtx.strokeStyle = color;
            weatherCtx.lineWidth = width;
            weatherCtx.shadowColor = color;
            weatherCtx.shadowBlur = blur;
            weatherCtx.beginPath();
            weatherCtx.moveTo(pts[0].x, pts[0].y);
            for (var i=1;i<pts.length;i++) weatherCtx.lineTo(pts[i].x, pts[i].y);
            weatherCtx.stroke();
          }
          // 1겹: 넓은 보라 glow
          drawBolt('rgba(140,100,255,0.5)', 12, 30);
          // 2겹: 파란 중간 glow
          drawBolt('rgba(160,180,255,0.8)', 5, 16);
          // 3겹: 흰-노랑 코어
          drawBolt('rgba(255,255,220,1.0)', 1.5, 6);
          weatherCtx.shadowBlur = 0;
        });
        weatherCtx.globalAlpha = 1;

      } else if (w === 'snow') {
        weatherCtx.fillStyle = 'rgba(240,245,255,1)';
        weatherParticles.forEach(function(p) {
          p.wobble += p.wobbleSpeed;
          p.x += p.vx + Math.sin(p.wobble)*0.5;
          p.y += p.vy;
          if (p.y > H) { p.y = -p.r; p.x = Math.random()*W; }
          weatherCtx.globalAlpha = p.alpha;
          weatherCtx.beginPath();
          weatherCtx.arc(p.x, p.y, p.r, 0, Math.PI*2);
          weatherCtx.fill();
        });
        weatherCtx.globalAlpha = 1;
      }
      } catch(e) {}
    }

    function thunderFlash() {
      try {
        if (currentWeather !== 'thunder') return;
        // 번개 줄기 생성
        if (weatherCanvas) {
          spawnLightning(weatherCanvas.width, weatherCanvas.height);
          // 두 번째 줄기 (50% 확률)
          if (Math.random() > 0.5) setTimeout(function() {
            if (weatherCanvas) spawnLightning(weatherCanvas.width, weatherCanvas.height);
          }, 80);
        }
        // 화면 플래시
        flashEl.style.opacity = '0.7';
        setTimeout(function() {
          try {
            flashEl.style.opacity = '0';
            setTimeout(function() {
              if (currentWeather === 'thunder') {
                thunderTimeout = setTimeout(thunderFlash, 3000+Math.random()*7000);
              }
            }, 150);
          } catch(e) {}
        }, 80);
      } catch(e) {}
    }

    function startWeatherLoop() {
      if (weatherRAF) cancelAnimationFrame(weatherRAF);
      if (thunderTimeout) clearTimeout(thunderTimeout);
      function loop() {
        drawWeather();
        weatherRAF = requestAnimationFrame(loop);
      }
      if (['clear','rain','snow','thunder','fog','cloudy'].includes(currentWeather)) {
        loop();
        if (currentWeather === 'thunder') {
          thunderTimeout = setTimeout(thunderFlash, 2000+Math.random()*5000);
        }
      } else {
        if (weatherCanvas) weatherCtx.clearRect(0,0,weatherCanvas.width,weatherCanvas.height);
      }
    }

    function setWeather(w) {
      currentWeather = w;
      safeStorage.set('heroWeather', w);
      // heroWeatherChanged는 실제 날씨(API) 갱신 시에만 발생 — 수동 변경은 위젯에 반영 안 함
      if (!weatherCanvas) { initWeatherCanvas(); resizeWeatherCanvas(); }
      spawnParticles(w);
      spawnClouds(w);
      startWeatherLoop();
      updateSky();
    }

    // 우클릭 컨텍스트 메뉴
    var ctxMenu = document.createElement('div');
    ctxMenu.id = 'heroWeatherMenu';
    ctxMenu.style.cssText = [
      'position:fixed;z-index:9999;background:rgba(20,20,30,0.92)',
      'backdrop-filter:blur(12px)',
      'border:1px solid rgba(255,255,255,0.15)',
      'border-radius:12px;padding:8px 0;min-width:150px',
      'box-shadow:0 8px 32px rgba(0,0,0,0.4)',
      'display:none;font-family:inherit'
    ].join(';');
    function makeMenuItem(label, onClick, extraStyle) {
      var item = document.createElement('div');
      item.style.cssText = 'padding:9px 18px;cursor:pointer;color:rgba(255,255,255,0.85);font-size:0.88rem;transition:background 0.15s;'+(extraStyle||'');
      item.textContent = label;
      item.addEventListener('mouseenter', function() { item.style.background='rgba(255,255,255,0.12)'; });
      item.addEventListener('mouseleave', function() { item.style.background=''; });
      item.addEventListener('click', function() { ctxMenu.style.display='none'; onClick(); });
      return item;
    }

    // 상단: 현재 날씨 + 현재 시간 (자동 복원) — 구분선 아래 나머지
    ctxMenu.appendChild(makeMenuItem('🌐 현재 날씨', function() {
      fetchRealWeather();
    }, 'border-bottom:1px solid rgba(255,255,255,0.10);'));

    ctxMenu.appendChild(makeMenuItem('🕐 현재 시간', function() {
      overrideH = null;
      updateSky();
    }, 'border-bottom:1px solid rgba(255,255,255,0.18);margin-bottom:4px;'));

    // 날씨 수동 선택
    var weatherKeys = ['clear','cloudy','rain','snow','thunder','fog'];
    weatherKeys.forEach(function(key) {
      ctxMenu.appendChild(makeMenuItem(WEATHER_LABELS[key], function() {
        setWeather(key);
      }));
    });
    document.body.appendChild(ctxMenu);

    function showCtxMenu(x, y) {
      ctxMenu.style.display = 'block';
      ctxMenu.style.left = Math.min(x, window.innerWidth - 165)+'px';
      ctxMenu.style.top  = Math.min(y, window.innerHeight - 240)+'px';
    }

    // 데스크탑: 우클릭
    illus.addEventListener('contextmenu', function(e) {
      e.preventDefault();
      showCtxMenu(e.clientX, e.clientY);
    });

    // 모바일/태블릿: 500ms 꾹 누르기
    var longPressTimer = null;
    var longPressMoved = false;
    illus.addEventListener('touchstart', function(e) {
      longPressMoved = false;
      var touch = e.touches[0];
      var tx = touch.clientX, ty = touch.clientY;
      longPressTimer = setTimeout(function() {
        if (!longPressMoved) {
          showCtxMenu(tx, ty);
          // 진동 피드백 (지원 시)
          try { if (navigator.vibrate) navigator.vibrate(40); } catch(ve) {}
        }
      }, 500);
    }, { passive: true });
    illus.addEventListener('touchmove', function() {
      longPressMoved = true;
      if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }
    }, { passive: true });
    illus.addEventListener('touchend', function() {
      if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }
    }, { passive: true });

    document.addEventListener('click', function() { ctxMenu.style.display='none'; });
    document.addEventListener('touchstart', function(e) {
      if (!ctxMenu.contains(e.target)) ctxMenu.style.display='none';
    }, { passive: true });
    document.addEventListener('contextmenu', function(e) {
      if (!illus.contains(e.target)) ctxMenu.style.display='none';
    });
    window.addEventListener('resize', resizeWeatherCanvas);

    // 초기 날씨 적용
    initWeatherCanvas();
    resizeWeatherCanvas();
    spawnParticles(currentWeather);
    spawnClouds(currentWeather);
    startWeatherLoop();
  }

  // =====================================================
  // === 1. 이미지 라이트박스 ===
  // =====================================================
  function initLightbox() {
    var postBody = document.getElementById('postBody');
    if (!postBody) return;
    if (document.getElementById('lightboxOverlay')) return;

    var overlay = document.createElement('div');
    overlay.id = 'lightboxOverlay';
    overlay.innerHTML =
      '<div class="lightbox-inner">' +
        '<img class="lightbox-img" src="" alt="">' +
      '</div>' +
      '<button class="lightbox-close" aria-label="닫기">' +
        '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
          '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>' +
        '</svg>' +
      '</button>';
    document.body.appendChild(overlay);

    var lbImg = overlay.querySelector('.lightbox-img');
    var scale = 1;

    function openLightbox(src, alt) {
      lbImg.src = src;
      lbImg.alt = alt || '';
      scale = 1;
      lbImg.style.transform = 'scale(1)';
      overlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    }

    function closeLightbox() {
      overlay.classList.remove('active');
      document.body.style.overflow = '';
      setTimeout(function() { lbImg.src = ''; }, 300);
    }

    postBody.addEventListener('click', function(e) {
      var img = e.target.closest('img');
      if (!img) return;
      // 링크 안 이미지는 통과
      if (img.closest('a')) return;
      openLightbox(img.src, img.alt);
    });

    overlay.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
    overlay.addEventListener('click', function(e) {
      if (e.target === overlay || e.target === overlay.querySelector('.lightbox-inner')) {
        closeLightbox();
      }
    });

    overlay.addEventListener('wheel', function(e) {
      e.preventDefault();
      scale += e.deltaY < 0 ? 0.15 : -0.15;
      scale = Math.max(0.5, Math.min(scale, 4));
      lbImg.style.transform = 'scale(' + scale + ')';
    }, { passive: false });

    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && overlay.classList.contains('active')) closeLightbox();
    });
  }

  // =====================================================
  // === 2. 글 공유 버튼 개선 ===
  // =====================================================
  function initShareButtons() {
    var shareArea = document.querySelector('.post-share');
    if (!shareArea) return;
    if (shareArea.dataset.enhanced === 'true') return;
    shareArea.dataset.enhanced = 'true';

    var url = encodeURIComponent(window.location.href);

    // 카카오 공유 버튼
    var kakaoBtn = document.createElement('button');
    kakaoBtn.className = 'share-btn icon-btn share-kakao';
    kakaoBtn.title = '카카오톡 공유';
    kakaoBtn.setAttribute('aria-label', '카카오톡 공유');
    kakaoBtn.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">' +
        '<path d="M12 3C6.477 3 2 6.477 2 10.8c0 2.7 1.6 5.08 4.03 6.54L5.1 20.6a.3.3 0 0 0 .43.33l4.3-2.86A11.8 11.8 0 0 0 12 18.6c5.523 0 10-3.477 10-7.8S17.523 3 12 3z"/>' +
      '</svg>';
    kakaoBtn.addEventListener('click', function() {
      try {
        // 티스토리가 로드하는 카카오 SDK가 있으면 네이티브 카카오톡 공유 사용
        if (window.Kakao && window.Kakao.isInitialized && window.Kakao.isInitialized() &&
            window.Kakao.Link && window.Kakao.Link.sendScrap) {
          window.Kakao.Link.sendScrap({ requestUrl: window.location.href });
          return;
        }
      } catch (e) {}
      window.open(
        'https://sharer.kakao.com/talk/friends/picker/link?url=' + url,
        '_blank', 'width=500,height=600'
      );
    });

    // 트위터/X 공유 버튼
    var twitterBtn = document.createElement('button');
    twitterBtn.className = 'share-btn icon-btn share-twitter';
    twitterBtn.title = 'X(트위터) 공유';
    twitterBtn.setAttribute('aria-label', 'X(트위터) 공유');
    twitterBtn.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">' +
        '<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>' +
      '</svg>';
    twitterBtn.addEventListener('click', function() {
      window.open(
        'https://twitter.com/intent/tweet?url=' + url,
        '_blank', 'width=550,height=450'
      );
    });

    var copyBtn = shareArea.querySelector('[onclick*="copyLink"], [aria-label="링크 복사"]');
    if (copyBtn) copyBtn.classList.add('share-copy');

    shareArea.appendChild(kakaoBtn);
    shareArea.appendChild(twitterBtn);
  }

  // =====================================================
  // === 3. 방문자 환영 메시지 ===
  // =====================================================
  function initWelcomeMessage() {
    var KEY_LAST = 'lifeInBetaLastVisit';
    var KEY_SESSION = 'lifeInBetaWelcomeShown';
    if (safeStorage.sessionGet(KEY_SESSION) === '1') return;
    safeStorage.sessionSet(KEY_SESSION, '1');

    var now = Date.now();
    var last = parseInt(safeStorage.get(KEY_LAST) || '0', 10);
    safeStorage.set(KEY_LAST, String(now));

    var msg;
    if (!last) {
      msg = '처음 오셨군요! 반갑습니다 👋';
    } else {
      var diffDays = Math.floor((now - last) / (1000 * 60 * 60 * 24));
      if (diffDays === 0) {
        msg = '오늘도 방문해주셨군요!';
      } else {
        msg = diffDays + '일 만에 돌아오셨네요!';
      }
    }

    showToast(msg, 3000);
  }

  // =====================================================
  // === 4. 검색 최근 검색어 ===
  // =====================================================
  function initRecentSearches() {
    var overlay = document.getElementById('searchOverlay');
    var input = document.getElementById('searchInput') ||
                document.querySelector('.search-input');
    if (!overlay || !input) return;

    var STORAGE_KEY = 'heroRecentSearches';
    var MAX = 5;

    function getSearches() {
      try { return JSON.parse(safeStorage.get(STORAGE_KEY) || '[]'); }
      catch (e) { return []; }
    }

    function saveSearches(arr) {
      safeStorage.set(STORAGE_KEY, JSON.stringify(arr));
    }

    function addSearch(term) {
      if (!term.trim()) return;
      var arr = getSearches().filter(function(s) { return s !== term; });
      arr.unshift(term);
      if (arr.length > MAX) arr = arr.slice(0, MAX);
      saveSearches(arr);
    }

    // 드롭다운 컨테이너
    var dropdown = document.createElement('div');
    dropdown.className = 'recent-searches-dropdown';
    // input의 부모 아래에 삽입
    var searchBox = overlay.querySelector('.search-box');
    if (searchBox) {
      searchBox.style.position = 'relative';
      searchBox.appendChild(dropdown);
    } else {
      input.parentNode.appendChild(dropdown);
    }

    function renderDropdown() {
      var arr = getSearches();
      if (!arr.length) { dropdown.classList.remove('open'); return; }
      dropdown.innerHTML = '<div class="recent-searches-header">최근 검색어</div>';
      arr.forEach(function(term) {
        var item = document.createElement('div');
        item.className = 'recent-search-item';
        var span = document.createElement('span');
        span.className = 'recent-search-term';
        span.textContent = term;
        span.addEventListener('click', function() {
          input.value = term;
          dropdown.classList.remove('open');
          input.dispatchEvent(new Event('input'));
        });
        var del = document.createElement('button');
        del.className = 'recent-search-delete';
        del.innerHTML = '&times;';
        del.setAttribute('aria-label', '삭제');
        del.addEventListener('click', function(e) {
          e.stopPropagation();
          var saved = getSearches().filter(function(s) { return s !== term; });
          saveSearches(saved);
          renderDropdown();
        });
        item.appendChild(span);
        item.appendChild(del);
        dropdown.appendChild(item);
      });
      dropdown.classList.add('open');
    }

    input.addEventListener('focus', function() {
      renderDropdown();
    });

    input.addEventListener('blur', function() {
      setTimeout(function() { dropdown.classList.remove('open'); }, 200);
    });

    // 검색 submit 시 저장
    var searchForm = overlay.querySelector('form');
    if (searchForm) {
      searchForm.addEventListener('submit', function() {
        addSearch(input.value.trim());
      });
    }
    // 엔터키 직접 처리 (티스토리 onkeypress fallback)
    input.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') {
        addSearch(input.value.trim());
        dropdown.classList.remove('open');
      }
    });
    // 검색 버튼 클릭
    var searchSubmitBtn = overlay.querySelector('[type="submit"], .search-submit');
    if (searchSubmitBtn) {
      searchSubmitBtn.addEventListener('click', function() {
        addSearch(input.value.trim());
      });
    }
  }

  // =====================================================
  // === 5. 다크모드 전환 ripple 애니메이션 ===
  // =====================================================
  function initThemeTransition() {
    var toggle = document.getElementById('themeToggle');
    if (!toggle) return;
    if (document.getElementById('themeRipple')) return;

    // clip-path 애니메이션을 위한 오버레이 레이어
    var rippleLayer = document.createElement('div');
    rippleLayer.id = 'themeRipple';
    document.body.appendChild(rippleLayer);

    toggle.addEventListener('click', function(e) {
      // 현재 클릭 좌표
      var rect = toggle.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;

      // 화면 최대 대각선 길이 (충분히 큰 반지름)
      var maxR = Math.ceil(
        Math.sqrt(
          Math.pow(Math.max(cx, window.innerWidth - cx), 2) +
          Math.pow(Math.max(cy, window.innerHeight - cy), 2)
        )
      );

      // 다음 테마 색상을 배경으로 적용
      var html = document.documentElement;
      var current = html.getAttribute('data-theme');
      var nextBg = current === 'dark' ? '#ffffff' : '#0d1117';

      rippleLayer.style.cssText =
        'position:fixed;top:0;left:0;width:100%;height:100%;z-index:99998;pointer-events:none;' +
        'background:' + nextBg + ';' +
        'clip-path:circle(0px at ' + cx + 'px ' + cy + 'px);' +
        'transition:clip-path 0.55s cubic-bezier(0.4,0,0.2,1);';

      // 한 프레임 후 확장
      requestAnimationFrame(function() {
        requestAnimationFrame(function() {
          rippleLayer.style.clipPath =
            'circle(' + (maxR + 10) + 'px at ' + cx + 'px ' + cy + 'px)';
        });
      });

      // 애니메이션 절반 지점에서 실제 테마 전환 (기존 클릭 핸들러가 이미 처리하므로 스킵)
      // ripple 끝난 뒤 레이어 숨기기
      setTimeout(function() {
        rippleLayer.style.clipPath = 'circle(0px at ' + cx + 'px ' + cy + 'px)';
        rippleLayer.style.transition = 'none';
      }, 580);
    });
  }

  // =====================================================
  // === 6. 포스트 카드 hover 미리보기 툴팁 ===
  // =====================================================
  function initCardTooltip() {
    // 모바일(터치) 환경에서 비활성화
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (document.querySelector('.card-tooltip')) return;

    var tooltip = document.createElement('div');
    tooltip.className = 'card-tooltip';
    document.body.appendChild(tooltip);

    var currentCard = null;
    var showTimer = null;

    function positionTooltip(card) {
      var rect = card.getBoundingClientRect();
      var ttW = 240;
      var spaceRight = window.innerWidth - rect.right;
      var left, top;

      if (spaceRight >= ttW + 16) {
        // 오른쪽에 공간 있음
        left = rect.right + 12 + window.scrollX;
        top = rect.top + window.scrollY;
      } else {
        // 아래쪽에 표시
        left = rect.left + window.scrollX;
        top = rect.bottom + 12 + window.scrollY;
      }

      // 화면 밖으로 나가지 않게
      left = Math.min(left, window.innerWidth + window.scrollX - ttW - 16);
      tooltip.style.left = left + 'px';
      tooltip.style.top = top + 'px';
    }

    document.querySelectorAll('.post-card').forEach(function(card) {
      card.addEventListener('mouseenter', function() {
        currentCard = card;
        var summaryEl = card.querySelector('.post-summary');
        var text = summaryEl ? summaryEl.textContent.trim() : '';
        if (!text) return;
        var preview = text.slice(0, 100) + (text.length > 100 ? '...' : '');

        clearTimeout(showTimer);
        showTimer = setTimeout(function() {
          tooltip.textContent = preview;
          positionTooltip(card);
          tooltip.classList.add('visible');
        }, 200);
      });

      card.addEventListener('mouseleave', function() {
        clearTimeout(showTimer);
        currentCard = null;
        tooltip.classList.remove('visible');
      });

      card.addEventListener('mousemove', function() {
        if (currentCard === card && tooltip.classList.contains('visible')) {
          positionTooltip(card);
        }
      });
    });
  }

  function initCardAnimations() {
    var cards = document.querySelectorAll('.post-card');
    if (!cards.length) return;
    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    cards.forEach(function(card, i) {
      card.style.animationDelay = (i * 60) + 'ms';
      observer.observe(card);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }

  // 댓글 영역은 window.load 이후에도 동적 삽입됨 — MutationObserver로 감지
  (function observeComments() {
    var processed = false;
    function processComments() {
      if (processed) return;
      var btns = document.querySelectorAll('.comment-reply-btn, .comment-delete-btn');
      if (btns.length === 0) return;
      processed = true;
      styleSecretComments();
      initInlineCommentActions();
    }
    // load 시점에도 시도
    window.addEventListener('load', processComments);
    // MutationObserver로 댓글 삽입 감지
    var obs = new MutationObserver(function () {
      if (document.querySelector('.comment-reply-btn')) {
        processComments();
        obs.disconnect();
      }
    });
    obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
    // 안전장치: 10초 후 한번 더 시도
    setTimeout(processComments, 10000);
  })();

})();
