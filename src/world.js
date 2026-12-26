// P0 uses two plots and integer water levels. One accepted input per tick.
export const build = 'basin-001'
export function start(seed) {
  if (!Number.isSafeInteger(seed) || seed<1 || seed>0xffffffff) throw Error('invalid seed')
  return {build,tick:0,rng:seed,water:1,wood:3,site:null,known:false}
}
export function observe(s) {
  return {tick:s.tick,water:s.water,wood:s.wood,site:s.site,
    plots:s.known?['bank','ridge']:['bank']}
}
export function step(previous,action) {
  if (previous.build!==build) throw Error('incompatible snapshot')
  const v=observe(previous)
  if (!(action==='wait'||action==='explore'||(v.wood>=2&&!v.site&&v.plots.includes(action))))
    throw Error('illegal action')
  const s={...previous,tick:previous.tick+1}
  const events=[]
  function emit(type,detail) {
    events.push({id:s.tick+'.'+events.length,tick:s.tick,type,detail})
  }
  if (action==='explore'&&!s.known) {s.known=true;emit('found','ridge')}
  if (action==='bank'||action==='ridge') {
    s.site=action;s.wood-=2;emit('built',action)
  }
  s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0
  const old=s.water
  s.water=Math.max(0,Math.min(5,old+(s.rng>>>30)-1))
  if(old!==s.water)emit('water',s.water)
  if(s.site==='bank'&&s.water>=4){emit('flood',s.site);s.site=null}
  return {state:s,events}
}
