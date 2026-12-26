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
  $('next').hidden=true;$('check').hidden=false;$('check').disabled=true;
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
  if(mode===null||revealed)return;
  stop();revealed=true;
  const t=order[index],m=modes[mode],box=$('answers');
  const p=document.createElement('p');p.style.color=m.color;
  p.style.fontWeight='700';p.textContent=m.label+' — '+m.answer(t);
  box.replaceChildren(p);
  $('feedback').textContent='Atzīmē savu atbildi izvēlētās kategorijas krāsā.';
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
