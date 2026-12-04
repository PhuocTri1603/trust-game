import asyncio
import secrets
import string
import time
from dataclasses import dataclass, field
from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field
from .game_engine import validate_h, ROUNDS
from .party_engine import pairs, resolve, SEATS

router = APIRouter(prefix="/party")
@dataclass
class PartyRoom:
    code: str
    h: int
    names: dict = field(default_factory=dict)
    tokens: dict = field(default_factory=dict)
    clients: dict = field(default_factory=dict)
    choices: dict = field(default_factory=dict)
    promises: dict = field(default_factory=dict)
    bots: dict = field(default_factory=dict)
    troll_times: dict = field(default_factory=dict)
    troll_event: dict | None = None
    troll_id: int = 0
    match_id: int = 1
    rematch_votes: set = field(default_factory=set)
    troll_counts: dict = field(default_factory=dict)
    started: bool = False
    history: list = field(default_factory=list)
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    touched: float = field(default_factory=time.monotonic)

rooms = {}
lobby_lock = asyncio.Lock()
class Create(BaseModel):
    name: str = Field(min_length=1,max_length=20)
    h: int = 3
class Join(BaseModel):
    name: str = Field(min_length=1,max_length=20)
    code: str

def add(room, name):
    name = name.strip()
    if not name:
        raise HTTPException(422,"Name required")
    seat = len(room.tokens)
    token = secrets.token_urlsafe(32)
    room.names[seat] = name
    room.tokens[seat] = token
    room.touched = time.monotonic()
    return {"code":room.code,"seat":seat,"token":token,"h":room.h}

@router.post("/rooms")
async def create(req: Create):
    try:
        validate_h(req.h)
    except ValueError as exc:
        raise HTTPException(422,str(exc)) from exc
    async with lobby_lock:
        for code,room in list(rooms.items()):
            if not room.clients and time.monotonic()-room.touched > 3600:
                del rooms[code]
        code = ''.join(secrets.choice(string.ascii_uppercase+string.digits) for _ in range(6))
        while code in rooms:
            code = ''.join(secrets.choice(string.ascii_uppercase+string.digits) for _ in range(6))
        room = PartyRoom(code,req.h)
        session = add(room,req.name)
        rooms[code] = room
        return session

@router.post("/rooms/join")
async def join(req: Join):
    async with lobby_lock:
        room = rooms.get(req.code.strip().upper())
        if room is None:
            raise HTTPException(404,"Room not found")
        async with room.lock:
            if room.started or len(room.tokens)>=SEATS:
                raise HTTPException(409,"Room full")
            session = add(room,req.name)
            await broadcast(room)
            return session

TROLL_ITEMS = ("🍅","🥚","😂","🤡","🧂","🧻","🐍","🧱","🌹","👑")

def troll(room, sender, target, item):
    room.troll_id += 1
    if len(room.history)<ROUNDS:
        room.troll_counts[sender]=room.troll_counts.get(sender,0)+1
    room.troll_event = {"id":room.troll_id,"from":sender,"to":target,"item":item}

BOT_NAMES = ("Luna","Pip","Nori","Rex","Kiko")

def ready(room):
    return room.started and set(room.clients)==set(room.tokens)

def bot_action(room, seat, round_number):
    name = room.bots[seat]
    if name == "Pip":
        return "C"
    if name == "Rex":
        return "D"
    if name == "Kiko":
        opponent = next(b if a==seat else a for a,b in pairs(round_number) if seat in (a,b))
        for turn in reversed(room.history):
            for match in turn["matches"]:
                if set(match["seats"])=={seat,opponent}:
                    return match["actions"][match["seats"].index(opponent)]
        return "C"
    return secrets.choice(("C","D"))

def prepare_round(room):
    r = len(room.history)+1
    if room.started and r<=ROUNDS:
        for seat in room.bots:
            if seat not in room.choices:
                room.choices[seat]=bot_action(room,seat,r)
                room.promises[seat]='D' if room.bots[seat]=='Nori' and r%2==0 else 'C'

def start(room):
    room.started=True
    for seat,name in zip(range(len(room.tokens),SEATS),BOT_NAMES):
        room.bots[seat]=name
        room.names[seat]=name
    prepare_round(room)

def opponent_of(seat,r):
    return next(b if a==seat else a for a,b in pairs(r) if seat in (a,b))

def greeting(room,seat,r):
    opponent=opponent_of(seat,r)
    if opponent not in room.bots:
        return None
    for turn in reversed(room.history):
        for match in turn["matches"]:
            if set(match["seats"])=={seat,opponent}:
                action=match["actions"][match["seats"].index(seat)]
                if turn.get("promises",{}).get(str(seat))=="C" and action=="D":
                    return "Năm vòng rồi. Tưởng tôi quên à?"
                if action=="D" and match["actions"][match["seats"].index(opponent)]=="C":
                    return "Sổ nợ vẫn còn tên bạn nhé!"
                break
    return {"Luna":"Mẹ dặn không được tin người. Nhưng bạn chắc khác!","Pip":"Tình nghĩa không trả được tiền điện, nhưng tôi vẫn tin.","Nori":"Tôi còn không biết mình định làm gì.","Rex":"Tôi không phản bội. Tôi chỉ tối ưu lợi nhuận.","Kiko":"Tôi không thù dai. Tôi chỉ có trí nhớ tốt."}[room.bots[opponent]]

