from contextlib import ExitStack
from fastapi.testclient import TestClient
from app.main import app
from app.party_rooms import rooms
from app.party_engine import resolve

def test_party_full_match():
    rooms.clear()
    with TestClient(app) as client:
        host=client.post("/party/rooms",json={"name":"A","h":3}).json()
        code=host["code"]
        sessions=[host]+[client.post("/party/rooms/join",json={"name":str(i),"code":code}).json() for i in range(1,6)]
        assert client.post("/party/rooms/join",json={"name":"extra","code":code}).status_code==409
        assert len({s["token"] for s in sessions})==6
        with ExitStack() as stack:
            sockets=[]
            for s in sessions:
                sockets.append(stack.enter_context(client.websocket_connect("/party/ws/"+code+"?token="+s["token"])))
                for ws in sockets:
                    assert ws.receive_json()["type"]=="party.state"
            scores=[0]*6
            for r in range(1,11):
                actions={i:"C" if i%2 else "D" for i in range(6)}
                for i,ws in enumerate(sockets):
                    ws.send_json({"type":"action.submit","round_number":r,"action":actions[i]})
                    states=[peer.receive_json() for peer in sockets]
                    if i<5:
                        assert all(len(s["history"])==r-1 and len(s["submitted"])==i+1 for s in states)
                    else:
                        expected=resolve(r,actions,3)
                        for match in expected:
                            for seat,points in zip(match["seats"],match["points"]):
                                scores[seat]+=points
                        assert all(s["history"][-1]["matches"]==expected and s["scores"]==scores for s in states)
            assert all(s["finished"] for s in states)
            for i,ws in enumerate(sockets):
                ws.send_json({"type":"party.rematch","match_id":1})
                states=[peer.receive_json() for peer in sockets]
                if i<5:
                    assert all(s["finished"] and len(s["rematch_votes"])==i+1 for s in states)
            assert all(s["match_id"]==2 and s["round"]==1 and not s["history"] and s["scores"]==[0]*6 and not s["rematch_votes"] for s in states)
            sockets[0].send_json({"type":"action.submit","round_number":1,"action":"C","match_id":1})
            assert sockets[0].receive_json()["type"]=="error"
            sockets[0].send_json({"type":"action.submit","round_number":1,"action":"C","match_id":2})
            assert all(peer.receive_json()["submitted"]==[0] for peer in sockets)
    rooms.clear()


import pytest

@pytest.mark.parametrize("humans",range(1,6))
def test_mixed_party(humans):
    rooms.clear()
    with TestClient(app) as client:
        host=client.post("/party/rooms",json={"name":"Host","h":3}).json()
        code=host["code"]
        sessions=[host]+[client.post("/party/rooms/join",json={"name":str(i),"code":code}).json() for i in range(1,humans)]
        with ExitStack() as stack:
            sockets=[]
            for s in sessions:
                sockets.append(stack.enter_context(client.websocket_connect("/party/ws/"+code+"?token="+s["token"])))
                for ws in sockets:
                    assert not ws.receive_json()["started"]
            if humans>1:
                sockets[1].send_json({"type":"party.start"})
                assert sockets[1].receive_json()["type"]=="error"
                assert not sockets[1].receive_json()["started"]
            sockets[0].send_json({"type":"party.start"})
            states=[ws.receive_json() for ws in sockets]
            assert all(s["ready"] and s["bots"]==list(range(humans,6)) for s in states)
            assert client.post("/party/rooms/join",json={"name":"Late","code":code}).status_code==409
            scores=[0]*6
            for r in range(1,11):
                precommitted=dict(rooms[code].choices)
                assert set(precommitted)==set(range(humans,6))
                assert all("choices" not in s and len(s["history"])==r-1 for s in states)
                for i,ws in enumerate(sockets):
                    action="C" if (r+i)%2 else "D"
                    precommitted[i]=action
                    ws.send_json({"type":"action.submit","round_number":r,"action":action})
                    states=[peer.receive_json() for peer in sockets]
                    if i<humans-1:
                        assert all(len(s["history"])==r-1 for s in states)
                expected=resolve(r,precommitted,3)
                for match in expected:
                    for seat,points in zip(match["seats"],match["points"]):
                        scores[seat]+=points
                assert all(s["history"][-1]["matches"]==expected and s["scores"]==scores for s in states)
            assert all(s["finished"] for s in states)
            assert not rooms[code].choices
    rooms.clear()


def test_online_negotiation():
    rooms.clear()
    with TestClient(app) as client:
        host=client.post("/party/rooms",json={"name":"Host","h":3}).json()
        code=host["code"]
        sessions=[host]+[client.post("/party/rooms/join",json={"name":str(i),"code":code}).json() for i in range(1,6)]
        with ExitStack() as stack:
            sockets=[]
            for s in sessions:
                sockets.append(stack.enter_context(client.websocket_connect("/party/ws/"+code+"?token="+s["token"])))
                states=[ws.receive_json() for ws in sockets]
            sockets[0].send_json({"type":"party.promise","round_number":1,"promise":"C"})
            states=[ws.receive_json() for ws in sockets]
            assert states[0]["negotiation"]["mine"]=="C"
            assert states[5]["negotiation"]["theirs"]=="C"
            assert all(states[i]["negotiation"]["theirs"] is None for i in range(1,5))
            sockets[0].send_json({"type":"party.promise","round_number":1,"promise":"D"})
            assert sockets[0].receive_json()["type"]=="error"
            assert sockets[0].receive_json()["negotiation"]["mine"]=="C"
            for i,ws in enumerate(sockets):
                ws.send_json({"type":"action.submit","round_number":1,"action":"D" if i==0 else "C"})
                states=[peer.receive_json() for peer in sockets]
                if i<5:
                    assert all(not s["history"] and "choices" not in s for s in states)
            assert all(s["history"][0]["promises"]["0"]=="C" for s in states)
            assert all(s["history"][0]["matches"][0]["actions"]==["D","C"] for s in states)
            assert all(s["negotiation"]["mine"] is None for s in states)
            sockets[0].send_json({"type":"party.promise","round_number":1,"promise":"C"})
            assert sockets[0].receive_json()["type"]=="error"
            sockets[0].receive_json()
    rooms.clear()


def test_party_troll():
    rooms.clear()
    with TestClient(app) as client:
        host=client.post("/party/rooms",json={"name":"Host","h":3}).json()
        code=host["code"]
        guest=client.post("/party/rooms/join",json={"name":"Guest","code":code}).json()
        with ExitStack() as stack:
            a=stack.enter_context(client.websocket_connect("/party/ws/"+code+"?token="+host["token"]))
            a.receive_json()
            b=stack.enter_context(client.websocket_connect("/party/ws/"+code+"?token="+guest["token"]))
            a.receive_json()
            b.receive_json()
            a.send_json({"type":"party.start"})
            before=a.receive_json()
            b.receive_json()
            for target,item in [(0,"🍅"),(99,"🍅"),(True,"🍅"),(1,"invalid")]:
                a.send_json({"type":"party.troll","target":target,"item":item})
                assert a.receive_json()["type"]=="error"
            a.send_json({"type":"party.troll","target":1,"item":"🍅"})
            x,y=a.receive_json(),b.receive_json()
            assert x["troll"]==y["troll"]=={"id":1,"from":0,"to":1,"item":"🍅"}
            assert x["scores"]==before["scores"] and x["history"]==before["history"]
            assert x["submitted"]==before["submitted"]
            a.send_json({"type":"party.troll","target":1,"item":"🥚"})
            assert a.receive_json()["type"]=="error"
    rooms.clear()
