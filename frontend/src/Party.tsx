import React,{useState} from 'react';
import './party.css';
import PartyAwards from './PartyAwards';
import {ITEMS,Troll,TrollFlight,greeting as funnyGreeting,punchline,promises} from './partyHumor';
type Choice='C'|'D';
const names=['Bạn','Luna','Pip','Nori','Rex','Kiko'];
const avatars=['🐱','🐰','🐸','🦊','🐻','🐼'];
const schedule=[[[0,5],[1,4],[2,3]],[[0,4],[5,3],[1,2]],[[0,3],[4,2],[5,1]],[[0,2],[3,1],[4,5]],[[0,1],[2,5],[3,4]]];
export default function Party({onExit,h}:{onExit:()=>void;h:number}){
 const [trollCounts,setTrollCounts]=useState<Record<string,number>>({});
 const [round,setRound]=useState(1);
 const [promise,setPromise]=useState<'C'|'D'|null>(null);
 const [promiseHistory,setPromiseHistory]=useState<{human:Choice|null;bot:Choice}[]>([]);
 const [locked,setLocked]=useState(false);
 const [scores,setScores]=useState([0,0,0,0,0,0]);
 const [result,setResult]=useState<Choice[]|null>(null);
 const [target,setTarget]=useState(1);
 const [reaction,setReaction]=useState<Troll|null>(null);
 const [muted,setMuted]=useState(false);
 const pos=(i:number)=>[50+40*Math.sin(i*Math.PI/3),50+40*Math.cos(i*Math.PI/3)];
 const [history,setHistory]=useState<Choice[][]>([]);
 const pairs=schedule[(round-1)%5];
 const opponent=pairs.find(p=>p.includes(0))!.find(i=>i!==0)!;
 const previous=history[round-6];
 const previousPromise=promiseHistory[round-6];
 const botPromise:Choice=opponent===3&&round%2===0?'D':'C';
 const greeting=funnyGreeting(names[opponent],round,!!previous&&previous[0]==='D'&&previous[opponent]==='C',!!previous&&previousPromise?.human==='C'&&previous[0]==='D');
 const play=(choice:Choice)=>{
  if(result||!locked)return;
  const actions:Choice[]=[choice,Math.random()<.5?'C':'D','C',Math.random()<.5?'C':'D','D','C'];
  const previous=history[round-6];
  if(previous){const other=pairs.find(p=>p.includes(5))!.find(i=>i!==5)!;actions[5]=previous[other];}
  const points=Array(6).fill(0);
  for(const [a,b] of pairs){const x=Number(actions[a]==='D'),y=Number(actions[b]==='D');points[a]=Math.round(h*(8+2*x-y)**2/9-10*x);points[b]=Math.round(h*(8+2*y-x)**2/9-10*y);}
  if(choice==='D'&&actions[opponent]==='C'){setReaction({id:Date.now(),from:opponent,to:0,item:'🍅'});setTrollCounts(v=>({...v,[opponent]:(v[opponent]||0)+1}));}
  setPromiseHistory(v=>[...v,{human:promise,bot:botPromise}]);
  setScores(s=>s.map((v,i)=>v+points[i]));setResult(actions);setHistory(v=>[...v,actions]);
 };
 return <section className="party-screen"><header className="party-header"><button onClick={onExit}>← Thoát</button><strong>THE TRUST GARDEN / PARTY</strong><span>H={h}</span></header>
 <p className="party-note">Chơi thử trên một thiết bị · 5 bot · chưa phải phòng online</p>
 <div className="party-table">
 <svg className="party-links" viewBox="0 0 100 100" aria-hidden="true">{pairs.map(([a,b])=>{const pos=(i:number)=>[50+40*Math.sin(i*Math.PI/3),50+40*Math.cos(i*Math.PI/3)];const [x1,y1]=pos(a),[x2,y2]=pos(b);return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke={a===0||b===0?'#eac477':'#779c91'} strokeWidth=".6" strokeDasharray="2 2"/>})}</svg>
 <div className="party-center"><small>THE MARKET</small><strong>{round}/10</strong><span>Đối thủ: {names[opponent]}</span></div>
 {names.map((name,i)=><button key={i} className={'party-seat '+(target===i?'target ':'')+(i===opponent?'opponent':'')} style={{left:(50+40*Math.sin(i*Math.PI/3))+'%',top:(50+40*Math.cos(i*Math.PI/3))+'%'}} onClick={()=>{if(i!==0){setTarget(i);setReaction(null)}}} aria-label={name+' '+scores[i]}><span className="party-avatar">{avatars[i]}</span><b>{name}</b><span>◉ {scores[i]}</span>{result&&<small>{result[i]==='C'?'🤝':'🤫'}</small>}</button>)}
 {!muted&&<TrollFlight event={reaction} pos={pos}/>}
 </div>
 <div className="party-dialogue" aria-live="polite">
 <strong>{avatars[opponent]} {names[opponent]}</strong>
 {!result?<><p>{greeting}</p><p>{promises[botPromise]}</p>
 {!locked?<><small>Lời hứa không ràng buộc hành động.</small><div className="party-controls">
 <button onClick={()=>{setPromise('C');setLocked(true)}}>{promises.C}</button>
 <button onClick={()=>{setPromise('D');setLocked(true)}}>{promises.D}</button>
 <button onClick={()=>{setPromise(null);setLocked(true)}}>{promises.none}</button></div></>:<p>Bạn: {promises[promise??'none']} — hãy chọn bài!</p>}</>:<>
 <p>Bạn: {promise===null?'Không hứa':promise===result[0]?'Giữ lời':'Thất hứa'} · {result[0]==='C'?'😇 Chơi đẹp':'😈 Chơi đểu'}</p>
 <p>{names[opponent]}: {botPromise===result[opponent]?'Giữ lời':'Thất hứa'} · {result[opponent]==='C'?'😇 Chơi đẹp':'😈 Chơi đểu'}</p>
 <p>{punchline(result[0],result[opponent],round)}</p>
 {previous&&previous[0]==='D'&&previous[opponent]==='C'&&result[0]==='C'&&result[opponent]==='D'&&<p>🔥 Nợ vòng trước, trả vòng này. Cả gốc lẫn lãi!</p>}
 </>}
 </div>
 <div className="party-controls">{!result?<><button disabled={!locked} onClick={()=>play('C')}>😇 Chơi đẹp</button><button disabled={!locked} onClick={()=>play('D')}>😈 Chơi đểu</button></>:round<10?<button onClick={()=>{setRound(r=>r+1);setResult(null);setReaction(null);setPromise(null);setLocked(false)}}>Vòng tiếp theo →</button>:null}</div>
 <div className="party-emotes"><small>Troll {names[target]} · chọn nhân vật quanh bàn</small>{ITEMS.map(([e,label])=><button key={e} title={label} aria-label={label} onClick={()=>{setReaction({id:Date.now(),from:0,to:target,item:e});if(history.length<10)setTrollCounts(v=>({...v,0:(v[0]||0)+1}));}}>{e}</button>)}<button onClick={()=>setMuted(v=>!v)}>{muted?'Bật hiệu ứng':'Tắt hiệu ứng'}</button></div>
 {history.length===10&&<PartyAwards names={names} scores={scores} trollCounts={trollCounts} history={history.map((actions,i)=>{const pairs=schedule[i%5];const opponent=pairs.find(p=>p.includes(0))!.find(j=>j!==0)!;const p=promiseHistory[i];return {round:i+1,matches:pairs.map(seats=>({seats,actions:seats.map(j=>actions[j])})),promises:{0:p.human??'none',[opponent]:p.bot}}})} onRematch={()=>{setRound(1);setPromise(null);setPromiseHistory([]);setLocked(false);setScores([0,0,0,0,0,0]);setResult(null);setHistory([]);setReaction(null);setTrollCounts({});setTarget(1)}}/>}
 </section>;
}
