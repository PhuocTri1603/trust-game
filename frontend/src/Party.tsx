import React,{useState} from 'react';
import './party.css';
type Choice='C'|'D';
const names=['Bạn','Luna','Pip','Nori','Rex','Kiko'];
const avatars=['🐱','🐰','🐸','🦊','🐻','🐼'];
const schedule=[[[0,5],[1,4],[2,3]],[[0,4],[5,3],[1,2]],[[0,3],[4,2],[5,1]],[[0,2],[3,1],[4,5]],[[0,1],[2,5],[3,4]]];
export default function Party({onExit,h}:{onExit:()=>void;h:number}){
 const [round,setRound]=useState(1);
 const [promise,setPromise]=useState<'C'|'D'|null>(null);
 const [promiseHistory,setPromiseHistory]=useState<{human:Choice|null;bot:Choice}[]>([]);
 const [locked,setLocked]=useState(false);
 const [scores,setScores]=useState([0,0,0,0,0,0]);
 const [result,setResult]=useState<Choice[]|null>(null);
 const [target,setTarget]=useState(1);
 const [reaction,setReaction]=useState('');
 const [history,setHistory]=useState<Choice[][]>([]);
 const pairs=schedule[(round-1)%5];
 const opponent=pairs.find(p=>p.includes(0))!.find(i=>i!==0)!;
 const previous=history[round-6];
 const previousPromise=promiseHistory[round-6];
 const botPromise:Choice=opponent===3&&round%2===0?'D':'C';
 const greeting=previous&&previousPromise?.human==='C'&&previous[0]==='D'
  ? 'Lần trước bạn hứa đồng lòng rồi lừa tôi! Lần này sao đây?'
  : previous&&previous[0]==='D'&&previous[opponent]==='C'
  ? 'Tôi vẫn nhớ lần trước bị bạn phản bội!'
  : ['','Tin nhau nhé, mình đồng lòng đi!','Tôi sẽ giữ lời. Cùng hợp tác nhé!','Hôm nay tôi khó đoán lắm.','Tin tôi đi, tôi có bao giờ lừa ai đâu!','Tôi sẽ nhớ cách bạn đối xử với tôi.'][opponent];
 const play=(choice:Choice)=>{
  if(result||!locked)return;
  const actions:Choice[]=[choice,Math.random()<.5?'C':'D','C',Math.random()<.5?'C':'D','D','C'];
  const previous=history[round-6];
  if(previous){const other=pairs.find(p=>p.includes(5))!.find(i=>i!==5)!;actions[5]=previous[other];}
  const points=Array(6).fill(0);
  for(const [a,b] of pairs){const x=Number(actions[a]==='D'),y=Number(actions[b]==='D');points[a]=Math.round(h*(8+2*x-y)**2/9-10*x);points[b]=Math.round(h*(8+2*y-x)**2/9-10*y);}
  setPromiseHistory(v=>[...v,{human:promise,bot:botPromise}]);
  setScores(s=>s.map((v,i)=>v+points[i]));setResult(actions);setHistory(v=>[...v,actions]);
 };
 return <section className="party-screen"><header className="party-header"><button onClick={onExit}>← Thoát</button><strong>THE TRUST GARDEN / PARTY</strong><span>H={h}</span></header>
 <p className="party-note">Chơi thử trên một thiết bị · 5 bot · chưa phải phòng online</p>
 <div className="party-table">
 <svg className="party-links" viewBox="0 0 100 100" aria-hidden="true">{pairs.map(([a,b])=>{const pos=(i:number)=>[50+40*Math.sin(i*Math.PI/3),50+40*Math.cos(i*Math.PI/3)];const [x1,y1]=pos(a),[x2,y2]=pos(b);return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke={a===0||b===0?'#eac477':'#779c91'} strokeWidth=".6" strokeDasharray="2 2"/>})}</svg>
 <div className="party-center"><small>THE MARKET</small><strong>{round}/10</strong><span>Đối thủ: {names[opponent]}</span></div>
 {names.map((name,i)=><button key={i} className={'party-seat '+(target===i?'target ':'')+(i===opponent?'opponent':'')} style={{left:(50+40*Math.sin(i*Math.PI/3))+'%',top:(50+40*Math.cos(i*Math.PI/3))+'%'}} onClick={()=>{if(i!==0){setTarget(i);setReaction('')}}} aria-label={name+' '+scores[i]}><span className="party-avatar">{avatars[i]}</span><b>{name}</b><span>◉ {scores[i]}</span>{result&&<small>{result[i]==='C'?'🤝':'🤫'}</small>}{target===i&&reaction&&<span className="party-reaction">{reaction}</span>}</button>)}
 </div>
 <div className="party-dialogue" aria-live="polite">
 <strong>{avatars[opponent]} {names[opponent]}</strong>
 {!result?<><p>{greeting}</p><p>{botPromise==='C'?'🤝 Tôi hứa đồng lòng.':'🤫 Tôi sẽ âm thầm.'}</p>
 {!locked?<><small>Lời hứa không ràng buộc hành động.</small><div className="party-controls">
 <button onClick={()=>{setPromise('C');setLocked(true)}}>😇 Hứa đồng lòng</button>
 <button onClick={()=>{setPromise('D');setLocked(true)}}>😏 Báo trước âm thầm</button>
 <button onClick={()=>{setPromise(null);setLocked(true)}}>Không hứa</button></div></>:<p>Bạn: {promise==='C'?'Tôi hứa đồng lòng.':promise==='D'?'Tôi sẽ âm thầm.':'Không hứa trước.'} — hãy chọn bài!</p>}</>:<>
 <p>Bạn: {promise===null?'Không hứa':promise===result[0]?'Giữ lời':'Thất hứa'} · {result[0]==='C'?'🤝 Đồng lòng':'🤫 Âm thầm'}</p>
 <p>{names[opponent]}: {botPromise===result[opponent]?'Giữ lời':'Thất hứa'} · {result[opponent]==='C'?'🤝 Đồng lòng':'🤫 Âm thầm'}</p>
 <p>{result[0]==='D'&&result[opponent]==='C'?(promise==='C'?'😡 Bạn hứa rồi mà! Nhớ mặt đấy!':'😤 Bạn phản bội tôi!'):result[0]==='C'&&result[opponent]==='D'?'😏 Haha, tin người quá rồi!':result[0]==='D'&&result[opponent]==='D'?'😂 Hai đứa đều âm thầm!':'😊 Hợp tác vui vẻ!'}</p>
 {previous&&previous[0]==='D'&&previous[opponent]==='C'&&result[0]==='C'&&result[opponent]==='D'&&<p>🔥 Đối thủ đã trả đũa!</p>}
 </>}
 </div>
 <div className="party-controls">{!result?<><button disabled={!locked} onClick={()=>play('C')}>🤝 Đồng lòng</button><button disabled={!locked} onClick={()=>play('D')}>🤫 Âm thầm</button></>:round<10?<button onClick={()=>{setRound(r=>r+1);setResult(null);setReaction('');setPromise(null);setLocked(false)}}>Vòng tiếp theo →</button>:<strong>🏆 {names.filter((_,i)=>scores[i]===Math.max(...scores)).join(', ')} · {Math.max(...scores)} điểm</strong>}</div>
 <div className="party-emotes"><small>Troll {names[target]} (mô phỏng)</small>{['😂','🍅','🥚','🤡','👑','😭'].map(e=><button key={e} onClick={()=>setReaction(e)}>{e}</button>)}</div>
 </section>;
}
