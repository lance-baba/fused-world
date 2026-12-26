// Rule-based fixture. Only receives the public observation.
export function choose(view, style) {
  if (view.site||view.wood<2) return 'wait'
  if (style==='curious') return view.plots.length<2?'explore':'ridge'
  if (style==='quick') return 'bank'
  throw Error('unknown player')
}
