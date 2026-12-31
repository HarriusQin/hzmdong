// 模块：ui-panels — 面板与表单交互（冰箱/信纸/封蜡/回信/命名）及抽屉纸笔
Modules.defineModule({
  id: 'ui-panels',
  version: '1.0.0',
  requires: ['npc-core', 'pet-affect', 'kitchen'],
  setup(api) {
    function tapFridge(){
      if(panel==='fridge'){closeIce(g,now);g.open=false;show('');sound('shut')}
      else{openIce(g,now);g.open=g.stage==='start';show('fridge');sound('open')}
      save(g)
    }
    function pour(){
      if(g.filled)return;
      g.cup=true;g.tray=true;g.filled=true;pouring=t;sound('pour');save(g)
    }
    function hatch(){
      if(g.stage!=='start'||g.elapsed<CHILL)return;
      g.stage='name';g.open=false;show('name');save(g);sound('chime')
    }
    function inkAt(x,y){
      x=cap(round(x/2)*2,96,364);y=cap(round(y/2)*2,105,270);
      let a=marks[marks.length-1];if(!a)return;
      let p=a[a.length-1];if(p&&dist(...p,x,y)<2.8)return;
      if(a.length<850)a.push([x,y])
    }
    function openPaper(){
      if(!live()||g.lastNote>=calendarKey(now)){room.drawer=!room.drawer;sound('rustle');return}
      room.drawer=true;marks=g.scribble?.day===calendarKey(now)?g.scribble.lines:[];show('paper');sound('rustle')
    }
    function leaveLetter(){
      g.scribble=hasInk(marks)?{day:calendarKey(now),lines:marks}:null
      marks=[];show('');room.drawer=true;save(g);sound('shut')
    }
    function fileLetter(){
      if(!hasInk(marks)){leaveLetter();return}
      if(!writeNote(g,now,marks)){sound('tap');return}
      g.scribble=null;
      save(g);show('');room.drawer=false;marks=[];sound('rustle')
    }

    api.npc.action('tapFridge', () => tapFridge());
    api.npc.action('pour', () => pour());
    api.npc.action('hatch', () => hatch());
    api.npc.action('openPaper', () => openPaper());
    api.npc.action('leaveLetter', () => leaveLetter());
    api.npc.action('fileLetter', () => fileLetter());

    // 旧 press('fridge') / 冰箱门点击
    api.npc.reflex({
      id: 'tap-fridge', on: 'ui:tap-fridge', order: 10,
      run: function* (c) { tapFridge(); },
    });

    // 旧 press 在冰箱面板打开时
    api.npc.reflex({
      id: 'fridge-tap', on: 'ui:fridge-tap', order: 10,
      run: function* (c, d) {
        const { k, x, y } = d;
        if (t - pouring < 700) return;
        if (k === 'door') { tapFridge(); return; }
        if (k === 'tray') {
          if (g.elapsed >= CHILL) { hatch(); return; }
          if (!g.filled && g.cup) { pour(); return; }
          g.tray = !g.tray; c.act.sound('tap');
        } else if (k === 'cup') {
          if (g.tray && !g.filled) { pour(); return; }
          g.cup = !g.cup; c.act.sound('tap');
        } else if (k === 'peek') { c.act.sound('plop'); pet.blink = t + 150; }
        else if (shelfKeys.includes(k) && g.stock[k]) { tapFridge(); carry = k; c.act.noticeMeal(); c.act.save(); c.act.sound('plop'); }
        else if (k === 'inside' && g.tray && y < 158) { g.tray = false; c.act.sound('tap'); }
        c.act.save(); return;
      },
    });

    // 旧 press 在信纸面板打开时
    api.npc.reflex({
      id: 'paper-tap', on: 'ui:paper-tap', order: 10,
      run: function* (c, d) {
        if (d.k === 'send') fileLetter();
        else if (d.k === 'outside' || d.k === 'close') leaveLetter();
        else if (d.k === 'undo') { marks.pop(); c.act.sound('tap'); }
      },
    });

    // 旧 press 在封蜡面板
    api.npc.reflex({
      id: 'seal-tap', on: 'ui:seal-tap', order: 10,
      run: function* (c) {
        if (availableLetter()) { show('reply'); c.act.sound('rustle'); } else show('');
      },
    });

    // 旧 press 在回信面板
    api.npc.reflex({
      id: 'reply-tap', on: 'ui:reply-tap', order: 10,
      run: function* (c) {
        if (t - readAt < 500) return;
        g.letters.shift(); g.pillowInside = false; c.act.save(); show(''); c.act.sound('rustle'); return;
      },
    });

    // 旧 press：其它面板点任意处关闭
    api.npc.reflex({
      id: 'panel-close', on: 'ui:panel-close', order: 10,
      run: function* (c) { show(''); c.act.sound('shut'); },
    });

    // 旧 press('paper'|'pen')：打开便签纸
    api.npc.reflex({
      id: 'open-paper', on: 'ui:open-paper', order: 10,
      run: function* (c, d) { openPaper(); if (d && d.save) c.act.save(); },
    });

    // 旧 press('letter')：打开封蜡面板
    api.npc.reflex({
      id: 'open-seal', on: 'ui:open-seal', order: 10,
      run: function* (c) { show('seal'); c.act.sound('rustle'); c.act.save(); },
    });

    // 旧 putDown('letter')：把信放到枕头上
    api.npc.reflex({
      id: 'letter-drop', on: 'ui:letter-drop', order: 10,
      run: function* (c) { if (availableLetter()) { show('seal'); c.act.sound('rustle'); } },
    });

    // 旧 onDown/onMove：在信纸上画线（start 时新起一笔）
    api.npc.reflex({
      id: 'paper-ink', on: 'ui:paper-ink', order: 10,
      run: function* (c, d) { if (d.start) marks.push([]); inkAt(d.x, d.y); },
    });

    // 旧 onUp：冰箱面板里拖放杯/托盘
    api.npc.reflex({
      id: 'fridge-panel-drop', on: 'ui:fridge-panel-drop', order: 10,
      run: function* (c, d) {
        const { k, x, y } = d;
        if (k === 'cup') {
          if (!g.filled && insideMold(g, x, y)) pour();
          else { g.cup = y >= 247; c.act.sound('tap'); }
        } else if (k === 'tray') {
          if (g.elapsed >= CHILL) { hatch(); return; }
          g.tray = y > 255; c.act.sound('tap');
        }
        c.act.save(); return;
      },
    });

    // 旧 onMove：冰箱面板里拖走货架上的食材/偷看的小冻
    api.npc.reflex({
      id: 'fridge-drag-take', on: 'ui:fridge-drag-take', order: 10,
      run: function* (c, d) {
        tapFridge(); mouse = [d.x, d.y]; drag.taken = true;
        if (d.k === 'peek') { c.act.settle('door', true); drag.k = 'pet'; }
        else c.act.noticeMeal();
      },
    });

    // 旧表单提交：取名完成
    api.npc.reflex({
      id: 'submit-name', on: 'ui:submit-name', order: 10,
      run: function* (c, d) {
        if (g.gender == null) { c.act.sound('tap'); return; }
        g.name = d.name; now = Date.now(); arrive(g, now); show(''); c.act.save();
        c.act.settle('rug', true); pet.untilWake = now + 10 * 60000; pet.nextTalk = t + 4200;
        c.act.happy(true, 'name'); c.act.sound('hop'); flare(238, 254);
      },
    });

    // 旧名字面板的性别按钮
    api.npc.reflex({
      id: 'pick-gender', on: 'ui:pick-gender', order: 10,
      run: function* (c, d) { g.gender = d.j; c.act.sound('plop'); c.act.save(); },
    });

    // 旧 Escape 键
    api.npc.reflex({
      id: 'escape', on: 'ui:escape', order: 10,
      run: function* (c) {
        if (!panel && miniKinds.includes(away)) { backHome(); return; }
        cancelNameGesture();
        if (panel === 'fridge') tapFridge();
        else if (panel === 'paper') leaveLetter();
        else if (panel !== 'name') show('');
        carry = null;
        if (zoom !== 1) changeZoom(1, 0, 0);
      },
    });
  },
});
