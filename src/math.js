export const baseline=[60,3,9,12,5,60,5,20,8]
export const terms=['年需合格数','专家每批合格数','专家每批成本','AI 每批成本','AI 每批合格数','首年合同价','首年评测费','年度软件费','年度复评费']
export const deal=[300,5,6,5,20]
export function compute(values,sunk=false){
 const [demand,expert,ecost,acost,passed,price,assessment,annual,review]=values
 const base=Math.ceil(demand/expert)*ecost
 const batches=Math.ceil(demand/passed)
 const lab=batches*acost
 const fixed=price+(sunk?0:assessment)
 const total=lab+fixed
 const renew=lab+annual+review
 const cap=base-lab-(sunk?0:assessment)
 const threshold=Array.from({length:20},(_,i)=>i+1).find(v=>base>Math.ceil(demand/v)*acost+fixed+1e-7)
 return {base,batches,lab,fixed,total,renew,cap,threshold,save:base-total,second:base-renew,cumulative:base*3-total-2*renew}
}
export function invest([capital,multiple,stake,valuation,subscription]){
 const proceeds=capital*multiple,exit=proceeds*100/stake,arr=exit/valuation,customers=Math.ceil(arr/subscription-1e-9)
 return {proceeds,exit,arr,customers}
}
