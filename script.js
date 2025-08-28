/* --- APP: jogos, pontuação e armazenamento local --- */
const state = {
  pontos: Number(localStorage.getItem('pontos')||0),
  acertos: Number(localStorage.getItem('acertos')||0),
  medalhas: JSON.parse(localStorage.getItem('medalhas')||'[]'),
  sound: localStorage.getItem('sound')!=='false'
};

function saveState(){ localStorage.setItem('pontos', state.pontos); localStorage.setItem('acertos', state.acertos); localStorage.setItem('medalhas', JSON.stringify(state.medalhas)); localStorage.setItem('sound', state.sound); updateHUD(); }

function toast(msg, t=2200){ const el=document.getElementById('toast'); el.innerText=msg; el.style.opacity='1'; setTimeout(()=>el.style.opacity='0', t); }

function updateHUD(){
  document.getElementById('score-points').innerText = state.pontos;
  document.getElementById('score-wins').innerText = state.acertos;
  document.getElementById('score-badges').innerText = state.medalhas.length;
}

/* --- NAV --- */
document.querySelectorAll('.nav-btn').forEach(b=> b.addEventListener('click', e=>{
  document.querySelectorAll('.nav-btn').forEach(x=>x.classList.remove('active'));
  e.currentTarget.classList.add('active');
  const t=e.currentTarget.dataset.target;
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById(t).classList.add('active');
}));
document.querySelectorAll('[data-target]').forEach(b=> b.addEventListener('click', e=>{
  const t=e.currentTarget.dataset.target;
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById(t).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(x=>x.classList.remove('active'));
  document.querySelector('.nav-btn[data-target="'+t+'"]')?.classList.add('active');
}));

document.getElementById('btn-sound').addEventListener('click', ()=>{ state.sound = !state.sound; saveState(); toast(state.sound? 'Áudio ligado' : 'Áudio desligado'); });

document.getElementById('btn-reset').addEventListener('click', ()=>{
  if(confirm('Resetar pontuação e medalhas?')){ state.pontos=0; state.acertos=0; state.medalhas=[]; saveState(); toast('Progresso resetado'); }
});

updateHUD();

/* --------------------- JOGO 1: Sílabas --------------------- */
const palavrasSilabas = [
  { palavra:'BANCO', silabas:['BAN','CO'] , dica:'Documento para pagar' },
  { palavra:'JORNAL', silabas:['JOR','NAL'] , dica:'Objeto com notícias' },
  { palavra:'ESCOLA', silabas:['ES','CO','LA'] , dica:'Lugar para estudar' },
  { palavra:'RECEITA', silabas:['RE','CEI','TA'] , dica:'Passo a passo para cozinhar' }
];
let silabasState = { idx:0, escolha:[] };
function silabasRender(){
  const area = document.getElementById('silabas-area');
  area.innerHTML='';
  const cur = palavrasSilabas[silabasState.idx];
  const info = document.createElement('div'); info.className='muted'; info.innerText = cur.dica;
  area.appendChild(info);
  const wrap = document.createElement('div'); wrap.style.display='flex'; wrap.style.gap='8px'; wrap.style.marginTop='8px';
  const order = shuffle([...cur.silabas]);
  order.forEach(s=>{
    const btn = document.createElement('button');
    btn.className='silaba-btn';
    btn.innerText = s;
    btn.onclick = ()=>{
      silabasState.escolha.push(s);
      btn.classList.add('selected');
      const formed = silabasState.escolha.join('');
      if(formed === cur.palavra){
        state.pontos += 10; state.acertos += 1; saveState();
        toast('✅ Palavra formada! +10 pontos');
        if(state.sound) speak(`Muito bem! A palavra é ${cur.palavra}`);
        silabasState.idx = (silabasState.idx+1) % palavrasSilabas.length;
        silabasState.escolha=[];
        setTimeout(silabasRender,600);
      }
    };
    wrap.appendChild(btn);
  });
  area.appendChild(wrap);
}
document.getElementById('silabas-start').addEventListener('click', ()=>{ silabasState.idx=0; silabasState.escolha=[]; silabasRender(); });
document.getElementById('silabas-again').addEventListener('click', ()=>{ silabasState.escolha=[]; silabasRender(); });

