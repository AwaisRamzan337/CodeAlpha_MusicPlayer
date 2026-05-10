const songs = [
  {id:1,title:"Fearless Funk",artist:"DR MØB, Chris Linton",album:"NCS Release",emoji:"🎸",mood:"workout",src:"songs/DR MØB, Chris Linton - Fearless Funk [NCS Release].mp3",lyrics:"🎵 NCS Release\nFearless Funk by DR MØB & Chris Linton\nGroovy beats, fearless energy\nFunk so good it hits different..."},
  {id:2,title:"Superhero",artist:"Alex Hagen",album:"NCS Release",emoji:"🦸",mood:"happy",src:"songs/Alex Hagen - Superhero [NCS Release].mp3",lyrics:"🎵 NCS Release\nSuperhero rising up\nAlex Hagen in the zone\nFly above the clouds today..."},
  {id:3,title:"Stuck In My Head",artist:"youth®",album:"NCS Release",emoji:"🎧",mood:"chill",src:"songs/youth® - stuckinmyhead! [NCS Release].mp3",lyrics:"🎵 NCS Release\nStuck in my head again\nThis tune won't let me go\nPlaying on repeat all day..."},
  {id:4,title:"Harinezumi",artist:"waera",album:"NCS Release",emoji:"🌙",mood:"sad",src:"songs/waera - harinezumi [NCS Release].mp3",lyrics:"🎵 NCS Release\nHarinezumi by waera\nDreamy and serene vibes\nLet the melody take you..."},
  {id:5,title:"FAVELA",artist:"MXZI, Deno",album:"NCS Release",emoji:"🔥",mood:"workout",src:"songs/MXZI, Deno - FAVELA [NCS Release].mp3",lyrics:"🎵 NCS Release\nFavela energy rising\nMXZI and Deno on fire\nHeat levels off the chart..."},
  {id:6,title:"Stomp Action",artist:"Energy Sound",album:"Free Music",emoji:"💥",mood:"workout",src:"songs/energysound-stomp-action-music-513718.mp3",lyrics:"🎵 Free Music\nStomp and action beats\nEnergy unleashed fully\nPower through every note..."},
];

let state = {
  currentIdx:0, isPlaying:false, isShuffle:false, repeatMode:0,
  favorites:JSON.parse(localStorage.getItem('gb_favs')||'[]'),
  volume:70, recentlyPlayed:[], currentTab:'all', currentMood:'all',
  searchQuery:'', lyricsOpen:false,
};

let vizInterval=null;
const audio = new Audio();
audio.volume = 0.7;

const $=id=>document.getElementById(id);
const playBtn=$('playBtn'), prevBtn=$('prevBtn'), nextBtn=$('nextBtn');
const shuffleBtn=$('shuffleBtn'), repeatBtn=$('repeatBtn'), favBtn=$('favBtn');
const songTitle=$('songTitle'), songArtist=$('songArtist'), songMeta=$('songMeta');
const albumEmoji=$('albumEmoji'), albumCont=$('albumContainer');
const progressFill=$('progressFill'), progressThumb=$('progressThumb'), progressBar=$('progressBar');
const currentTimeEl=$('currentTime'), durationEl=$('duration'), durationEl2=$('duration2');
const volumeSlider=$('volumeSlider'), volLabel=$('volLabel'), volIcon=$('volIcon'), volDisplay=$('volDisplay');
const searchInput=$('searchInput'), playlistEl=$('playlist');
const themeToggle=$('themeToggle'), lyricsSection=$('lyricsSection'), lyricsText=$('lyricsText');
const dynamicBg=$('dynamicBg'), rippleRing=$('rippleRing');
const sleepModal=$('sleepModal'), timerStatus=$('timerStatus');
const visualizer=$('visualizer'), ctx=visualizer.getContext('2d');
const miniPlay=$('miniPlay'), miniPrev=$('miniPrev'), miniNext=$('miniNext');
const miniTitle=$('miniTitle'), miniArtist=$('miniArtist'), miniEmoji=$('miniEmoji'), miniProgress=$('miniProgress');
const tabs=document.querySelectorAll('.tab'), moodBtns=document.querySelectorAll('.mood-btn');

const songColors=['#1db954,#191414','#e63946,#1d3557','#4361ee,#3a0ca3','#f77f00,#d62828','#06d6a0,#073b4c','#e040fb,#7b2d8b'];

