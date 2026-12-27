const modes=[
  {label:'Izpildītājs',question:'Kas ir izpildītājs?',color:'#b599ff',answer:t=>t.artist},
  {label:'Dziesmas nosaukums',question:'Kā sauc dziesmu?',color:'#66d9ef',answer:t=>t.title},
  {label:'Izdošanas gads',question:'Kurā gadā izdota dziesma?',color:'#ffcb66',answer:t=>t.year},
  {label:'Izdošanas gads ±3 gadi',question:'Kurā gadā izdota dziesma? ±3 gadi',color:'#ff879f',answer:t=>`Pieņemamie gadi: ${Number(t.year)-3}–${Number(t.year)+3}`},
  {label:'Izdošanas desmitgade',question:'Kurā desmitgadē izdota dziesma?',color:'#76dfaa',answer:t=>`${Math.floor(Number(t.year)/10)*10}. gadi`}
];
let mode=0,revealed=false,displayState={phase:'waiting'};
const displayChannel=typeof BroadcastChannel==='function'?new BroadcastChannel('music-quiz-display'):null;
function publishDisplay(){displayChannel?.postMessage({type:'state',state:displayState})}
window.updateDisplay=()=>{
  if(displayState.phase==='waiting')return;
  displayState.timer=$('timer').textContent;
  publishDisplay();
};
if(displayChannel)displayChannel.onmessage=e=>{if(e.data?.type==='request')publishDisplay()};
function begin(){
  if(!tracks.length)return;
  $('soloFrame').contentWindow?.postMessage({type:'quiz-new-game'},location.origin);
  stop();order=shuffle(tracks);index=0;screen('game');showRound();
}
function updateSolo(){
  $('soloBoardWrap').hidden=!$('soloEnabled').checked;
}
$('soloEnabled').onchange=updateSolo;
window.addEventListener('message',e=>{
  if(e.origin===location.origin&&e.source===$('soloFrame').contentWindow&&e.data?.type==='quiz-board-height'){
    const height=Number(e.data.height);
    if(Number.isFinite(height)&&height>=100&&height<=1600)$('soloFrame').style.height=height+'px';
  }
});
function showRound(){
  stop();revealed=false;
  $('soloFrame').contentWindow?.postMessage({type:'quiz-new-round'},location.origin);
  updateSolo();
  const t=order[index];mode=Math.floor(Math.random()*modes.length);
  $('round').textContent=`DZIESMA ${index+1} / ${order.length}`;
  $('score').textContent='';
  $('timer').textContent='0:15';$('fill').style.width='0%';
  $('feedback').textContent='';$('answers').replaceChildren();$('answers').hidden=true;
  $('next').hidden=true;$('skip').hidden=true;$('check').hidden=false;$('check').disabled=true;
  $('check').textContent='ATBILDE';$('play').hidden=false;$('external').hidden=!!t.src;
  $('playerDetails').hidden=!!t.src;$('playerDetails').open=false;
  $('category').textContent=modes[mode].question;$('category').style.color=modes[mode].color;
  resetYoutube();
  if(t.src){$('audio').src=t.src}else{
    $('audio').removeAttribute('src');
    $('yt').href=`https://www.youtube.com/watch?v=${t.id}&t=60s`;
  }
  displayState={phase:'listen',round:index+1,total:order.length,category:modes[mode].question,color:modes[mode].color,timer:'0:15'};
  publishDisplay();
  $('play').click();
}
window.clipFinished=()=>{
  if(revealed||$('game').hidden)return;
  $('timer').textContent='0:00';$('fill').style.width='100%';
  $('check').disabled=false;
  $('feedback').textContent='Pierakstiet savu atbildi. Kad esat gatavi, spiediet “ATBILDE”.';
  displayState.phase='answer-wait';window.updateDisplay();
};
window.clipFailed=message=>{
  $('feedback').textContent=message;
  $('skip').hidden=false;
};
$('skip').onclick=()=>{$('next').click()};
$('check').onclick=()=>{
  if(revealed||$('check').disabled)return;
  stop();revealed=true;
  updateSolo();
  const t=order[index],box=$('answers');
  box.replaceChildren();box.hidden=false;
  for(const i of [0,1,2,...(mode===3||mode===4?[mode]:[])]){
    const p=document.createElement('p');p.style.color=modes[i].color;
    p.style.fontWeight='700';p.textContent=modes[i].label+' — '+modes[i].answer(t);box.append(p);
  }
  $('feedback').textContent='Salīdziniet un novērtējiet savas atbildes paši.';
  $('check').hidden=true;$('next').hidden=false;
  $('next').textContent=index===order.length-1?'Pabeigt spēli':'Nākamā dziesma';
  displayState={...displayState,phase:'reveal',artist:t.artist,title:t.title,year:t.year,videoId:t.id||null,
    extra:mode===3||mode===4?modes[mode].label+' — '+modes[mode].answer(t):''};
  publishDisplay();
};
$('next').onclick=()=>{
  index++;
  if(index>=order.length){stop();screen('finish');$('result').textContent=`Noklausītas ${order.length} dziesmas.`;
    displayState={phase:'finished'};publishDisplay();}
  else showRound();
};
$('back').onclick=$('edit').onclick=()=>{stop();screen('setup');displayState={phase:'waiting'};publishDisplay()};
$('start').onclick=$('again').onclick=begin;