/* --------------------- JOGO 2: Memória --------------------- */
const memoriaIcons = ['📘','📗','📕','📙','📒','📓','📔','📚'];
let memoriaState = { cards: [], open: [], found: [] };
function memoriaInit(){
  const area = document.getElementById('memoria-area');
  area.innerHTML='';
  const icons = shuffle(memoriaIcons).slice(0,6);
  const cards = shuffle([...icons,...icons]);
  memoriaState = { cards, open: [], found: [] };
  cards.forEach((c,i)=>{
    const el = document.createElement('div');
    el.className='memoria-card';
    el.innerText='?';
    el.dataset.i = i;
    el.onclick = ()=> memoriaFlip(i, el);
    area.appendChild(el);
  });
}
function memoriaFlip(i, el){
  if(memoriaState.found.includes(i) || memoriaState.open.includes(i)) return;
  el.innerText = memoriaState.cards[i];
  memoriaState.open.push(i);
  if(memoriaState.open.length === 2){
    const [a,b] = memoriaState.open;
    const elements = document.querySelectorAll('.memoria-card');
    if(memoriaState.cards[a] === memoriaState.cards[b]){
      state.pontos += 8; state.acertos += 1; saveState();
      memoriaState.found.push(a,b);
      elements[a].classList.add('found'); elements[b].classList.add('found');
      if(state.sound) speak('Muito bem! Par encontrado.');
      toast('Par encontrado! +8 pontos');
    } else {
      setTimeout(()=>{ elements[a].innerText='?'; elements[b].innerText='?'; },700);
    }
    memoriaState.open = [];
  }
  if(memoriaState.found.length === memoriaState.cards.length){
    toast('🎉 Você completou o jogo da memória!');
  }
}
document.getElementById('memoria-start').addEventListener('click', memoriaInit);
document.getElementById('memoria-shuffle').addEventListener('click', memoriaInit);

/* --------------------- JOGO 3: Caça-Palavras (simples) --------------------- */
const cacaWords = ['SOL','LUA','MAR','RIO','CASA'];
let cacaState = { grid: [], found: [] };
function cacaInit(){
  const area = document.getElementById('caca-area');
  area.innerHTML='';
  const size = 8;
  // fill with random letters
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVXZYW'.split('');
  cacaState.grid = [];
  for(let r=0;r<size;r++){
    for(let c=0;c<size;c++){
      const idx = r*size + c;
      const cell = document.createElement('div');
      cell.className='caca-cell';
      cell.dataset.i = idx;
      cell.innerText = letters[Math.floor(Math.random()*letters.length)];
      cell.onclick = ()=> toggleCacaCell(cell);
      area.appendChild(cell);
      cacaState.grid.push(cell);
    }
  }
  // plant simple words horizontally on first rows for demo (not a full generator)
  const place = [['SOL',0,0],['LUA',1,0],['MAR',2,0],['RIO',3,0],['CASA',4,0]];
  place.forEach(([w,r,c])=>{
    for(let i=0;i<w.length;i++){
      const idx = (r*size)+c+i;
      cacaState.grid[idx].innerText = w[i];
      cacaState.grid[idx].dataset.word = w;
    }
  });
  cacaState.found = [];
}
function toggleCacaCell(cell){
  cell.classList.toggle('selected');
  // gather selected contiguous cells with word dataset
  const selected = Array.from(document.querySelectorAll('.caca-cell.selected'));
  const words = new Set(selected.map(s=>s.dataset.word).filter(Boolean));
  words.forEach(w=>{
    if(!cacaState.found.includes(w)){
      cacaState.found.push(w);
      state.pontos += 12; state.acertos += 1; saveState();
      toast('Encontrou: '+w+' (+12 pontos)');
      // mark cells as found
      selected.filter(s=>s.dataset.word===w).forEach(s=> s.classList.add('found'));
    }
  });
}
document.getElementById('caca-start').addEventListener('click', cacaInit);
document.getElementById('caca-reset').addEventListener('click', ()=>{
  document.querySelectorAll('.caca-cell').forEach(c=> c.classList.remove('selected'));
});

/* --------------------- JOGO 4: Ditado --------------------- */
const ditados = ['consulta','remedio','assinatura','vencimento','aviso'];
let ditadoIdx = 0;
document.getElementById('ditado-voz').addEventListener('click', ()=>{
  const text = ditados[ditadoIdx];
  speak(text);
  document.getElementById('ditado-text').innerText = 'Ouvindo...';
});
document.getElementById('ditado-check').addEventListener('click', ()=>{
  const val = document.getElementById('ditado-input').value.trim().toLowerCase();
  const alvo = ditados[ditadoIdx];
  if(!val) return toast('Digite sua resposta');
  if(val === alvo){
    state.pontos += 7; state.acertos += 1; saveState();
    toast('✅ Correto! +7 pontos');
    ditadoIdx = (ditadoIdx+1)%ditados.length;
    document.getElementById('ditado-input').value='';
    document.getElementById('ditado-result').innerText = 'Correto!';
  } else {
    document.getElementById('ditado-result').innerText = 'Tente novamente.';
  }
});

