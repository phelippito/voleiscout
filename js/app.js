// =============================================
// VoleiScout - app.js
// =============================================

const App = (() => {

    // ---- STATE ----
    let state = {
      user: null,
      teams: [],
      matches: [],
      currentMatch: null,
    };
  
    // Simulated users (trial)
    const USERS = [
      { email: 'admin@voleiscout.com', password: '1234', name: 'Administrador', plan: 'trial' },
    ];
  
    // ---- INIT ----
    function init() {
      loadFromStorage();
      const saved = localStorage.getItem('vs_user');
      if (saved) {
        state.user = JSON.parse(saved);
        showScreen('screen-dashboard');
        renderDashboard();
      } else {
        showScreen('screen-login');
      }
    }
  
    // ---- STORAGE ----
    function loadFromStorage() {
      const t = localStorage.getItem('vs_teams');
      const m = localStorage.getItem('vs_matches');
      if (t) state.teams = JSON.parse(t);
      if (m) state.matches = JSON.parse(m);
    }
  
    function saveTeams() { localStorage.setItem('vs_teams', JSON.stringify(state.teams)); }
    function saveMatches() { localStorage.setItem('vs_matches', JSON.stringify(state.matches)); }
  
    // ---- AUTH ----
    function login() {
      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;
      const err = document.getElementById('login-error');
      const user = USERS.find(u => u.email === email && u.password === password);
      if (user) {
        state.user = user;
        localStorage.setItem('vs_user', JSON.stringify(user));
        err.classList.add('hidden');
        showScreen('screen-dashboard');
        renderDashboard();
      } else {
        err.textContent = 'Email ou senha incorretos.';
        err.classList.remove('hidden');
      }
    }
  
    function logout() {
      localStorage.removeItem('vs_user');
      state.user = null;
      showScreen('screen-login');
    }
  
    // ---- SCREENS ----
    function showScreen(id) {
      document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
      const el = document.getElementById(id);
      if (el) el.classList.add('active');
      if (id === 'screen-teams') renderTeams();
      if (id === 'screen-match-setup') renderMatchSetup();
      if (id === 'screen-dashboard') renderDashboard();
    }
  
    // ---- DASHBOARD ----
    function renderDashboard() {
      if (state.user) {
        document.getElementById('dash-user-name').textContent = state.user.name;
      }
      document.getElementById('dash-teams-count').textContent = state.teams.length + ' cadastrado(s)';
      const list = document.getElementById('dash-matches-list');
      if (state.matches.length === 0) {
        list.innerHTML = '<div class="empty-state">Nenhuma partida registrada ainda</div>';
      } else {
        list.innerHTML = state.matches.slice(-5).reverse().map(m => `
          <div class="dash-card" style="margin-bottom:8px;">
            <div class="dash-card-icon">🏐</div>
            <div class="dash-card-info">
              <div class="dash-card-title">${m.homeTeam} × ${m.awayTeam}</div>
              <div class="dash-card-sub">${m.date} · Set ${m.sets.length}</div>
            </div>
          </div>
        `).join('');
      }
    }
  
    // ---- TEAMS ----
    function renderTeams() {
      const list = document.getElementById('teams-list');
      if (state.teams.length === 0) {
        list.innerHTML = '<div class="empty-state">Nenhum time cadastrado.<br>Toque em + para adicionar.</div>';
        return;
      }
      list.innerHTML = state.teams.map((t, i) => `
        <div class="team-card" style="margin-bottom:8px;">
          <div class="team-card-icon">🏐</div>
          <div class="team-card-info">
            <div class="team-card-name">${t.name}</div>
            <div class="team-card-sub">${t.players.length} jogadores</div>
          </div>
          <button class="team-card-del" onclick="App.deleteTeam(${i})">🗑</button>
        </div>
      `).join('');
    }
  
    function showAddTeam() {
      document.getElementById('team-name-input').value = '';
      document.getElementById('team-players-input').value = '';
      openModal('modal-add-team');
    }
  
    function saveTeam() {
      const name = document.getElementById('team-name-input').value.trim();
      const raw = document.getElementById('team-players-input').value.trim();
      if (!name) { showToast('Informe o nome do time', 'error'); return; }
      if (!raw) { showToast('Adicione pelo menos um jogador', 'error'); return; }
      const players = raw.split('\n').map(line => {
        const parts = line.split('|').map(s => s.trim());
        return { number: parts[0] || '?', name: parts[1] || 'Jogador', role: parts[2] || 'Atleta' };
      }).filter(p => p.name);
      state.teams.push({ name, players });
      saveTeams();
      closeModal('modal-add-team');
      renderTeams();
      showToast('Time salvo com sucesso!', 'success');
    }
  
    function deleteTeam(i) {
      if (confirm('Excluir este time?')) {
        state.teams.splice(i, 1);
        saveTeams();
        renderTeams();
      }
    }
  
    // ---- MATCH SETUP ----
    function renderMatchSetup() {
      const homeSelect = document.getElementById('setup-home-team');
      homeSelect.innerHTML = '<option value="">Selecione...</option>' +
        state.teams.map((t, i) => `<option value="${i}">${t.name}</option>`).join('');
      homeSelect.onchange = () => renderLineupSelector(parseInt(homeSelect.value));
      document.getElementById('lineup-selector').innerHTML = '';
      document.getElementById('bench-selector').innerHTML = '';
    }
  
    function renderLineupSelector(teamIdx) {
      if (isNaN(teamIdx) || teamIdx < 0) return;
      const team = state.teams[teamIdx];
      const lineupDiv = document.getElementById('lineup-selector');
      const benchDiv = document.getElementById('bench-selector');
      lineupDiv.innerHTML = [1,2,3,4,5,6].map(pos => `
        <div class="lineup-pos-row">
          <div class="lineup-pos-num">${pos}</div>
          <select id="lineup-pos-${pos}">
            <option value="">Posição ${pos}...</option>
            ${team.players.map((p, i) => `<option value="${i}">#${p.number} ${p.name} — ${p.role}</option>`).join('')}
          </select>
        </div>
      `).join('');
      benchDiv.innerHTML = team.players.map((p, i) => `
        <div class="bench-check-row">
          <input type="checkbox" id="bench-${i}" value="${i}" />
          <label class="bench-check-label" for="bench-${i}">#${p.number} ${p.name} — ${p.role}</label>
        </div>
      `).join('');
    }
  
    function startMatch() {
      const homeIdx = parseInt(document.getElementById('setup-home-team').value);
      const awayName = document.getElementById('setup-away-team').value.trim();
      if (isNaN(homeIdx) || homeIdx < 0) { showToast('Selecione o time da casa', 'error'); return; }
      if (!awayName) { showToast('Informe o nome do adversário', 'error'); return; }
      const team = state.teams[homeIdx];
      const lineup = [];
      for (let pos = 1; pos <= 6; pos++) {
        const val = document.getElementById(`lineup-pos-${pos}`)?.value;
        if (val === '' || val === undefined) { showToast(`Selecione o jogador da posição ${pos}`, 'error'); return; }
        lineup.push({ ...team.players[parseInt(val)], pos });
      }
      const benchChecked = Array.from(document.querySelectorAll('#bench-selector input:checked'))
        .map(cb => ({ ...team.players[parseInt(cb.value)] }));
      const match = {
        id: Date.now(),
        homeTeam: team.name,
        awayTeam: awayName,
        date: new Date().toLocaleDateString('pt-BR'),
        mode: document.getElementById('setup-mode').value,
        lineup,
        bench: benchChecked,
        sets: [{ homeScore: 0, awayScore: 0 }],
        currentSet: 0,
        homeSetsWon: 0,
        awaySetsWon: 0,
        subsCount: 0,
        timeoutsCount: 0,
        actions: [],
      };
      state.currentMatch = match;
      showScreen('screen-scout');
      renderScout();
    }
  
    // ---- SCOUT ----
    let selectedPlayer = null;
    let selectedAction = null;
  
    function renderScout() {
      const m = state.currentMatch;
      document.getElementById('scout-home-label').textContent = m.homeTeam.toUpperCase();
      document.getElementById('scout-away-label').textContent = m.awayTeam.toUpperCase();
      document.getElementById('scout-court-team-label').textContent = m.homeTeam.toUpperCase();
      document.getElementById('score-home-label-ctrl').textContent = m.homeTeam;
      document.getElementById('score-away-label-ctrl').textContent = m.awayTeam;
      selectedPlayer = null;
      selectedAction = null;
      updateScoreDisplay();
      renderCourtGrid();
      renderBenchList();
    }
  
    function updateScoreDisplay() {
      const m = state.currentMatch;
      const set = m.sets[m.currentSet];
      document.getElementById('scout-home-score').textContent = set.homeScore;
      document.getElementById('scout-away-score').textContent = set.awayScore;
      document.getElementById('scout-home-sets').textContent = m.homeSetsWon + ' set(s)';
      document.getElementById('scout-away-sets').textContent = m.awaySetsWon + ' set(s)';
      document.getElementById('scout-set-badge').textContent = 'SET ' + (m.currentSet + 1);
      document.getElementById('scout-subs-count').textContent = m.subsCount + '/6';
      document.getElementById('scout-timeout-count').textContent = m.timeoutsCount + '/2';
      const dots = document.getElementById('scout-timeout-dots').querySelectorAll('.to-dot');
      dots.forEach((d, i) => { d.classList.toggle('used', i < m.timeoutsCount); });
    }
  
    function renderCourtGrid() {
      const m = state.currentMatch;
      const grid = document.getElementById('court-grid');
      // Layout visual: pos 4,3,2 (linha de frente) / pos 5,6,1 (linha de trás)
      const order = [4, 3, 2, 5, 6, 1];
      grid.innerHTML = order.map(pos => {
        const player = m.lineup.find(p => p.pos === pos);
        if (!player) return '';
        const isServe = pos === 1;
        const isLibero = player.role.toLowerCase().includes('líbero') || player.role.toLowerCase().includes('libero');
        const cls = isLibero ? 'libero' : isServe ? 'serve' : 'normal';
        const isSelected = selectedPlayer && selectedPlayer.pos === pos;
        return `
          <div class="court-pos ${cls}${isSelected ? ' selected' : ''}" onclick="App.selectPlayer(${pos})">
            <div class="pos-num">POS ${pos}${isServe ? ' ▶' : ''}</div>
            <div class="pos-name">${player.name}</div>
            <div class="pos-role">${player.role}</div>
          </div>
        `;
      }).join('');
    }
  
    function renderBenchList() {
      const m = state.currentMatch;
      const benchEl = document.getElementById('bench-list');
      if (!m.bench || m.bench.length === 0) {
        benchEl.innerHTML = '<div class="empty-state small">Sem reservas</div>';
        return;
      }
      benchEl.innerHTML = m.bench.map((p, i) => `
        <div class="bench-player">
          <div class="bench-num">${p.number}</div>
          <div class="bench-info">
            <div class="bench-name">${p.name}</div>
            <div class="bench-role-label">${p.role}</div>
          </div>
        </div>
      `).join('');
    }
  
    function selectPlayer(pos) {
      const m = state.currentMatch;
      selectedPlayer = m.lineup.find(p => p.pos === pos) || null;
      if (selectedPlayer) {
        document.getElementById('sel-player-num').textContent = '#' + selectedPlayer.number;
        document.getElementById('sel-player-name').textContent = selectedPlayer.name;
        document.getElementById('sel-player-role').textContent = selectedPlayer.role;
      }
      renderCourtGrid();
    }
  
    function selectAction(btn) {
      document.querySelectorAll('.scout-action-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedAction = btn.dataset.action;
    }
  
    function registerAction(quality) {
      if (!selectedPlayer) { showToast('Selecione um jogador na quadra', 'error'); return; }
      if (!selectedAction) { showToast('Selecione o fundamento', 'error'); return; }
      const m = state.currentMatch;
      const action = {
        player: selectedPlayer.name,
        number: selectedPlayer.number,
        pos: selectedPlayer.pos,
        action: selectedAction,
        quality,
        set: m.currentSet + 1,
        time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      };
      m.actions.push(action);
      addFeedItem(action);
      showToast(`${selectedAction} — ${quality}`, quality === 'Positivo' ? 'success' : 'error');
      selectedAction = null;
      document.querySelectorAll('.scout-action-btn').forEach(b => b.classList.remove('active'));
    }
  
    function addFeedItem(action) {
      const feed = document.getElementById('scout-feed');
      const empty = feed.querySelector('.empty-state');
      if (empty) empty.remove();
      const cls = action.quality === 'Positivo' ? 'pos' : action.quality === 'Neutro' ? 'neu' : 'neg';
      const item = document.createElement('div');
      item.className = `feed-item ${cls}`;
      item.innerHTML = `
        <span class="feed-badge">${action.quality}</span>
        <div class="feed-name">${action.player} · ${action.action}</div>
        <div class="feed-detail">Pos ${action.pos} · Set ${action.set}</div>
      `;
      feed.insertBefore(item, feed.firstChild);
    }
  
    function undoLastAction() {
      const m = state.currentMatch;
      if (m.actions.length === 0) { showToast('Nenhuma ação para desfazer', 'error'); return; }
      m.actions.pop();
      const feed = document.getElementById('scout-feed');
      if (feed.firstChild && !feed.firstChild.classList?.contains('empty-state')) {
        feed.removeChild(feed.firstChild);
      }
      if (feed.children.length === 0) {
        feed.innerHTML = '<div class="empty-state small">Nenhuma ação registrada</div>';
      }
      showToast('Última ação desfeita', 'success');
    }
  
    // ---- SCORE ----
    function adjustScore(side, delta) {
      const m = state.currentMatch;
      const set = m.sets[m.currentSet];
      if (side === 'home') {
        set.homeScore = Math.max(0, set.homeScore + delta);
        if (delta === 1) checkRotation('home');
      } else {
        set.awayScore = Math.max(0, set.awayScore + delta);
        if (delta === 1) checkRotation('away');
      }
      updateScoreDisplay();
    }
  
    // Rotação: quando o time da casa recupera o saque (marcou ponto enquanto adversário sacava)
    // Simplificado: toda vez que home marca ponto, verifica se precisa rodar
    let lastServer = 'home'; // quem está sacando
    function checkRotation(scorer) {
      if (scorer === 'home' && lastServer !== 'home') {
        // Home recuperou o saque → rotacionar
        rotateLineup();
        lastServer = 'home';
      } else if (scorer === 'away') {
        lastServer = 'away';
      }
    }
  
    function rotateLineup() {
      const m = state.currentMatch;
      // Rotação sentido horário: 1→6→5→4→3→2→1
      const rotMap = { 1: 6, 6: 5, 5: 4, 4: 3, 3: 2, 2: 1 };
      m.lineup = m.lineup.map(p => ({ ...p, pos: rotMap[p.pos] }));
      renderCourtGrid();
      showToast('Rotação realizada ↻', 'success');
    }
  
    function nextSet() {
      const m = state.currentMatch;
      m.currentSet++;
      m.sets.push({ homeScore: 0, awayScore: 0 });
      lastServer = 'home';
      updateScoreDisplay();
      showToast('Set ' + (m.currentSet + 1) + ' iniciado!', 'success');
    }
  
    // ---- TIMEOUT ----
    function registerTimeout() {
      const m = state.currentMatch;
      if (m.timeoutsCount >= 2) { showToast('Timeouts esgotados neste set', 'error'); return; }
      m.timeoutsCount++;
      updateScoreDisplay();
      showToast('Timeout registrado', 'success');
    }
  
    // ---- SUBSTITUIÇÃO ----
    function openSubModal() {
      const m = state.currentMatch;
      if (m.subsCount >= 6) { showToast('Substituições esgotadas', 'error'); return; }
      const step1 = document.getElementById('sub-step-1');
      const step2 = document.getElementById('sub-step-2');
      step1.classList.remove('hidden');
      step2.classList.add('hidden');
      document.getElementById('sub-out-list').innerHTML = m.lineup.map(p => `
        <button class="sub-player-btn" onclick="App.subSelectOut(${p.pos})">
          #${p.number} ${p.name} — ${p.role} (Pos ${p.pos})
        </button>
      `).join('');
      openModal('modal-sub');
    }
  
    let subOutPos = null;
    function subSelectOut(pos) {
      subOutPos = pos;
      const m = state.currentMatch;
      document.getElementById('sub-step-1').classList.add('hidden');
      document.getElementById('sub-step-2').classList.remove('hidden');
      document.getElementById('sub-in-list').innerHTML = m.bench.map((p, i) => `
        <button class="sub-player-btn" onclick="App.subConfirm(${i})">
          #${p.number} ${p.name} — ${p.role}
        </button>
      `).join('');
    }
  
    function subConfirm(benchIdx) {
      const m = state.currentMatch;
      const outIdx = m.lineup.findIndex(p => p.pos === subOutPos);
      if (outIdx < 0) return;
      const outPlayer = { ...m.lineup[outIdx] };
      const inPlayer = { ...m.bench[benchIdx] };
      // Troca
      m.lineup[outIdx] = { ...inPlayer, pos: subOutPos };
      m.bench[benchIdx] = outPlayer;
      m.subsCount++;
      closeModal('modal-sub');
      renderCourtGrid();
      renderBenchList();
      updateScoreDisplay();
      showToast(`${outPlayer.name} → ${inPlayer.name}`, 'success');
    }
  
    // ---- LÍBERO / CENTRAL SWAP ----
    function swapLibero() {
      const m = state.currentMatch;
      const libero = m.lineup.find(p => p.role.toLowerCase().includes('líbero') || p.role.toLowerCase().includes('libero'));
      if (!libero) { showToast('Nenhum líbero em quadra', 'error'); return; }
      // Encontra central no banco
      const centralBenchIdx = m.bench.findIndex(p => p.role.toLowerCase().includes('central'));
      if (centralBenchIdx < 0) { showToast('Nenhum central no banco', 'error'); return; }
      const central = m.bench[centralBenchIdx];
      const liberoIdx = m.lineup.findIndex(p => p.pos === libero.pos);
      m.bench[centralBenchIdx] = { ...libero };
      m.lineup[liberoIdx] = { ...central, pos: libero.pos };
      renderCourtGrid();
      renderBenchList();
      showToast(`Troca: ${libero.name} ⇄ ${central.name}`, 'success');
    }
  
    // ---- END MATCH ----
    function endMatch() {
      if (!confirm('Encerrar a partida?')) return;
      const m = state.currentMatch;
      state.matches.push(m);
      saveMatches();
      state.currentMatch = null;
      showScreen('screen-dashboard');
      showToast('Partida encerrada e salva!', 'success');
    }
  
    // ---- PREMIUM ----
    function showPremium() { openModal('modal-premium'); }
  
    // ---- MODALS ----
    function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
    function closeModal(id) { document.getElementById(id).classList.add('hidden'); }
  
    // ---- TOAST ----
    function showToast(msg, type = 'success') {
      const t = document.getElementById('toast');
      t.textContent = msg;
      t.className = `toast ${type}`;
      t.classList.remove('hidden');
      clearTimeout(t._timeout);
      t._timeout = setTimeout(() => t.classList.add('hidden'), 2500);
    }
  
    // ---- PUBLIC ----
    return {
      init, login, logout, showScreen,
      showAddTeam, saveTeam, deleteTeam,
      startMatch, renderMatchSetup,
      selectPlayer, selectAction, registerAction, undoLastAction,
      adjustScore, nextSet, registerTimeout,
      openSubModal, subSelectOut, subConfirm,
      swapLibero, endMatch, showPremium,
      openModal, closeModal, showToast,
    };
  
  })();
  
  document.addEventListener('DOMContentLoaded', App.init);