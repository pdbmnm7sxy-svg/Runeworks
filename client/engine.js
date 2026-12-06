window.Game = (() => {
  const N = 7;
  const today = () => new Date().toISOString().slice(0,10);
  const adj = (i,j) => Math.abs(i%N-j%N) + Math.abs((i/N|0)-(j/N|0)) === 1;
  const near = i => Array.from({length:N*N},(_,j)=>j).filter(j=>adj(i,j));
  function random(seed) {
    let s = 2166136261;
    for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0),16777619);
    return () => { s = (Math.imul(1664525,s)+1013904223)>>>0; return s/4294967296; };
  }
  function shuffled(items,rnd) {
    const a = [...items];
    for(let i=a.length-1;i>0;i--) {const j=Math.floor(rnd()*(i+1)); [a[j],a[i]]=[a[i],a[j]];}
    return a;
  }
  function route(board,start,end) {
    const q=[[start]], seen=new Set([start]);
    for(const path of q) {
      const i=path[path.length-1]; if(i===end) return path;
      for(const j of near(i)) if(!seen.has(j)&&board[j]!=='wall'){seen.add(j);q.push([...path,j]);}
    }
    return [];
  }
  function generate(day,room) {
    const rnd=random(day+'/'+room), board=Array(49).fill('wall'), visited=new Set();
    const start=0, end=48;
    function carve(i) {
      visited.add(i); board[i]='floor';
      const x=i%7,y=Math.floor(i/7);
      for(const [dx,dy] of shuffled([[2,0],[-2,0],[0,2],[0,-2]],rnd)){
        const a=x+dx,b=y+dy,j=b*7+a;
        if(a>=0&&a<7&&b>=0&&b<7&&!visited.has(j)){board[(i+j)/2]='floor';carve(j);}
      }
    }
    carve(start);
    const path=route(board,start,end), required=room===1?1:2;
    for(let n=1;n<=required;n++) board[path[Math.floor((path.length-1)*n/(required+1))]]='relic';
    board[end]='exit';
    const floors=shuffled(board.map((type,i)=>type==='floor'&&i!==start?i:-1).filter(i=>i>=0),rnd);
    for(const i of floors.slice(0,room+2)) board[i]='hazard';
    const hidden=floors.slice(0,room);
    return {board,start,end,required,hidden,limit:path.length+3+path.filter(i=>board[i]==='hazard').length,par:path.length-1+path.filter(i=>board[i]==='hazard').length};
  }
  let g={}, previous, preview=true;
  function openRoom(n) {
    const spec=generate(g.day,n);
    Object.assign(g,spec,{room:n,player:spec.start,moves:0,relics:0,uses:0,mode:'move',pick:null,undos:0,hits:0,decay:[],placed:[],peek:[],message:'Collect the '+(spec.required===1?'rune':'runes')+' and reach the gate.',phase:'play'});
    roomBonuses(); previous=null;
  }
  function initialize(o) {
    g={day:today(),tool:'Chisel',aspect:0,advisor:'Architect',contracts:[],...o,active:true,rooms:0,perfect:0,insights:[],boons:[],carry:[],rerolls:1};
    g.advisor=g.advisor.replace(/^The /,'');
    openRoom(1);
  }
  function start(o) {preview=false;initialize(o);g.rerolls=1+upgrade('reroll');refresh();}
  function hint(msg){g.message=msg;refresh();}
  function log(msg){if(!g.insights.includes(msg))g.insights.push(msg);}
  function snap(){previous=JSON.stringify(g);}
  function end(won=false){
    if(!g.active||preview)return;
    g.active=false;g.phase='ended';g.mode='move';refresh();
    Meta.after({rooms:g.rooms,perfect:g.perfect,tool:g.tool,advisor:g.advisor,contracts:g.contracts,insights:g.insights,won:won===true});
  }
  function spend(n){
    g.moves+=n;
    for(const d of g.decay)if(d.until<=g.moves&&g.board[d.i]==='wall')g.board[d.i]='floor';
    g.decay=g.decay.filter(d=>d.until>g.moves);
    if(g.moves>=g.limit)return end(false);
    refresh();
  }
  function live(){return !preview&&g.active&&g.phase==='play';}
  function arrive(i,cost=1){
    g.player=i;const tile=g.board[i];
    if(tile==='relic'){g.relics++;g.board[i]='floor';log('A rune unseals the chamber gate.');g.message='Rune recovered.';}
    if(tile==='hazard'){
      g.hidden=g.hidden.filter(j=>j!==i);
      if(g.shield>0){g.shield--;g.message='Ward absorbed the fracture.';}
      else if(g.placed.some(j=>g.board[j]==='wall'&&adj(i,j))){g.message='A chiseled wall braced this fracture.';log('Placed walls brace adjacent fractures.');}
      else{cost++;g.hits++;g.message='Fracture crossed. One extra step spent.';}
    }
    if(tile==='exit'&&g.relics>=g.required&&g.moves+cost<=g.limit){
      g.moves+=cost;g.rooms++;if(g.moves<=g.par&&g.hits===0)g.perfect++;
      if(g.room===3)return end(true);
      g.phase='boon';g.mode='move';previous=null;refresh();return boonMenu();
    }
    spend(cost);
  }
  function cell(i){
    if(!live()||!Number.isInteger(i)||i<0||i>=49)return;
    if(g.mode==='tool')return target(i);
    if(!adj(g.player,i))return hint('Move to a neighboring tile. Use the tool to target distant tiles.');
    if(g.board[i]==='wall')return hint('Stone blocks the way.');
    if(g.board[i]==='exit'&&g.relics<g.required)return hint('The gate needs every rune.');
    snap();g.message='';arrive(i);
  }
  function direction(dx,dy){if(live()){const i=g.player+dx+dy*7;if(i>=0&&i<49&&adj(g.player,i))cell(i);}}
  function wait(){if(live()){snap();g.message='You waited one step.';spend(1);}}
  function undo(){
    if(!live())return;
    const allowance=Number(g.advisor==='Logician')+Number(g.contracts.includes('Revision'))+Number(has('Second Thought'));
    if(!allowance)return hint('Consult the Logician or equip Revision to undo an action.');
    if(!previous||g.undos>=allowance)return hint('No undo available.');
    const used=g.undos;g=JSON.parse(previous);g.undos=used+1;previous=null;g.mode='move';g.pick=null;hint('Previous action undone.');
  }
  const aspects = {
    Chisel:['Place or remove a wall.','Place two walls per charge. Walls decay after three steps.','Carry a placed wall into the next room.','Removing a wall reveals nearby fractures.'],
    Lens:['Reveal hidden fractures and see the next two steps.','Trace the entire route to the next objective.','Reveal fractures and ward the next hit.','Reveal fractures and gain one step.'],
    Hammer:['Break a wall or leap across a fracture.','Leap to an empty square two tiles away.','Break a wall and open an adjacent interior wall.','Break a wall and reveal fractures.'],
    Brush:['Paint a fracture into safe floor.','Clean every fracture beside the target.','Gain two steps when cleaning a fracture.','Paint a floor tile into a protective wall.'],
    Needle:['Swap any two tiles except the gate and your tile.','Reveal fractures when swapping.','Gain a ward after swapping.','Gain a step after swapping.'],
    Mirror:['Copy a floor, fracture or wall onto another tile.','Copy the tile onto up to two adjacent floor tiles.','Copy a relic without destroying the original.','Gain a ward when copying.']
  };
  window.aspectDescriptions=aspects;
  const gifts={
    'Long Stride':'Gain three extra steps in this room.',
    'Stone Ward':'Ignore the next two fracture penalties.',
    'Spare Charge':'Gain an extra tool charge.',
    'Second Thought':'Undo one additional action.',
    'Lantern':'Reveal every fracture.',
    'Rune Magnet':'Start with one rune collected.'
  };
  const signature={Architect:'Stone Ward',Logician:'Second Thought',Gambler:'Rune Magnet',Historian:'Lantern',Cartographer:'Spare Charge'};
  const upgrade = key => Meta.state.upgrades[key] || 0;
  const has = boon => g.boons.includes(boon);
  function pool(room,roll=0) {
    const favored=signature[g.advisor];
    const picks=shuffled(Object.keys(gifts).filter(x=>x!==favored),random(g.day+'/boon/'+room+'/'+roll));
    return roll===0?[favored,...picks.slice(0,2)]:picks.slice(0,3);
  }
  function roomBonuses(){
    g.uses=2+(g.advisor==='Cartographer'?1:0)+Number(g.contracts.includes('Reserve'))+Number(has('Spare Charge'));
    g.shield=has('Stone Ward')?2:0;
    if(has('Long Stride'))g.limit+=3;
    if(has('Lantern')||g.advisor==='Architect'||g.contracts.includes('Survey'))g.hidden=[];
    if(has('Rune Magnet')){
      const i=g.board.indexOf('relic');if(i>=0){g.board[i]='floor';g.relics++;}
    }
    const candidates = [...g.carry];
    if(g.tool==='Chisel'&&upgrade('wall')) {
      const critical=route(g.board,g.player,g.end);
      const i=g.board.findIndex((tile,index)=>tile==='floor'&&index!==g.player&&!critical.includes(index));
      if(i>=0)candidates.push(i);
    }
    const critical=route(g.board,g.player,g.end);
    for(const i of candidates)if(g.board[i]==='floor'&&!critical.includes(i)){g.board[i]='wall';g.placed.push(i);}
    g.carry=[];
  }
  function boonMenu(){
    const options=pool(g.room+1,g.roll||0);
    modal('Choose a boon', '<div class="boons">'+options.map((name,i)=>'<button onclick="Game.boon('+i+')"><strong>'+name+'</strong><span>'+gifts[name]+'</span></button>').join('')+'</div><button onclick="Game.reroll()" '+(g.rerolls?'':'disabled')+'>Reroll · '+g.rerolls+' left</button>',false);
  }
  function boon(i){
    if(g.phase!=='boon')return;
    const selection=pool(g.room+1,g.roll||0)[i];
    if(!selection)return;
    if(g.tool==='Chisel'&&g.aspect===2)g.carry=g.placed.slice(-1);
    g.boons=upgrade('carry')?[...new Set([selection,...g.boons.slice(0,1)])]:[selection];
    g.roll=0;closeModal();openRoom(g.room+1);refresh();
  }
  function reroll(){if(g.phase==='boon'&&g.rerolls){g.rerolls--;g.roll=(g.roll||0)+1;boonMenu();}}
  function useTool(){
    if(!live())return;
    if(g.mode==='tool'){g.mode='move';g.pick=null;return hint('Choose a neighboring tile to move.');}
    if(!g.uses)return hint('No tool charges remain.');
    if(g.tool==='Lens'){
      snap();g.uses--;g.hidden=[];
      const goal=g.relics<g.required?g.board.indexOf('relic'):g.end;
      const path=route(g.board,g.player,goal);g.peek=g.aspect===1?path.slice(1):path.slice(1,3);
      if(g.aspect===2)g.shield++;
      if(g.aspect===3)g.limit++;
      log('The Lens reveals fractures hidden under apparently safe floor.');
      return hint('Fractures revealed. Gold tiles mark your route.');
    }
    g.mode='tool';g.pick=null;hint(aspects[g.tool][g.aspect]);
  }
  function finishTool(keepTargeting=false){
    g.uses--;g.mode=keepTargeting&&g.uses?'tool':'move';g.pick=null;g.peek=[];
    return hint('Tool used. '+(g.mode==='move'?'Choose a neighboring tile to move.':'Choose another target.'));
  }
  function setWall(i) {
    g.board[i]='wall';
    if(!g.placed.includes(i))g.placed.push(i);
    if(g.tool==='Chisel'&&g.aspect===1)g.decay.push({i,until:g.moves+3});
  }
  function change(i,type){
    g.board[i]=type;
    g.hidden=g.hidden.filter(j=>j!==i);
    g.placed=g.placed.filter(j=>j!==i);
    g.decay=g.decay.filter(d=>d.i!==i);
  }
  function target(i){
    const type=g.board[i], tool=g.tool, a=g.aspect;
    if(i===g.player||type==='exit')return hint('Choose a tile other than your position or the gate.');
    if(tool==='Chisel'){
      if(type!=='wall'&&type!=='floor')return hint('Choose a wall or a floor tile.');
      snap();
      if(type==='wall'){
        change(i,'floor');
        if(a===3)g.hidden=g.hidden.filter(j=>!adj(i,j));
      }else{
        setWall(i);
        if(a===1){
          const other=near(i).find(j=>j!==g.player&&g.board[j]==='floor'&&!route(g.board,g.player,g.end).includes(j));
          if(other!==undefined)setWall(other);
        }
      }
      return finishTool();
    }
    if(tool==='Hammer'){
      const leap=a===1&&type==='floor'&&near(g.player).some(j=>adj(j,i));
      if(type!=='wall'&&type!=='hazard'&&!leap)return hint('Choose a wall or fracture'+(a===1?' or an empty floor exactly two tiles away.':'.'));
      snap();
      if(leap){g.uses--;g.mode='move';g.pick=null;return arrive(i);}
      change(i,'floor');
      if(a===2){const next=near(i).find(j=>g.board[j]==='wall');if(next!==undefined)change(next,'floor');}
      if(a===3){g.hidden=[];log('The Resonator exposes fractures as it breaks stone.');}
      return finishTool();
    }
    if(tool==='Brush'){
      if(type!=='hazard'&&!(a===3&&type==='floor'))return hint('Choose a fracture'+(a===3?' or floor.':'.'));
      snap();
      if(type==='floor'){setWall(i);}
      else{
        change(i,'floor');
        if(a===1)near(i).filter(j=>g.board[j]==='hazard').forEach(j=>change(j,'floor'));
        if(a===2)g.limit+=2;
      }
      return finishTool();
    }
    if(g.pick===null){
      if(tool==='Mirror'&&type==='relic'&&a!==2)return hint('The Twin Aspect can copy relics.');
      g.pick=i;return hint('Choose a destination tile.');
    }
    if(i===g.pick){g.pick=null;return hint('Target cleared. Choose the first tile.');}
    const j=g.pick, src=g.board[j];
    if(tool==='Mirror'&&(type==='relic'||(src==='relic'&&type!=='floor')))return hint('Choose a destination that preserves existing relics.');
    snap();
    if(tool==='Needle'){
      change(i,src);change(j,type);
      if(a===1)g.hidden=[];
      if(a===2)g.shield++;
      if(a===3)g.limit++;
    }else{
      change(i,src);
      if(a===1){
        const other=near(i).find(k=>k!==j&&k!==g.player&&g.board[k]==='floor'&&!route(g.board,g.player,g.end).includes(k));
        if(other!==undefined)change(other,src);
      }
      if(a===3)g.shield++;
    }
    return finishTool();
  }
  function view(){
    return {...g,tiles:g.board.map((type,i)=>({
      type:g.hidden.includes(i)?'floor':type,player:i===g.player,
      marked:g.peek.includes(i),selected:g.pick===i,adjacent:adj(g.player,i)
    })),active:!preview&&g.active,forecast:upgrade('preview')||g.advisor==='Architect'?pool(g.room+1).join(' · '):''};
  }
  initialize({});
  return {start,view,cell,direction,wait,undo,end,useTool,boon,reroll,boonMenu};
})();