/* --------------------- JOGO 5: Quiz com fases --------------------- */
const quizData = [
  { q:'O que é analfabetismo funcional?', a:['Não saber ler','Ler e não compreender','Só dificuldade em matemática'], c:1 },
  { q:'Qual prática ajuda?', a:['Copiar textos longos','Ler e discutir textos curtos','Evitar ler em voz alta'], c:1 },
  { q:'Exemplo de texto do dia a dia', a:['Romance grande','Comprovante de pagamento','Poema antigo'], c:1 }
];
let quizIdx = 0;
function quizRender(){
  const area = document.getElementById('quiz-area');
  area.innerHTML='';
  const cur = quizData[quizIdx];
  const qEl = document.createElement('div'); qEl.innerHTML = '<strong>'+cur.q+'</strong>';
  area.appendChild(qEl);
  cur.a.forEach((opt,i)=>{
    const b = document.createElement('button'); b.className='btn'; b.style.display='block'; b.style.marginTop='8px';
    b.innerText = opt;
    b.onclick = ()=>{
      if(i===cur.c){ state.pontos += 6; state.acertos += 1; saveState(); toast('Resposta correta! +6 pontos'); if(state.sound) speak('Resposta correta'); }
      else toast('Resposta incorreta.');
      quizIdx = (quizIdx+1) % quizData.length;
      setTimeout(quizRender,500);
    };
    area.appendChild(b);
  });
}
quizRender();

/* --------------------- JOGO 6: Montar Frases --------------------- */
const frases = [
  { frase:'O menino vai à escola', words:['O','menino','vai','à','escola'] },
  { frase:'Ela leu a carta', words:['Ela','leu','a','carta'] }
];
let frasesIdx = 0;
function frasesRender(){
  const area = document.getElementById('frases-area');
  area.innerHTML='';
  const cur = frases[frasesIdx];
  const slots = document.createElement('div'); slots.style.display='flex'; slots.style.gap='8px'; slots.style.flexWrap='wrap';
  cur.words.forEach(()=>{
    const slot = document.createElement('div'); slot.className='frase-slot'; slots.appendChild(slot);
  });
  const chips = document.createElement('div'); chips.style.display='flex'; chips.style.gap='8px'; chips.style.flexWrap='wrap'; chips.style.marginTop='12px';
  const shuffled = shuffle([...cur.words]);
  shuffled.forEach(w=>{
    const chip = document.createElement('div'); chip.className='word-chip'; chip.innerText=w;
    chip.onclick = ()=>{
      // place into first empty slot
      const empty = Array.from(slots.children).find(s=>!s.dataset.word);
      if(empty){ empty.innerText = w; empty.dataset.word = w; chip.style.opacity=.4; chip.style.pointerEvents='none'; }
    };
    chips.appendChild(chip);
  });
  area.appendChild(slots); area.appendChild(chips);
}
document.getElementById('frases-start').addEventListener('click', ()=>{ frasesIdx = 0; frasesRender(); });
document.getElementById('frases-check').addEventListener('click', ()=>{
  const area = document.getElementById('frases-area');
  const slots = area.querySelectorAll('.frase-slot');
  const cur = frases[frasesIdx];
  const formed = Array.from(slots).map(s=>s.dataset.word||'').join(' ');
  if(formed === cur.words.join(' ')){
    state.pontos += 10; state.acertos += 1; saveState(); toast('Frase correta! +10 pontos'); if(state.sound) speak('Muito bem!');
  } else toast('A ordem está incorreta. Tente novamente.');
});

/* --------------------- RANKING local --------------------- */
function loadRank(){ return JSON.parse(localStorage.getItem('letrar_rank')||'[]'); }
function renderRank(){
  const list = document.getElementById('rank-list'); list.innerHTML='';
  const rank = loadRank();
  if(rank.length===0){ list.innerHTML='<li>Nenhum score salvo</li>'; return; }
  rank.slice(0,8).forEach(r=>{
    const li = document.createElement('li'); li.innerText = r.name + ' — ' + r.score + ' pts';
    list.appendChild(li);
  });
}
document.getElementById('save-score').addEventListener('click', ()=>{
  const name = document.getElementById('player-name').value.trim() || 'Anon';
  const rank = loadRank();
  rank.push({ name, score: state.pontos, date: new Date().toISOString() });
  rank.sort((a,b)=> b.score - a.score);
  localStorage.setItem('letrar_rank', JSON.stringify(rank));
  renderRank(); toast('Score salvo no ranking local');
});
document.getElementById('ver-ranking').addEventListener('click', ()=>{ document.getElementById('ranking').classList.toggle('visible'); renderRank(); });

renderRank();

/* --------------------- UTILIDADES --------------------- */
function shuffle(a){ return a.sort(()=> Math.random()-0.5); }
function speak(text){
  if(!state.sound) return;
  try{
    const u = new SpeechSynthesisUtterance(text);
    u.lang='pt-BR'; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
  }catch(e){ console.warn(e); }
}

/* first init */
document.getElementById('silabas-start').click();
memoriaInit();
cacaInit();
frasesRender();
saveState();
