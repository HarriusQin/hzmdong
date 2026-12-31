// 模块：npc-core — 内核基础动作原语（身体/行为状态的操作）与通用动词
Modules.defineModule({
  id: 'npc-core',
  version: '0.3.0',
  requires: ['legacy-world'],
  setup(api) {
    api.npc.action('stopActivity', () => stopActivity());
    api.npc.action('wake', () => wake());
    api.npc.action('settle', (k, immediate = false, pt = null) => settle(k, immediate, pt));
    api.npc.action('activity', (k, auto = false, immediate = false) => activity(k, auto, immediate));

    // 通用动词：行为/反射脚本里常用的高层操作
    api.npc.action('goTo', (k, immediate = false, pt = null) => settle(k, immediate, pt));
    api.npc.action('moveHome', (k, x, y) => moveHome(k, x, y));
    const emotes = { happy: () => happy(), sulk: () => sulk() };
    api.npc.action('emote', id => {
      if (!Object.prototype.hasOwnProperty.call(emotes, id)) throw new Error('unknown emote: ' + id);
      return emotes[id]();
    });
    api.npc.action('say', () => talk());
    api.npc.action('save', () => save(g));
    api.npc.action('sound', id => sound(id));
    api.npc.action('flarePet', (dy, kind, n) => flare(pet.x, pet.y + dy, kind, n));
  },
});
