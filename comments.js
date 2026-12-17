/* =========================================================
   뜰랩 비즈 — 콘텐츠 댓글 위젯 (로그인 없이 닉네임 + 내용)
   서버: Cloudflare Worker (worker/comments-worker.js)
   · 받는 값: 닉네임(최대 20자), 내용(최대 500자). 이메일·전화번호 등 개인정보는 받지 않는다.
   · 화면 출력은 모두 textContent로만 한다(HTML 해석 없음).
   · 닉네임은 글마다 하나 — 이미 쓰인 닉네임이면 등록 전에 안내하고 막는다.
     (내가 앞서 쓴 닉네임은 그대로 쓸 수 있다. 브라우저에 저장된 내 닉네임과 서버의 client 값으로 판단)
   ========================================================= */
(function () {
  var API = 'https://ddlelab-comments.pokoh.workers.dev';
  var NICK_KEY = 'ddlelab.nickname';
  var CLIENT_KEY = 'ddlelab.client';
  var MAX_CONTENT = 500;
  var MAX_NICKNAME = 20;
  var DUPLICATE_MESSAGE = '이미 사용 중인 닉네임입니다. 다른 닉네임을 입력해 주세요.';

  var root = document.querySelector('[data-comments]');
  if (!root) return;
  var page = (root.getAttribute('data-page') || '').trim();
  if (!page) return;

  var form = root.querySelector('[data-comments-form]');
  var listEl = root.querySelector('[data-comments-list]');
  var statusEl = root.querySelector('[data-comments-status]');
  var countEl = root.querySelector('[data-comments-count]');
  var nickEl = root.querySelector('input[name="nickname"]');
  var contentEl = root.querySelector('textarea[name="content"]');
  var honeyEl = root.querySelector('input[name="website"]');
  var submitEl = root.querySelector('button[type="submit"]');
  var counterEl = root.querySelector('[data-comments-remaining]');
  if (!form || !listEl || !contentEl || !nickEl || !submitEl) return;

  // 이미 쓰인 닉네임(정규화 키)과 내가 쓰던 닉네임·브라우저 식별자
  var takenNicks = Object.create(null);
  var ownNick = '';
  var clientId = '';

  function readStore(key) {
    try {
      return window.localStorage.getItem(key) || '';
    } catch (e) {
      return '';
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {}
  }

  function makeClientId() {
    var bytes = new Uint8Array(16);
    if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    var out = '';
    for (var j = 0; j < bytes.length; j++) out += (bytes[j] + 0x100).toString(16).slice(1);
    return out;
  }

  /** 대소문자·앞뒤 공백·중복 공백을 무시하고 비교하기 위한 정규화 값 */
  function normalizeNick(value) {
    var text = String(value == null ? '' : value);
    if (typeof text.normalize === 'function') text = text.normalize('NFC');
    return text.replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function nickIsTaken(nickname) {
    var key = normalizeNick(nickname);
    if (!key) return false;
    if (key === normalizeNick(ownNick)) return false;
    return takenNicks[key] === true;
  }

  function rememberNicknames(comments) {
    takenNicks = Object.create(null);
    (comments || []).forEach(function (comment) {
      var key = normalizeNick(comment && comment.nickname);
      if (key) takenNicks[key] = true;
    });
  }

  clientId = readStore(CLIENT_KEY);
  if (!clientId) {
    clientId = makeClientId();
    writeStore(CLIENT_KEY, clientId);
  }
  ownNick = readStore(NICK_KEY);
  var savedNick = ownNick;
  if (savedNick && !nickEl.value) nickEl.value = savedNick;

  function setStatus(message, kind) {
    if (!statusEl) return;
    statusEl.textContent = message || '';
    statusEl.className = 'comments-status' + (kind ? ' is-' + kind : '');
  }

  function markDuplicate(on) {
    if (on) {
      nickEl.setAttribute('aria-invalid', 'true');
    } else if (nickEl.getAttribute('aria-invalid') === 'true') {
      nickEl.removeAttribute('aria-invalid');
    }
  }

  /** 입력 중 실시간 중복 안내: 겹치면 안내하고, 풀리면 안내를 지운다 */
  function refreshNickFeedback() {
    if (nickIsTaken(nickEl.value)) {
      markDuplicate(true);
      setStatus(DUPLICATE_MESSAGE, 'error');
      return;
    }
    markDuplicate(false);
    if (statusEl && statusEl.classList.contains('is-error')) setStatus('');
  }

  function updateCounter() {
    if (!counterEl) return;
    var len = (contentEl.value || '').length;
    counterEl.textContent = len + ' / ' + MAX_CONTENT;
    counterEl.classList.toggle('is-near', len >= MAX_CONTENT - 30);
  }

  function formatTime(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return '';
    var diff = Date.now() - date.getTime();
    if (diff < 0) diff = 0;
    var minute = 60000;
    var hour = 60 * minute;
    if (diff < minute) return '방금 전';
    if (diff < hour) return Math.floor(diff / minute) + '분 전';
    if (diff < 24 * hour) return Math.floor(diff / hour) + '시간 전';
    var y = date.getFullYear();
    var m = String(date.getMonth() + 1).padStart(2, '0');
    var d = String(date.getDate()).padStart(2, '0');
    return y + '.' + m + '.' + d;
  }

  function commentNode(comment, isNew) {
    var li = document.createElement('li');
    li.className = 'comment' + (isNew ? ' is-new' : '');

    var head = document.createElement('div');
    head.className = 'comment-head';

    var nick = document.createElement('b');
    nick.className = 'comment-nick';
    nick.textContent = comment.nickname;

    var time = document.createElement('time');
    time.className = 'comment-time';
    time.dateTime = comment.createdAt || '';
    time.textContent = formatTime(comment.createdAt);

    head.appendChild(nick);
    head.appendChild(time);

    var body = document.createElement('p');
    body.className = 'comment-text';
    body.textContent = comment.content;

    li.appendChild(head);
    li.appendChild(body);
    return li;
  }

  function renderEmpty(message) {
    listEl.textContent = '';
    var li = document.createElement('li');
    li.className = 'comments-empty';
    li.textContent = message;
    listEl.appendChild(li);
    if (countEl) countEl.textContent = '';
  }

  function renderList(comments, newId) {
    listEl.textContent = '';
    if (!comments.length) {
      renderEmpty('아직 댓글이 없습니다. 이 글에 대한 첫 번째 생각을 남겨 보세요.');
      return;
    }
    comments.forEach(function (comment) {
      listEl.appendChild(commentNode(comment, newId && comment.id === newId));
    });
    if (countEl) countEl.textContent = String(comments.length);
  }

  function load() {
    renderEmpty('댓글을 불러오는 중입니다…');
    fetch(API + '/comments?page=' + encodeURIComponent(page) + '&limit=50', {
      headers: { Accept: 'application/json' },
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok || !result.data || !result.data.ok) throw new Error('load');
        var comments = result.data.comments || [];
        rememberNicknames(comments);
        renderList(comments);
        refreshNickFeedback();
      })
      .catch(function () {
        renderEmpty('댓글을 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.');
      });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var nickname = (nickEl.value || '').replace(/\s+/g, ' ').trim();
    var content = (contentEl.value || '').replace(/\r\n?/g, '\n').trim();

    if (!nickname) {
      setStatus('닉네임을 입력해 주세요.', 'error');
      nickEl.focus();
      return;
    }
    if (Array.from(nickname).length > MAX_NICKNAME) {
      setStatus('닉네임은 ' + MAX_NICKNAME + '자까지 가능합니다.', 'error');
      nickEl.focus();
      return;
    }
    if (nickIsTaken(nickname)) {
      markDuplicate(true);
      setStatus(DUPLICATE_MESSAGE, 'error');
      nickEl.focus();
      return;
    }
    if (!content) {
      setStatus('댓글 내용을 입력해 주세요.', 'error');
      contentEl.focus();
      return;
    }
    if (Array.from(content).length > MAX_CONTENT) {
      setStatus('댓글은 ' + MAX_CONTENT + '자까지 가능합니다.', 'error');
      contentEl.focus();
      return;
    }

    markDuplicate(false);
    submitEl.disabled = true;
    setStatus('등록 중입니다…', 'busy');

    fetch(API + '/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        page: page,
        nickname: nickname,
        content: content,
        client: clientId,
        website: honeyEl ? honeyEl.value : '',
      }),
    })
      .then(function (res) {
        return res.json().then(function (data) {
          return { status: res.status, data: data };
        });
      })
      .then(function (result) {
        var data = result.data || {};
        if (result.status === 201 && data.ok) {
          ownNick = nickname;
          takenNicks[normalizeNick(nickname)] = true;
          writeStore(NICK_KEY, nickname);
          contentEl.value = '';
          updateCounter();
          setStatus('댓글이 등록되었습니다.', 'ok');
          if (data.comment) {
            var empty = listEl.querySelector('.comments-empty');
            if (empty) listEl.textContent = '';
            listEl.insertBefore(commentNode(data.comment, true), listEl.firstChild);
            if (countEl) countEl.textContent = String(listEl.querySelectorAll('.comment').length);
          } else {
            load();
          }
          return;
        }
        if (data.error === 'nickname_taken') {
          markDuplicate(true);
          setStatus(DUPLICATE_MESSAGE, 'error');
          nickEl.focus();
          load();
          return;
        }
        if (result.status === 429) {
          setStatus(data.message || '잠시 뒤에 다시 등록해 주세요.', 'error');
          return;
        }
        setStatus(data.message || '댓글을 등록하지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 'error');
      })
      .catch(function () {
        setStatus('네트워크 오류로 등록하지 못했습니다. 잠시 뒤 다시 시도해 주세요.', 'error');
      })
      .then(function () {
        submitEl.disabled = false;
      });
  });

  contentEl.addEventListener('input', function () {
    updateCounter();
    if (statusEl && statusEl.classList.contains('is-error')) setStatus('');
  });
  nickEl.addEventListener('input', refreshNickFeedback);
  updateCounter();
  load();
})();
