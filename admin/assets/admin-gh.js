/* 관리자 화면 공통: GitHub API 로 두 블로그 원본 저장소의 글을 읽고 쓴다.
   admin/dashboard/ 와 admin/write/ 가 같이 쓴다. 토큰은 이 브라우저 localStorage('lb-admin-token')에만 있다. */
(function () {
  'use strict';
  var OWNER = 'jueundev';
  var SITE = 'https://jueundev.github.io';
  var BLOGS = {
    lib: { key: 'lib', name: 'Life in Beta', repo: 'blog', base: '/life-in-beta', site: SITE + '/life-in-beta', tistory: 'https://life-in-beta.tistory.com/manage/newpost/?type=post', accent: '#3182f6' },
    ilu: { key: 'ilu', name: 'I Love You Too', repo: 'ilutoo-blog', base: '/ilutoo', site: SITE + '/ilutoo', tistory: 'https://ilutoo.tistory.com/manage/newpost/?type=post', accent: '#f06a28' }
  };
  var KEY = 'lb-admin-token';

  function token() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setToken(v) { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) {} }

  function gql(query, variables) {
    return fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: query, variables: variables || {} })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j.errors) throw new Error(j.errors.map(function (e) { return e.message; }).join(', '));
      if (!j.data) throw new Error(j.message || '응답 없음');
      return j.data;
    });
  }

  function rest(method, path, body) {
    return fetch('https://api.github.com' + path, {
      method: method,
      headers: { 'Authorization': 'Bearer ' + token(), 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      if (r.status === 204) return null;
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error((j && j.message) || ('HTTP ' + r.status));
        return j;
      });
    });
  }

  // 저장소 파일 글자 읽기 (없으면 null)
  function getText(repo, path) {
    var q = 'query($o:String!,$n:String!,$e:String!){ repository(owner:$o,name:$n){ object(expression:$e){ ... on Blob { text } } } }';
    return gql(q, { o: OWNER, n: repo, e: 'main:' + path }).then(function (d) {
      return d.repository && d.repository.object ? d.repository.object.text : null;
    });
  }

  // _posts 목록과 글자 (한 번에)
  function listPosts(repo) {
    var q = 'query($o:String!,$n:String!){ repository(owner:$o,name:$n){ object(expression:"main:_posts"){ ... on Tree { entries { name object { ... on Blob { text } } } } } } }';
    return gql(q, { o: OWNER, n: repo }).then(function (d) {
      var tree = d.repository && d.repository.object;
      return ((tree && tree.entries) || []).filter(function (e) { return /\.(md|markdown)$/.test(e.name); })
        .map(function (e) { return { file: e.name, text: (e.object && e.object.text) || '' }; });
    });
  }

  // --- 머리말 ---
  function unquote(v) {
    v = String(v).trim();
    if (/^".*"$/.test(v)) { try { return JSON.parse(v); } catch (e) { return v.slice(1, -1); } }
    if (/^'.*'$/.test(v)) return v.slice(1, -1).replace(/''/g, "'");
    return v;
  }
  function scalar(v) {
    v = String(v).trim();
    if (v === 'true') return true;
    if (v === 'false') return false;
    if (/^\[.*\]$/.test(v)) {
      try { return JSON.parse(v); } catch (e) {
        return v.slice(1, -1).split(',').map(function (s) { return unquote(s); }).filter(function (s) { return s !== ''; });
      }
    }
    return unquote(v);
  }
  function parse(text) {
    text = String(text || '').replace(/\r\n/g, '\n');
    var m = /^---\s*\n([\s\S]*?)\n---\s*(\n|$)/.exec(text);
    var data = {};
    if (!m) return { data: data, body: text };
    var lines = m[1].split('\n');
    var cur = null;
    lines.forEach(function (line) {
      var sub = /^\s+([A-Za-z_]+):\s*(.*)$/.exec(line);
      if (sub && cur) { data[cur][sub[1]] = scalar(sub[2]); return; }
      var k = /^([A-Za-z_]+):\s*(.*)$/.exec(line);
      if (!k) return;
      if (k[2] === '') { data[k[1]] = {}; cur = k[1]; }
      else { data[k[1]] = scalar(k[2]); cur = null; }
    });
    return { data: data, body: text.slice(m[0].length).replace(/^\n+/, '') };
  }
  var ORDER = ['title', 'date', 'categories', 'tags', 'description', 'image', 'pin', 'comments', 'ads', 'published', 'render_with_liquid'];
  function val(v) {
    if (Array.isArray(v)) return JSON.stringify(v);
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    return JSON.stringify(String(v));
  }
  function serialize(data, body) {
    var keys = ORDER.filter(function (k) { return k in data; }).concat(Object.keys(data).filter(function (k) { return ORDER.indexOf(k) === -1; }));
    var out = ['---'];
    keys.forEach(function (k) {
      var v = data[k];
      if (v === undefined || v === null || v === '') return;
      if (k === 'date') { out.push('date: ' + v); return; }
      if (typeof v === 'object' && !Array.isArray(v)) {
        var inner = Object.keys(v).filter(function (s) { return v[s] !== undefined && v[s] !== null && v[s] !== ''; });
        if (!inner.length) return;
        out.push(k + ':');
        inner.forEach(function (s) { out.push('  ' + s + ': ' + (s === 'path' ? v[s] : val(v[s]))); });
        return;
      }
      out.push(k + ': ' + val(v));
    });
    out.push('---', '');
    return out.join('\n') + String(body || '').replace(/^\n+/, '').replace(/\s*$/, '') + '\n';
  }

  // --- 커밋 (여러 파일을 커밋 하나로) ---
  // files: [{ path, content, encoding: 'utf-8' | 'base64' }] 또는 [{ path, remove: true }]
  async function commit(repo, files, message) {
    var base = '/repos/' + OWNER + '/' + repo;
    var ref = await rest('GET', base + '/git/ref/heads/main');
    var head = ref.object.sha;
    var c = await rest('GET', base + '/git/commits/' + head);
    var tree = [];
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      if (f.remove) { tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null }); continue; }
      var blob = await rest('POST', base + '/git/blobs', { content: f.content, encoding: f.encoding || 'utf-8' });
      tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
    }
    var t = await rest('POST', base + '/git/trees', { base_tree: c.tree.sha, tree: tree });
    var nc = await rest('POST', base + '/git/commits', { message: message, tree: t.sha, parents: [head] });
    await rest('PATCH', base + '/git/refs/heads/main', { sha: nc.sha });
    return nc.sha;
  }

  // --- 카테고리 트리 (_config.yml 의 category_tree) ---
  function parseCategoryTree(yml) {
    var lines = String(yml || '').replace(/\r\n/g, '\n').split('\n');
    var i = lines.findIndex(function (l) { return /^category_tree:\s*$/.test(l); });
    var out = [];
    if (i < 0) return out;
    var cur = null;
    for (i = i + 1; i < lines.length; i++) {
      var l = lines[i];
      if (/^\S/.test(l)) break;
      var m = /^\s*-\s*name:\s*(.+?)\s*$/.exec(l);
      if (m) { cur = { name: unquote(m[1]), subs: [] }; out.push(cur); continue; }
      m = /^\s*subs:\s*\[(.*)\]\s*$/.exec(l);
      if (m && cur) cur.subs = m[1].split(',').map(function (s) { return unquote(s); }).filter(Boolean);
    }
    return out;
  }
  function categories(repo) {
    return getText(repo, '_config.yml').then(parseCategoryTree);
  }

  // --- 그 밖의 도움 함수 ---
  function pad(n) { return String(n).padStart(2, '0'); }
  function dateStr(d) {
    // 한국 시간 기준으로 적는다
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + ' +0900';
  }
  function parseDate(s) {
    var m = /(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(String(s || ''));
    if (!m) return new Date();
    return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  }
  function slugify(title) {
    var s = String(title || '').toLowerCase().trim()
      .replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    return s.slice(0, 60) || ('post-' + Date.now().toString(36));
  }
  function postUrl(blog, file) {
    var slug = String(file).replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.(md|markdown)$/, '');
    return BLOGS[blog].site + '/posts/' + encodeURIComponent(slug) + '/';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  window.LBAdmin = {
    OWNER: OWNER, SITE: SITE, BLOGS: BLOGS,
    token: token, setToken: setToken, gql: gql, rest: rest,
    getText: getText, listPosts: listPosts, parse: parse, serialize: serialize,
    commit: commit, categories: categories, dateStr: dateStr, parseDate: parseDate,
    slugify: slugify, postUrl: postUrl, esc: esc
  };
})();
