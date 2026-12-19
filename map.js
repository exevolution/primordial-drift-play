// The map is rolled once per run. Only its public categories are rendered.
function sample(seed,items){
 const r=rng(seed),list=items.slice()
 for(let i=list.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 return list
}
function encounter(run,n,lane){
 const [t,a,b,c,d]=run.route[n-1],z=Math.floor((n-1)/10),stage=(n-1)%10+1
 const seed=(run.seed^Math.imul(n,374761393)^Math.imul(lane+1,668265263)^Math.imul(a*8+b,5219)^c*211^d*73)>>>0
 const random=rng(seed)
 if(stage===10)return {type:'boss',ids:[z===4?34:sample(run.seed+414,[30,31,32,33])[z]]}
 const event=sample(run.seed+n*393,[0,1,2,3,4,5,6,7])[lane]
 if(n===3)return {type:'find',event}
 // The first three fights are easy, with a discovery between the second and third.
 if(n<=4){
   const choices=sample(run.seed+330,pools[0]),start=n===1?0:n===2?1:3
   return {type:'hunt',ids:[choices[(start+(n===1?0:lane))%choices.length]]}
 }
 const eliteLane=sample(run.seed+z*438+stage,[0,1,2])[0]
 const elite=lane===eliteLane&&([5,7].includes(stage)||stage===2&&z>0||random()<.1)
 if(!elite&&random()<(t===2?.68:.085))return {type:'find',event}
 const swarm=!elite&&(random()<.135||(stage===8&&lane===1&&random()<.45))
 const count=swarm?5:random()<(elite?.65:.41)?3:2
 const available=sample(seed+787,[...new Set([...pools[1+Math.min(3,z)],...pools[1+Math.floor(random()*4)]])])
 const ids=available.slice(0,count)
 if(elite)ids[0]=25+Math.floor(random()*5)
 return {type:elite?'elite':'hunt',ids}
}

// Join nearby cells first. Keep forks planar, and give every cell an entrance
// and an exit even where the waterway narrows. The recorded edge preserves
// an older save's history when it first gets a generated map.
function connectColumns(left,right,random,recorded){
 const links=[]
 for(const a of left)for(const b of right){
   const distance=Math.hypot(b.x-a.x,(b.y-a.y)*.28)
   const priority=recorded&&recorded[0]===a.lane&&recorded[1]===b.lane ? -1 : distance*(.76+random()*.48)
   links.push({a,b,distance,priority})
 }
 const chosen=[]
 for(const edge of links.sort((a,b)=>a.priority-b.priority)){
   const {a,b,distance}=edge
   if(chosen.some(e=>(e.a.y-a.y)*(e.b.y-b.y)<0))continue
   const required=!b.from.length||!chosen.some(e=>e.a===a)
   if(required||random()<Math.min(.88,Math.max(.02,(22-distance)/14))){
     b.from.push(a.lane)
     chosen.push(edge)
   }
 }
}

function mostCamps(columns){
 let depth=new Map()
 for(const column of columns){
   const next=new Map()
   for(const node of column){
     const before=Math.max(0,...node.from.map(l=>depth.get(l)||0))
     next.set(node.lane,before+Number(node.type==='camp'))
   }
   depth=next
 }
 return Math.max(...depth.values())
}

function buildMap(run){
 const random=rng(run.seed^0x4731bd83),waters=[]
 const extraRegion=Math.floor(random()*5)
 for(let z=0;z<5;z++){
   const region=[]
   for(let j=0;j<10;j++){
     const n=z*10+j+1,recorded=run.path[n-1]
     const lanes=n===1||j===9?[1]:[0,1,2]
     const column=lanes.map(lane=>({lane,from:[],...encounter(run,n,lane)}))
     if(column.length===3&&random()<.42){
       const optional=column.filter(p=>p.lane!==recorded&&p.type!=='elite')
       column.splice(column.indexOf(optional[Math.floor(random()*optional.length)]),1)
     }
     const center=5+j*10+(j&&j<9?random()*2-1:0)
     column.forEach((node,i)=>{
       node.x=+(center+(random()-.5)*2.5).toFixed(2)
       const y=column.length===1?50:column.length===2?[26,74][i]:[14,50,86][i]
       node.y=+(y+(random()-.5)*(column.length===2?20:13)).toFixed(2)
     })
     if(n>1)connectColumns(waters.at(-1),column,random,[run.path[n-2],recorded])
     if(recorded!=null&&n<=run.n&&run.route[n-1][0]===4){
       // Former refuges on the travelled portion of old routes were events.
       const past=column.find(node=>node.lane===recorded)
       if(past)past.type='find'
     }
     waters.push(column);region.push(column)
   }
   // All routes merge at bosses. Four regions allow one camp per path,
   // one random region allows two. Additional camps can occupy other forks.
   const limit=z===extraRegion?2:1
   const available=region.flatMap((col,j)=>col.filter(node=>
     z*10+j+1>4&&j>0&&run.path[z*10+j]==null&&['hunt','find'].includes(node.type)))
   const candidates=sample(run.seed+7331*z,available)
   const used=new Set()
   let fires=0
   for(const node of candidates){
     const j=region.findIndex(col=>col.includes(node))
     if(used.has(j)||used.has(j-1)||used.has(j+1))continue
     const type=node.type
     node.type='camp'
     if(mostCamps(region)>limit){node.type=type;continue}
     delete node.ids;delete node.event
     used.add(j)
     if(++fires>=limit+1)break
   }
   let shops=0
   for(const node of candidates){
     const j=region.findIndex(col=>col.includes(node))
     if(used.has(j))continue
     node.type='shop';delete node.ids;delete node.event
     used.add(j)
     if(++shops===2)break
   }
 }
 return waters
}

const nodeNames={hunt:'Normal combat',elite:'Elite combat',find:'Event',camp:'Campfire',shop:'Shop',boss:'Boss'}
const nodeShapes={
 hunt:'M3 3l4 1 12 13-2 2L4 7z M4 21l4-4m-5-1 5 5M21 3l-4 1-3 4 2 2 4-3zM10 14l-3 3m14-1-5 5m2-3 3 3',
 elite:'M12 1l3 5 6-2-1 8-8 10-8-10-1-8 6 2z M8 10l4 6 4-6-4 2z',
 find:'M7 8a5 5 0 1 1 8 4q-3 1.5-3 4 M12 20v.5',
 camp:'M3 22l18-5M3 17l18 5 M12 15C3 15 5 9 8 7l1 3c3-3 4-6 3-9 9 7 9 14 0 14Z',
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
 const from=zone()*10+1
 let lines='',nodes=''
 for(let n=from;n<from+10;n++){
   for(const node of S.waters[n-1]){
     const {lane,x,y,type}=node
     const onMap=S.phase==='map'
     const past=n<S.n||n===S.n&&!onMap
     const current=n===S.n&&openRoute(node)&&!past
     if(n>from)for(const pre of node.from){
       const a=S.waters[n-2].find(p=>p.lane===pre)
       const lit=S.path[n-2]===pre&&(past?S.path[n-1]===lane:current)
       const ahead=!overlay&&n===S.n+1&&pre===preview
       const dx=(x-a.x)*.44
       lines+=`<path class="${lit?'lit':ahead?'ahead':''}" d="M${a.x} ${a.y} C${a.x+dx} ${a.y} ${x-dx} ${y} ${x} ${y}"/>`
     }
     const selected=current&&preview===lane
     const visited=past&&S.path[n-1]===lane
     const label=n+' · '+nodeNames[type]
     nodes+=`<button style="left:${x}%;top:${y}%" class="node ${type} ${current?'reachable':''} ${selected?'marked':''} ${visited?'visited':''}"
       ${current&&!overlay?'aria-pressed="'+selected+'" onclick="selectRoute('+lane+')"':'disabled'}
       title="${label}" aria-label="${label}">${nodeIcon(type)}</button>`
   }
 }
 return `<div class="chart"><svg class="links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${nodes}</div>
 <div class="legend">${Object.entries(nodeNames).map(([k,name])=>'<span class="'+k+'">'+nodeIcon(k)+name+'</span>').join('')}</div>`
}
function selectRoute(lane){
 if(busy||S.phase!=='map')return
 preview=lane;sound(555,.12,.075,1.35);render()
}
function enterRoute(){
 if(busy||S.phase!=='map')return
 const node=S.waters[S.n-1].find(p=>p.lane===preview&&openRoute(p))
 if(!node)return
 S.path[S.n-1]=node.lane
 if(node.ids)return fight(node.ids)
 S.phase=node.type
 if(node.type==='find'){
   let j=node.event
   if(j===5&&S.deck.length<=6)j=3
   S.event=j
   if([0,1].includes(j))S.sample=randomVesicle()
 }
 if(node.type==='shop')S.shop=newShop()
 sound(370,.42,.12,1.5,'sine');render()
}
function mapView(){
 const options=S.waters[S.n-1].filter(openRoute)
 const node=options.find(p=>p.lane===preview)||options.find(p=>p.lane===1)||options[0]
 preview=node.lane
 const {type}=node
 const label=({find:'Explore',camp:'Make camp',shop:'Visit shop'})[type]||'Enter battle'
 return `<section><small>Choose a glowing node　·　Region ${zone()+1} of 5</small><h2 class="big">${zones[zone()]}</h2></section>
 ${chart()}<div class="destination ${type}"><div class="seal">${nodeIcon(type)}</div>
 <section><small>Node ${S.n} · Selected</small><h2>${nodeNames[type]}</h2></section>
 ${btn(label+'　›','enterRoute()','gold')}</div>`
}
function viewMap(){
 popup(zones[zone()],chart(true)+'<p>Follow the currents to the right. Only glowing nodes are reachable this step. Encounters are revealed on entry. Rest or enhance at campfires. Prune at shops and select events.</p>')
}
