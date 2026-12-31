// 模块：room-fixtures — 房间固定物件的点击/拖动反应（灯、窗、钟、书架、画板、椅子、调光旋钮…）
Modules.defineModule({
  id: 'room-fixtures',
  version: '1.0.0',
  requires: ['npc-core', 'pet-affect', 'pet-activity'],
  setup(api) {
    function moveSeat(){
      const here=placedKeys().filter(k=>zoneOf(k)==='chair')
      g.angle=(g.angle+1)%4
      g.chair=false
      for(const k of here){
        let [x,y]=place('chair')
        if(isDish(k)){g[k].x=x;g[k].y=y}
        else g.layout[k]=[x,y]
      }
    }
    function startDial(x,y){
      const at=roomLight(now,g).knob
      const off=DIAL_Y+at*DIAL_LENGTH-y
      drag.pad=x<=319?5:(abs(off)<=4?off:0)

      sky.style.cursor='ns-resize'
    }
    function moveDial(x,y){
      if(!drag.sliding&&abs(y-drag.y)<(screenScale<1?4:2))return
      drag.sliding=true
      drag.preview=dialValue(x,y,drag,true)
      dialTween=null
      skyLast=-5000
    }
    function dropDial(d,x,y){
      const scrub=d.sliding||abs(y-d.y)>=(screenScale<1?5:3)
      const v=dialValue(x,scrub?y:d.y,d,scrub)
      setDial(v,scrub)
      sound('tap')
    }

    // 旧 press switch 里的房间物件（break 后统一 save）
    api.npc.reflex({
      id: 'room-tap', on: 'room:tap', order: 10,
      run: function* (c, d) {
        const { k, x, y } = d;
        switch (k) {
          case 'lamp': case 'lights': g.lamp = !g.lamp; c.act.sound('tap'); break;
          case 'calendar': room.cal = t + 540; show('calendar'); c.act.sound('rustle'); break;
          case 'clock': if (g.lightDial != null) setDial(null); room.ring = room.ring > t ? 0 : t + 860; c.act.sound('chime'); break;
          case 'window': g.blind = !g.blind; room.curtainAt = t; c.act.sound('rustle'); break;
          case 'picture': g.picture = (g.picture + 1) % 3; c.act.sound('tap'); break;
          case 'radio': g.music = !g.music; if (g.music) beginSound(); else music.pause(); c.act.sound('tap'); break;
          case 'chair': moveSeat(); c.act.sound('tap'); break;
          case 'bed':
            if (tuckedIn()) { c.act.wake(); pet.blink = t + 130; }
            room.fluff = t + 500; c.act.sound('rustle'); break;
          case 'pillow': g.pillowInside = !g.pillowInside; c.act.sound('rustle'); break;
          case 'drawer': room.drawer = !room.drawer; c.act.sound(room.drawer ? 'open' : 'shut'); break;
          case 'book0': case 'book2': case 'book3': case 'book': case 'books':
            room.readBook = k === 'books' ? 'book' : k;
            if (guides() && !listening() && !pet.move && pet.at !== 'bath' && pet.at !== 'sleep' && !room.mealMove && dist(pet.x, pet.y, 339, 265) < 60) {
              pet.at = pet.at === 'read' ? 'rest' : 'read'; pet.since = t; pet.nextAct = t + 52000;
              c.act.stopActivity(); care(g, now, 'play'); rememberPlay(g, 'read');
            }
            c.act.sound('rustle'); break;
          case 'sketch':
            if (room.running === 'draw' && pet.at === 'draw') { c.act.stopActivity(); pet.at = 'rest'; }
            else if (!g.refuses && free() && !pet.hidden && !listening() && !pet.move && dist(pet.x, pet.y, ...place('draw')) < 2) c.act.activity('draw', false, true);
            else { g.canvas = { progress: 0 }; }
            c.act.sound('rustle'); break;
          case 'chime': room.breeze = !room.breeze; c.act.sound(room.breeze ? 'chime' : 'tap'); break;
          case 'flowers': room.bloom = !room.bloom; if (room.bloom) flare(x, y, 'twinkle', 6); c.act.sound('plop'); break;
          case 'potted': room.pot = room.pot > t ? 0 : t + 1450; c.act.sound('plop'); if (room.pot) flare(x, y, 'bubble', 4); break;
          case 'shelf': room.wiggle = room.wiggle > t ? 0 : t + 1450; c.act.sound('tap'); break;
          case 'board': c.act.sound('tap'); break;
          case 'coaster': c.act.sound('tap'); break;
        }
        c.act.save();
      },
    });

    // 旧 onDown/onMove/onUp：调光旋钮
    api.npc.reflex({
      id: 'dial', on: 'room:dial', order: 10,
      run: function* (c, d) {
        if (d.phase === 'start') startDial(d.x, d.y);
        else if (d.phase === 'move') moveDial(d.x, d.y);
        else dropDial(d.gesture, d.x, d.y);
      },
    });
  },
});
