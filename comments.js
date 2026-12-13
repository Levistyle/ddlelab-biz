/* =========================================================
   뜰랩 비즈 — 콘텐츠 댓글 위젯 (로그인 없이 닉네임 + 내용)
   서버: Cloudflare Worker (worker/comments-worker.js)
   · 받는 값: 닉네임(최대 20자), 내용(최대 500자). 이메일·전화번호 등 개인정보는 받지 않는다.
   · 화면 출력은 모두 textContent로만 한다(HTML 해석 없음).
   ========================================================= */
(function () {
  var API = 'https://ddlelab-comments.pokoh.workers.dev';
  var NICK_KEY = 'ddlelab.nickname';
  var MAX_CONTENT = 500;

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

  try {
    var savedNick = window.localStorage.getItem(NICK_KEY);
    if (savedNick && !nickEl.value) nickEl.value = savedNick;
  } catch (e) {}

  function setStatus(message, kind) {
    if (!statusEl) return;
    statusEl.textContent = message || '';
    statusEl.className = 'comments-status' + (kind ? ' is-' + kind : '');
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
        renderList(result.data.comments || []);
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
    if ([].concat(Array.from(nickname)).length > 20) {
      setStatus('닉네임은 20자까지 가능합니다.', 'error');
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

    submitEl.disabled = true;
    setStatus('등록 중입니다…', 'busy');

    fetch(API + '/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        page: page,
        nickname: nickname,
        content: content,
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
          try {
            window.localStorage.setItem(NICK_KEY, nickname);
          } catch (e) {}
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
  nickEl.addEventListener('input', function () {
    if (statusEl && statusEl.classList.contains('is-error')) setStatus('');
  });
  updateCounter();
  load();
})();
