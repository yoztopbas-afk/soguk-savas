// Simülasyonu arayüz olmadan Node içinde yükler (tek iş parçacığı).
const fs = require('fs'), vm = require('vm'), path = require('path');
const FILES = ['core/util.js','data/tuning.js','data/leader-profiles.js','data/mapdata.js','data/countries.js','data/politics.js','data/world.js','data/regions.js','sim/state.js','sim/guard.js','sim/capacity.js','sim/economy.js','sim/treasury.js','sim/politics.js','sim/reform.js','sim/society.js','sim/union.js','sim/world.js','sim/actors.js','sim/leaders.js','sim/diplomacy.js','sim/military.js','sim/territory.js','sim/frontier.js','sim/warplan.js','sim/science.js','sim/events.js','sim/events2.js','sim/influence.js','sim/empire.js','sim/merge.js','sim/rivals.js','sim/lategame.js','sim/powers.js','sim/hooks.js','sim/ties.js','sim/polity.js','sim/regime.js','sim/know.js','sim/kgb.js','sim/region.js','sim/goals.js','sim/orgs.js','sim/ministers.js','sim/uspolitics.js','sim/nuclear.js','sim/realism.js','sim/advisor.js','sim/warn.js','sim/legacy.js','sim/welfare.js','sim/victory.js','sim/moments.js','sim/fx.js','sim/loop.js','sim/supply.js','sim/homeinv.js','sim/usgoals.js','sim/usstrat.js','sim/surge.js','sim/stage.js','sim/routine.js','sim/renew.js','sim/plan.js','sim/playlog.js','sim/ambition.js','sim/alliance.js','sim/line.js','sim/heritage.js','sim/post91.js','sim/chinaai.js','sim/consequence.js','sim/consequence2.js', 'sim/consequence3.js','sim/bloc.js','sim/blocline.js','sim/reports.js','sim/statesmanship.js','sim/geostrategy.js','sim/treaty-integrity.js','sim/diplomatic-protocols.js','sim/orders.js','sim/needs.js', 'sim/usneeds.js','sim/rules.js','sim/turn.js','sim/forecast.js'];
module.exports = function load() {
  const ctx = { console, Math, JSON, Date };
  vm.createContext(ctx);
  for (const f of FILES) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8').replace(/^var CW = .*$/m, 'var CW = this.CW || {}; this.CW = CW;'), ctx, { filename: f });
  return ctx.CW;
};
module.exports.FILES = FILES;
