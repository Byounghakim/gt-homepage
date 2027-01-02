/* integrations.js — 홈페이지 서버 연동 (2026-12-09 fos-정은)
   ①챗 위젯(우하단) → /chat/api/chat (qwen3:4b) ②문의 폼 → /fcs/api/v1/inquiry ③다운로드 → /dl/GT_v1.0.zip */
(function () {
  var BASE = (function(){var q=new URLSearchParams(location.search).get('api');if(q){try{localStorage.setItem('fos_api_base',q.replace(/\/$/,''));}catch(e){}return q.replace(/\/$/,'');}var s='';try{s=localStorage.getItem('fos_api_base')||'';}catch(e){}if(s)return s;var h=location.hostname||'';if(/tail1e8f41\.ts\.net$/.test(h)||h==='localhost'||/^(\d{1,3}\.){3}\d{1,3}$/.test(h))return location.origin;return 'https://gt.factory-os.co.uk';})();
  var DL = BASE + '/dl/GT_v1.0.zip';

  /* ── ③ 다운로드 버튼 자동 배선 — 2026-12-25: /dl 공개 전(게이트 404) → '준비중' 안내 ── */
  function dlSoonToast() {
    var m = document.getElementById('fos-dl-toast');
    if (!m) {
      m = document.createElement('div'); m.id = 'fos-dl-toast';
      m.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);max-width:calc(100vw - 32px);background:#2F5D50;color:#fff;padding:12px 18px;border-radius:10px;font-size:14px;line-height:1.5;z-index:10001;box-shadow:0 8px 24px rgba(0,0,0,.25);text-align:center';
      document.body.appendChild(m);
    }
    m.textContent = '설치 파일은 아직 준비 중입니다. 오픈 알림은 문의 페이지에서 신청해 주세요.';
    m.style.display = 'block';
    clearTimeout(dlSoonToast._t);
    dlSoonToast._t = setTimeout(function () { m.style.display = 'none'; }, 3500);
  }
  function wireDownload() {
    document.querySelectorAll('a,button').forEach(function (el) {
      var t = (el.textContent || '').trim();
      if (/다운로드|내려받기|설치 파일|Download/i.test(t)) {
        if (el.tagName === 'A') { el.removeAttribute('href'); el.removeAttribute('download'); }
        if (!el.hasAttribute('onclick')) el.addEventListener('click', function (ev) { ev.preventDefault(); dlSoonToast(); });
        el.setAttribute('data-dl', '1');
      }
    });
  }

  /* ── ② 문의 폼 → 실서버 저장 ─────────────────────────── */
  function wireInquiry() {
    var btn = Array.prototype.slice.call(document.querySelectorAll('button'))
      .find(function (b) { return /문의 보내기|보내기|문의하기/.test(b.textContent || ''); });
    if (!btn) return;
    var f = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; };
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      var email = f('f-email'), phone = f('f-phone'), msg = f('f-msg');
      if (!email || !msg) { alert('이메일과 문의 내용을 입력해 주세요.'); return; }
      var old = btn.textContent; btn.disabled = true; btn.textContent = '보내는 중…';
      fetch(BASE + '/fcs/api/v1/inquiry', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: '', contact: email + (phone ? ' / ' + phone : ''), message: msg, source: 'homepage' })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        var fp = document.getElementById('form-page'), sp = document.getElementById('success-page');
        if (fp && sp) { fp.classList.add('hidden'); sp.classList.remove('hidden'); window.scrollTo(0, 0); }
        else { btn.textContent = '접수되었습니다 ✓'; }
      }).catch(function (e) {
        btn.disabled = false; btn.textContent = old;
        alert('전송 실패: ' + e.message + ' — 잠시 후 다시 시도해 주세요.');
      });
    }, true); /* 캡처: 기존 submitForm()보다 먼저 */
  }

  /* ── ① 챗 위젯 ──────────────────────────────────────── */
  function chatWidget() {
    if (document.getElementById('fos-chat')) return;
    var css = document.createElement('style');
    css.textContent = [
      '#fos-chat{position:fixed;right:20px;bottom:20px;z-index:9999;font-family:Pretendard,system-ui,sans-serif}',
      '#fos-chat .fab{width:56px;height:56px;border-radius:50%;background:#2F5D50;color:#fff;border:0;font-size:24px;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.25)}',
      '#fos-chat .fab:focus-visible{outline:3px solid #cba258;outline-offset:2px}',
      '#fos-chat .panel{position:absolute;right:0;bottom:68px;width:340px;max-width:calc(100vw - 32px);height:440px;background:#fff;border:1px solid rgba(27,52,44,.15);border-radius:14px;box-shadow:0 12px 32px rgba(0,0,0,.22);display:none;flex-direction:column;overflow:hidden}',
      '#fos-chat.open .panel{display:flex}',
      '#fos-chat .hd{background:#2F5D50;color:#fff;padding:10px 14px;font-weight:700;font-size:14px;display:flex;align-items:center;gap:8px}',
      '#fos-chat .hd .x{margin-left:auto;background:transparent;border:0;color:#fff;font-size:18px;cursor:pointer;min-width:32px;min-height:32px}',
      '#fos-chat .log{flex:1;overflow:auto;padding:12px;background:#f7f6f2;font-size:13.5px;line-height:1.55}',
      '#fos-chat .m{margin:0 0 10px;display:flex}.fos-chat .m.u{justify-content:flex-end}',
      '#fos-chat .b{max-width:82%;padding:8px 11px;border-radius:12px;white-space:pre-wrap;word-break:break-word}',
      '#fos-chat .u .b{background:#2F5D50;color:#fff;border-bottom-right-radius:4px}',
      '#fos-chat .a .b{background:#fff;color:rgba(0,0,0,.85);border:1px solid rgba(27,52,44,.12);border-bottom-left-radius:4px}',
      '#fos-chat .ft{display:flex;border-top:1px solid rgba(27,52,44,.12);background:#fff}',
      '#fos-chat textarea{flex:1;border:0;resize:none;padding:10px 12px;font:inherit;font-size:13.5px;height:52px;outline:none}',
      '#fos-chat .send{background:#2F5D50;color:#fff;border:0;padding:0 16px;font-weight:700;cursor:pointer;min-width:56px}',
      '#fos-chat .send:disabled{opacity:.5;cursor:default}',
      '#fos-chat .sys{color:#8a6a1f;font-size:12px;margin:0 0 10px}'
    ].join('');
    document.head.appendChild(css);

    var root = document.createElement('div');
    root.id = 'fos-chat';
    root.innerHTML =
      '<button class="fab" aria-label="챗 상담 열기" title="챗 상담">💬</button>' +
      '<div class="panel" role="dialog" aria-label="챗 상담">' +
      '<div class="hd">게임치료사 GT 상담' +
      '<button class="x" aria-label="닫기">✕</button></div>' +
      '<div class="log" id="fos-chat-log"><div class="m a"><div class="b">안녕하세요! 게임치료사 GT 상담입니다. 궁금한 점을 남겨 주세요.</div></div></div>' +
      '<div class="ft"><textarea id="fos-chat-in" placeholder="궁금한 점을 입력하세요" aria-label="메시지"></textarea>' +
      '<button class="send" id="fos-chat-send">전송</button></div>' +
      '<div style="padding:8px 12px;font-size:11.5px;line-height:1.5;color:rgba(0,0,0,.55);background:#fff;border-top:1px solid rgba(27,52,44,.08)">' +
      '설치·요금·계약은 <a href="install.html" style="color:#2F5D50;font-weight:700">설치 가이드</a> · ' +
      '<a href="contact.html" style="color:#2F5D50;font-weight:700">문의</a>로 확인해 주세요.</div></div>';
    document.body.appendChild(root);

    var log = root.querySelector('#fos-chat-log'), inp = root.querySelector('#fos-chat-in'),
        send = root.querySelector('#fos-chat-send'), fab = root.querySelector('.fab');
    var history = [];
    function add(cls, text) {
      var d = document.createElement('div'); d.className = 'm ' + cls;
      var b = document.createElement('div'); b.className = 'b'; b.textContent = text;
      d.appendChild(b); log.appendChild(d); log.scrollTop = log.scrollHeight; return b;
    }
    fab.addEventListener('click', function () {
      var open = root.classList.toggle('open');
      fab.setAttribute('aria-label', open ? '챗 상담 닫기' : '챗 상담 열기');
      if (open) inp.focus();
    });
    root.querySelector('.x').addEventListener('click', function () { root.classList.remove('open'); });

    /* 검증되지 않은 연락처·링크는 표시하지 않는다 (환각 차단) */
    function cleanReply(t) {
      var out = t
        .replace(/\b0\d{1,2}[-)\s.]?\d{3,4}[-\s.]?\d{4}\b/g, '문의 페이지')
        .replace(/\b\d{2,3}-\d{3,4}-\d{4}\b/g, '문의 페이지')
        .replace(/[\w.+-]+@[\w-]+\.[\w.]{2,}/g, '문의 페이지');
      return out.trim();
    }

    /* 서버 꺼짐/점검 시 자동 안내 — 시간대 무관 단일 문구 (박사님 확정 2027-01-02) */
    function offlineNotice() {
      return '지금은 상담시간이 아닙니다. 상담시간(평일 09~18시)에 답변 드리겠습니다.';
    }

    /* CHAT_GUARD [2026-12-10 fos-정은] upstream 오류 문구를 사용자에게 노출하지 않는다 */
    var DEGRADED = false;
    function looksError(t) {
      return /\[\s*에러|HTTP Error|Traceback|upstream|ECONN|connection refused|502 Bad|503 Service|504 Gateway/i.test(String(t || ''));
    }
    function degrade(msg) {
      if (DEGRADED) return;
      DEGRADED = true;
      try {
        send.disabled = true; inp.disabled = true;
        inp.placeholder = '지금은 AI 상담을 사용할 수 없습니다';
        var sub = root.querySelector('.sub, .hint');
        if (sub) sub.textContent = 'AI 상담 준비 중 · 문의 폼 이용';
        var st = root.querySelector('.st, .status');
        if (st) st.textContent = '준비중';
      } catch (e) {}
    }

    /* [2027-01-02 박사님] 서버 꺼짐 시 오프라인 접수함(CF Worker)으로 연락처+문의 남기기 */
    var INBOX = 'https://factory-os.co.uk/_inbox/inquiry';
    function offerInbox(bubble, text) {
      bubble.textContent = offlineNotice();
      var f = document.createElement('div');
      f.style.cssText = 'margin-top:8px;display:flex;gap:6px;flex-wrap:wrap';
      var ci = document.createElement('input');
      ci.type = 'text';
      ci.placeholder = '연락처(전화 또는 이메일)';
      ci.setAttribute('aria-label', '연락처');
      ci.style.cssText = 'flex:1;min-width:150px;padding:6px 8px;border:1px solid rgba(27,52,44,.2);border-radius:8px;font:inherit;font-size:13px';
      var sb = document.createElement('button');
      sb.type = 'button'; sb.textContent = '접수';
      sb.style.cssText = 'padding:6px 12px;border:0;border-radius:8px;background:#2F5D50;color:#fff;font-weight:700;cursor:pointer';
      f.appendChild(ci); f.appendChild(sb); bubble.appendChild(f);
      sb.addEventListener('click', function () {
        var c = (ci.value || '').trim();
        if (!c) { ci.focus(); return; }
        sb.disabled = true; sb.textContent = '보내는 중…';
        fetch(INBOX, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contact: c, message: text, page: location.pathname, ts: new Date().toISOString() })
        }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); })
          .then(function () { bubble.textContent = '접수되었습니다. 상담시간에 답변드리겠습니다.'; })
          .catch(function () { sb.disabled = false; sb.textContent = '다시 시도'; showTip(bubble, '접수 실패 — 잠시 후 다시 시도해 주세요.'); });
      });
    }
    function showTip(bubble, msg) {
      var d = document.createElement('div');
      d.style.cssText = 'margin-top:6px;font-size:12px;color:#8a6a1f';
      d.textContent = msg; bubble.appendChild(d);
    }

    function ask(text) {
      if (!text.trim()) return;
      add('u', text); history.push({ role: 'user', content: text });
      inp.value = ''; send.disabled = true;
      var wait = add('a', 'AI 답변 준비 중… (최대 1분 소요)');
      var ctl = new AbortController();
      var to = setTimeout(function(){ try{ctl.abort();}catch(e){} }, 90000);
      /* [2026-12-12 fos-소프트 · 상규] 홈페이지 챗봇 → /fcs 프록시 → 대왕서버 /api/v1/inquiry (SLM 즉답)
         · 파일 분리 유지(리버스프록시) · 응답 {reply} 말풍선 표시 */
      fetch(BASE + '/fcs/api/v1/inquiry', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
        body: JSON.stringify({ message: text, reply: true, source: 'homepage-chat' })
      }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { clearTimeout(to); return t; })
        .then(function (t) {
          var reply = t, rsrc = '';
          try {
            var j = JSON.parse(t);
            reply = (j.message && (j.message.content || j.message)) || j.content || j.response || j.reply || t;
            if (typeof reply === 'object') reply = reply.content || JSON.stringify(reply);
            rsrc = String(j.reply_source || '');
          } catch (e) {}
          var safe = cleanReply(String(reply));
          if (!safe || looksError(safe)) {
            degrade();
            offerInbox(wait, text);
            return;
          }
          wait.textContent = safe + (rsrc === 'slm' ? '\n\n· AI 답변' : '');
          if (rsrc === 'handoff') {
            var cta = document.createElement('a');
            cta.href = 'contact.html';
            cta.textContent = '연락처 남기기 →';
            cta.style.cssText = 'display:inline-block;margin-top:6px;color:#2F5D50;font-weight:700';
            wait.appendChild(document.createElement('br'));
            wait.appendChild(cta);
          }
          history.push({ role: 'assistant', content: safe });
        })
        .catch(function (e) {
          clearTimeout(to);
          degrade();
          offerInbox(wait, text);
        })
        .then(function () { send.disabled = false; inp.focus(); });
    }
    send.addEventListener('click', function () { ask(inp.value); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(inp.value); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') root.classList.remove('open'); });
  }

  /* 로그인/회원가입 내비 버튼 → signup.html (문구만 있는 버튼 대응) */
  function wireAuthNav() {
    document.querySelectorAll('button,a').forEach(function (el) {
      var t = (el.textContent || '').trim();
      if (t === '로그인' && !el.getAttribute('href')) el.addEventListener('click', function () { location.href = 'signup.html'; });
      if (t === '회원가입' && el.tagName === 'A' && !el.getAttribute('href')) el.href = 'signup.html';
    });
  }
  function init() { wireDownload(); wireInquiry(); chatWidget(); wireAuthNav(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