let youtubePlayer=null, youtubeReady=null, youtubeTrack=null, youtubeActive=false;
function pauseYoutube(){
  youtubeActive=false;
  if(youtubePlayer&&typeof youtubePlayer.pauseVideo==='function')youtubePlayer.pauseVideo();
}
function resetYoutube(){
  pauseYoutube();
  if(youtubePlayer&&typeof youtubePlayer.destroy==='function')youtubePlayer.destroy();
  youtubePlayer=null;youtubeTrack=null;
  const host=document.createElement('div');host.id='player';
  $('external').querySelector('#player')?.remove();
  $('external').insertBefore(host,$('external').querySelector('p:last-child'));
}
function loadYoutube(){
  if(window.YT?.Player)return Promise.resolve();
  if(!youtubeReady)youtubeReady=new Promise((resolve,reject)=>{
    window.onYouTubeIframeAPIReady=resolve;
    const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';
    s.onerror=()=>{youtubeReady=null;reject(new Error('YouTube nav pieejams'))};
    document.head.append(s);
  });
  return youtubeReady;
}
const playLocal=$('play').onclick;
$('play').onclick=async()=>{
  const t=order[index];
  if(t.src){await playLocal();return}
  stop();
  try{
    await loadYoutube();
    if(order[index]!==t||$('game').hidden)return;
    youtubeActive=true;
    if(youtubePlayer&&youtubeTrack===t){
      youtubePlayer.seekTo(60,true);youtubePlayer.playVideo();return;
    }
    resetYoutube();youtubeActive=true;youtubeTrack=t;
    youtubePlayer=new YT.Player('player',{
      width:'360',height:'210',videoId:t.id,
      playerVars:{start:60,end:75,playsinline:1,rel:0},
      events:{
        onReady:e=>{if(youtubeActive)e.target.playVideo()},
        onStateChange:e=>{
          if(!youtubeActive)return;
          if(e.data===YT.PlayerState.PLAYING){
            clearInterval(clock);$('stop').disabled=false;
            clock=setInterval(()=>{
              if(!youtubePlayer?.getCurrentTime)return;
              const elapsed=Math.max(0,youtubePlayer.getCurrentTime()-60);
              $('timer').textContent='0:'+String(Math.ceil(Math.max(0,15-elapsed))).padStart(2,'0');
              $('fill').style.width=Math.min(100,elapsed/15*100)+'%';
              window.updateDisplay();
              if(elapsed>=15){stop();window.clipFinished()}
            },100);
          }else if(e.data===YT.PlayerState.PAUSED||e.data===YT.PlayerState.ENDED){
            clearInterval(clock);clock=null;$('stop').disabled=true;
            if(e.data===YT.PlayerState.ENDED)window.clipFinished();
          }
        },
        onAutoplayBlocked:()=>{$('feedback').textContent='Ja atskaņošana nesākas, atver YouTube atskaņotāju vadītājam un nospied tā atskaņošanas pogu.'},
        onError:()=>{stop();window.clipFailed('Šo video nevar atskaņot iegultajā atskaņotājā. Vari izlaist to.') }
      }
    });
  }catch{window.clipFailed('Neizdevās ielādēt YouTube atskaņotāju.')}
};

