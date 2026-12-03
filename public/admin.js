const socket = io();
let allTokens = [];
let myDepartment = null;

async function init() {
  const res = await fetch('/api/me', { credentials: 'include' });
  const me = await res.json();

  if (!me) {
    window.location.href = '/login.html';
    return;
  }

  myDepartment = me.department;
  document.getElementById('whoAmI').innerText = `Logged in as ${me.username} (${me.department})`;

  loadQueue();
}

async function loadQueue() {
  const res = await fetch('/api/tokens');
  allTokens = await res.json();
  renderAdminQueue();
}

document.getElementById('callNextBtn').addEventListener('click', async function() {
  const res = await fetch('/api/call-next', {
    method: 'POST',
    credentials: 'include'
  });
  if (res.status === 401) { window.location.href = '/login.html'; return; }
  await res.json();
});

document.getElementById('noShowBtn').addEventListener('click', async function() {
  if (!confirm('Mark the current patient as a no-show and call the next one?')) return;

  const res = await fetch('/api/no-show', {
    method: 'POST',
    credentials: 'include'
  });
  if (res.status === 401) { window.location.href = '/login.html'; return; }
  await res.json();
});

document.getElementById('resetBtn').addEventListener('click', async function() {
  if (confirm('Reset the ENTIRE queue for ALL departments? This cannot be undone.')) {
    await fetch('/api/reset', { method: 'POST', credentials: 'include' });
  }
});

document.getElementById('logoutBtn').addEventListener('click', async function() {
  await fetch('/api/logout', { method: 'POST', credentials: 'include' });
  window.location.href = '/login.html';
});

function renderAdminQueue() {
  const deptTokens = allTokens.filter(t => t.department === myDepartment);

  const list = document.getElementById('adminQueueList');
  list.innerHTML = '';
  deptTokens.forEach(token => {
    const li = document.createElement('li');
    let text = `Token #${token.id} — ${token.name} — ${token.status}`;
    if (token.status === 'Waiting' && token.estimatedWaitMinutes) {
      text += ` — ~${token.estimatedWaitMinutes} min wait`;
    }
    li.innerText = text;

    let statusClass = 'done';
    if (token.status === 'Waiting') statusClass = 'waiting';
    else if (token.status === 'In Progress') statusClass = 'inprogress';
    else if (token.status === 'No Show') statusClass = 'noshow';
    li.classList.add(statusClass);

    list.appendChild(li);
  });

  const inProgress = deptTokens.find(t => t.status === 'In Progress');
  document.getElementById('nowServing').innerText = inProgress
    ? `Now Serving: Token #${inProgress.id} — ${inProgress.name}`
    : `Now Serving: None`;
}

socket.on('queueUpdate', function(tokens) {
  allTokens = tokens;
  renderAdminQueue();
});

init();