def state(room,seat):
    scores = [0]*SEATS
    for turn in room.history:
        for match in turn["matches"]:
            for i,p in zip(match["seats"],match["points"]):
                scores[i]+=p
    finished = len(room.history)==ROUNDS
    round_number = min(len(room.history)+1,ROUNDS)
    return {"type":"party.state","code":room.code,"seat":seat,"h":room.h,
            "names":[room.names.get(i) for i in range(SEATS)],
            "connected":sorted(room.clients),"submitted":sorted(room.choices),
            "bots":sorted(room.bots),"started":room.started,"ready":ready(room),
            "human_count":len(room.tokens),
            "round":round_number,"pairs":pairs(round_number),"scores":scores,
            "history":room.history,"finished":finished,"match_id":room.match_id,"rematch_votes":sorted(room.rematch_votes),"troll_counts":room.troll_counts,"troll":room.troll_event,
            "negotiation": {"mine":room.promises.get(seat),
                "theirs":room.promises.get(opponent_of(seat,round_number)),
                "locked":seat in room.promises,
                "greeting":greeting(room,seat,round_number)} if room.started and not finished else None}

async def broadcast(room):
    for seat,ws in list(room.clients.items()):
        try:
            await ws.send_json(state(room,seat))
        except Exception:
            if room.clients.get(seat) is ws:
                room.clients.pop(seat,None)

@router.websocket("/ws/{code}")
async def socket(ws: WebSocket,code: str):
    room = rooms.get(code.upper())
    token = ws.query_params.get("token","")
    seat = next((i for i,t in room.tokens.items() if secrets.compare_digest(t,token)),None) if room else None
    if seat is None:
        await ws.close(code=1008)
        return
    await ws.accept()
    async with room.lock:
        if rooms.get(room.code) is not room:
            await ws.close(code=1008)
            return
        old = room.clients.get(seat)
        room.clients[seat]=ws
        if old:
            try:
                await old.close(code=4000)
            except Exception:
                pass
        if not room.started and len(room.clients)==SEATS:
            start(room)
        await broadcast(room)
    try:
        while True:
            msg = await ws.receive_json()
            async with room.lock:
                if room.clients.get(seat) is not ws:
                    break
                if isinstance(msg,dict) and msg.get("type")=="party.start":
                    if seat!=0 or room.started or set(room.clients)!=set(room.tokens):
                        await ws.send_json({"type":"error","message":"Only host can start when all joined humans are connected"})
                        await ws.send_json(state(room,seat))
                        continue
                    start(room)
                    room.touched=time.monotonic()
                    await broadcast(room)
                    continue
                if isinstance(msg,dict) and msg.get("type")=="party.rematch":
                    if len(room.history)!=ROUNDS or msg.get("match_id")!=room.match_id or not ready(room):
                        await ws.send_json({"type":"error","message":"Chưa thể tái đấu"})
                        continue
                    room.rematch_votes.add(seat)
                    if room.rematch_votes==set(room.tokens):
                        room.match_id+=1
                        room.history.clear()
                        room.choices.clear()
                        room.promises.clear()
                        room.rematch_votes.clear()
                        room.troll_counts.clear()
                        room.troll_event=None
                        prepare_round(room)
                    room.touched=time.monotonic()
                    await broadcast(room)
                    continue
                if isinstance(msg,dict) and msg.get("type")=="party.troll":
                    target,item=msg.get("target"),msg.get("item")
                    now=time.monotonic()
                    if (not room.started or type(target) is not int or target==seat
                        or target not in room.names or item not in TROLL_ITEMS
                        or now-room.troll_times.get(seat,-100)<2):
                        await ws.send_json({"type":"error","message":"Troll chưa hợp lệ hoặc quá nhanh"})
                        continue
                    room.troll_times[seat]=now
                    troll(room,seat,target,item)
                    room.touched=now
                    await broadcast(room)
                    continue
                r = len(room.history)+1
                if isinstance(msg,dict) and msg.get("match_id",1)!=room.match_id:
                    await ws.send_json({"type":"error","message":"Trận đấu đã thay đổi"})
                    continue
                if isinstance(msg,dict) and msg.get("type")=="party.promise":
                    if (not ready(room) or r>ROUNDS or msg.get("round_number")!=r
                        or msg.get("promise") not in ("C","D","none") or seat in room.promises or seat in room.choices):
                        await ws.send_json({"type":"error","message":"Invalid or already locked promise"})
                        await ws.send_json(state(room,seat))
                        continue
                    room.promises[seat]=msg["promise"]
                    room.touched=time.monotonic()
                    await broadcast(room)
                    continue
                if (not isinstance(msg,dict) or msg.get("type")!="action.submit"
                    or msg.get("action") not in ("C","D") or msg.get("round_number")!=r
                    or r>ROUNDS or not ready(room) or seat in room.choices):
                    await ws.send_json({"type":"error","message":"Invalid action, round or room not ready"})
                    await ws.send_json(state(room,seat))
                    continue
                room.promises.setdefault(seat,"none")
                room.choices[seat]=msg["action"]
                if len(room.choices)==SEATS:
                    room.history.append({"round":r,"matches":resolve(r,room.choices,room.h),"promises":{str(i):p for i,p in room.promises.items()}})
                    for match in room.history[-1]["matches"]:
                        for i,bot in enumerate(match["seats"]):
                            other=match["seats"][1-i]
                            if bot in room.bots and other in room.tokens and match["actions"][i]=="C" and match["actions"][1-i]=="D":
                                troll(room,bot,other,"🍅")
                    room.choices.clear()
                    room.promises.clear()
                    prepare_round(room)
                room.touched=time.monotonic()
                await broadcast(room)
    except WebSocketDisconnect:
        pass
    finally:
        async with room.lock:
            if room.clients.get(seat) is ws:
                room.clients.pop(seat,None)
                room.touched=time.monotonic()
                await broadcast(room)
