// 模块：dishes — 碗盘、杯子、水龙头、水池与洗碗（旧 faucet / glassDrop / dishDrop / flush 等）
Modules.defineModule({
  id: 'dishes',
  version: '1.0.0',
  requires: ['npc-core', 'pet-affect'],
  setup(api) {
    function returnGlass(){
      if(room.filling)faucet(false)
      g.tumbler.sink=false;dropLayout('glass')
      if(carry==='glass')carry=null
    }
    function clearSink(forKey){
      const k=basinDish()
      if(g.rinsing&&forKey!=='puddle')return false
      if(k&&k!==forKey){
        const p=g[k]
        if(p.dirty&&forKey!=='puddle')return false
        const spot=moveSpot(k,153,258,{used:true})
        if(!spot)return false
        dockDish(p,'room',spot[0],spot[1]);p.surface=spot[2]
      }
      if(forKey!=='glass'&&g.tumbler.sink){
        returnGlass()
        putHere('glass',150,263,{used:true})
      }
      if(room.tap)faucet(false)
      return true
    }
    function wateredPot(x,y){
      let [a,b]=g.layout.potted||[146,384]
      if(abs(x-a)<=18&&y>=b-36&&y<=b+6)return ['herb',a,b]
      const [u,v]=loc('flowers');if(abs(x-u)<=17&&y>=v-40&&y<=v+6)return ['daisy',u,v]
      return null
    }
    function faucet(on){
      room.tap=on;room.rinse=0;room.rinseKey=null;room.filling=0;room.unmaking=0;
      if(!on){stopSound('tapWater');return}
      flowSound('tapWater',2450)
      const k=basinDish()
      if(g.stage==='gone'&&g.rinsing)room.unmaking=t||1
      else if(k&&g[k].dirty){room.rinseKey=k;room.rinse=t||1}
      else if(g.tumbler.sink&&!g.tumbler.full)room.filling=t||1
    }
    function flush(){
      if(g.stage!=='gone'||!g.rinsing||!room.tap)return;
      const lightDial=g.lightDial;g=newCup(g);if(lightDial!=null)g.lightDial=lightDial;room.cab=-1;g.dishDrawerOpen=false;room.drawer=false;g.pillowInside=false;room.rinse=0;room.mealMove=false;room.mealAt=0;
      Npc.act('stopActivity');faucet(false);Npc.act('wash',false);Npc.act('hot',false);drag=carry=null;pet.lines=0;pet.smile=0;pet.hidden=false;
      burst=[];show('');pouring=-5000;save(g);sound('chime');flare(164,164,'bubble',9);flare(107,186,'twinkle',6)
    }
    function checkWaterTarget(){
      if(room.filling&&(!g.tumbler.sink||g.tumbler.full)||
         room.rinse&&(basinDish()!==room.rinseKey||!g[room.rinseKey]?.dirty))faucet(false)
    }
    function sinkTap(){
      if(room.tap){faucet(false);sound('tap');return}
      faucet(true);sound('plop')
    }
    function cupboardTap(){
      room.cab=room.cab<0?3:-1;g.dishDrawerOpen=room.cab===3
      sound(room.cab===3?'open':'shut')
    }
    function glassDrop(x,y,onPet,target){
      carry=null
      const cup=g.tumbler
      const plant=cup.full&&wateredPot(x,y)
      if(plant){
        const [which,a,b]=plant
        if(cup.sink&&room.tap)faucet(false)
        cup.sink=false;cup.full=false
        if(which==='herb')room.lastHerb=t
        else room.lastDaisy=t
        // A full tumbler gives one drink. The empty glass remains in reach.
        let done=false
        const prefer=a<230?1:-1
        for(const [dx,dy] of [[prefer*28,2],[prefer*35,6],[-prefer*31,1],[0,-23]]){
          const p=moveSpot('glass',a+dx,b+dy,{used:true})
          if(!p||p[2]!=='floor'||abs(p[0]-a)<24&&abs(p[1]-b)<23||
             !pet.hidden&&live()&&abs(pet.x-p[0])<29&&abs(pet.y-p[1])<24)continue
          flatLayout('glass',...p);done=true;break
        }
        if(!done)parkBy('glass',a,b)
        sound('pour')
      }else if(inBasin(x,y)||tapControl(x,y)){
        if(!clearSink('glass')){sound('tap');return}
        dropLayout('glass');cup.sink=true
        sound('dish')
      }else if(onPet&&cup.full&&live()&&!pet.hidden&&!away&&!g.heatAt&&!g.refuses){
        if(cup.sink&&room.tap)faucet(false)
        cup.sink=cup.full=false
        parkBy('glass',pet.x,pet.y)
        Npc.stimulus('pet:ate',{food:'water',served:false});return
      }else if(onPet){
        if(cup.sink)faucet(false)
        cup.sink=false;parkBy('glass',pet.x,pet.y);sound('tap')
      }else if(abs(x-142)<=13&&abs(y-114)<=15){
        returnGlass();sound('dish')
      }else{
        const spot=moveSpot('glass',x,y,{target})
        if(spot){
          if(cup.sink&&room.tap)faucet(false)
          cup.sink=false;flatLayout('glass',...spot);sound('dish')
        }else sound('tap')
      }
      save(g)
    }
    function dishDrop(which,x,y,onPet,target){
      const p=g[which]
      if(!dishVisible(which))return
      carry=null
      const from=p.where
      if(onPet&&p.food&&live()&&!g.heatAt){
        const loc=moveSpot(which,pet.x,pet.y,{beside:true})
        if(loc){dockDish(p,'room',loc[0],loc[1]);p.surface=loc[2]}
        Npc.act('eatFromDish',which);return
      }
      if((inBasin(x,y)||tapControl(x,y))&&!p.food&&!g.rinsing){
        if(!clearSink(which)){sound('tap');return}
        dockDish(p,'sink')
        sound('dish')
      }else if(target==='cab'&&!p.food&&!p.dirty){
        if(from==='sink')faucet(false)
        dockDish(p,'drawer');room.cab=3;g.dishDrawerOpen=true;sound('dish')
      }else{
        const spot=moveSpot(which,x,y,{target})
        if(!spot){sound('tap');return}
        if(from==='sink')faucet(false)
        dockDish(p,'room',spot[0],spot[1]);p.surface=spot[2]
        if(p.food)room.mealAt=t+2000
        sound('dish')
      }
      room.mealMove=false
      save(g)
    }

    api.npc.action('faucet', on => faucet(on));
    api.npc.action('checkWaterTarget', () => checkWaterTarget());
    api.npc.action('flush', () => flush());
    api.npc.action('glassDrop', (x, y, onPet, target) => glassDrop(x, y, onPet, target));

    // 旧 putDown('glass')：水杯落地（浇花 / 水槽 / 喂水 / 放回杯垫 / 摆放）
    api.npc.reflex({
      id: 'drop-glass', on: 'dishes:drop-glass', order: 10,
      run: function* (c, d) { glassDrop(d.x, d.y, d.onPet, d.target); },
    });

    // 旧 putDown('plate'|'plate2')：盘子落地（喂到小冻嘴边 / 水槽 / 碗柜 / 摆放）
    api.npc.reflex({
      id: 'drop-dish', on: 'dishes:drop-dish', order: 10,
      run: function* (c, d) { dishDrop(d.k, d.x, d.y, d.onPet, d.target); },
    });

    // 旧 putDown('puddle')：只剩小水洼时收进水槽或摆到地上
    api.npc.reflex({
      id: 'drop-puddle', on: 'dishes:drop-puddle', order: 10,
      run: function* (c, d) {
        const { x, y, target } = d;
        if (g.stage !== 'gone') return;
        carry = null;
        if (inBasin(x, y)) {
          if (!clearSink('puddle')) return;
          g.rinsing = true; g.drop = [163, 163]; faucet(false); c.act.sound('plop');
        } else {
          const spot = moveSpot('puddle', x, y, { target });
          if (spot) { g.rinsing = false; g.drop = spot.slice(0, 2); room.unmaking = 0; c.act.sound('tap'); }
        }
        c.act.save(); return;
      },
    });

    // 旧 press('sink', x, y)：正在冲洗/端着餐具点水龙头/直接点水槽
    api.npc.reflex({
      id: 'tap-sink', on: 'dishes:tap-sink', order: 10,
      run: function* (c, d) {
        if (d.via === 'rinsing') { sinkTap(); return; }
        if (d.via === 'carry') { carry = null; sinkTap(); return; }
        if (d.x == null || tapControl(d.x, d.y)) sinkTap();
        c.act.save();
      },
    });

    // 旧 press('plate'|'plate2')：拿起盘子（或先关掉水龙头）
    api.npc.reflex({
      id: 'pickup-plate', on: 'dishes:pickup-plate', order: 10,
      run: function* (c, d) {
        const k = d.k;
        if (!dishVisible(k)) return;
        if (g[k].where === 'sink' && g[k].dirty && room.tap) { faucet(false); c.act.sound('tap'); }
        else { carry = k; c.act.sound('dish'); }
        c.act.save();
      },
    });

    // 旧 press('glass')：拿起杯子（或先关水）
    api.npc.reflex({
      id: 'pickup-glass', on: 'dishes:pickup-glass', order: 10,
      run: function* (c) {
        if (g.tumbler.sink && room.filling) { faucet(false); c.act.sound('tap'); }
        else { carry = 'glass'; c.act.sound('dish'); }
        c.act.save();
      },
    });

    // 旧 press('puddle')：拿起水洼
    api.npc.reflex({
      id: 'pickup-puddle', on: 'dishes:pickup-puddle', order: 10,
      run: function* (c) { carry = 'puddle'; c.act.sound('plop'); c.act.save(); },
    });

    // 旧 press('cab')：开关碗柜抽屉
    api.npc.reflex({
      id: 'tap-cab', on: 'dishes:tap-cab', order: 10,
      run: function* (c) { cupboardTap(); c.act.save(); },
    });

    // 旧 onMove：开始拖杯子时关掉正在接的水
    api.npc.reflex({
      id: 'drag-glass', on: 'dishes:drag-glass', order: 10,
      run: function* (c) { if (room.filling) faucet(false); c.act.sound('dish'); },
    });

    // 旧 onMove：开始拖盘子时关水/暂停端盘
    api.npc.reflex({
      id: 'drag-dish', on: 'dishes:drag-dish', order: 10,
      run: function* (c, d) {
        const k = d.k;
        if (room.rinse && k === basinDish()) faucet(false);
        if (room.mealMove === k) { c.act.stopActivity(); pet.move = null; pet.at = 'rest'; }
      },
    });
  },
});
