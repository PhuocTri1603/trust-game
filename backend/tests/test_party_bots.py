from app.party_bots import decide
from app.party_rooms import PartyRoom, prepare_round, state
import pytest

@pytest.mark.parametrize("h",range(1,7))
@pytest.mark.parametrize("name",["Luna","Pip","Nori","Rex","Kiko"])
def test_policy_valid(h,name):
    for draw in (0.0,.5,.99):
        a,p=decide(name,1,4,[],h,lambda:draw)
        assert a in ("C","D") and p in ("C","D")

def test_precommit(monkeypatch):
    room=PartyRoom("TEST",3,started=True,bots={1:"Luna",2:"Pip",3:"Nori",4:"Rex",5:"Kiko"})
    calls=[]
    def fake(name,seat,opponent,history,h,draw):
        calls.append((name,seat,opponent,list(history),h))
        return "D","C"
    monkeypatch.setattr("app.party_rooms.decide",fake)
    prepare_round(room)
    assert len(calls)==5
    assert all(not c[3] for c in calls)
    assert room.choices=={i:"D" for i in range(1,6)}
    assert room.promises=={i:"C" for i in range(1,6)}
    room.choices[0]="C"
    room.promises[0]="D"
    prepare_round(room)
    assert len(calls)==5
    assert "choices" not in state(room,0)
