// The map is rolled once per run. Only its public categories are rendered.
function sample(seed,items){
 const r=rng(seed),list=items.slice()
 for(let i=list.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 return list
}
// Indices refer to residents within a region. Each column draws from a
// distinct pair of recipes, so even switching lanes cannot repeat a hunt.
const openingForms=[[0],[1],[2],[0,1],[0,2],[1,2]]
const huntForms=[
 [0,0,0,0],[1,1,1,1],[2,2,2,2],[0,0,1,2],[0,1,1,2],[0,1,2,2],
 [6],[7],[6,7],[6,6],[7,7],[3,4],[3,5],[4,5],[3,4,5],
 [0,0,5],[1,1,3],[2,2,4],[0,4,6],[1,5,7],[2,3,7],[3,6],[4,7],[5,6]
]
// Deliberate exceptions only. Guests never enter the random resident pool.
const alliances=[
 {name:'Nursery tide',ids:[36,37]}, // Foam Ray guards the kelp mite
 {name:'Glass garden',ids:[38,0,7]},   // nurse behind a shell
 {name:'Furnace choir',ids:[16,38,40]}, // shell and group healing
 {name:'Last embers',ids:[24,40,23]}   // revivals feed Black Sun
]
// Retain the exact generator for compact v8 save links.
function legacyMap(run){
 // Mix neighboring seed values before drawing the first lane.
 const random=rng(Math.imul(run.seed^0x4731bd83,2654435761)),waters=[]
 const pick=list=>list[Math.floor(random()*list.length)]
 const bonusCamps=sample(run.seed+65,[0,1,2,3]).slice(0,2)
 for(const [z,region] of regions.entries()){
  const start=firstNode(z,run),length=legacyEnds[z]-start+1
  const lanes=[0,1,2,3,4],isolated=random()<.085?pick([0,4]):-1
  const danger=pick(lanes),safe=(danger+2)%5
  const forms=sample(run.seed+z*977,huntForms)
  const elites=sample(run.seed+z*733,region.elites)
  const boss=pick(region.bosses)
  // At least one bridge across each non-isolated boundary. Other steps
  // continue straight, with a few extra one-way crossings.
  const bridges=sample(run.seed+z*613,[2,3,4,5,6,7,8,9])
  const guestStep=pick([4,5,7,8]),guestLane=pick(lanes)
  const echoLane=pick(lanes),rareLane=pick(lanes)
  const events=eventPools[z].filter(id=>id!==13)
  for(let j=0;j<length;j++){
   const n=start+j,last=n===legacyEnds[z]
   const column=[]
   for(const lane of (last||n===1?[2]:lanes)){
    let from=n===1?[]:last?lanes.slice():waters.at(-1).length===1?[2]:[lane]
    const node={lane,from,x:4+j*92/(length-1),y:last||n===1?50:10+20*lane+(random()-.5)*6}
    column.push(node)
    if(last){Object.assign(node,{type:'boss',ids:[boss]});continue}
    if(j<2){
     const form=openingForms[j*3+Math.floor(random()*3)]
     Object.assign(node,{type:'hunt',easy:true,ids:form.map(i=>region.residents[i])})
     continue
    }
    const step=j+1,eliteSlot=[4,7,10].indexOf(step)
    if(z===3&&j===5&&lane===echoLane){
     Object.assign(node,{type:'find',event:13,challenger:pick(regions[0].bosses)})
    }else if(eliteSlot>=0&&(lane===danger||lane===(danger+1+eliteSlot)%5&&lane!==safe)){
     const id=elites[eliteSlot]
     const escort=({42:1,44:6,48:0,46:2,25:0,29:1})[id]
     Object.assign(node,{type:'elite',ids:escort==null?[id]:[id,region.residents[escort]]})
    }else if(j===length-2&&(lane===safe||lane===(safe+1)%5)||j===5&&lane===safe&&bonusCamps.includes(z)){
     node.type='camp'
    }else if((j===4||j===8)&&lane===(safe+(j===4?1:0))%5){
     node.type='shop'
    }else if(j===7&&lane===rareLane&&random()<.48){
     Object.assign(node,{type:'rare',event:8})
    }else if(j===guestStep&&lane===guestLane&&random()<.6){
     Object.assign(node,{type:'hunt',ids:alliances[z].ids,link:alliances[z].name})
    }else if(events.length&&(j===2||random()<(lane===safe?.27:.14))){
     const event=pick(events.filter(id=>id!==10||step>=4))
     events.splice(events.indexOf(event),1)
     Object.assign(node,{type:'find',event})
    }else{
     const recipe=forms[2*(j-3)+Number(lane===danger||random()<.48)]
     Object.assign(node,{type:'hunt',ids:recipe.map(i=>region.residents[i])})
    }
   }
   if(!last&&j>=2){
    for(let a=0;a<4;a++){
     if(a===isolated||a+1===isolated)continue
     if(j!==bridges[a]&&random()>.13)continue
     const b=a+1
     if(random()<.5)column[a].from.push(b)
     else column[b].from.push(a)
    }
   }
   waters.push(column)
  }
 }
 return waters
}
const mapWeights={hunt:53,find:22,camp:12,elite:8,shop:5}
function eliteGroup(region,id){
 return [id,...formations[id]||[]]
}
function legacyEliteGroup(region,id){
 const escort=({42:1,44:6,48:0,46:2,25:0,29:1})[id]
 return escort==null?[id]:[id,region.residents[escort]]
}
const firstEliteStep=(version=runVersion)=>version>=15?5:version>=13||version<9?4:version===9?5:6
// Account for lost eligibility after an Elite so realized frequency rises by ~60%.
function eliteChance(depth,version=runVersion){
 if(!depth)return .08
 // Account for sibling and parent exclusions while preserving old seeds.
 return version>=15 ? .1385 : version>=13 ? .1335 : .12
}
function rollRoomType(choices,run,roll){
 // Keep the top 5% of the same roll for an eligible shop, even on node 2.
 // The elite band stays at the low end. Other rooms split the remainder.
 const shop=run.version>=14&&choices.some(([type])=>type==='shop')?mapWeights.shop/100:0
 if(shop){
  if(roll>=1-shop)return 'shop'
  choices=choices.filter(([type])=>type!=='shop')
 }
 let remaining=1-shop
 // Older save links need the original weighted roll and random stream.
 if((run.version??11)>=11&&choices.some(([type])=>type==='elite')){
  const chance=eliteChance(run.depth,run.version)
  if(roll<chance||choices.length===1)return 'elite'
  // Reuse the remainder of this roll for the other legal room types.
  roll-=chance
  remaining-=chance
  choices=choices.filter(([type])=>type!=='elite')
 }
 let ticket=roll/remaining*choices.reduce((sum,[,w])=>sum+w,0)
 return choices.find(([,w])=>(ticket-=w)<0)[0]
}
// Version 15: independent random streams for topology, rooms, encounters and art.
function tracePaths(random,z){
 const columns=Array.from({length:13},()=>new Map())
 const pick=list=>list[Math.floor(random()*list.length)]
 let first
 for(let pass=0;pass<6;pass++){
  let y=Math.floor(random()*(pass===1?6:7))
  if(pass===1&&y>=first)y++
  if(!pass)first=y
  for(let x=0;x<13;x++){
   const here=columns[x],next=columns[x+1]
   if(!here.has(y))here.set(y,{lane:y,from:z&&x===0?[3]:[]})
   if(!next)break
   // A diagonal conflicts only with its mirror ending in the current lane.
   const candidates=[y-1,y,y+1].filter(v=>v>=0&&v<7&&(v===y||!next.get(y)?.from.includes(v)))
   const dest=pick(candidates)
   if(!next.has(dest))next.set(dest,{lane:dest,from:[]})
   const parents=next.get(dest).from
   if(!parents.includes(y))parents.push(y)
   y=dest
  }
 }
 const grid=columns.map(col=>[...col.values()].sort((a,b)=>a.lane-b.lane))
 grid.push([{lane:3,from:grid[12].map(n=>n.lane)}])
 return grid
}
function fillRooms(grid,run,random){
 const fixed={0:'hunt',6:'treasure',12:'camp',13:'boss'}
 const weights=Object.entries(mapWeights)
 for(const [x,type] of Object.entries(fixed))for(const node of grid[x])node.type=type
 // Solve independent intervals between fixed columns. A forced third sibling
 // may require revisiting a parent's type, including in the previous column.
 for(const start of [1,7]){
  const jobs=[]
  for(let x=start;x<start+5;x++){
   const order=sample(Math.floor(random()*4294967296),grid[x])
   const legal=weights.filter(([type])=>!(x<4&&(type==='elite'||type==='camp')||x===11&&type==='camp'))
   for(const [i,node] of order.entries()){
    const parents=grid[x-1].filter(p=>node.from.includes(p.lane))
    const siblings=order.slice(0,i).filter(n=>n.from.some(y=>node.from.includes(y)))
    jobs.push({node,parents,siblings,legal})
   }
  }
  function assign(i){
   if(i===jobs.length)return true
   const {node,parents,siblings,legal}=jobs[i]
   const choices=legal.filter(([t])=>!siblings.some(n=>n.type===t)&&
    (t==='hunt'||t==='find'||!parents.some(n=>n.type===t)))
   while(choices.length){
    const type=choices.length===1?choices[0][0]:rollRoomType(choices,run,random())
    node.type=type
    if(assign(i+1))return true
    choices.splice(choices.findIndex(([t])=>t===type),1)
   }
   return false
  }
  if(!assign(0))return false
 }
 return true
}
function organicMap(run){
 const waters=[]
 for(const [z,region] of regions.entries()){
  const seed=Math.imul(run.seed^0x4731bd83,2654435761)+z*7919
  const paths=rng(seed),rooms=rng(seed^0x15baceda),art=rng(seed^0x64bcde43),content=rng(seed^0x431a5c9e)
  const pick=list=>list[Math.floor(content()*list.length)]
  let grid
  do{grid=tracePaths(paths,z)}while(!fillRooms(grid,run,rooms))
  const forms=sample(run.seed+z*977,huntForms)
  const guest=pick(grid[pick([4,5,7,8,9,10])])
  const jitter=()=>(art()-.5)*.3
  for(const [x,col] of grid.entries())for(const node of col){
   node.x=4+(x+(x===13?0:jitter()))*92/13
   node.y=x===13?50:8+(node.lane+jitter())*14
   if(!x)Object.assign(node,openingFight(run,z,0))
   else if(node.type==='boss')node.ids=[pick(region.bosses)]
   else if(node.type==='elite')node.ids=eliteGroup(region,pick(region.elites))
   else if(node.type==='hunt'||node.type==='find'){
    if(node===guest)Object.assign(node,{ids:alliances[z].ids,link:alliances[z].name})
    else node.ids=forms[2*x+Math.floor(content()*2)].map(i=>region.residents[i])
   }
  }
  waters.push(...grid)
 }
 return waters
}
function buildMap(run){
 if(run.version>=15)return organicMap(run)
 if(run.version<9)return legacyMap(run)
 // Compact saves reconstruct the original map, including its random rolls.
 const previousRules=run.version===9,treasureStep=previousRules?6:7
 const random=rng(Math.imul(run.seed^0x4731bd83,2654435761)),waters=[]
 const pick=list=>list[Math.floor(random()*list.length)]
 const lanes=[0,1,2,3,4]
 for(const [z,region] of regions.entries()){
  const isolated=random()<.085?pick([0,4]):-1
  const bridges=sample(run.seed+z*613,[3,4,5,6,7,8,9,10,11])
  const forms=sample(run.seed+z*977,huntForms)
  const guestStep=pick([5,previousRules?7:6,8,9,10,11]),guestLane=pick(lanes)
  for(let step=1;step<=13;step++){
   const single=step===1||step===13,previous=waters.at(-1)
   const column=(single?[2]:lanes).map(lane=>({
    lane,from:!previous?[]:previous.length===1?[2]:single?lanes.slice():[lane],
    x:4+(step-1)*92/12,y:single?50:10+20*lane+(random()-.5)*6
   }))
   // Complete all links before testing parent and sibling constraints.
   if(step>=3&&!single)for(let i=0;i<4;i++){
    if(i===isolated||i+1===isolated||step!==bridges[i]&&random()>.13)continue
    if(random()<.5)column[i].from.push(i+1)
    else column[i+1].from.push(i)
   }
   const shopParents=new Set()
   for(const node of sample(Math.floor(random()*4294967296),column)){
    if(step===1)node.type='hunt'
    else if(step===treasureStep)node.type='treasure'
    else if(step===12)node.type='camp'
    else if(step===13)Object.assign(node,{type:'boss',ids:[pick(region.bosses)]})
    else{
     const parents=previous.filter(p=>node.from.includes(p.lane))
     const choices=Object.entries(mapWeights).filter(([type])=>{
      if(type==='hunt'||type==='find')return true
      if(type==='camp'&&step===11)return false
      if((type==='elite'||type==='camp'&&!previousRules)&&step<firstEliteStep(run.version))return false
      if(type==='shop'&&node.from.some(i=>shopParents.has(i)))return false
      return !parents.some(p=>p.type===type)
     })
     node.type=rollRoomType(choices,run,random())
     if(node.type==='shop')node.from.forEach(i=>shopParents.add(i))
     if(node.type==='elite')node.ids=eliteGroup(region,pick(region.elites))
    }
    if(node.type==='hunt'||node.type==='find'){
     const guest=step===guestStep&&node.lane===guestLane
     node.ids=guest?alliances[z].ids:forms[2*(step-1)+Math.floor(random()*2)].map(i=>region.residents[i])
     if(guest)node.link=alliances[z].name
     if(step===1)Object.assign(node,openingFight(run,z,0))
    }
   }
   waters.push(column)
  }
 }
 return waters
}
function openingFight(run,z,wins){
 const recipe=sample(run.seed+z*317,openingForms)[wins]
 return {easy:true,ids:recipe.map(i=>regions[z].residents[i])}
}
function isOpening(){return S.version>=9&&S.floorWins<(zone()===0?3:2)}
// Only entry into a hunt consumes a ticket. Legacy routes retain their recipes.
const schools=[
 [[[35],[1],[35,2],[1,2]],[[0,3],[4,5],[36,1],[5],[0,4],[35,1,2],[1,1],[2,3],[36,5]]],
 [[[10],[37,8],[37,10],[8,10]],[[7,38],[9,7],[39,37,38],[6,10,8],[7],[7,7],[38,6,37],[9,10],[39,8]]],
 [[[40],[15],[15,12],[40,15]],[[16,13],[14,13],[11,17],[11,14],[16,17],[12,15,17],[40,16],[13],[12,11,16]]],
 [[[22],[41,18],[41,22],[18,22]],[[23],[23,24],[23,23],[19,20],[19,21],[18,21,24],[22,18,20],[41,18,21],[21,20]]]
]
schools.forEach((p,z)=>p[1].push(alliances[z].ids))
function nextSchool(run,z,easy){
 const key=z*2+Number(!easy),bag=run.schools[key]??={round:0,left:[]}
 const pool=schools[z][+!easy]
 if(!bag.left.length){
  bag.left=sample(Math.imul(run.seed^Math.imul(key+1,7919)^Math.imul(++bag.round,104729),2654435761),pool.map((_,i)=>i))
  if(bag.left.at(-1)===bag.last)bag.left.unshift(bag.left.pop())
 }
 bag.last=bag.left.pop()
 return {ids:pool[bag.last],easy,link:!easy&&bag.last===9?alliances[z].name:null}
}
function hunt(node){
 if(S.schools&&!busy){
  const battle=nextSchool(S,zone(),isOpening())
  return fight(battle.ids,battle)
 }
 const battle=isOpening()?openingFight(S,zone(),S.floorWins):node
 fight(battle.ids,battle)
}
function roomOutcome(streak,roll){
 if(roll<.03)return 'shop'
 if(roll<.05)return 'treasure'
 return roll<Math.min(100,15+10*streak)/100?'hunt':'find'
}
function treasure(){
 S.treasureDNA=rollRun()<.5?5+zone()+Math.floor(rollRun()*(11-zone())):0
 S.treasureDNA=dnaDrop(S.treasureDNA)
 S.dna+=S.treasureDNA
 S.rank='Hunt'
 offerAdaptation()
}
const floorBoss=()=>S.secondBoss?S.id:S.waters[floorEnd(zone())-1][0].ids[0]
const nodeNames={treasure:"Treasure",rare:'Rare discovery',hunt:'Hunt',elite:'Elite combat',find:'Event',camp:'Thermal Spring',shop:'Shop',boss:'Boss'}
const nodeShapes={
 treasure:'M2 10l3-6h14l3 6v10H2z M2 10h20 M10 10v4h4v-4',
 rare:'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z',
 hunt:'M3 3l4 1 12 13-2 2L4 7z M4 21l4-4m-5-1 5 5M21 3l-4 1-3 4 2 2 4-3zM10 14l-3 3m14-1-5 5m2-3 3 3',
 elite:'M12 1l3 5 6-2-1 8-8 10-8-10-1-8 6 2z M8 10l4 6 4-6-4 2z',
 find:'M7 8a5 5 0 1 1 8 4q-3 1.5-3 4 M12 20v.5',
 camp:'M2 21h20M3 21l4-4 2-5h6l2 5 4 4M8 16q4 2 8 0M11 8a1.6 1.6 0 1 0-3.2 0 1.6 1.6 0 1 0 3.2 0M17 4a2.3 2.3 0 1 0-4.6 0 2.3 2.3 0 1 0 4.6 0M17 9h.1',
 shop:'M3 10l2-7h14l2 7q-2 4-6 1-3 3-6 0-4 3-6-1z M5 13v8h14v-8M10 21v-6h4v6 M9 4l-1 6m7-6 1 6',
 boss:'M3 6l5 5 4-8 4 8 5-5-2 11H5z M6 21h12M12 12v1'
}
function nodeIcon(type){
 return `<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="${nodeShapes[type]}" fill="none" stroke="currentColor" stroke-width="${type==='find'?3:1.9}" stroke-linecap="round" stroke-linejoin="round"/></svg>`
}
let preview=null
function openRoute(node){
 return S.n===1||node.from.includes(S.path[S.n-2])
}
function chart(overlay=false){
 const from=firstNode(zone())
 let lines='',nodes=''
 const crossing=from>1&&S.version>=9
 if(crossing){
  const boss=S.waters[from-2][0].ids[0],label=foes[boss][0]+' · Defeated'
  nodes+='<button disabled class="node boss fallen" style="left:4%;top:50%" aria-label="'+label+'">'+nodeIcon('boss')+'</button>'
 }
 const pos=p=>crossing?{x:11+(p.x-4)*85/92,y:p.y}:p
 for(let n=from;n<=floorEnd(zone());n++){
   for(const node of S.waters[n-1]){
     const {lane,type}=node,{x,y}=pos(node)
     const onMap=S.phase==='map'
     const past=n<S.n||n===S.n&&!onMap
     const current=n===S.n&&openRoute(node)&&!past
     if(n>from||crossing)for(const pre of node.from){
       const a=n===from?{x:4,y:50}:pos(S.waters[n-2].find(p=>p.lane===pre))
       const lit=S.path[n-2]===pre&&(past?S.path[n-1]===lane:current)
       const ahead=!overlay&&n===S.n+1&&pre===preview
       const dx=(x-a.x)*.44
       lines+=`<path class="${lit?'lit':ahead?'ahead':''} ${current&&lit&&lane===preview?'travel-edge':''}" d="M${a.x} ${a.y} C${a.x+dx} ${a.y} ${x-dx} ${y} ${x} ${y}"/>`
     }
     const selected=current&&preview===lane
     const visited=past&&S.path[n-1]===lane
     const label=n+' · '+nodeNames[type]
     nodes+=`<button style="left:${x}%;top:${y}%" class="node ${type} ${current?'reachable':''} ${selected?'marked':''} ${visited?'visited':''}"
       ${current&&!overlay?'aria-pressed="'+selected+'" onclick="selectRoute('+lane+')"':'disabled'}
       aria-label="${label}">${nodeIcon(type)}</button>`
   }
 }
 return `<div class="map-scroll"><div class="chart${S.version>=15?' organic':''}"><svg class="links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${nodes}</div></div>
 <div class="legend">${Object.entries(nodeNames).filter(([k])=>k!==(S.version>=9?'rare':'treasure')).map(([k,name])=>'<span class="'+k+'">'+nodeIcon(k)+name+'</span>').join('')}</div>`
}
function selectRoute(lane){
 if(busy||S.phase!=='map'||!S.waters[S.n-1].some(p=>p.lane===lane&&openRoute(p)))return
 preview=lane;sound('route');render()
}
// Commit the encounter actually shown, including a substitution, on entry.
// The current node stays eligible on resume, even after declining a choice.
function selectEvent(z,step,preferred,visits=S.visits||[]){
 const pool=S.version>=9?eventPools[z].map(id=>id===14?8:id):eventPools[z]
 const seen=id=>visits.some(v=>v.id===id&&(v.floor===z||!sharedEvents.includes(id)))
 const allowed=id=>(S.version>=9||id!==13||preferred===13)&&
  (step>=firstEliteStep(S.version)||![10,13].includes(id)||S.version<8&&preferred===id)&&!seen(id)&&eventForRun(id)===id
 if(preferred!=null){
  // Old maps can have a discovery that has since moved to another floor.
  const id=eventForRun(preferred)
  if((pool.includes(id)||S.version<8)&&allowed(id))return id
 }
 const candidates=pool.filter(allowed)
 if(!candidates.length)return null
 const random=rng(Math.imul(S.seed^z,2654435761)^Math.imul(step,104729)^visits.length)
 return candidates[Math.floor(random()*candidates.length)]
}
// A separate stream makes a floor's order independent of map size and combat RNG.
// The bag head doubles as the reservation for an unaccepted Hunter's Wager.
function nextElite(run,z,take=false,revealed=null){
 const pool=regions[z].elites
 run.eliteBags??={}
 const bag=run.eliteBags[z]??={left:[],round:0,last:null}
 if(!bag.left.length){
  const seed=Math.imul(run.seed^Math.imul(z+1,32533)^Math.imul(++bag.round,65537),2246822519)
  bag.left=sample(seed,pool)
  if(bag.left.length>1&&bag.left[0]===bag.last)bag.left.push(bag.left.shift())
 }
 if(!take)return bag.left[0]
 // Honor a challenger already shown in a pre-bag save.
 const i=bag.left.indexOf(revealed)
 bag.last=bag.left.splice(Math.max(0,i),1)[0]
 return bag.last
}
function enterEvent(node){
 S.visits??=[]
 const floor=zone()
 const id=selectEvent(floor,S.n-firstNode(floor)+1,node.event)
 // A legal path cannot exhaust its floor. Keep unusual older saves playable.
 if(id==null)return advance()
 S.visits.push({floor,id,n:S.n})
 S.event=id
 if(id===13&&S.version>=9)S.challenger=regions[0].bosses[Math.floor(rollRun()*3)]
 if(id===10){
  rollRun() // Keep the original event stream aligned.
  S.challenger=nextElite(S,floor)
 }
 if(id===undertow.id)return resolveUndertow()
 if(id===0||id===1)S.sample=randomVesicle()
 sound('enter');render()
}
function enterRoute(){
 if(busy||S.phase!=='map')return
 const node=S.waters[S.n-1].find(p=>p.lane===preview&&openRoute(p))
 if(!node)return
 if(motion&&typeof document.createElement==='function'){
  const chart=root.querySelector('.chart'),edge=chart?.querySelector('.travel-edge')
  if(edge){
   const dot=document.createElement('i')
   dot.className='traveller'
   const length=edge.getTotalLength()
   const frames=Array.from({length:41},(_,i)=>{
    const p=edge.getPointAtLength(length*i/40)
    return {left:p.x+'%',top:p.y+'%'}
   })
   chart.append(dot);busy=true;root.inert=true
   const finish=()=>{root.inert=false;busy=false;dot.remove();arrive(node)}
   const duration=fast?240:500
   dot.animate(frames,{duration,endDelay:500,easing:'ease-in-out',fill:'both'}).finished.then(finish,finish)
   sound('travel',duration)
   return
  }
 }
 arrive(node)
}
function arrive(node){
 S.path[S.n-1]=node.lane
 const room=S.version>=9&&node.type==='find'
 const type=room?roomOutcome(S.streak,rollRun()):node.type
 if(type==='hunt')return hunt(node)
 if(type==='elite')return fight([nextElite(S,zone(),true)],node)
 if(type==='boss')return fight(node.ids,node)
 if(type==='treasure')return treasure()
 S.challenger=node.challenger
 S.phase=type
 const compass=type==='camp'&&S.compassNode!==S.n&&traitRules().compass
 const recovering=compass&&S.hp<S.max
 if(compass)S.compassNode=S.n
 if(recovering)heal(compass)
 if(type==='rare')return rareDiscovery()
 if(type==='find')return enterEvent(node)
 if(type==='shop'){
  if(room)S.event=14
  S.shop=newShop()
 }
 sound('enter');render()
 if(recovering)glowRule('compass')
}
function mapView(){
 const options=S.waters[S.n-1].filter(openRoute)
 const node=options.find(p=>p.lane===preview)||options.find(p=>p.lane===1)||options[0]
 preview=node.lane
 const {type}=node
 const label=({treasure:'Open treasure',rare:'Discover',find:'Explore',camp:'Visit spring',shop:'Visit shop'})[type]||'Enter battle'
 return `<div class="drift-back" inert aria-hidden="true">${cell(S.kind,unit()[1])}</div><div class="travel-map"><section><small>Floor ${zone()+1} of 4 · ${regions[zone()].theme}</small><h2 class="big">${zones[zone()]}</h2><p class="bossline">Boss · ${foes[floorBoss()][0]}</p></section>
 ${chart()}<div class="destination ${type}"><div class="seal">${nodeIcon(type)}</div>
 <section><small>Node ${S.n} · Selected</small><h2>${(type==='hunt'&&!S.schools&&!isOpening()&&node.link)||nodeNames[type]}</h2><div>${type==='treasure'?'Adaptation · 50% chance of DNA':type==='hunt'&&(node.easy||isOpening())?'Opening fight':type==='elite'?'Gene choice + adaptation':type==='boss'?foes[node.ids[0]][0]:node.event===13?'Echo of the Shallows':type==='rare'?'A rare gene awaits':''}</div></section>
 ${btn(label+'　›','enterRoute()','gold')}</div></div>`
}
function viewMap(){
 popup(zones[zone()]+' · '+foes[floorBoss()][0],'<canvas class="map-water" aria-hidden="true"></canvas>'+chart(true)+'<p>Follow the currents to the right. Only glowing nodes are reachable this step. Encounters are revealed on entry. Rest or enhance at Thermal Springs. Prune at shops and select events.</p>')
 background()
}

function centerMap(el){
 const pane=el.querySelector('.map-scroll')
 if(!pane)return
 const node=pane.querySelector('.marked')||[...pane.querySelectorAll('.visited')].at(-1)
 if(node)pane.scrollLeft=node.offsetLeft-pane.clientWidth*.4
}
