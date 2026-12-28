// The complete example is visible by default. Playback only changes this local illustration.
(() => {
 const media=document.querySelector('#design-process .publish-media');
 if(!media)return;
 const replay=media.querySelector('.chat-replay'), caption=replay.querySelector('span');
 const lines=[...media.querySelectorAll('[data-message]')];
 const typed=media.querySelector('.typing-value');
 const timers=new Set();
 const after=(delay,fn)=>{const id=setTimeout(()=>{timers.delete(id);fn()},delay);timers.add(id)};
 function finish(arrived=false){
   timers.forEach(clearTimeout);timers.clear();
   lines.forEach(line=>line.removeAttribute('data-waiting'));
   typed.textContent='';
   replay.removeAttribute('data-playing');media.removeAttribute('data-playing');
   replay.setAttribute('aria-label','Discord 대화 예시 다시 재생');
   caption.textContent='다시 재생';
   media.toggleAttribute('data-arrived',arrived);
 }
 function play(){
   if(replay.hasAttribute('data-playing'))return finish();
   media.removeAttribute('data-arrived');
   media.setAttribute('data-playing','');replay.setAttribute('data-playing','');
   caption.textContent='전체 보기';
   replay.setAttribute('aria-label','재생 중지하고 전체 대화 보기');
   lines.forEach(line=>line.setAttribute('data-waiting',''));
   const reveal=i=>{typed.textContent='';lines[i].removeAttribute('data-waiting')};
   typed.textContent=media.querySelector('.repo').textContent;
   after(850,()=>reveal(0));
   after(1750,()=>reveal(1));
   after(3850,()=>{typed.textContent='승인'});
   after(4670,()=>reveal(2));
   after(5390,()=>reveal(3));
   after(5680,()=>finish(true));
 }
 replay.hidden=false;
 replay.addEventListener('click',play);
 window.addEventListener('pagehide',()=>finish());
})();
