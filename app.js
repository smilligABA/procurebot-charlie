(function () {
  'use strict';

  const SESSION_MS = 20 * 60 * 1000;
  const WARN_YELLOW_MS = 15 * 60 * 1000;
  const WARN_ORANGE_MS = 18 * 60 * 1000;

  const params = new URLSearchParams(window.location.search);
  let mode = params.get('mode');
  if (mode !== 'collab' && mode !== 'comp') {
    console.warn('Mode missing or invalid; defaulting to collab.');
    mode = 'collab';
  }

  if (window.matchMedia('(max-width: 760px)').matches) {
    const briefing = document.querySelector('.briefing-accordion');
    if (briefing) briefing.removeAttribute('open');
  }

  const messagesEl = document.getElementById('messages');
  const inputEl = document.getElementById('input');
  const sendBtn = document.getElementById('sendBtn');
  const formEl = document.getElementById('composer');
  const bannerEl = document.getElementById('banner');
  const timerEl = document.getElementById('timer');
  const resetLink = document.getElementById('resetLink');

  let messages = [];
  let startTime = null;
  let timerInterval = null;
  let sessionEnded = false;

  function formatTime(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function elapsedMinutes() {
    if (!startTime) return 0;
    return Math.floor((Date.now() - startTime) / 60000);
  }

  function setBanner(text, cls) {
    if (!text) {
      bannerEl.hidden = true;
      bannerEl.textContent = '';
      bannerEl.className = 'banner';
      return;
    }
    bannerEl.hidden = false;
    bannerEl.textContent = text;
    bannerEl.className = 'banner ' + cls;
  }

  function updateTimer() {
    if (!startTime) {
      timerEl.textContent = '20:00';
      return;
    }
    const elapsed = Date.now() - startTime;
    const remaining = SESSION_MS - elapsed;
    timerEl.textContent = formatTime(remaining);
    timerEl.className = 'timer';

    if (elapsed >= SESSION_MS) {
      endSession();
      return;
    }

    if (elapsed >= WARN_ORANGE_MS) {
      timerEl.classList.add('warn-orange');
      setBanner('Two minutes remaining. Final positions only.', 'warn-orange');
    } else if (elapsed >= WARN_YELLOW_MS) {
      timerEl.classList.add('warn-yellow');
      setBanner('Five minutes remaining. Move toward closure.', 'warn-yellow');
    }
  }

  function startTimer() {
    if (startTime) return;
    startTime = Date.now();
    timerInterval = setInterval(updateTimer, 1000);
    updateTimer();
  }

  function endSession() {
    if (sessionEnded) return;
    sessionEnded = true;
    clearInterval(timerInterval);
    timerEl.textContent = '00:00';
    timerEl.className = 'timer warn-red';
    setBanner('Time is up. Negotiation closed. Please return to the workshop survey.', 'warn-red');
    inputEl.disabled = true;
    sendBtn.disabled = true;
  }

  function appendBubble(role, text) {
    const div = document.createElement('div');
    div.className = 'bubble ' + (role === 'assistant' ? 'bot' : 'user');
    div.textContent = text;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function showTyping() {
    const wrap = document.createElement('div');
    wrap.className = 'typing';
    wrap.id = 'typingIndicator';
    wrap.innerHTML = '<span></span><span></span><span></span>';
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function hideTyping() {
    const t = document.getElementById('typingIndicator');
    if (t) t.remove();
  }

  async function callBackend() {
    const res = await fetch('/api/negotiate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: mode, messages: messages }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(err.error || ('HTTP ' + res.status));
    }
    return res.json();
  }

  async function sendUserMessage(rawText) {
    if (sessionEnded) return;
    const trimmed = rawText.trim();
    if (!trimmed) return;

    if (!startTime) startTimer();

    const tagged = '[TIME ELAPSED: ' + elapsedMinutes() + ' minutes]\n' + trimmed;
    messages.push({ role: 'user', content: tagged });
    appendBubble('user', trimmed);

    inputEl.value = '';
    inputEl.disabled = true;
    sendBtn.disabled = true;
    showTyping();

    try {
      const data = await callBackend();
      hideTyping();
      const reply = data.reply || '(no reply)';
      messages.push({ role: 'assistant', content: reply });
      appendBubble('assistant', reply);
    } catch (e) {
      hideTyping();
      appendBubble('assistant', '[Error contacting the bot: ' + e.message + ']');
    } finally {
      if (!sessionEnded) {
        inputEl.disabled = false;
        sendBtn.disabled = false;
        inputEl.focus();
      }
    }
  }

  async function fetchOpening() {
    showTyping();
    inputEl.disabled = true;
    sendBtn.disabled = true;
    try {
      const data = await callBackend();
      hideTyping();
      const reply = data.reply || '(no reply)';
      messages.push({ role: 'assistant', content: reply });
      appendBubble('assistant', reply);
    } catch (e) {
      hideTyping();
      appendBubble('assistant', '[Error contacting the bot: ' + e.message + ']');
    } finally {
      inputEl.disabled = false;
      sendBtn.disabled = false;
      inputEl.focus();
    }
  }

  function reset() {
    messages = [];
    messagesEl.innerHTML = '';
    clearInterval(timerInterval);
    startTime = null;
    sessionEnded = false;
    inputEl.disabled = false;
    sendBtn.disabled = false;
    inputEl.value = '';
    setBanner('', '');
    timerEl.textContent = '20:00';
    timerEl.className = 'timer';
    fetchOpening();
  }

  formEl.addEventListener('submit', function (e) {
    e.preventDefault();
    sendUserMessage(inputEl.value);
  });

  inputEl.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendUserMessage(inputEl.value);
    }
  });

  resetLink.addEventListener('click', function (e) {
    e.preventDefault();
    reset();
  });

  fetchOpening();
})();
