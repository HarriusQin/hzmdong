// 模块：pet-activity — 进行中的活动结算（画画进度 / 玩球抛球），对应旧 activityFrame()
Modules.defineModule({
  id: 'pet-activity',
  version: '1.0.0',
  requires: ['npc-core'],
  setup(api) {
    api.npc.system({ id: 'activity-progress', order: 95, run: () => activityFrame() });
  },
});
