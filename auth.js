/* auth.js — 홈페이지 가입·로그인·마이페이지 공용 (2026-12-09 fos-정은)
   API: POST /api/v1/auth/signup · POST /api/v1/auth/login
        GET  /api/v1/auth/me (Bearer) · GET /api/v1/auth/install?install_id= */
(function () {
  var BASE = (function () {
    var q = new URLSearchParams(location.search).get('api');
    if (q) { try { localStorage.setItem('fos_api_base', q.replace(/\/$/, '')); } catch (e) {} return q.replace(/\/$/, ''); }
    var s = '';
    try { s = localStorage.getItem('fos_api_base') || ''; } catch (e) {}
    if (s) return s;
    if (/\.github\.io$/i.test(location.hostname || '')) return 'https://desktop-3p1n9er.tail1e8f41.ts.net';
    if (location.protocol === 'http:' || location.protocol === 'https:') return location.origin;
    return 'https://desktop-3p1n9er.tail1e8f41.ts.net';
  })();
  var K = { tok: 'fos_token', email: 'fos_email', iid: 'fos_install', exp: 'fos_exp' };

  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }

  function req(path, opt) {
    opt = opt || {};
    var h = { 'Content-Type': 'application/json' };
    var t = get(K.tok);
    if (t && opt.auth) h['Authorization'] = 'Bearer ' + t;
    return fetch(BASE + path, {
      method: opt.method || 'GET',
      headers: h,
      body: opt.body ? JSON.stringify(opt.body) : undefined
    }).then(function (r) {
      return r.text().then(function (txt) {
        var d = {};
        try { d = JSON.parse(txt); } catch (e) {}
        if (!r.ok) {
          var err = new Error(d.detail ? String(d.detail) : ('HTTP ' + r.status));
          err.status = r.status; err.data = d;
          throw err;
        }
        return d;
      });
    });
  }

  function save(d) {
    if (d.token) set(K.tok, d.token);
    if (d.email) set(K.email, d.email);
    if (d.install_id) set(K.iid, d.install_id);
    if (d.expires_in) set(K.exp, String(Date.now() + d.expires_in * 1000));
  }

  var API = {
    BASE: BASE,
    token: function () { return get(K.tok); },
    email: function () { return get(K.email); },
    installId: function () { return get(K.iid); },
    expiresAt: function () { return Number(get(K.exp) || 0); },
    isLoggedIn: function () { var e = Number(get(K.exp) || 0); return !!get(K.tok) && (!e || e > Date.now()); },
    signup: function (email, password) {
      return req('/api/v1/auth/signup', {
        method: 'POST',
        body: { email: email, password: password, consent: { terms: true, privacy: true, guardian: true } }
      }).then(function (d) { save(d); return d; });
    },
    login: function (email, password) {
      return req('/api/v1/auth/login', {
        method: 'POST', body: { email: email, password: password }
      }).then(function (d) { save(d); return d; });
    },
    me: function () { return req('/api/v1/auth/me', { auth: true }).then(function (d) { save(d); return d; }); },
    install: function (id) { return req('/api/v1/auth/install?install_id=' + encodeURIComponent(id || get(K.iid))); },
    /* 기기 상태(온라인·이벤트) — 서버 엔드포인트 준비되면 DEVICE_API=true 로 1줄 전환 */
    DEVICE_API: true,
    device: function () {
      if (!API.DEVICE_API) return Promise.resolve(null);
      return req('/api/v1/auth/device', { auth: true }).catch(function () { return null; });
    },
    logout: function () { [K.tok, K.email, K.iid, K.exp].forEach(del); }
  };

  /* ── 내비 우측 로그인/마이페이지 자동 전환 ───────────── */
  function updateNav() {
    var links = document.querySelectorAll('[data-fos-auth]');
    var on = API.isLoggedIn();
    Array.prototype.forEach.call(links, function (el) {
      if (on) {
        el.textContent = '마이페이지';
        el.setAttribute('href', 'mypage.html');
        el.setAttribute('title', API.email() || '마이페이지');
      } else {
        el.textContent = '로그인';
        el.setAttribute('href', 'login.html');
        el.removeAttribute('title');
      }
    });
  }

  window.FOSAuth = API;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', updateNav);
  else updateNav();
})();