function applyDynamicTheme(idx){
  const c=songColors[idx%songColors.length].split(',');
  dynamicBg.style.background=`radial-gradient(ellipse at 30% 40%,${c[0]}55 0%,transparent 60%),radial-gradient(ellipse at 70% 60%,${c[1]}44 0%,transparent 60%)`;
}

function drawVisualizer(playing){
  ctx.clearRect(0,0,visualizer.width,visualizer.height);
  const bars=48,barW=visualizer.width/bars-1;
  const grad=ctx.createLinearGradient(0,0,visualizer.width,0);
  grad.addColorStop(0,'#1db954'); grad.addColorStop(1,'#1ed760');
  ctx.fillStyle=grad;
  for(let i=0;i<bars;i++){
    const h=playing?Math.abs(Math.sin(Date.now()/200+i*0.4))*35+3:3;
    const x=i*(barW+1), y=(visualizer.height-h)/2;
    ctx.beginPath();
    if(ctx.roundRect) ctx.roundRect(x,y,barW,h,2); else ctx.rect(x,y,barW,h);
    ctx.fill();
  }
}
function startVisualizer(){stopVisualizer();vizInterval=setInterval(()=>drawVisualizer(state.isPlaying),50);}
function stopVisualizer(){clearInterval(vizInterval);}

// ===== LOAD SONG =====
function loadSong(idx, autoPlay=true){
  if(idx<0||idx>=songs.length) return;

  // Update state immediately
  state.currentIdx = idx;
  const song = songs[idx];

  // Update UI immediately
  songTitle.textContent  = song.title;
  songArtist.textContent = song.artist;
  songMeta.textContent   = song.album+' • '+song.mood.charAt(0).toUpperCase()+song.mood.slice(1);
  albumEmoji.textContent = song.emoji;
  miniTitle.textContent  = song.title;
  miniArtist.textContent = song.artist;
  miniEmoji.textContent  = song.emoji;
  durationEl.textContent = '0:00';
  if(durationEl2) durationEl2.textContent='0:00';
  currentTimeEl.textContent='0:00';
  lyricsText.textContent = song.lyrics||'No lyrics available.';
  updateProgressUI(0);
  updateFavBtn();
  applyDynamicTheme(idx);

  // Update recently played
  state.recentlyPlayed=state.recentlyPlayed.filter(r=>r!==song.id);
  state.recentlyPlayed.unshift(song.id);
  state.recentlyPlayed=state.recentlyPlayed.slice(0,8);

  // Render playlist RIGHT NOW with correct active
  renderPlaylist();

  if(!autoPlay){
    state.isPlaying=false;
    updatePlayBtn();
    albumCont.classList.remove('playing');
    return;
  }

  // Set audio and play
  audio.pause();
  audio.src = song.src;

  audio.play().then(()=>{
    state.isPlaying=true;
    updatePlayBtn();
    albumCont.classList.add('playing');
    triggerRipple();
    renderPlaylist(); // re-render to show wave animation
  }).catch(e=>{
    console.log('Play error:',e);
    state.isPlaying=false;
    updatePlayBtn();
    albumCont.classList.remove('playing');
  });
}

// ===== AUDIO EVENTS =====
audio.addEventListener('timeupdate',()=>{
  if(!audio.duration) return;
  const pct=(audio.currentTime/audio.duration)*100;
  updateProgressUI(pct);
  currentTimeEl.textContent=formatTime(audio.currentTime);
});
audio.addEventListener('loadedmetadata',()=>{
  const t=formatTime(audio.duration);
  durationEl.textContent=t;
  if(durationEl2) durationEl2.textContent=t;
});
audio.addEventListener('ended',()=>{
  if(state.repeatMode===2){audio.currentTime=0;audio.play();return;}
  nextSong();
});
audio.addEventListener('play',()=>{state.isPlaying=true;updatePlayBtn();albumCont.classList.add('playing');});
audio.addEventListener('pause',()=>{state.isPlaying=false;updatePlayBtn();albumCont.classList.remove('playing');});

// ===== TOGGLE PLAY =====
function togglePlay(){
  if(state.isPlaying){
    audio.pause();
  } else {
    if(!audio.src||audio.src===''){
      loadSong(state.currentIdx,true);
    } else {
      audio.play().catch(e=>console.log(e));
    }
  }
}
function updatePlayBtn(){
  playBtn.textContent=state.isPlaying?'⏸️':'▶️';
  miniPlay.textContent=state.isPlaying?'⏸️':'▶️';
}

