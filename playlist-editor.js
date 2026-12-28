let editingSongIndex=-1;
function draftKey(name){return 'music-quiz-playlist:'+location.pathname.replace(/[^/]*$/,'') +':v500:'+name}
function readPlaylistDraft(name){
  try{
    const raw=localStorage.getItem(draftKey(name));
    if(raw===null)return null;
    const data=JSON.parse(raw);
    return Array.isArray(data)?data:null;
  }catch{return null}
}
function playlistData(){
  return tracks.filter(t=>t.id).map(t=>({
    artist:t.artist,title:t.title,year:Number(t.year),
    url:'https://www.youtube.com/watch?v='+t.id,
    ...(t.kind==='film'?{kind:'film',music:t.music||'',source:t.source||''}:{})
  }));
}
function savePlaylistDraft(){
  if(!activePlaylist)return;
  try{
    localStorage.setItem(draftKey(activePlaylist),JSON.stringify(playlistData()));
    $('playlistStatus').textContent=tracks.length+' dziesmas. Izmaiņas saglabātas šajā pārlūkā.';
  }catch{
    $('playlistStatus').textContent='Pārlūks neļāva saglabāt izmaiņas. Lejupielādē saraksta failu.';
  }
}
function openSongEditor(i){
  const t=tracks[i];if(!t)return;
  editingSongIndex=i;
  $('editArtistLabel').textContent=t.kind==='film'?'Mūzikas autors':'Izpildītājs';
  $('editTitleLabel').textContent=t.kind==='film'?'Filma':'Dziesmas nosaukums';
  $('editYearLabel').textContent=t.kind==='film'?'Filmas izlaišanas gads':'Izdošanas gads';
  $('editArtist').value=t.artist;$('editTitle').value=t.title;$('editYear').value=t.year;
  $('editUrl').value=t.id?'https://www.youtube.com/watch?v='+t.id:'';
  $('editError').textContent='';$('songEditor').showModal();
}
$('cancelEdit').onclick=()=>$('songEditor').close();
$('editSongForm').onsubmit=e=>{
  e.preventDefault();
  const t=tracks[editingSongIndex];if(!t){$('songEditor').close();return}
  const artist=$('editArtist').value.trim(),title=$('editTitle').value.trim();
  const url=$('editUrl').value.trim(),id=youtubeId(url);
  if(!artist||!title||(url&&!id)||(!url&&!t.src)){
    $('editError').textContent='Norādi izpildītāju, nosaukumu un derīgu YouTube saiti.';return;
  }
  if(id&&t.src){URL.revokeObjectURL(t.src);t.src=null}
  t.artist=artist;t.title=title;t.year=$('editYear').value;t.id=id;
  $('songEditor').close();editingSongIndex=-1;renderList();savePlaylistDraft();
};
$('restore').onclick=()=>{
  if(!activePlaylist)return;
  if(!confirm('Atjaunot publicēto sarakstu un dzēst šī pārlūka saraksta izmaiņas?'))return;
  const name=activePlaylist;
  try{localStorage.removeItem(draftKey(name))}catch{}
  loadPlaylist(name);
};
