// Planning assumptions per two hours. Edit plan.json after measuring.
import {readFileSync} from 'node:fs'
const {stages,input,output}=JSON.parse(readFileSync(new URL('./plan.json',import.meta.url)))
for (const end of [1,3,6,7,8]) {
 const result=[0,1].map(k=>{
  const hours=stages.slice(0,end+1).reduce((sum,s)=>sum+s.hours[k],0)
  const tokens=[input[k],output[k]].map(v=>hours*v/2)
  return {hours,input:tokens[0],output:tokens[1],total:tokens[0]+tokens[1]}
 })
 console.log('P0–P'+end, result)
}