// ===== NEXT/PREV =====
function nextSong(){
  if(state.isShuffle){
    let r;
    do{r=Math.floor(Math.random()*songs.length);}while(r===state.currentIdx&&songs.length>1);
    loadSong(r);
  } else {
    loadSong((state.currentIdx+1)%songs.length);
  }
}
function prevSong(){
  if(audio.currentTime>3){audio.currentTime=0;return;}
  loadSong((state.currentIdx-1+songs.length)%songs.length);
}

// ===== PROGRESS =====
function updateProgressUI(pct){
  progressFill.style.width=pct+'%';
  progressThumb.style.left=pct+'%';
  miniProgress.style.width=pct+'%';
}
progressBar.addEventListener('click',e=>{
  if(!audio.duration) return;
  const rect=progressBar.getBoundingClientRect();
  const pct=(e.clientX-rect.left)/rect.width;
  audio.currentTime=pct*audio.duration;
});

// ===== VOLUME =====
volumeSlider.addEventListener('input',()=>{
  state.volume=parseInt(volumeSlider.value);
  audio.volume=state.volume/100;
  updateVolDisplay();
});
function updateVolDisplay(){
  volLabel.textContent=state.volume+'%';
  volIcon.textContent=state.volume===0?'🔇':state.volume<40?'🔉':'🔊';
  if(volDisplay) volDisplay.textContent=state.volume+'%';
  volumeSlider.style.background=`linear-gradient(90deg,var(--accent) ${state.volume}%,var(--border) ${state.volume}%)`;
}
volIcon.addEventListener('click',()=>{
  state.volume=state.volume>0?0:70;
  audio.volume=state.volume/100;
  volumeSlider.value=state.volume;
  updateVolDisplay();
});

// ===== SHUFFLE/REPEAT =====
shuffleBtn.addEventListener('click',()=>{state.isShuffle=!state.isShuffle;shuffleBtn.classList.toggle('active-mode',state.isShuffle);});
repeatBtn.addEventListener('click',()=>{
  state.repeatMode=(state.repeatMode+1)%3;
  repeatBtn.textContent=state.repeatMode===2?'🔂':'🔁';
  repeatBtn.classList.toggle('active-mode',state.repeatMode>0);
  audio.loop=state.repeatMode===2;
});

// ===== FAVORITES =====
favBtn.addEventListener('click',()=>{
  const id=songs[state.currentIdx].id;
  if(state.favorites.includes(id)){
    state.favorites=state.favorites.filter(f=>f!==id);
  } else {
    state.favorites.push(id);
    favBtn.classList.add('pop');
    setTimeout(()=>favBtn.classList.remove('pop'),400);
  }
  localStorage.setItem('gb_favs',JSON.stringify(state.favorites));
  updateFavBtn();
  renderPlaylist();
});
function updateFavBtn(){favBtn.textContent=state.favorites.includes(songs[state.currentIdx].id)?'❤️':'🤍';}

// ===== LYRICS =====
lyricsSection.addEventListener('click',()=>{
  state.lyricsOpen=!state.lyricsOpen;
  lyricsSection.classList.toggle('open',state.lyricsOpen);
});

// ===== SEARCH =====
searchInput.addEventListener('input',()=>{state.searchQuery=searchInput.value.toLowerCase();renderPlaylist();});
$('clearSearch').addEventListener('click',()=>{searchInput.value='';state.searchQuery='';renderPlaylist();});

// ===== TABS =====
tabs.forEach(tab=>{
  tab.addEventListener('click',()=>{
    tabs.forEach(t=>t.classList.remove('active'));
    tab.classList.add('active');
    state.currentTab=tab.dataset.tab;
    renderPlaylist();
  });
});

// ===== MOOD =====
moodBtns.forEach(btn=>{
  btn.addEventListener('click',()=>{
    moodBtns.forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    state.currentMood=btn.dataset.mood;
    renderPlaylist();
  });
});

