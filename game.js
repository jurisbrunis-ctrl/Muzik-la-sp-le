const modes=[
  {label:'Izpildītājs',color:'#b599ff',answer:t=>t.artist},
  {label:'Dziesmas nosaukums',color:'#66d9ef',answer:t=>t.title},
  {label:'Izdošanas gads',color:'#ffcb66',answer:t=>t.year},
  {label:'Izdošanas gads ±3 gadi',color:'#ff879f',answer:t=>`Pieņemamie gadi: ${Number(t.year)-3}–${Number(t.year)+3}`},
  {label:'Izdošanas desmitgade',color:'#76dfaa',answer:t=>`${Math.floor(Number(t.year)/10)*10}. gadi`}
];
let mode=null,revealed=false;
function begin(){
  stop();order=shuffle(tracks);index=0;screen('game');showRound();
}
function showRound(){
  stop();mode=null;revealed=false;
  const t=order[index];
  $('round').textContent=`DZIESMA ${index+1} / ${order.length}`;
  $('score').textContent='';
  $('timer').textContent='0:15';$('fill').style.width='0%';
  $('feedback').textContent='';$('answers').replaceChildren();
  $('next').hidden=true;$('check').hidden=false;$('check').disabled=false;
  $('check').textContent='Atklāt atbildi';$('play').hidden=false;$('external').hidden=!!t.src;
  resetYoutube();
  if(t.src){$('audio').src=t.src}else{
    $('audio').removeAttribute('src');
    $('yt').href=`https://www.youtube.com/watch?v=${t.id}&t=60s`;
  }
  const box=$('modes');box.replaceChildren();
  modes.forEach((m,i)=>{
    const b=document.createElement('button');b.type='button';
    b.textContent=m.label;b.style.background=m.color;b.style.color='#151323';
    b.style.border='3px solid transparent';
    b.onclick=()=>{
      if(revealed)return;
      mode=i;
      Array.from(box.children).forEach((el,j)=>{
        el.style.borderColor=j===i?'white':'transparent';
        el.setAttribute('aria-pressed',String(j===i));
      });
      $('check').disabled=false;
    };
    b.setAttribute('aria-pressed','false');box.append(b);
  });
}
$('check').onclick=()=>{
  if(revealed)return;
  stop();revealed=true;
  const t=order[index],box=$('answers');
  box.replaceChildren();
  for(const i of mode===3||mode===4?[0,1,2,mode]:[0,1,2]){
    const p=document.createElement('p');p.style.color=modes[i].color;
    p.style.fontWeight='700';p.textContent=modes[i].label+' — '+modes[i].answer(t);
    box.append(p);
  }
  $('feedback').textContent='Salīdzini savas atbildes. Izmanto izvēlētās kategorijas krāsu.';
  $('check').hidden=true;$('next').hidden=false;
  $('next').textContent=index===order.length-1?'Pabeigt spēli':'Nākamā dziesma';
};
$('next').onclick=()=>{
  index++;
  if(index>=order.length){stop();screen('finish');$('result').textContent=`Noklausītas ${order.length} dziesmas.`;}
  else showRound();
};
$('back').onclick=$('edit').onclick=()=>{stop();screen('setup')};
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
      width:'100%',height:'260',videoId:t.id,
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
              if(elapsed>=15)stop();
            },100);
          }else if(e.data===YT.PlayerState.PAUSED||e.data===YT.PlayerState.ENDED){
            clearInterval(clock);clock=null;$('stop').disabled=true;
          }
        },
        onError:()=>{stop();$('feedback').textContent='Šo video nevar atskaņot iegultajā atskaņotājā.'}
      }
    });
  }catch{$('feedback').textContent='Neizdevās ielādēt YouTube atskaņotāju.'}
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
fetch('./songs.json').then(r=>r.ok?r.json():[]).then(addYoutubeTracks).catch(()=>{});
$('export').onclick=()=>{
  const data=tracks.filter(t=>t.id).map(t=>({artist:t.artist,title:t.title,year:Number(t.year),url:'https://www.youtube.com/watch?v='+t.id}));
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='songs.json';a.click();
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
    status.textContent='Pievienotas '+added+' dziesmas. Neatrastas vai izlaistas desmitgades '+skipped+'. Pārbaudi sarakstu pirms spēles.';
  }catch(e){
    status.textContent='Meklēšana apstājās. Pievienotas '+added+' dziesmas. '+e.message;
  }finally{$('generate').disabled=false;$('searchCatalog').disabled=false}
};
