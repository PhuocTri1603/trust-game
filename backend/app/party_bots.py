"""Party policies: public completed rounds only, injected random draw."""
from .game_engine import payoff

def decide(name, seat, opponent, history, h, draw):
    c=d=kept=broken=0
    last=None
    for turn in history:
        for m in turn["matches"]:
            if opponent not in m["seats"]:
                continue
            j=m["seats"].index(opponent)
            a=m["actions"][j]
            c+=a=="C"
            d+=a=="D"
            p=turn.get("promises",{}).get(str(opponent))
            if p in ("C","D"):
                kept+=p==a
                broken+=p!=a
            if seat in m["seats"]:
                last=a
    q=(c+1)/(c+d+2)
    trust=(kept+1)/(kept+broken+2)
    r=len(history)+1
    cc=payoff("C","C",h)[0]
    cd=payoff("C","D",h)[0]
    dc=payoff("D","C",h)[0]
    dd=payoff("D","D",h)[0]
    gain=q*(dc-cc)+(1-q)*(dd-cd)
    # Reputation value is a behavioral heuristic, not a solved equilibrium.
    future=(10-r)/9*max(0,cc-dd)
    if name=="Luna":
        p=max(.05,min(.95,.15+.85*q-(.25 if last=="D" else 0)))
    elif name=="Kiko":
        p=.08 if last=="D" or (d>=2 and d>c) else .9
    elif name=="Pip":
        p=.9 if gain<future*(.5+trust)*q else .1
    elif name=="Rex":
        p=.85 if gain<future*q*.65 else .05
    else:
        # Explore, but exploit when expected immediate gain dominates.
        p=.8 if gain<future*q else .2
        p=.5+(p-.5)*min(1,(c+d+1)/4)
    action="C" if draw()<p else "D"
    # Promise is nonbinding, never based on current human action.
    promise="C" if action=="C" or draw()<({"Rex":.9,"Nori":.65,"Pip":.35,"Luna":.15,"Kiko":.1}.get(name,.5)) else "D"
    return action,promise
