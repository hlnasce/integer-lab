(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const safeStore = {
    read() { try { return JSON.parse(localStorage.getItem('integerLabProgress') || '{}'); } catch { return {}; } },
    write(value) { try { localStorage.setItem('integerLabProgress', JSON.stringify(value)); } catch { /* A sessão continua funcionando sem armazenamento. */ } }
  };
  const progress = Object.assign({ xp: 0, score: 0, badges: {}, done: {} }, safeStore.read());
  let toastTimer;
  const showToast = (message) => {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  };
  let audioContext;
  let soundOn = false;
  function playTone(frequency = 640) {
    if (!soundOn) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.035, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .16);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(); oscillator.stop(audioContext.currentTime + .17);
    } catch { /* Som opcional: as interações não dependem dele. */ }
  }
  function saveProgress() {
    safeStore.write(progress);
    $('#streak-count').textContent = progress.xp;
    $('#total-xp').textContent = progress.xp;
    const remainder = progress.xp % 100;
    $('#xp-progress-fill').style.width = `${remainder}%`;
    $('#xp-to-next').textContent = `${100 - remainder} XP restantes`;
    $('#arena-score').textContent = progress.score;
    $('#arena-xp').textContent = `${remainder} / 100 XP`;
    $('.level-progress i').style.width = `${remainder}%`;
    const setBadge = (id, unlocked) => {
      const badge = $(`#badge-${id}`);
      if (!badge) return;
      badge.classList.toggle('unlocked', Boolean(unlocked));
      $('.badge-state', badge).textContent = unlocked ? 'CONQUISTADA' : 'BLOQUEADA';
    };
    setBadge('explorer', progress.badges.explorer);
    setBadge('machine', progress.badges.machine);
    setBadge('arena', progress.badges.arena);
  }
  function award(amount, badge, message) {
    if (badge && !progress.badges[badge]) {
      progress.badges[badge] = true;
      progress.xp += amount;
      showToast(message || `+${amount} XP — nova conquista!`);
    } else if (!badge) {
      progress.xp += amount;
      showToast(`+${amount} XP — desafio concluído!`);
    }
    saveProgress();
    playTone(760);
  }
  saveProgress();

  // Navegação: marca o ambiente em foco e mantém o acesso por teclado.
  const navLinks = $$('.nav-link');
  const sections = navLinks.map(link => $(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      navLinks.forEach(link => link.classList.toggle('is-active', link.getAttribute('href') === `#${visible.target.id}`));
    }, { rootMargin: '-20% 0px -65% 0px', threshold: [0, .1, .4] });
    sections.forEach(section => observer.observe(section));
  }

  // Cidade: cada contexto mostra uma operação com significado concreto.
  const scenarios = {
    elevator: { icon: '↕', title: 'Elevador da Torre 12', copy: 'Você está no 3º andar. Desça 5 andares. Em que andar o elevador vai parar?', equation: '+3 − 5', answer: -2, hint: 'O térreo é o zero: descer significa mover-se para os andares negativos.' },
    bank: { icon: '▤', title: 'Conta em movimento', copy: 'Seu saldo está em −18 créditos. Você recebe um depósito de 30. Qual é o novo saldo?', equation: '−18 + 30', answer: 12, hint: 'O depósito é positivo: parta de −18 e avance 30 unidades.' },
    mountain: { icon: '△', title: 'Expedição subterrânea', copy: 'Uma equipe está a 24 metros abaixo do nível do mar e sobe 9 metros. Onde ela está agora?', equation: '−24 + 9', answer: -15, hint: 'Abaixo do nível do mar usamos valores negativos; subir aproxima do zero.' },
    weather: { icon: '☼', title: 'Estação meteorológica', copy: 'Ao amanhecer, a temperatura era −4 °C. Durante o dia, subiu 9 °C. Qual é a temperatura agora?', equation: '−4 + 9', answer: 5, hint: 'A temperatura aumentou: some 9 a −4, cruzando o zero.' }
  };
  let activeScenario = 'elevator';
  function setScenario(key) {
    activeScenario = key;
    const item = scenarios[key];
    $('#city-icon').textContent = item.icon;
    $('#city-context-title').textContent = item.title;
    $('#city-context-copy').textContent = item.copy;
    $('#city-equation').textContent = item.equation;
    $('#city-result').textContent = '?';
    $('#city-answer').value = '';
    $('#city-feedback').textContent = 'Pense no zero como ponto de referência.';
    $('#city-feedback').className = 'feedback';
    $$('.scenario-chip').forEach(button => button.classList.toggle('active', button.dataset.scenario === key));
  }
  $$('.scenario-chip').forEach(button => button.addEventListener('click', () => setScenario(button.dataset.scenario)));
  $('#city-check').addEventListener('click', () => {
    const value = Number($('#city-answer').value);
    const feedback = $('#city-feedback');
    if ($('#city-answer').value === '' || !Number.isInteger(value)) {
      feedback.textContent = 'Digite um número inteiro para conferir sua hipótese.'; feedback.className = 'feedback error'; return;
    }
    if (value === scenarios[activeScenario].answer) {
      $('#city-result').textContent = value > 0 ? `+${value}` : String(value);
      feedback.textContent = `Isso! ${scenarios[activeScenario].hint}`; feedback.className = 'feedback success';
      if (!progress.done.city) { progress.done.city = true; award(15, 'explorer', '+15 XP — Primeira órbita conquistada!'); }
      else { saveProgress(); showToast('Boa leitura do contexto matemático!'); }
    } else {
      feedback.textContent = `Ainda não. ${scenarios[activeScenario].hint}`; feedback.className = 'feedback error';
    }
  });
  $('#city-answer').addEventListener('keydown', event => { if (event.key === 'Enter') $('#city-check').click(); });

  // Reta numérica arrastável, com controles e setas do teclado.
  const line = $('#numberline'), marker = $('#line-marker');
  let position = 0, lastMove = 0, dragging = false;
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  function buildLine() {
    for (let n = -10; n <= 10; n++) {
      const left = ((n + 10) / 20) * 100;
      const tick = document.createElement('span');
      tick.style.left = `${left}%`; if (n % 5 === 0) tick.className = 'major';
      $('#line-ticks').append(tick);
      const label = document.createElement('span');
      label.style.left = `${left}%`; label.textContent = n > 0 ? `+${n}` : String(n);
      if (n === 0) label.classList.add('zero');
      $('#line-labels').append(label);
    }
  }
  function renderPosition() {
    const left = ((position + 10) / 20) * 100;
    marker.style.left = `${left}%`;
    line.setAttribute('aria-valuenow', String(position));
    line.setAttribute('aria-valuetext', position > 0 ? `mais ${position}` : String(position));
    marker.setAttribute('aria-label', `Marcador na posição ${position}`);
    $('#line-position-label').textContent = position > 0 ? `+${position}` : String(position);
    $('#line-move-label').textContent = lastMove === 0 ? '0 unidades' : `${lastMove > 0 ? '+' : '−'}${Math.abs(lastMove)} unidade${Math.abs(lastMove) === 1 ? '' : 's'}`;
    $('#line-live').textContent = position === 0 ? 'Você está no zero. A partir daqui, cada passo à direita aumenta uma unidade.' : position > 0 ? `Você está em +${position}. Esse ponto fica ${position} unidade${position === 1 ? '' : 's'} à direita do zero.` : `Você está em ${position}. Esse ponto fica ${Math.abs(position)} unidade${Math.abs(position) === 1 ? '' : 's'} à esquerda do zero.`;
  }
  function setPosition(next, moved = true) { const previous = position; position = clamp(Math.round(next), -10, 10); if (moved) lastMove = position - previous; renderPosition(); }
  buildLine(); renderPosition();
  const jump = direction => setPosition(position + direction * Number($('#jump-size').value));
  $('#jump-left').addEventListener('click', () => jump(-1));
  $('#jump-right').addEventListener('click', () => jump(1));
  $('#line-reset').addEventListener('click', () => { lastMove = -position; position = 0; renderPosition(); });
  line.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); jump(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); jump(1); }
    if (event.key === 'Home') { event.preventDefault(); setPosition(-10); }
    if (event.key === 'End') { event.preventDefault(); setPosition(10); }
  });
  function positionFromPointer(event) {
    const rect = line.getBoundingClientRect();
    const ratio = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    setPosition(Math.round(ratio * 20 - 10));
  }
  line.addEventListener('pointerdown', event => { dragging = true; line.setPointerCapture(event.pointerId); positionFromPointer(event); });
  line.addEventListener('pointermove', event => { if (dragging) positionFromPointer(event); });
  line.addEventListener('pointerup', () => { dragging = false; });
  line.addEventListener('pointercancel', () => { dragging = false; });

  // Módulo 1: contextos de variação, opostos, módulo, comparação e distância.
  const contexts = {
    temperature: { prompt: 'A temperatura está em −4 °C. Ela aumenta 9 °C. Qual será a nova temperatura?', start: -4, change: 9, unit: '°C', describe: value => `A temperatura final é ${fmt(value)} °C. Um resultado negativo indica abaixo de zero; um positivo, acima de zero.` },
    altitude: { prompt: 'Uma exploradora está a −12 m (profundidade). Ela sobe 7 m. Qual é sua posição final em relação ao nível do mar?', start: -12, change: 7, unit: 'm', describe: value => value < 0 ? `A posição final é ${fmt(value)} m: ${Math.abs(value)} m abaixo do nível do mar.` : value > 0 ? `A posição final é ${fmt(value)} m: ${value} m acima do nível do mar.` : 'Ela chegou exatamente ao nível do mar: posição zero.' },
    balance: { prompt: 'Uma conta tem saldo de −18 créditos (dívida). Um depósito acrescenta 30 créditos. Qual é o novo saldo?', start: -18, change: 30, unit: 'créditos', describe: value => value < 0 ? `Ainda há uma dívida de ${Math.abs(value)} créditos.` : value > 0 ? `A dívida foi compensada e restam ${value} créditos disponíveis.` : 'O depósito compensou exatamente a dívida: saldo zero.' },
    building: { prompt: 'O elevador está no 3º andar. Desce 5 andares, passando pelo térreo. Em qual nível ele para?', start: 3, change: -5, unit: 'º andar', describe: value => value < 0 ? `O elevador para no nível ${fmt(value)}: ${Math.abs(value)} andar(es) abaixo do térreo.` : value > 0 ? `O elevador para no ${value}º andar, acima do térreo.` : 'O elevador para no térreo, representado pelo zero.' },
    score: { prompt: 'Uma equipe tem 8 pontos e perde 12 pontos por uma penalidade. Qual é a variação do placar?', start: 8, change: -12, unit: 'pontos', describe: value => value < 0 ? `O placar final é ${fmt(value)}: a equipe está ${Math.abs(value)} ponto(s) abaixo de zero.` : `O placar final é ${fmt(value)} ponto(s).` },
    level: { prompt: 'Um personagem está no nível −2 de uma caverna. Ele sobe 5 níveis. Onde termina?', start: -2, change: 5, unit: 'níveis', describe: value => value < 0 ? `O personagem termina no nível ${fmt(value)}, ainda abaixo do nível de entrada.` : value > 0 ? `O personagem termina no nível +${value}, acima do nível de entrada.` : 'O personagem retorna ao nível de entrada: zero.' }
  };
  let activeContext = 'temperature';
  function setContext(key) {
    activeContext = key;
    const context = contexts[key];
    $('#context-prompt').textContent = context.prompt;
    $('#context-start').value = context.start;
    $('#context-change').value = context.change;
    $('#context-unit').textContent = context.unit;
    $('#context-equation').textContent = `${fmt(context.start)} + (${fmt(context.change)})`;
    $('#context-result').textContent = '?';
    $('#context-explanation').textContent = 'Imagine o deslocamento: uma variação positiva move para a direita; uma negativa, para a esquerda.';
    $('#context-marker').style.left = '50%';
    $$('.context-choice').forEach(button => {
      const selected = button.dataset.context === key;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }
  $$('.context-choice').forEach(button => button.addEventListener('click', () => setContext(button.dataset.context)));
  $('#context-run').addEventListener('click', () => {
    const startInput = $('#context-start').value, changeInput = $('#context-change').value;
    const start = Number(startInput), change = Number(changeInput);
    if (startInput === '' || changeInput === '' || !Number.isSafeInteger(start) || !Number.isSafeInteger(change)) {
      $('#context-result').textContent = '—';
      $('#context-explanation').textContent = 'Preencha os dois campos com números inteiros válidos.';
      return;
    }
    const result = start + change;
    if (!Number.isSafeInteger(result)) {
      $('#context-result').textContent = '—';
      $('#context-explanation').textContent = 'Esse resultado é grande demais para esta simulação. Experimente valores menores.';
      return;
    }
    $('#context-equation').textContent = `${fmt(start)} + (${fmt(change)})`;
    $('#context-result').textContent = fmt(result);
    $('#context-unit').textContent = contexts[activeContext].unit;
    $('#context-explanation').textContent = `${contexts[activeContext].describe(result)} A operação é ${fmt(start)} + (${fmt(change)}) = ${fmt(result)}.`;
    $('#context-marker').style.left = `${clamp(((result + 20) / 40) * 100, 2, 98)}%`;
    $('#context-marker').classList.remove('arrive');
    void $('#context-marker').offsetWidth;
    $('#context-marker').classList.add('arrive');
    if (!progress.done.moduleContext) { progress.done.moduleContext = true; award(10, null); }
  });
  $('#context-start').addEventListener('keydown', event => { if (event.key === 'Enter') $('#context-run').click(); });
  $('#context-change').addEventListener('keydown', event => { if (event.key === 'Enter') $('#context-run').click(); });

  function compareIntegers() {
    const xInput = $('#meaning-x').value, yInput = $('#meaning-y').value;
    const x = Number(xInput), y = Number(yInput);
    if (xInput === '' || yInput === '' || !Number.isSafeInteger(x) || !Number.isSafeInteger(y)) {
      $('#opposite-result').textContent = '—'; $('#absolute-result').textContent = '—';
      $('#compare-result').textContent = '—'; $('#distance-result').textContent = '—';
      $('#opposite-proof').textContent = 'Use dois números inteiros válidos.';
      return;
    }
    const distance = Math.abs(x - y);
    if (!Number.isSafeInteger(distance)) {
      $('#distance-result').textContent = '—'; $('#distance-proof').textContent = 'A distância é grande demais para representar nesta simulação.';
      return;
    }
    const opposite = -x;
    $('#opposite-result').textContent = fmt(opposite);
    $('#opposite-proof').textContent = `${fmt(x)} + (${fmt(opposite)}) = 0`;
    $('#absolute-result').textContent = String(Math.abs(x));
    $('#absolute-proof').textContent = `|${fmt(x)}| = ${Math.abs(x)} unidade${Math.abs(x) === 1 ? '' : 's'} até o zero`;
    const relation = x < y ? '<' : x > y ? '>' : '=';
    $('#compare-result').textContent = `${fmt(x)} ${relation} ${fmt(y)}`;
    $('#compare-proof').textContent = x === y ? 'Os dois números ocupam a mesma posição na reta.' : `Na reta, ${fmt(x)} está ${x < y ? 'à esquerda de' : 'à direita de'} ${fmt(y)}.`;
    $('#distance-result').textContent = String(distance);
    $('#distance-proof').textContent = `|${fmt(x)} − (${fmt(y)})| = ${distance} unidade${distance === 1 ? '' : 's'}`;
    if (!progress.done.moduleCompare) { progress.done.moduleCompare = true; award(10, null); }
  }
  $('#meaning-run').addEventListener('click', compareIntegers);
  $('#meaning-x').addEventListener('keydown', event => { if (event.key === 'Enter') compareIntegers(); });
  $('#meaning-y').addEventListener('keydown', event => { if (event.key === 'Enter') compareIntegers(); });
  $$('.nav-link[href="#modulo1"]').forEach(link => link.addEventListener('click', () => setTimeout(() => { $('#modulo1').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, 0)));

  // Máquina dos sinais: explica os caminhos, em vez de apenas mostrar a regra.
  const fmt = n => Number.isInteger(n) ? (n > 0 ? `+${n}` : String(n)) : (n > 0 ? '+' : '') + Number(n.toFixed(3));

  // Módulo 2: uma operação transforma-se em uma caminhada, passo a passo.
  let motionStart = -3, motionStep = 0, motionTimer = null;
  const stopMotion = () => { if (motionTimer) { clearTimeout(motionTimer); motionTimer = null; } };
  function readMotion() {
    const startText = $('#motion-start').value, valueText = $('#motion-value').value;
    const start = Number(startText), magnitude = Number(valueText), operation = $('#motion-operation').value;
    if (startText === '' || valueText === '' || !Number.isSafeInteger(start) || !Number.isSafeInteger(magnitude) || start < -10 || start > 10 || magnitude < 0 || magnitude > 20) return null;
    const delta = operation === '+' ? magnitude : -magnitude, result = start + delta;
    if (!Number.isSafeInteger(result) || result < -10 || result > 10) return { outOfRange: true, start, magnitude, operation, delta, result };
    return { start, magnitude, operation, delta, result, steps: Math.abs(delta), direction: Math.sign(delta) };
  }
  function updateMotion() {
    stopMotion();
    const motion = readMotion(), back = $('#motion-back'), forward = $('#motion-forward'), play = $('#motion-play');
    if (!motion || motion.outOfRange) {
      $('#motion-equation').textContent = '—'; $('#motion-result').textContent = '—';
      $('#motion-feedback').textContent = motion?.outOfRange ? 'O ponto de chegada precisa ficar entre −10 e +10 para caber nesta reta. Ajuste a partida ou o movimento.' : 'Use inteiros válidos: partida entre −10 e +10 e movimento entre 0 e 20.';
      back.disabled = forward.disabled = play.disabled = true; return;
    }
    motionStart = motion.start; motionStep = 0;
    const expr = motion.operation === '+' ? `${fmt(motion.start)} + (${fmt(motion.magnitude)})` : `${fmt(motion.start)} − (${fmt(motion.magnitude)})`;
    $('#motion-equation').textContent = expr; $('#motion-result').textContent = fmt(motion.result);
    $('#motion-progress-fill').style.width = '0%'; $('.motion-progress').setAttribute('aria-valuemax', String(motion.steps)); $('.motion-progress').setAttribute('aria-valuenow', '0');
    position = motion.start; lastMove = 0; renderPosition();
    const travel = motion.steps === 0 ? 'não se desloca' : `caminha ${motion.steps} ${motion.steps === 1 ? 'unidade' : 'unidades'} para a ${motion.direction > 0 ? 'direita' : 'esquerda'}`;
    $('#motion-feedback').textContent = `O explorador começa em ${fmt(motion.start)}. ${motion.operation === '-' ? `Subtrair ${fmt(motion.magnitude)} é somar ${fmt(motion.delta)}: ` : `Somar ${fmt(motion.magnitude)}: `}${travel}. Chega a ${fmt(motion.result)}.`;
    back.disabled = true; forward.disabled = motion.steps === 0; play.disabled = motion.steps === 0;
  }
  function moveMotionTo(step) {
    stopMotion(); const motion = readMotion(); if (!motion || motion.outOfRange) return;
    motionStep = clamp(step, 0, motion.steps);
    const current = motionStart + motion.direction * motionStep;
    position = current; lastMove = current - motionStart; renderPosition();
    $('#motion-progress-fill').style.width = `${motion.steps ? motionStep / motion.steps * 100 : 100}%`;
    $('.motion-progress').setAttribute('aria-valuenow', String(motionStep));
    $('#motion-feedback').textContent = motionStep === motion.steps ? `Percurso concluído: ${fmt(motion.start)} ${motion.operation === '+' ? '+' : '−'} ${fmt(motion.magnitude)} = ${fmt(motion.result)}. O explorador chegou ao destino.` : motionStep === 0 ? `Pronto para começar em ${fmt(motion.start)}; destino ${fmt(motion.result)}.` : `Etapa ${motionStep} de ${motion.steps}: o explorador está em ${fmt(current)}.`;
    $('#motion-back').disabled = motionStep === 0; $('#motion-forward').disabled = motionStep >= motion.steps;
    if (motionStep === motion.steps && motion.steps > 0 && !progress.done.module2) { progress.done.module2 = true; award(15, null, '+15 XP — percurso numérico concluído!'); }
  }
  ['#motion-start', '#motion-value', '#motion-operation'].forEach(selector => $(selector).addEventListener('input', updateMotion));
  $('#motion-back').addEventListener('click', () => moveMotionTo(motionStep - 1));
  $('#motion-forward').addEventListener('click', () => moveMotionTo(motionStep + 1));
  $('#motion-reset').addEventListener('click', () => { updateMotion(); $('#motion-feedback').textContent = `Percurso reiniciado. O explorador voltou à partida ${fmt(motionStart)}.`; });
  $('#motion-speed').addEventListener('input', () => { $('#motion-speed-label').textContent = `${$('#motion-speed').value}×`; });
  $('#motion-play').addEventListener('click', () => {
    const motion = readMotion(); if (!motion || motion.outOfRange || !motion.steps) { updateMotion(); return; }
    if (motionStep >= motion.steps) moveMotionTo(0);
    const tick = () => {
      if (motionStep >= motion.steps) { stopMotion(); return; }
      moveMotionTo(motionStep + 1);
      if (motionStep < motion.steps) { const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; motionTimer = setTimeout(tick, reduced ? 120 : Math.max(100, 700 / Number($('#motion-speed').value))); }
      else stopMotion();
    };
    motionTimer = setTimeout(tick, 80);
  });
  updateMotion();

  function explainOperation(a, b, op, result) {
    if (!Number.isFinite(result)) return { title: 'Não existe divisão por zero.', copy: 'Nenhum número multiplicado por zero produz um dividendo diferente de zero. Por isso, dividir por zero não é definido.' };
    if (op === '+') return { title: 'Dois deslocamentos se combinam.', copy: `Comece em ${fmt(a)} na reta. Somar ${fmt(b)} significa mover ${Math.abs(b)} unidade${Math.abs(b) === 1 ? '' : 's'} ${b < 0 ? 'à esquerda' : 'à direita'}. O ponto de chegada é ${fmt(result)}.` };
    if (op === '-') return { title: 'Subtrair é somar o oposto.', copy: `A − ${fmt(b)} pode ser reescrito como ${fmt(a)} + ${fmt(-b)}. Trocar a subtração por uma adição do oposto mostra o deslocamento até ${fmt(result)}.` };
    if (op === '*') {
      if (a === 0 || b === 0) return { title: 'Zero grupos somam zero.', copy: `Multiplicar por zero significa não formar grupos: ${fmt(a)} × ${fmt(b)} = 0.` };
      const same = Math.sign(a) === Math.sign(b);
      const why = same ? 'Os fatores têm o mesmo sinal, então o produto é positivo.' : 'Os fatores têm sinais diferentes, então o produto é negativo.';
      const model = b > 0 ? `Somar ${fmt(a)} ${Math.abs(b)} vezes` : `A sequência de múltiplos de ${fmt(a)} continua de forma regular quando o fator passa de zero para ${fmt(b)}`;
      return { title: why, copy: `${model}: ${fmt(a)} × ${fmt(b)} = ${fmt(result)}. A regularidade dos produtos revela o sinal; não é uma regra sem significado.` };
    }
    if (op === '/') {
      if (a % b !== 0) return { title: 'O quociente não é inteiro.', copy: `${fmt(a)} dividido por ${fmt(b)} é ${fmt(result)}. Para conferir, multiplique o quociente pelo divisor e recupere o dividendo.` };
      const same = Math.sign(a) === Math.sign(b);
      return { title: same ? 'Sinais iguais, quociente positivo.' : 'Sinais diferentes, quociente negativo.', copy: `A divisão desfaz uma multiplicação: ${fmt(result)} × ${fmt(b)} = ${fmt(a)}. Esse produto confirma o quociente.` };
    }
    return { title: 'Operação concluída.', copy: `O resultado é ${fmt(result)}.` };
  }
  function runMachine({ reward = true } = {}) {
    const a = Number($('#operand-a').value), b = Number($('#operand-b').value), op = $('#operation').value;
    const title = $('#explanation-title'), copy = $('#explanation-copy');
    if ($('#operand-a').value === '' || $('#operand-b').value === '' || !Number.isInteger(a) || !Number.isInteger(b)) {
      title.textContent = 'Use números inteiros.'; copy.textContent = 'Preencha os dois campos com inteiros, sem parte decimal.'; return;
    }
    if (op === '/' && b === 0) {
      $('#equation-a').textContent = fmt(a); $('#equation-op').textContent = '÷'; $('#equation-b').textContent = '0'; $('#equation-result').textContent = 'indefinido';
      title.textContent = 'Não existe divisão por zero.'; copy.textContent = 'Nenhum número multiplicado por zero produz um dividendo diferente de zero. Por isso, essa operação não é definida.';
      $('#meter-fill').style.width = '0'; return;
    }
    const result = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
    $('#equation-a').textContent = fmt(a); $('#equation-op').textContent = op === '*' ? '×' : op === '/' ? '÷' : op; $('#equation-b').textContent = fmt(b); $('#equation-result').textContent = fmt(result);
    const details = explainOperation(a, b, op, result); title.textContent = details.title; copy.textContent = details.copy;
    const fill = $('#meter-fill');
    if (result < 0) { fill.style.left = `${50 - Math.min(48, Math.abs(result) * 3)}%`; fill.style.width = `${Math.min(48, Math.abs(result) * 3)}%`; fill.style.background = 'var(--violet)'; }
    else if (result > 0) { fill.style.left = '50%'; fill.style.width = `${Math.min(48, result * 3)}%`; fill.style.background = 'var(--lime)'; }
    else { fill.style.left = '50%'; fill.style.width = '0'; }
    if (reward && !progress.done.machine) { progress.done.machine = true; award(15, 'machine', '+15 XP — Engenheiro de sinais!'); }
    else { saveProgress(); }
  }
  $('#run-machine').addEventListener('click', runMachine);
  $('#machine-apply').addEventListener('click', () => {
    const result = $('#equation-result').textContent;
    if (result === 'indefinido' || !Number.isFinite(Number(result))) { showToast('Execute uma operação válida primeiro.'); return; }
    lastMove = Number(result) - position; position = clamp(Number(result), -10, 10); renderPosition(); $('#reta').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  });
  runMachine({ reward: false });

  // Multiplicação: tabela curta de múltiplos de um fator negativo.
  const patternRange = $('#pattern-range');
  function renderPattern() {
    const factor = Number(patternRange.value), product = -3 * factor;
    $('#pattern-factor').textContent = factor > 0 ? `+${factor}` : String(factor);
    $('#pattern-result').textContent = fmt(product);
    const bars = $('#pattern-bars'); bars.replaceChildren();
    for (let value = -3; value <= 3; value++) {
      const bar = document.createElement('span');
      bar.style.setProperty('--bar-h', `${Math.max(6, Math.abs(-3 * value) * 2.1)}px`);
      if (value === factor) bar.classList.add('current');
      if (value < 0) bar.classList.add('negative');
      bar.title = `−3 × ${value} = ${fmt(-3 * value)}`;
      bars.append(bar);
    }
    const copy = factor > 0 ? `Repetir −3 ${factor} ${factor === 1 ? 'vez' : 'vezes'} leva a ${fmt(product)}. Mover o fator uma unidade para a esquerda soma +3 ao produto.` : factor < 0 ? `Quando o fator passa de 0 para ${factor}, o produto aumenta em grupos de 3: −3 × ${factor} = ${fmt(product)}.` : 'Qualquer número multiplicado por zero vale zero. Observe a sequência ao atravessar o zero.';
    $('#pattern-insight').textContent = copy;
  }
  patternRange.addEventListener('input', renderPattern); renderPattern();

  // Divisão com verificação por multiplicação.
  function runDivision() {
    const a = Number($('#dividend').value), b = Number($('#divisor').value);
    if ($('#dividend').value === '' || $('#divisor').value === '' || !Number.isInteger(a) || !Number.isInteger(b)) { $('#division-result').textContent = '—'; $('#division-proof').textContent = 'Use números inteiros.'; $('#division-rule').textContent = 'Preencha dividendo e divisor com inteiros.'; return; }
    if (b === 0) { $('#division-result').textContent = 'indefinido'; $('#division-proof').textContent = 'A divisão por zero não é definida.'; $('#division-rule').textContent = 'Escolha um divisor diferente de zero.'; return; }
    const q = a / b;
    $('#division-result').textContent = fmt(q);
    $('#division-proof').textContent = Number.isInteger(q) ? `Porque ${fmt(q)} × ${fmt(b)} = ${fmt(a)}` : `Quociente decimal: ${fmt(q)}; ${fmt(q)} × ${fmt(b)} = ${fmt(a)}`;
    $('#division-rule').textContent = Number.isInteger(q) ? (Math.sign(a) === Math.sign(b) || a === 0 ? 'Sinais iguais (ou dividendo zero) → quociente não negativo.' : 'Sinais diferentes → quociente negativo.') : 'A divisão não é exata nos inteiros; o quociente está em decimal.';
  }
  $('#check-division').addEventListener('click', runDivision);

  // Saldo inteiramente fictício e reiniciável.
  let balance = 120;
  function renderBalance(delta = null, label = 'saldo inicial') {
    $('#balance-sign').textContent = balance > 0 ? '+' : balance < 0 ? '−' : '±';
    $('#balance-value').textContent = Math.abs(balance);
    const percent = (clamp(balance, -200, 200) + 200) / 4;
    $('#balance-bar-fill').style.left = `${percent}%`;
    $('#balance-bar-fill').style.width = '8px';
    $('#balance-bar-fill').style.transform = 'translateX(-50%)';
    $('#balance-bar-fill').style.background = balance < 0 ? 'var(--coral)' : 'var(--lime)';
    $('#balance-feedback').textContent = balance > 0 ? 'Saldo positivo: você tem créditos disponíveis.' : balance < 0 ? 'Saldo negativo: existe um débito a compensar.' : 'Saldo zerado: créditos e débitos se equilibraram.';
    $('#balance-equation').innerHTML = delta === null ? `${fmt(balance)} <span>${label}</span>` : `${fmt(balance - delta)} ${delta > 0 ? '+' : '−'} ${Math.abs(delta)} = ${fmt(balance)} <span>saldo anterior ${fmt(balance - delta)}</span>`;
    $('#balance-history-copy').textContent = delta === null ? 'Observe como créditos e débitos se combinam.' : `${label}: a operação alterou o saldo em ${fmt(delta)}.`;
  }
  $$('.bank-action').forEach(button => button.addEventListener('click', () => {
    const delta = Number(button.dataset.delta); balance += delta; renderBalance(delta, button.querySelector('strong').textContent); playTone(delta > 0 ? 740 : 390);
  }));
  $('#balance-reset').addEventListener('click', () => { balance = 120; renderBalance(); });
  renderBalance();

  // Arena: questões com distratores e nova tentativa após feedback.
  const questions = [
    { a: -7, op: '+', b: 12, answer: 5, options: [-19, 5, -5, 19], hint: 'Comece em −7 e avance 12 unidades para a direita.' },
    { a: 4, op: '−', b: 9, answer: -5, options: [13, -5, 5, -13], hint: 'Subtrair 9 significa deslocar 9 unidades para a esquerda.' },
    { a: -6, op: '×', b: -3, answer: 18, options: [-18, 18, -9, 9], hint: 'Observe o padrão dos múltiplos de −6 quando o fator é negativo.' },
    { a: 24, op: '÷', b: -6, answer: -4, options: [4, -4, 18, -18], hint: 'Que número multiplicado por −6 resulta em +24?' },
    { a: -15, op: '+', b: -8, answer: -23, options: [-7, 23, -23, 7], hint: 'Dois deslocamentos para a esquerda se somam.' },
    { a: -28, op: '÷', b: 7, answer: -4, options: [-4, 4, -21, 21], hint: 'Dividir desfaz a multiplicação; sinais diferentes dão resultado negativo.' }
  ];
  let questionIndex = 0;
  function renderQuestion() {
    const q = questions[questionIndex % questions.length];
    $('#arena-round').textContent = String((questionIndex % questions.length) + 1).padStart(2, '0');
    $('#arena-equation').innerHTML = `${fmt(q.a)} ${q.op} ${fmt(q.b)} <span>= ?</span>`;
    $('#arena-feedback').textContent = 'Qual é o resultado? Escolha uma resposta.';
    $('#next-question').hidden = true;
    const options = $('#arena-options'); options.replaceChildren();
    q.options.forEach(value => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'answer-option'; button.dataset.value = value; button.textContent = fmt(value);
      button.addEventListener('click', () => {
        if (button.disabled) return;
        if (value === q.answer) {
          button.classList.add('correct'); $$('.answer-option', options).forEach(option => { option.disabled = true; });
          $('#arena-feedback').textContent = `Acertou! ${q.hint}`; progress.score += 1;
          if (!progress.badges.arena) { progress.badges.arena = true; progress.xp += 20; showToast('+20 XP — Guardião vencido!'); saveProgress(); playTone(820); }
          else { award(10, null); }
          $('#next-question').hidden = false; saveProgress();
        } else {
          button.classList.add('incorrect');
          $('#arena-feedback').textContent = `Quase. ${q.hint} Tente outra alternativa.`;
          setTimeout(() => button.classList.remove('incorrect'), 650);
        }
      });
      options.append(button);
    });
  }
  $('#next-question').addEventListener('click', () => { questionIndex += 1; renderQuestion(); });
  renderQuestion();

  // Fábrica de problemas locais com níveis/contextos variados.
  const problems = [
    { tag: 'DESAFIO CONTEXTUALIZADO · CLIMA', text: 'Ao amanhecer, a temperatura era de −4 °C. Durante o dia, subiu 9 °C. Qual é a temperatura agora?', answer: 5, hint: 'Subir 9 °C significa somar +9 a −4.' },
    { tag: 'DESAFIO CONTEXTUALIZADO · ALTITUDE', text: 'Um mergulhador está a −16 metros. Ele sobe 7 metros e depois desce 5. A que profundidade está?', answer: -14, hint: 'Represente os movimentos: −16 + 7 − 5.' },
    { tag: 'DESAFIO CONTEXTUALIZADO · ELEVADOR', text: 'O elevador parte do 2º andar, desce 6 andares e sobe 3. Em que andar termina?', answer: -1, hint: 'Modele como +2 − 6 + 3.' },
    { tag: 'DESAFIO CONTEXTUALIZADO · SALDO', text: 'Uma conta está com saldo de −25 créditos. Um depósito de 40 créditos é feito. Qual é o saldo final?', answer: 15, hint: 'O depósito compensa primeiro o débito e depois deixa saldo positivo.' },
    { tag: 'DESAFIO CONTEXTUALIZADO · JOGO', text: 'Em uma partida, um jogador perde 8 pontos em cada uma de 3 rodadas. Qual é a variação total da pontuação?', answer: -24, hint: 'Três perdas de 8 pontos podem ser representadas por 3 × (−8).' }
  ];
  let problemIndex = 0;
  function renderProblem() { const p = problems[problemIndex % problems.length]; $('#problem-category').textContent = p.tag; $('#problem-text').textContent = p.text; $('#problem-answer').value = ''; $('#problem-feedback').textContent = 'Modele a situação com uma operação de números inteiros.'; $('#problem-feedback').className = ''; }
  $('#new-problem').addEventListener('click', () => { problemIndex = (problemIndex + 1) % problems.length; renderProblem(); });
  $('#submit-problem').addEventListener('click', () => {
    const input = $('#problem-answer'); const p = problems[problemIndex % problems.length]; const feedback = $('#problem-feedback');
    if (input.value === '' || !Number.isInteger(Number(input.value))) { feedback.textContent = 'Digite um número inteiro antes de verificar.'; feedback.className = 'error'; return; }
    if (Number(input.value) === p.answer) { feedback.textContent = `Isso! ${p.hint}`; feedback.className = 'feedback success'; showToast('Boa modelagem matemática!'); }
    else { feedback.textContent = `Ainda não. ${p.hint}`; feedback.className = 'feedback error'; }
  });
  $('#problem-answer').addEventListener('keydown', event => { if (event.key === 'Enter') $('#submit-problem').click(); });
  const soundButton = $('.sound-toggle');
  soundButton.addEventListener('click', () => {
    soundOn = !soundOn; soundButton.setAttribute('aria-pressed', String(soundOn)); soundButton.setAttribute('aria-label', soundOn ? 'Som ativado' : 'Som desativado'); $('.sound-status').textContent = soundOn ? 'SOM ON' : 'SOM OFF'; if (soundOn) playTone(520);
  });
})();
