import React from 'react';
export type Turn={round:number;matches:{seats:number[];actions:string[]}[];promises?:Record<string,string>};
export function summarize(history:Turn[],n:number){
 const stats=Array.from({length:n},()=>({good:0,bad:0,kept:0,broken:0,bluff:0,exploit:0,victim:0,revenge:0}));
 const prior=new Map<string,string>();const moments:{round:number;from:number;to:number}[]=[];
 for(const t of history)for(const m of t.matches)for(let j=0;j<2;j++){
  const i=m.seats[j],other=m.seats[1-j],a=m.actions[j],b=m.actions[1-j],s=stats[i],p=t.promises?.[String(i)];
  if(a==='C')s.good++;else s.bad++;
  if(p==='C'||p==='D'){if(p===a)s.kept++;else s.broken++;}
  if(a==='D'&&b==='C'){s.exploit++;if(p==='C'){s.bluff++;moments.push({round:t.round,from:i,to:other});}if(prior.get(i+':'+other)==='CD')s.revenge++;}
  if(a==='C'&&b==='D')s.victim++;
  prior.set(i+':'+other,a+b);
 }
 return {stats,moments};
}
export default function PartyAwards({names,scores,history,trollCounts={},onRematch,disabled=false,waiting}:{names:(string|null)[];scores:number[];history:Turn[];trollCounts?:Record<string,number>;onRematch:()=>void;disabled?:boolean;waiting?:string}){
 const {stats,moments}=summarize(history,names.length);
 const awards=[['👑 Trùm cuối',scores],['🐍 Giáo sư Lươn học',stats.map(s=>s.exploit)],['🎭 Diễn viên Oscar',stats.map(s=>s.bluff)],['🤡 Chúa tể niềm tin',stats.map(s=>s.victim)],['😇 Người tốt sai thời đại',stats.map(s=>s.good)],['🔥 Thù dai có tổ chức',stats.map(s=>s.revenge)],['🧂 Vua cay cú',names.map((_,i)=>trollCounts[String(i)]||0)]] as const;
 const order=names.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]);
 return <section className="party-dialogue party-awards"><h2>🏆 LỄ TRAO GIẢI LƯƠN HỌC</h2><p>Giàu nhất bàn, tình nghĩa tính sau.</p>
 <div className="party-ranking">{order.map(i=><div key={i}><b>#{1+scores.filter(s=>s>scores[i]).length} {names[i]}</b><strong>{scores[i]} điểm</strong><small>Chơi đẹp {stats[i].good} · Chơi đểu {stats[i].bad} · Giữ lời {stats[i].kept} · Thất hứa {stats[i].broken}</small></div>)}</div>
 {awards.map(([title,values],j)=>{const max=Math.max(...values);return (j===0||max>0)&&<p key={title}><b>{title}</b> — {names.filter((_,i)=>values[i]===max).join(', ')} ({max})</p>})}
 {moments.length>0&&<><h3>🐍 Những cú lật mặt</h3>{moments.slice(0,6).map((m,i)=><p key={i}>Vòng {m.round}: {names[m.from]} hứa chơi đẹp rồi lừa {names[m.to]}. Uy tín quá cơ!</p>)}</>}
 <div className="party-controls"><button disabled={disabled} onClick={onRematch}>🔥 Chơi lại! Chưa phục!</button></div>{waiting&&<p>{waiting}</p>}</section>;
}
