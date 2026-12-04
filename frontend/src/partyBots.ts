// Keep in sync with backend/app/party_bots.py.
export type Choice='C'|'D';
export type BotTurn={round:number;matches:{seats:number[];actions:Choice[]}[];promises:Record<string,string>};
export type Plan={action:Choice;promise:Choice};
export function decide(name:string,seat:number,opponent:number,history:BotTurn[],h:number,draw:()=>number):Plan{
 let c=0,d=0,kept=0,broken=0,last:Choice|undefined;
 for(const turn of history)for(const m of turn.matches){
  const j=m.seats.indexOf(opponent);if(j<0)continue;
  const a=m.actions[j];c+=Number(a==='C');d+=Number(a==='D');
  const p=turn.promises[String(opponent)];
  if(p==='C'||p==='D'){kept+=Number(p===a);broken+=Number(p!==a);}
  if(m.seats.includes(seat))last=a;
 }
 const q=(c+1)/(c+d+2),trust=(kept+1)/(kept+broken+2),r=history.length+1;
 const payoff=(x:number,y:number)=>Math.round(h*(8+2*x-y)**2/9-10*x);
 const cc=payoff(0,0),cd=payoff(0,1),dc=payoff(1,0),dd=payoff(1,1);
 const gain=q*(dc-cc)+(1-q)*(dd-cd),future=(10-r)/9*Math.max(0,cc-dd);
 let p:number;
 if(name==='Luna')p=Math.max(.05,Math.min(.95,.15+.85*q-(last==='D'?.25:0)));
 else if(name==='Kiko')p=last==='D'||(d>=2&&d>c)?.08:.9;
 else if(name==='Pip')p=gain<future*(.5+trust)*q?.9:.1;
 else if(name==='Rex')p=gain<future*q*.65?.85:.05;
 else{p=gain<future*q?.8:.2;p=.5+(p-.5)*Math.min(1,(c+d+1)/4);}
 const action:Choice=draw()<p?'C':'D';
 const bluff:Record<string,number>={Rex:.9,Nori:.65,Pip:.35,Luna:.15,Kiko:.1};
 return {action,promise:action==='C'||draw()<(bluff[name]??.5)?'C':'D'};
}
