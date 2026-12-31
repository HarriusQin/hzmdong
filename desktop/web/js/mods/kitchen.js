// 模块：kitchen — 食材取用、烹饪（锅/灶/烤箱）、蛋托与食物摆放的反射脚本
Modules.defineModule({
  id: 'kitchen',
  version: '1.0.0',
  requires: ['npc-core', 'pet-affect'],
  setup(api) {
    function hot(active){
      room.stove=active;
      if(active)flowSound('sizzle',3850);else stopSound('sizzle')
    }
    function panOff(){
      g.heatAt=0;hot(false)
      if(live()&&pet.at==='pan'){Npc.act('settle','rug');if(ill(g,now))g.illPos=[pet.x,pet.y]}
      save(g)
    }
    function onPan(){
      if(!live()||away||listening()||g.pan||g.layout.pan||g.heatAt||g.refuses)return
      Npc.act('stopActivity');Npc.act('wake');Npc.act('settle','pan',true);g.heatAt=now;hot(true);Npc.act('sulk');save(g)
    }
    function getFood(k){
      const food=kind(k)
      if(!food)return ''
      const source=fromDish(k)
      if(source){
        const p=g[source]
        p.food='';p.served=0
        if(room.mealMove===source)room.mealMove=false
        carry=null
        return food
      }
      if(baskets.includes(k)){
        g.stock[k]=g.extra[k]?.shift()||null
      }else if(k==='fried'){g.pan='';g.fry=0;hot(false)}
      else if(k==='baked'){g.oven='';g.bake=0}
      delete g.foods[k];dropLayout(k);carry=null;return food
    }
    function cook(k){
      const a=kind(k),raw=uncut[a]||a
      if(!edible(k)||!panMenu[raw]||g.pan||g.layout.pan||g.heatAt||!live())return false
      g.pan=getFood(k);g.fry=now+(uncut[a]?2800:recipeTime.fry);hot(true);room.steam=t;save(g);return true
    }
    function bake(k){
      const raw=kind(k)
      if(!edible(k)||!ovenMenu[uncut[raw]||raw]||g.oven||!live())return false
      const ingredient=getFood(k)
      g.oven=uncut[ingredient]||ingredient;g.bake=now+recipeTime.bake;g.ovenOpen=false;carry=null;sound('shut');save(g);return true
    }
    function ovenTap(){
      g.ovenOpen=!g.ovenOpen
      if(g.bake>0)g.bake=-max(1,g.bake-now)
      else if(g.bake<0&&!g.ovenOpen)g.bake=now-g.bake
      sound(g.ovenOpen?'open':'shut');save(g)
    }
    function stoveTap(){
      if(g.heatAt){panOff();sound('tap');return}
      if(g.fry>0){g.fry=-max(1,g.fry-now);hot(false)}
      else if(g.fry<0){g.fry=now-g.fry;hot(true)}
      else if(!g.pan)hot(!room.stove)
      sound('tap');save(g)
    }
    function cartonDock(k,x,y){
      if(kind(k)!=='egg'||!live()||!rackHit(x,y))return false
      const holes=eggs.filter(q=>q===k||!g.stock[q]||g.layout[q])
      if(!holes.length)return false
      function delta(q){const [a,b]=eggSpot(eggs.indexOf(q));return dist(a,b-4,x,y)}
      const q=holes.sort((a,b)=>delta(a)-delta(b))[0]
      if(k===q)dropLayout(k)
      else if(eggs.includes(k)){
        // Reassign the displaced slot without teleporting another loose egg.
        g.stock[k]=g.stock[q]||null
        if(g.layout[q])flatLayout(k,...g.layout[q],zoneOf(q))
        else dropLayout(k)
      }else{
        // Yesterday's loose eggs have their own IDs. Preserve an occupied surface.
        if(g.layout[q]&&g.stock[q])parcel(g,g.stock[q],...g.layout[q],zoneOf(q))
        getFood(k)
      }
      g.stock[q]='egg';dropLayout(q);carry=null;room.docked=q;room.dockedAt=t
      sound('dish');save(g);return true
    }

    api.npc.action('hot', active => hot(active));
    api.npc.action('panOff', () => panOff());
    api.npc.action('onPan', () => onPan());
    api.npc.action('takeFood', k => getFood(k));

    // 旧 press('pan'|'skillet'|'cooking'|'stove')：灶台开关/调火（结尾 save）
    api.npc.reflex({
      id: 'tap-stove', on: 'kitchen:tap-stove', order: 10,
      run: function* (c) { stoveTap(); c.act.save(); },
    });

    // 旧 press('oven')：开/关烤箱门
    api.npc.reflex({
      id: 'tap-oven', on: 'kitchen:tap-oven', order: 10,
      run: function* (c) { ovenTap(); c.act.save(); },
    });

    // 旧 panOff()：拖起/长按小冻或灶台开关时关火
    api.npc.reflex({
      id: 'pan-off', on: 'kitchen:pan-off', order: 10,
      run: function* (c) { panOff(); },
    });

    // 旧 press 可食用物品：拿起到手上（暂停正在端盘的小冻）
    api.npc.reflex({
      id: 'pickup-food', on: 'kitchen:pickup-food', order: 10,
      run: function* (c, d) {
        if (kind(d.k)) { c.act.pauseServing(d.k); carry = d.k; c.act.sound('plop'); }
      },
    });

    // 旧 putDown 可食用物品：蛋托/上盘/喂食/入锅烤/放冰箱/摆放
    api.npc.reflex({
      id: 'drop-food', on: 'kitchen:drop-food', order: 10,
      run: function* (c, d) {
        const { k, x, y, onPet, target } = d;
        if (!kind(k) || cartonDock(k, x, y)) return;
        const dish = dishAt(x, y);
        if (dish && c.act.serve(k, dish)) return;
        // An occupied or original plate cannot accept a second portion.
        if (dish && fromDish(k)) { room.mealAt = t + 3000; return; }
        if (onPet && !dish && !boardFace(x, y)) { c.act.feed(k); return; }
        if (['skillet', 'pan', 'oven'].includes(target)) {
          const ok = target === 'oven' ? bake(k) : cook(k);
          if (ok) return;
        }
        if (target === 'fridge' && baskets.includes(k) && y > 166) { dropLayout(k); carry = null; c.act.sound('dish'); c.act.save(); return; }
        let spot = moveSpot(k, x, y, { target });
        if (spot) {
          if (fromDish(k) || ['fried', 'baked'].includes(k)) parcel(g, getFood(k), ...spot);
          else flatLayout(k, ...spot);
        }
        if (!spot && fromDish(k)) room.mealAt = t + 3000;
        carry = null; c.act.sound(spot ? 'plop' : 'tap'); c.act.save();
      },
    });
  },
});
