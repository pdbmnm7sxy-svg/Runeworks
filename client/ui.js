const $ = id => document.getElementById(id);
const dialog = $('modal');
let dismissible = true;
function modal(title, html, canClose = true) {
  dismissible = canClose;
  $('modal-title').textContent=title;
  $('modal-body').innerHTML=html;
  $('dismiss').hidden=!canClose;
  if(!dialog.open)dialog.showModal();
}
function closeModal(){if(dialog.open)dialog.close();}
dialog.addEventListener('cancel',e=>{if(!dismissible)e.preventDefault();});
$('dismiss').onclick=closeModal;
function loadout(){Meta.setup(Game.start);}
function refresh(){
  const v=Game.view();
  $('date').textContent=new Intl.DateTimeFormat('en',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(v.day+'T00:00:00Z'))+' · UTC';
  $('balance').textContent=Meta.state.currency;
  $('runs').textContent=Meta.state.runs;
  $('wins').textContent=Meta.state.wins;
  $('room').textContent='Chamber '+(v.active?v.room:1)+' / 3';
  $('steps').textContent=v.active?(v.limit-v.moves)+' steps left':'Vault preview';
  [...document.querySelectorAll('.progress i')].forEach((el,i)=>el.classList.toggle('on',i<(v.active?v.room:1)));
  const types={floor:['·','floor'],wall:['','wall'],relic:['◆','rune'],exit:['◎','gate'],hazard:['✶','fracture']};
  const board=$('board');
  if(!board.children.length)for(let i=0;i<49;i++){
    const tile=document.createElement('button');
    tile.type='button';tile.onclick=()=>Game.cell(i);board.append(tile);
  }
  v.tiles.forEach((tile,i)=>{
    const el=board.children[i], [glyph,label]=types[tile.type];
    el.className=['tile',tile.type,tile.player?'player':'',tile.marked?'marked':'',tile.selected?'selected':'',v.active&&tile.adjacent?'adjacent':''].join(' ');
    el.textContent=tile.player?'●':glyph;
    el.setAttribute('aria-label', (tile.player?'You on ':'')+label+', row '+(1+Math.floor(i/7))+', column '+(1+i%7));
    el.disabled=!v.active||v.phase!=='play';
  });
  $('expedition').innerHTML=v.active?
    '<div class="eyebrow">EXPEDITION LOADOUT</div><h2>'+v.tool+'</h2><p>The '+v.advisor+' · '+v.relics+'/'+v.required+' runes</p><button class="primary" id="tool">'+(v.mode==='tool'?'Cancel targeting':'Use '+v.tool+' · '+v.uses+' left')+'</button><div class="controls"><button onclick="Game.undo()">Undo</button><button onclick="Game.wait()">Wait</button><button id="return">End expedition</button>'+(v.phase==='boon'?'<button onclick="Game.boonMenu()">Choose a boon</button>':'')+'</div><div class="status" role="status"></div>'+(v.forecast&&v.room<3?'<p style="margin:10px 0 0">Next chamber boons · '+v.forecast+'</p>':''):
    '<div class="eyebrow">THE WORKSHOP</div><h2>Choose your tools.</h2><p>Collect the runes, reach the gate, and clear three chambers before your steps run out. Bring your Insight back to the Workshop after every run.</p><button class="primary" id="begin">Prepare expedition</button>';
  if(v.active){
    $('tool').onclick=Game.useTool;
    document.querySelector('.status').textContent=v.message||'Choose a neighboring tile.';
    $('return').onclick=()=>modal('Return to the Workshop?','<p style="margin-bottom:12px">You’ll earn Insight for this expedition.</p><button onclick="closeModal();Game.end()">End expedition</button> <button onclick="closeModal()">Keep exploring</button>');
  }else $('begin').onclick=loadout;
}
$('workshop').onclick=Meta.shop;
$('council').onclick=Meta.council;
$('archive').onclick=Meta.insights;
document.addEventListener('keydown',e=>{
  if(dialog.open||!Game.view().active)return;
  const dirs={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
  if(dirs[e.key]){e.preventDefault();Game.direction(...dirs[e.key]);}
});
refresh();
