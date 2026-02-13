(function () {
  const API_BASE = 'http://localhost:3000';

  const messagesEl = document.getElementById('messages');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('question-input');
  const submitBtn = document.getElementById('submit-btn');
  const statusEl = document.getElementById('status');

  function setStatus(text, isError) {
    statusEl.textContent = text;
    statusEl.className = 'status' + (isError ? ' status--error' : ' status--ok');
  }

  function addMessage(role, content, loading) {
    const wrap = document.createElement('div');
    wrap.className = 'message message--' + role + (loading ? ' message--loading' : '');
    wrap.setAttribute('data-role', role);
    const avatar = document.createElement('div');
    avatar.className = 'message__avatar';
    avatar.textContent = role === 'user' ? 'You' : 'AI';
    const bubble = document.createElement('div');
    bubble.className = 'message__bubble';
    if (typeof content === 'string') {
      const p = document.createElement('p');
      p.textContent = content;
      bubble.appendChild(p);
    } else if (content) {
      bubble.appendChild(content);
    }
    wrap.appendChild(avatar);
    wrap.appendChild(bubble);
    messagesEl.appendChild(wrap);
    wrap.scrollIntoView({ behavior: 'smooth' });
    return wrap;
  }

  function setBubbleContent(messageEl, htmlOrText) {
    const bubble = messageEl.querySelector('.message__bubble');
    if (!bubble) return;
    messageEl.classList.remove('message--loading');
    bubble.innerHTML = '';
    if (typeof htmlOrText === 'string') {
      const p = document.createElement('p');
      p.textContent = htmlOrText;
      bubble.appendChild(p);
    } else {
      bubble.appendChild(htmlOrText);
    }
  }

  function nl2br(text) {
    const div = document.createElement('div');
    text.split('\n').forEach((line, i) => {
      if (i) div.appendChild(document.createElement('br'));
      div.appendChild(document.createTextNode(line));
    });
    return div;
  }

  async function checkHealth() {
    try {
      const r = await fetch(API_BASE + '/api/health');
      const data = await r.json();
      if (data.ok) {
        setStatus('Data loaded: ' + data.activityCount + ' activities, ' + data.uniqueLeads + ' unique leads.', false);
      } else {
        setStatus('Error: ' + (data.error || 'Unknown'), true);
      }
    } catch (e) {
      setStatus('Cannot reach server. Is it running on this port?', true);
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const question = (input.value || '').trim();
    if (!question) return;

    addMessage('user', question);
    input.value = '';
    submitBtn.disabled = true;

    const loadingRow = addMessage('bot', 'Thinking…', true);

    try {
      const r = await fetch(API_BASE + '/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      const data = await r.json();

      if (!r.ok) {
        setBubbleContent(loadingRow, 'Error: ' + (data.error || r.statusText));
        return;
      }
      setBubbleContent(loadingRow, nl2br(data.answer || 'No reply.'));
    } catch (err) {
      setBubbleContent(loadingRow, 'Request failed: ' + err.message);
    } finally {
      submitBtn.disabled = false;
    }
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  checkHealth();
})();