// ===== RENDER PLAYLIST =====
function renderPlaylist(){
  let list=[...songs];
  if(state.currentTab==='favorites') list=songs.filter(s=>state.favorites.includes(s.id));
  else if(state.currentTab==='recent') list=state.recentlyPlayed.map(id=>songs.find(s=>s.id===id)).filter(Boolean);
  else if(state.currentTab==='queue') list=songs.slice(state.currentIdx);
  if(state.currentMood!=='all'&&state.currentTab==='all') list=list.filter(s=>s.mood===state.currentMood);
  if(state.searchQuery) list=list.filter(s=>s.title.toLowerCase().includes(state.searchQuery)||s.artist.toLowerCase().includes(state.searchQuery));

  if(list.length===0){
    playlistEl.innerHTML='<li style="padding:20px;text-align:center;color:var(--text3);font-size:.82rem">No songs found</li>';
    return;
  }

  playlistEl.innerHTML=list.map((song,i)=>{
    const realIdx=songs.indexOf(song);
    const isActive=realIdx===state.currentIdx;
    const isFav=state.favorites.includes(song.id);
    return `<li class="playlist-item ${isActive?'active':''} ${isFav?'favorited':''}" data-idx="${realIdx}">
      <div class="item-num">${i+1}</div>
      <div class="item-playing"><div class="mini-wave"></div><div class="mini-wave"></div><div class="mini-wave"></div></div>
      <div class="item-emoji">${song.emoji}</div>
      <div class="item-info"><div class="item-title">${song.title}</div><div class="item-artist">${song.artist}</div></div>
      <div class="item-right"><div class="item-fav-dot"></div></div>
    </li>`;
  }).join('');

  playlistEl.querySelectorAll('.playlist-item').forEach(item=>{
    item.addEventListener('click',()=>{
      const idx=parseInt(item.dataset.idx);
      if(idx===state.currentIdx) togglePlay();
      else loadSong(idx,true);
    });
  });
}

// ===== SLEEP TIMER =====
$('sleepTimerBtn').addEventListener('click',()=>sleepModal.classList.add('open'));
sleepModal.addEventListener('click',e=>{if(e.target===sleepModal)sleepModal.classList.remove('open');});
document.querySelectorAll('.timer-btns button').forEach(btn=>{
  btn.addEventListener('click',()=>{
    const min=parseInt(btn.dataset.min);
    if(state.sleepTimer) clearTimeout(state.sleepTimer);
    if(min===0){timerStatus.textContent='Timer cancelled.';}
    else{
      state.sleepTimer=setTimeout(()=>{audio.pause();},min*60*1000);
      timerStatus.textContent=`⏲️ Music stops in ${min} min`;
    }
    setTimeout(()=>sleepModal.classList.remove('open'),1200);
  });
});

// ===== RIPPLE =====
function triggerRipple(){
  rippleRing.classList.remove('animate');
  void rippleRing.offsetWidth;
  rippleRing.classList.add('animate');
}

// ===== THEME =====
themeToggle.addEventListener('click',()=>{
  const html=document.documentElement;
  const isDark=html.getAttribute('data-theme')==='dark';
  html.setAttribute('data-theme',isDark?'light':'dark');
  themeToggle.textContent=isDark?'☀️':'🌙';
});

// ===== KEYBOARD =====
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT') return;
  if(e.key===' '){e.preventDefault();togglePlay();}
  if(e.key==='n'||e.key==='N') nextSong();
  if(e.key==='p'||e.key==='P') prevSong();
  if(e.key==='ArrowUp'){state.volume=Math.min(100,state.volume+5);audio.volume=state.volume/100;volumeSlider.value=state.volume;updateVolDisplay();}
  if(e.key==='ArrowDown'){state.volume=Math.max(0,state.volume-5);audio.volume=state.volume/100;volumeSlider.value=state.volume;updateVolDisplay();}
  if(e.key==='f'||e.key==='F') favBtn.click();
  if(e.key==='s'||e.key==='S') shuffleBtn.click();
  if(e.key==='r'||e.key==='R') repeatBtn.click();
  if(e.key==='l'||e.key==='L') lyricsSection.click();
});

// ===== SWIPE =====
let touchStartX=0;
document.addEventListener('touchstart',e=>{touchStartX=e.touches[0].clientX;});
document.addEventListener('touchend',e=>{
  const diff=touchStartX-e.changedTouches[0].clientX;
  if(Math.abs(diff)>60){diff>0?nextSong():prevSong();}
});

// ===== MINI PLAYER =====
miniPlay.addEventListener('click',togglePlay);
miniPrev.addEventListener('click',prevSong);
miniNext.addEventListener('click',nextSong);
playBtn.addEventListener('click',togglePlay);
prevBtn.addEventListener('click',prevSong);
nextBtn.addEventListener('click',nextSong);

// ===== HELPERS =====
function formatTime(sec){
  if(!sec||isNaN(sec)) return '0:00';
  const m=Math.floor(sec/60),s=Math.floor(sec%60);
  return `${m}:${s.toString().padStart(2,'0')}`;
}

// ===== INIT =====
function init(){
  volumeSlider.value=state.volume;
  updateVolDisplay();
  loadSong(0,false);
  startVisualizer();
  renderPlaylist();
}

init();