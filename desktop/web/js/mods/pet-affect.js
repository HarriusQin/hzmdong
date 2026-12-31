// 模块：pet-affect — 小冻的情绪/说话/闹别扭/和好反应（旧 talk/happy/sulk/runOff/bothered/celebratePeace）
Modules.defineModule({
  id: 'pet-affect',
  version: '1.0.0',
  requires: ['npc-core'],
  setup(api) {
    function talk(){if(!live()||listening()||tuckedIn()||away||!hasTouched)return;pet.talk=t+speak();pet.nextTalk=t+rand(21000,69000)}
    function happy(jump=true,occasion=''){
      pet.smile=occasion==='name'?t+2450:occasion==='ball'?t+1650:0;pet.jump=jump?t+810:0;pet.nextAct=t+rand(9300,23000)
    }
    function sulk(){pet.lines=t+3400;pet.smile=0;pet.jump=0;pet.talk=0;sound('tap')}
    function celebratePeace(){
      // Wait to show the one heart until the pet is actually visible.
      pet.lines=0;room.curious=0;room.heart={generation:g.generation,start:null}
      if(!tuckedIn()&&!ill(g,now)&&!pet.hidden&&!listening()&&!g.heatAt){
        pet.smile=t+1700;pet.nextAct=max(pet.nextAct,t+2800)
      }
    }
    function runOff(){
      sulk();room.running='';room.volley=null;room.mealMove=false;
      if(free()){Npc.act('settle',pick(['garden','mat','rug','wait'].filter(k=>k!==pet.at)));pet.nextAct=t+4700}
    }
    function bothered(){
      if(!live())return false;
      if(g.refuses||disturb(g,now)){runOff();save(g);return true}
      if(g.moves.length>=10)sulk()
      save(g);return false
    }
    function noticeMeal(){
      if(!g.refuses||!free()||listening()||tuckedIn())return
      room.curious=t+7200;pet.lines=0;happy(false);talk()
    }
    const emotes = { happy: () => happy(), sulk: () => sulk() };

    api.npc.action('talk', () => talk());
    api.npc.action('say', () => talk());
    api.npc.action('happy', (jump = true, occasion = '') => happy(jump, occasion));
    api.npc.action('sulk', () => sulk());
    api.npc.action('emote', id => {
      if (!Object.prototype.hasOwnProperty.call(emotes, id)) throw new Error('unknown emote: ' + id);
      return emotes[id]();
    });
    api.npc.action('runOff', () => runOff());
    api.npc.action('bothered', () => bothered());
    api.npc.action('celebratePeace', () => celebratePeace());
    api.npc.action('noticeMeal', () => noticeMeal());
  },
});
