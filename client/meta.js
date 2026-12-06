window.Meta = (() => {
  const key = 'runeworks.workshop.v1';
  const tools = {
    Chisel:['Shape walls to change your route.','Sculptor','Architect','Quarryman'],
    Lens:['Reveal information hidden in the grid.','Oracle','Surveyor','Augur'],
    Hammer:['Break a room rule.','Ram','Breaker','Resonator'],
    Brush:['Paint a tile to change its type.','Fresco','Wash','Stencil'],
    Needle:['Swap the positions of two tiles.','Weaver','Seamstress','Spindle'],
    Mirror:['Duplicate a tile or effect.','Echo','Twin','Prism']
  };
  const people = {
    Architect:['Spatial modifiers','Preview the room layout.','Survey','Chisel','When a wall falls, the drawing changes. Keep the drawing.','The last wall slides into place. The Workshop finally has a door facing home.'],
    Logician:['Rule logic','One free undo each room.','Revision','Hammer','A correction is a second observation.','The Logician closes the ledger. For once, every proof ends with an open door.'],
    Gambler:['Risk and reward','Double the room reward for a perfect clear.','Precision','Needle','A clean room pays handsomely.','The Gambler sets one unmarked die on your bench. “Your turn to set the odds.”'],
    Historian:['Lore and utility','Earn extra Insight each expedition.','Patronage','Lens','I have kept a page for your next discovery.','The Historian turns the final page. The book bears your name on its spine.'],
    Cartographer:['Exploration','One extra tool charge each room.','Reserve','Mirror','Mark the places that surprised you.','Your maps meet at their edges. The Cartographer unrolls a single, complete atlas.']
  };
  const contracts = {Survey:'Preview the room layout.',Revision:'Gain one extra undo.',Precision:'Earn 2 extra Insight per perfect room.',Patronage:'Earn 3 extra Insight per run.',Reserve:'Gain one extra tool charge.'};
  const upgrades = {
    reroll:['Boon rerolls','Gain one additional boon reroll each run.',2,5],
    preview:['Boon forecast','See the next room’s boon pool.',1,6],
    carry:['Keepsake shelf','Carry one boon into the next room.',1,8],
    wall:['Chisel foundation','Start with a wall already placed.',1,5],
    slot:['Contract folio','Equip a fifth contract.',1,10]
  };
  const fresh={currency:0,runs:0,wins:0,bonds:{},upgrades:{},aspects:{},insights:[],selected:{tool:'Chisel',aspect:0,advisor:'Architect',contracts:[]}};
  let data={};
  try {data=JSON.parse(localStorage.getItem(key))||{}} catch {}
  const state=Object.assign({},fresh,data);
  let selection={...state.selected,contracts:[...state.selected.contracts]}, callback;
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
  const level=id=>Number(state.upgrades[id]||0);
  const bond=id=>Number(state.bonds[id]||0);
  const has=(tool,i)=>!i||(state.aspects[tool]||[]).includes(i);
  const cost=i=>i*3;
  const options=(items,current)=>items.map(([value,label])=>'<option value="'+value+'" '+(String(value)===String(current)?'selected':'')+'>'+esc(label)+'</option>').join('');
  function row(title,body,action=''){return '<div class="mw-row"><div><strong>'+esc(title)+'</strong><small>'+esc(body)+'</small></div>'+action+'</div>'}
  function button(label,cmd,disabled=false){return '<button type="button" '+(disabled?'disabled':'')+' onclick="'+cmd+'">'+esc(label)+'</button>'}
  const styles='<style>.mw{display:grid;gap:14px}.mw-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:9px 0;border-bottom:1px solid #8885}.mw small,.mw-row small{display:block;font-size:14px;line-height:1.45;margin-top:4px}.mw label{display:grid;gap:5px}.mw select{width:100%;font:inherit;background:#232b31;color:#fff;padding:8px;border:1px solid #758382;border-radius:5px}.mw button{cursor:pointer}.mw button:disabled{opacity:.5;cursor:default}.mw fieldset{border:1px solid #8885}.mw fieldset label{display:flex;align-items:center;margin:5px}.mw p{margin:0}.mw blockquote{margin:2px 0;padding:9px 14px;border-left:2px solid #ac8b58}.mw .mw-choices{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media(max-width:420px){.mw .mw-choices{grid-template-columns:1fr}}</style>';
  const show=(title,body)=>modal(title,styles+'<div class="mw">'+body+'</div>');
  function setup(cb){if(typeof cb==='function') callback=cb;renderSetup()}
  function renderSetup(){
    const {tool,aspect,advisor}=selection;
    const available=Object.keys(people).filter(a=>bond(a)>=2).map(a=>people[a][2]);
    const capacity=4+level('slot');
    show('Prepare an expedition','<div class="mw-choices"><label>Tool<select onchange="Meta.choose(\'tool\',this.value)">'+options(Object.keys(tools).map(t=>[t,t]),tool)+'</select></label><label>Aspect<select onchange="Meta.choose(\'aspect\',this.value)">'+options([0,1,2,3].map(i=>[i,i?tools[tool][i]+(has(tool,i)?'':' · '+cost(i)+' Insight'):'Standard']),aspect)+'</select></label></div><p>'+esc(aspect?(window.aspectDescriptions?.[tool]?.[aspect]||tools[tool][0]):tools[tool][0])+'</p>'+
      (has(tool,aspect)?'':button('Unlock for '+cost(aspect)+' Insight','Meta.unlock()',state.currency<cost(aspect)))+
      '<label>Consult an Advisor<select onchange="Meta.choose(\'advisor\',this.value)">'+options(Object.keys(people).map(a=>[a,'The '+a]),advisor)+'</select></label><p>'+people[advisor][1]+'</p>'+
      '<fieldset><legend>Contracts · '+selection.contracts.length+'/'+capacity+'</legend>'+(available.length?available.map(c=>'<label><input type="checkbox" onchange="Meta.toggle(\''+c+'\')" '+(selection.contracts.includes(c)?'checked':selection.contracts.length>=capacity?'disabled':'')+'>'+c+' · '+contracts[c]+'</label>').join(''):'Consult an Advisor twice to earn your first contract.')+'</fieldset>'+button('Begin expedition','Meta.depart()',!has(tool,aspect)));
  }
  function choose(k,v){selection[k]=k==='aspect'?Number(v):v;if(k==='tool')selection.aspect=0;renderSetup()}
  function toggle(c){selection.contracts=selection.contracts.includes(c)?selection.contracts.filter(x=>x!==c):[...selection.contracts,c].slice(0,4+level('slot'));renderSetup()}
  function unlock(){let {tool,aspect}=selection;if(has(tool,aspect)||state.currency<cost(aspect))return;state.currency-=cost(aspect);state.aspects[tool]=[...(state.aspects[tool]||[]),aspect];save();refresh();renderSetup()}
  function depart(){if(!has(selection.tool,selection.aspect)||typeof callback!=='function')return;state.selected={...selection,contracts:[...selection.contracts]};save();closeModal();callback({...state.selected,contracts:[...state.selected.contracts]})}
  function shop(){
    let n=Object.values(state.upgrades).reduce((a,b)=>a+b,0);
    show('Workshop','<p>'+['Cracked flagstones','Polished stone','Glowing runes'][n>=4?2:n>=1?1:0]+' · '+state.currency+' Insight</p>'+Object.entries(upgrades).map(([id,[name,desc,max,price]])=>{
      let l=level(id),p=price+l*3;return row(name+(max>1?' · '+l+'/'+max:''),desc,button(l===max?'Installed':p+' Insight',"Meta.buy('"+id+"')",l===max||state.currency<p))
    }).join('')+'<blockquote>The '+state.selected.advisor+' visits your bench. “'+people[state.selected.advisor][4]+'”</blockquote>');
  }
  function buy(id){const [, ,max,base]=upgrades[id],l=level(id),p=base+l*3;if(l>=max||state.currency<p)return;state.currency-=p;state.upgrades[id]=l+1;save();refresh();shop()}
  function council(){show('Advisor Council',Object.entries(people).map(([a,v])=>row('The '+a+' · '+bond(a)+' consultations',v[1]+' At 2 consultations earn '+v[2]+', at 4 unlock a '+v[3]+' Aspect, and at 6 complete their story.'+(bond(a)>=6?' '+v[5]:''))).join(''))}
  function insights(){show('Insight log',state.insights.length?state.insights.slice().reverse().map(s=>row(s,'Workshop archive')).join(''):'<p>Discoveries from your expeditions appear here.</p>')}
  function after(result){
    const {tool,advisor,won}=result, rooms=Number(result.rooms)||0,perfect=Number(result.perfect)||0;
    const equipped=result.contracts||state.selected.contracts;
    const gain=1+rooms*2+(won?3:0)+(advisor==='Historian'?2:0)+(advisor==='Gambler'?2*perfect:0)+(equipped.includes('Precision')?perfect*2:0)+(equipped.includes('Patronage')?3:0);
    state.currency+=gain;state.runs++;if(won)state.wins++;
    const visits=state.bonds[advisor]=bond(advisor)+1;
    const discoveries=[...(result.insights||[])];let unlock='';
    if(visits===2)unlock='Contract earned · '+people[advisor][2];
    if(visits===4){const t=people[advisor][3],i=[1,2,3].find(x=>!has(t,x));if(i){state.aspects[t]=[...(state.aspects[t]||[]),i];unlock='Aspect earned · '+tools[t][i]}else{state.currency+=3;unlock='Mastery award · +3 Insight'}}
    if(visits===6)unlock=people[advisor][5];
    if(unlock)discoveries.push(unlock);
    const novel=discoveries.filter((v,i,all)=>all.indexOf(v)===i&&!state.insights.includes(v));
    state.insights.push(...novel);save();refresh();
    const next=[1,2,3].find(i=>!has(tool,i));
    show('Expedition debrief',row(won?'Vault restored':'Returned to the Workshop',rooms+' rooms cleared · '+perfect+' perfect')+row('+'+gain+' Insight',state.currency+' Insight in your Workshop')+novel.map(v=>row('Discovery',v)).join('')+'<blockquote>The '+advisor+' says, “'+(perfect?'I marked that perfect route in my notebook.':rooms?'The passage you opened is on our map now.':people[advisor][4])+'”</blockquote>'+(next?'<p>'+tools[tool][next]+' · '+(state.currency>=cost(next)?'ready to unlock':(cost(next)-state.currency)+' more Insight')+'</p>':'')+button('Return to Workshop','closeModal();refresh()'));
  }
  return {state,setup,choose,toggle,unlock,depart,shop,buy,council,insights,after};
})();
