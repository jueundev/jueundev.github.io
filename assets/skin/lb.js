/* Life in Beta Jekyll 판 보조 스크립트. 티스토리 스킨(skin.js) 다음에 돈다.
   1. 글쓰기 버튼: 관리 화면(/admin/, Sveltia CMS)에 로그인한 브라우저에서만 보인다.
   2. 댓글과 공감: giscus 를 지금 테마(라이트/다크)로 붙이고, 테마를 바꾸면 따라 바꾼다.
   3. 방문자 수: GoatCounter 를 켜면 사이드바에 오늘, 전체 방문 수를 보여 준다.
   4. 검색: /search/?q= 에서 search.json 을 읽어 결과 목록을 만든다. */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // 1. 글쓰기 버튼 (로그인 정보는 그 브라우저의 CMS 저장 키가 있는지만 본다)
  try {
    var keys = ['sveltia-cms.user', 'decap-cms-user', 'netlify-cms-user'];
    var loggedIn = keys.some(function (k) { return !!localStorage.getItem(k); });
    var wb = document.getElementById('writeBtn');
    if (wb && loggedIn) wb.hidden = false;
    if (loggedIn) document.body.classList.add('logged-in');
  } catch (e) {}

  // 2. giscus
  var mount = document.getElementById('giscusMount');
  function giscusTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark_dimmed' : 'light';
  }
  if (mount) {
    var d = mount.dataset;
    var s = document.createElement('script');
    s.src = 'https://giscus.app/client.js';
    s.async = true;
    s.crossOrigin = 'anonymous';
    var attrs = {
      'data-repo': d.repo, 'data-repo-id': d.repoId,
      'data-category': d.category, 'data-category-id': d.categoryId,
      'data-mapping': d.mapping || 'pathname', 'data-strict': '1',
      'data-reactions-enabled': '1', 'data-emit-metadata': '0',
      'data-input-position': 'top', 'data-theme': giscusTheme(),
      'data-lang': 'ko', 'data-loading': 'lazy'
    };
    if (d.term) attrs['data-term'] = d.term;
    Object.keys(attrs).forEach(function (k) { if (attrs[k]) s.setAttribute(k, attrs[k]); });
    mount.appendChild(s);
    new MutationObserver(function () {
      var f = document.querySelector('iframe.giscus-frame');
      if (f && f.contentWindow) {
        f.contentWindow.postMessage({ giscus: { setConfig: { theme: giscusTheme() } } }, 'https://giscus.app');
      }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  // 3. 방문자 수 (GoatCounter 설정에서 "Allow adding visitor counts on your website" 를 켜야 읽힌다)
  var vbox = document.getElementById('lbVisitors');
  if (vbox && vbox.dataset.goatcounter && window.fetch) {
    var base = 'https://' + vbox.dataset.goatcounter + '.goatcounter.com/counter/TOTAL.json';
    var now = new Date();
    var today = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    var get = function (url) { return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); };
    get(base).then(function (j) {
      if (!j) return;
      document.getElementById('lbVisitorsTotal').textContent = j.count;
      vbox.hidden = false;
      // 푸터 누적 방문 수
      var fv = document.getElementById('lbFooterVisits');
      var fn = document.getElementById('lbFooterVisitsNum');
      if (fv && fn) { fn.textContent = j.count; fv.hidden = false; }
    });
    get(base + '?start=' + today).then(function (j) {
      if (j) document.getElementById('lbVisitorsToday').textContent = j.count;
    });
  }

  // 4. 검색
  var sr = document.getElementById('lbSearchResults');
  if (sr && window.fetch) {
    var q = (new URLSearchParams(location.search).get('q') || '').trim();
    var input = document.querySelector('.search-input');
    if (input) input.value = q;
    var emptyBox = function (title, desc) {
      return '<div class="empty-posts"><div class="empty-posts-icon">' +
        '<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>' +
        '</div><h3>' + esc(title) + '</h3><p>' + esc(desc) + '</p></div>';
    };
    if (!q) {
      sr.innerHTML = emptyBox('검색어를 입력해 주세요', '오른쪽 위 돋보기를 눌러 찾을 수 있습니다');
    } else {
      fetch(sr.getAttribute('data-index')).then(function (r) { return r.json(); }).then(function (list) {
        var words = q.toLowerCase().split(/\s+/).filter(Boolean);
        var hits = list.filter(function (p) {
          var hay = [p.title, p.category, (p.tags || []).join(' '), p.summary, p.text].join(' ').toLowerCase();
          return words.every(function (w) { return hay.indexOf(w) > -1; });
        });
        if (!hits.length) {
          sr.innerHTML = emptyBox('검색 결과가 없습니다', '다른 낱말로 찾아 보세요');
          return;
        }
        var html = '';
        var lastYear = null;
        hits.forEach(function (p) {
          if (p.year !== lastYear) { html += '<div class="timeline-year"><span>' + esc(p.year) + '</span></div>'; lastYear = p.year; }
          html += '<article class="post-card timeline-item is-visible"><div class="post-card-inner">' +
            (p.thumb ? '<a href="' + esc(p.url) + '" class="post-thumbnail"><img src="' + esc(p.thumb) + '" alt="' + esc(p.title) + '" loading="lazy"></a>' : '') +
            '<div class="post-card-content"><div class="post-meta">' +
            (p.category ? '<span class="post-category">' + esc(p.category) + '</span>' : '') +
            '<time class="post-date">' + esc(p.date) + '</time></div>' +
            '<h2 class="post-title"><a href="' + esc(p.url) + '">' + esc(p.title) + '</a></h2>' +
            '<p class="post-summary">' + esc(p.summary) + '</p></div></div></article>';
        });
        sr.classList.add('is-timeline');
        sr.innerHTML = html;
      }).catch(function () {
        sr.innerHTML = emptyBox('검색 목록을 읽지 못했습니다', '잠시 뒤 다시 해 주세요');
      });
    }
  }
})();
