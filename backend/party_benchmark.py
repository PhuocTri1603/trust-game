import random,json
from app.party_bots import decide
from app.party_engine import pairs,resolve
from collections import defaultdict
N=10000
names=["Luna","Pip","Nori","Rex","Kiko"]
def run(new):
    out=defaultdict(lambda: [0,0,0,0])
    for k in range(N):
        rng=random.Random(k)
        h=1+k%6
        baseline=["AC","AD","Random","TFT"][k//6%4]
        roster=names+[baseline]
        rng.shuffle(roster)
        history=[];scores=[0]*6;cs=[0]*6
        for r in range(1,11):
            actions={};promises={}
            for a,b in pairs(r):
                for i,j in ((a,b),(b,a)):
                    name=roster[i]
                    last=next((m["actions"][m["seats"].index(j)] for t in reversed(history) for m in t["matches"] if set(m["seats"])=={i,j}),"C")
                    if new and name in names:
                        action,p=decide(name,i,j,history,h,rng.random)
                    else:
                        action="C" if name in ("AC","Pip") else "D" if name in ("AD","Rex") else last if name in ("TFT","Kiko") else rng.choice(("C","D"))
                        p="D" if name=="Nori" and r%2==0 else "C"
                    actions[i]=action;promises[str(i)]=p;cs[i]+=action=="C"
            matches=resolve(r,actions,h)
            history.append({"round":r,"matches":matches,"promises":promises})
            for m in matches:
                for i,p in zip(m["seats"],m["points"]):scores[i]+=p
        winners=scores.count(max(scores))
        for i,name in enumerate(roster):
            for key in (f"H{h}:{name}",f"all:{name}",f"H{h}:{baseline}:{name}"):
                x=out[key];x[0]+=1;x[1]+=(1/winners if scores[i]==max(scores) else 0);x[2]+=scores[i];x[3]+=cs[i]
    return {k:{"n":v[0],"win_share":round(v[1]/v[0],4),"mean_score":round(v[2]/v[0],3),"cooperation":round(v[3]/(10*v[0]),4)} for k,v in sorted(out.items())}
if __name__=="__main__":
    print(json.dumps({"legacy":run(False),"candidate":run(True)},indent=2))