function addYoutubeTracks(data){
  if(!Array.isArray(data))throw new Error('Nederīgs saraksts');
  for(const t of data){
    const id=youtubeId(t.url||'');
    if(!id||typeof t.artist!=='string'||typeof t.title!=='string'||!Number.isInteger(Number(t.year)))continue;
    tracks.push({artist:t.artist,title:t.title,year:String(t.year),id,src:null});
  }
  renderList();
}
const playlistFiles={mix:'songs.json',latvian:'latviesu.json',hits:'hits-1960-1999.json'};
let playlistRequest=0,activePlaylist=null;
async function loadPlaylist(name){
  const request=++playlistRequest;
  activePlaylist=null;
  $('start').disabled=true;$('playlistStatus').textContent='Ielādē dziesmu sarakstu…';
  try{
    let data=readPlaylistDraft(name);
    if(!data){
      const response=await fetch('./'+playlistFiles[name]);
      if(!response.ok)throw new Error('HTTP '+response.status);
      data=await response.json();
    }
    if(request!==playlistRequest)return;
    for(const t of tracks)if(t.src)URL.revokeObjectURL(t.src);
    tracks.splice(0);activePlaylist=name;addYoutubeTracks(data);
    $('playlistStatus').textContent=tracks.length+' dziesmas gatavas spēlei.';
  }catch{
    if(request!==playlistRequest)return;
    tracks.splice(0);renderList();$('playlistStatus').textContent='Neizdevās ielādēt izvēlēto sarakstu.';
  }
}
document.querySelectorAll('input[name="playlist"]').forEach(input=>{
  input.addEventListener('change',()=>{if(input.checked)loadPlaylist(input.value)});
});
loadPlaylist(document.querySelector('input[name="playlist"]:checked').value);
$('export').onclick=()=>{
  const data=playlistData();
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=playlistFiles[activePlaylist]||'songs.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};

$('searchCatalog').onclick=async()=>{
  const first=Number($('fromYear').value),last=Number($('toYear').value);
  const status=$('catalogStatus'),results=$('catalogResults');
  if(!Number.isInteger(first)||!Number.isInteger(last)||first<1900||last>2026||first>last){
    status.textContent='Norādi derīgu gadu intervālu no 1900 līdz 2026.';return;
  }
  $('searchCatalog').disabled=true;results.replaceChildren();
  const found=[];let failures=0;
  try{
    for(let decade=Math.floor(first/10)*10;decade<=last;decade+=10){
      status.textContent='Meklē katalogā · '+decade+'. gadi';
      const lo=Math.max(first,decade),hi=Math.min(last,decade+9);
      const query='firstreleasedate:['+lo+'-01-01 TO '+hi+'-12-31] AND dur:[75000 TO 900000]';
      const params=new URLSearchParams({query,fmt:'json',limit:'25',offset:String(Math.floor(Math.random()*4)*25)});
      try{
        const response=await fetch('https://musicbrainz.org/ws/2/recording/?'+params);
        if(!response.ok)throw new Error('HTTP '+response.status);
        const data=await response.json();
        const candidates=(data.recordings||[]).filter(r=>r.title&&r['artist-credit']?.length&&/^\d{4}/.test(r['first-release-date']||'')&&Number(r['first-release-date'].slice(0,4))>=lo&&Number(r['first-release-date'].slice(0,4))<=hi);
        for(const r of shuffle(candidates).slice(0,2)){
          found.push({title:r.title,artist:r['artist-credit'].map(c=>(c.name||c.artist?.name||'')+(c.joinphrase||'')).join(''),year:r['first-release-date'].slice(0,4)});
        }
      }catch{failures++}
      await new Promise(resolve=>setTimeout(resolve,1100));
    }
    for(const t of shuffle(found)){
      const row=document.createElement('div');row.className='listitem';
      const label=document.createElement('span');label.textContent=t.artist+' — '+t.title+' ('+t.year+')';
      const choose=document.createElement('button');choose.type='button';choose.className='secondary small';choose.textContent='Izvēlēties';
      choose.onclick=()=>{
        $('artist').value=t.artist;$('title').value=t.title;$('year').value=t.year;
        $('url').value='';$('url').scrollIntoView({block:'center'});
        $('err').textContent='Pievieno izvēlētās dziesmas video saiti vai audio failu.';
      };
      row.append(label,choose);results.append(row);
    }
    status.textContent='Atrasti '+found.length+' ieraksti.'+(failures?' Daļa pieprasījumu neizdevās. Mēģini vēlreiz.':'');
  }finally{$('searchCatalog').disabled=false}
};

function durationSeconds(value){
  const m=/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value||'');
  return m?Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0):0;
}
function normalizedTitle(value){
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
async function youtubeRequest(resource,params,key){
  const q=new URLSearchParams({...params,key});
  const response=await fetch('https://www.googleapis.com/youtube/v3/'+resource+'?'+q);
  const data=await response.json();
  if(!response.ok)throw new Error(data.error?.message||'YouTube pieprasījums neizdevās');
  return data.items||[];
}
async function findYoutubeVideo(t,key){
  const items=await youtubeRequest('search',{
    part:'snippet',type:'video',videoEmbeddable:'true',maxResults:'5',
    q:t.artist+' '+t.title+' official audio'
  },key);
  const ids=items.map(x=>x.id?.videoId).filter(Boolean);
  if(!ids.length)return null;
  const videos=await youtubeRequest('videos',{part:'snippet,contentDetails,status',id:ids.join(',')},key);
  const title=normalizedTitle(t.title),artist=normalizedTitle(t.artist);
  return videos.find(v=>{
    const name=normalizedTitle(v.snippet?.title||'');
    return v.status?.embeddable&&durationSeconds(v.contentDetails?.duration)>=75&&
      title&&name.includes(title)&&artist&&name.includes(artist);
  })?.id||null;
}
$('generate').onclick=async()=>{
  const key=$('apiKey').value.trim(),first=Number($('fromYear').value),last=Number($('toYear').value);
  const status=$('generateStatus');
  if(!key){status.textContent='Ievadi YouTube Data API atslēgu.';return}
  if(!Number.isInteger(first)||!Number.isInteger(last)||first<1900||last>2026||first>last){
    status.textContent='Norādi derīgu gadu intervālu.';return;
  }
  $('generate').disabled=true;$('searchCatalog').disabled=true;
  let added=0,skipped=0;
  try{
    for(let d=Math.floor(first/10)*10;d<=last;d+=10){
      if(d!==Math.floor(first/10)*10)await new Promise(resolve=>setTimeout(resolve,1100));
      status.textContent='Meklē YouTube video · '+d+'. gadi';
      const lo=Math.max(first,d),hi=Math.min(last,d+9);
      const query='firstreleasedate:['+lo+'-01-01 TO '+hi+'-12-31] AND dur:[75000 TO 900000]';
      const params=new URLSearchParams({query,fmt:'json',limit:'25',offset:String(Math.floor(Math.random()*4)*25)});
      const response=await fetch('https://musicbrainz.org/ws/2/recording/?'+params);
      if(!response.ok)throw new Error('MusicBrainz nav pieejams');
      const data=await response.json();
      const candidates=shuffle(data.recordings||[]).filter(r=>r.title&&r['artist-credit']?.length&&/^\d{4}/.test(r['first-release-date']||'')&&Number(r['first-release-date'].slice(0,4))>=lo&&Number(r['first-release-date'].slice(0,4))<=hi);
      let matched=false;
      for(const r of candidates.slice(0,3)){
        const t={title:r.title,artist:r['artist-credit'].map(c=>(c.name||c.artist?.name||'')+(c.joinphrase||'')).join(''),year:r['first-release-date'].slice(0,4)};
        const id=await findYoutubeVideo(t,key);
        if(id&&!tracks.some(x=>x.id===id)){
          tracks.push({...t,id,src:null});added++;renderList();matched=true;break;
        }
      }
      if(!matched)skipped++;
    }
    if(added)savePlaylistDraft();
    status.textContent='Pievienotas '+added+' dziesmas. Neatrastas vai izlaistas desmitgades '+skipped+'. Pārbaudi sarakstu pirms spēles.';
  }catch(e){
    status.textContent='Meklēšana apstājās. Pievienotas '+added+' dziesmas. '+e.message;
  }finally{if(added)savePlaylistDraft();$('generate').disabled=false;$('searchCatalog').disabled=false}
};
