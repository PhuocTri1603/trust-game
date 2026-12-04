import React,{useEffect,useRef,useState} from 'react';
import './party.css';
import PartyAwards from './PartyAwards';
import {ITEMS,Troll,TrollFlight,punchline,promises} from './partyHumor';
type Session={code:string;seat:number;token:string;h:number};
type Match={seats:number[];actions:string[];points:number[]};
type State={code:string;seat:number;h:number;names:(string|null)[];connected:number[];submitted:number[];bots?:number[];started?:boolean;ready?:boolean;human_count?:number;round:number;pairs:number[][];scores:number[];history:{round:number;matches:Match[];promises?:Record<string,string>}[];finished:boolean;match_id?:number;rematch_votes?:number[];troll_counts?:Record<string,number>;troll?:Troll|null;negotiation?:{mine:string|null;theirs:string|null;locked:boolean;greeting:string|null}|null};
const api=(import.meta.env.VITE_API_URL||'http://localhost:8000').replace(/\/$/,'');
const key='trust-garden-party-session';
const avatars=['🐱','🐰','🐸','🦊','🐻','🐼'];
export default function PartyOnline({h,onExit}:{h:number;onExit:()=>void}){
 const [name,setName]=useState('');const [code,setCode]=useState(new URLSearchParams(location.search).get('party')||'');
 const [session,setSession]=useState<Session|null>(null);const [state,setState]=useState<State|null>(null);
 const [connected,setConnected]=useState(false);const [notice,setNotice]=useState('');const [pending,setPending]=useState(false);
 const [target,setTarget]=useState<number|null>(null);const [muted,setMuted]=useState(false);const [flight,setFlight]=useState<Troll|null>(null);const seen=useRef<number|null>(null);const lastSent=useRef(0);
 const ws=useRef<WebSocket|null>(null);const busy=useRef(false);const sent=useRef(false);
 const connect=(s:Session)=>{
  const old=ws.current;ws.current=null;old?.close();setSession(s);setConnected(false);sent.current=false;seen.current=null;setFlight(null);setTarget(null);setState(null);
  sessionStorage.setItem(key,JSON.stringify(s));
  const socket=new WebSocket(api.replace(/^http/,'ws')+'/party/ws/'+s.code+'?token='+encodeURIComponent(s.token));ws.current=socket;
  socket.onopen=()=>{if(ws.current===socket){setConnected(true);setNotice('')}};
  socket.onclose=()=>{if(ws.current===socket){setConnected(false);setNotice('Mất kết nối. Hãy kết nối lại.')}};
  socket.onmessage=e=>{if(ws.current!==socket)return;const m=JSON.parse(e.data);if(m.type==='party.state'){setState(m);sent.current=false;if(seen.current!==null&&m.troll&&m.troll.id>seen.current)setFlight(m.troll);seen.current=m.troll?.id??0;}else if(m.type==='error'){setNotice(m.message);sent.current=false;}};
 };
 useEffect(()=>{try{const raw=sessionStorage.getItem(key);if(raw){const s=JSON.parse(raw);if(!code||s.code===code.toUpperCase())connect(s)}}catch{sessionStorage.removeItem(key)}return()=>{const old=ws.current;ws.current=null;old?.close()}},[]);
 const enter=async(join:boolean)=>{if(busy.current||!name.trim())return;busy.current=true;setPending(true);setNotice('');try{const res=await fetch(api+'/party/rooms'+(join?'/join':''),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(join?{name:name.trim(),code}:{name:name.trim(),h})});if(!res.ok)throw Error((await res.json()).detail||'Không thể vào phòng');connect(await res.json())}catch(e){setNotice(String(e))}finally{busy.current=false;setPending(false)}};
 const exit=()=>{if(session&&!window.confirm('Rời màn hình? Ghế vẫn được giữ để bạn quay lại.'))return;onExit()};
 const forget=()=>{if(!window.confirm('Bỏ thông tin ghế trên thiết bị này? Bạn sẽ không thể lấy lại ghế cũ.'))return;const old=ws.current;ws.current=null;old?.close();sessionStorage.removeItem(key);setSession(null);setState(null);setConnected(false)};
 const ready=!!state&&(state.ready??state.connected.length===6);
 const bots=state?.bots??[];
 const started=state?.started??ready;
 const start=()=>{if(session?.seat===0&&connected&&!started&&ws.current?.readyState===WebSocket.OPEN)ws.current.send(JSON.stringify({type:'party.start'}))};
 const my=state?.seat??0;
 const pos=(i:number)=>{const angle=(i-my)*Math.PI/3;return [50+40*Math.sin(angle),50+40*Math.cos(angle)]};
 const opponent=state?.pairs.find(p=>p.includes(my))?.find(i=>i!==my);
 const last=state?.history[state.history.length-1];
 const negotiation=state?.negotiation;
 const promiseLabel=(p:string|null|undefined)=>p?promises[p]||'Chưa thương lượng':'Chưa thương lượng';
 const trollTarget=target??opponent;
 const sendTroll=(item:string)=>{if(!started||!connected||trollTarget===undefined||trollTarget===my||!state?.names[trollTarget]||ws.current?.readyState!==WebSocket.OPEN||Date.now()-lastSent.current<2000)return;lastSent.current=Date.now();ws.current.send(JSON.stringify({type:'party.troll',target:trollTarget,item}));};
 const lastMatch=last?.matches.find(m=>m.seats.includes(my));
 const promise=(p:string)=>{if(!state||!ready||!connected||!negotiation||negotiation.locked||state.submitted.includes(my)||ws.current?.readyState!==WebSocket.OPEN)return;ws.current.send(JSON.stringify({type:'party.promise',promise:p,round_number:state.round,match_id:state.match_id??1}));};
 const choose=(action:string)=>{if(!state||!ready||!connected||state.finished||(negotiation&&!negotiation.locked)||state.submitted.includes(my)||sent.current||ws.current?.readyState!==WebSocket.OPEN)return;sent.current=true;ws.current.send(JSON.stringify({type:'action.submit',action,round_number:state.round,match_id:state.match_id??1}));};
 return <section className="party-screen"><header className="party-header"><button onClick={exit}>← Thoát</button><strong>PARTY ONLINE</strong><span>H={state?.h??h}</span></header>
 {!session?<div className="party-controls"><input placeholder="Tên của bạn" maxLength={20} value={name} onChange={e=>setName(e.target.value)}/><button disabled={pending||!name.trim()} onClick={()=>enter(false)}>Tạo phòng</button><input placeholder="Mã phòng" maxLength={6} value={code} onChange={e=>setCode(e.target.value.toUpperCase())}/><button disabled={pending||!name.trim()||code.length!==6} onClick={()=>enter(true)}>Vào phòng</button></div>:<>
 <div className="party-controls"><strong>Phòng {session.code}</strong><button onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname+'?party='+session.code);setNotice('Đã sao chép link')}catch{setNotice('Hãy gửi mã phòng cho bạn bè')}}}>Sao chép link</button>{!connected&&<><button onClick={()=>connect(session)}>Kết nối lại</button><button onClick={forget}>Bỏ ghế đã lưu</button></>}</div>
 <p className="party-note">{state?.connected.length??0}/{state?.human_count??6} người kết nối · {bots.length} bot · {state?.submitted.length??0}/6 đã chọn</p>
 {!started&&session.seat===0&&state&&<div className="party-controls"><button disabled={!connected||state.connected.length!==state.human_count} onClick={start}>🤖 Thêm {6-(state.human_count??6)} bot &amp; bắt đầu</button></div>}
 <div className="party-table"><svg className="party-links" viewBox="0 0 100 100" aria-hidden="true">{ready&&state?.pairs.map(([a,b])=>{const [x1,y1]=pos(a),[x2,y2]=pos(b);return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke={a===my||b===my?'#eac477':'#779c91'} strokeWidth=".6" strokeDasharray="2 2"/>})}</svg>
 <div className="party-center"><small>THE MARKET</small><strong>{state?.finished?'END':ready?state?.round+'/10':'WAIT'}</strong><span>{ready&&opponent!==undefined?state?.names[opponent]:started?'Chờ người chơi kết nối lại':'Chờ chủ phòng bắt đầu'}</span></div>
 {avatars.map((avatar,i)=>{const [x,y]=pos(i);return <button disabled={i===my||!state?.names[i]} onClick={()=>setTarget(i)} key={i} className={'party-seat '+(i===trollTarget?'target ':'')+(i===opponent?'opponent':'')} style={{left:x+'%',top:y+'%'}}><span className="party-avatar">{avatar}</span><b>{state?.names[i]||'Ghế trống'}{i===my?' (Bạn)':''}</b><span>◉ {state?.scores[i]??0}</span><small>{bots.includes(i)?'🤖 Bot':state?.connected.includes(i)?state.submitted.includes(i)?'🂠 Đã chọn':'● Online':state?.names[i]?'○ Offline':'—'}</small></button>})}{!muted&&<TrollFlight event={flight} pos={pos}/>}</div>
 {ready&&!state?.finished&&negotiation&&opponent!==undefined&&<div className="party-dialogue" aria-live="polite"><strong>{avatars[opponent]} {state?.names[opponent]}</strong>
 {negotiation.greeting&&<p>{negotiation.greeting}</p>}<p>Đối thủ: {promiseLabel(negotiation.theirs)}</p>
 {negotiation.locked?<p>Bạn: {promiseLabel(negotiation.mine)} — lời hứa không ràng buộc lá bài.</p>:<div className="party-controls">{['C','D','none'].map(p=><button key={p} disabled={!connected} onClick={()=>promise(p)}>{promiseLabel(p)}</button>)}</div>}</div>}
 {started&&<div className="party-emotes"><small>Troll {trollTarget===undefined?'—':state?.names[trollTarget]} · chọn nhân vật quanh bàn</small>{ITEMS.map(([item,label])=><button key={item} disabled={!connected||trollTarget===undefined} title={label} aria-label={label} onClick={()=>sendTroll(item)}>{item}</button>)}<button onClick={()=>{setMuted(v=>!v);setFlight(null)}}>{muted?'Bật hiệu ứng':'Tắt hiệu ứng'}</button></div>}
 {lastMatch&&last&&<p className="party-note">{punchline(lastMatch.actions[lastMatch.seats.indexOf(my)],lastMatch.actions[1-lastMatch.seats.indexOf(my)],last.round)}</p>}
 {last&&<div className="party-note"><strong>Kết quả vòng {last.round}</strong>{last.matches.map(m=><div key={m.seats[0]}>{m.seats.map((i,j)=>(state?.names[i]||'')+' '+(m.actions[j]==='C'?'🤝':'🤫')+' '+m.points[j]+(last.promises?.[String(i)]==='C'||last.promises?.[String(i)]==='D'?(last.promises?.[String(i)]===m.actions[j]?' · Giữ lời':' · Thất hứa'):'')).join(' — ')}</div>)}</div>}
 <div className="party-controls">{state?.finished?null:<><button disabled={!ready||!connected||(!!negotiation&&!negotiation.locked)||state?.submitted.includes(my)} onClick={()=>choose('C')}>😇 Chơi đẹp</button><button disabled={!ready||!connected||(!!negotiation&&!negotiation.locked)||state?.submitted.includes(my)} onClick={()=>choose('D')}>😈 Chơi đểu</button></>}</div>{state?.finished&&<PartyAwards names={state.names} scores={state.scores} history={state.history} trollCounts={state.troll_counts} disabled={!connected||!ready||!state.match_id||state.rematch_votes?.includes(my)} waiting={`Đồng ý tái đấu: ${state.rematch_votes?.length??0}/${state.human_count??6} người`} onRematch={()=>{if(ws.current?.readyState===WebSocket.OPEN)ws.current.send(JSON.stringify({type:'party.rematch',match_id:state.match_id}))}}/>}</>}
 <p role="status" className="party-note">{notice}</p></section>;
}
