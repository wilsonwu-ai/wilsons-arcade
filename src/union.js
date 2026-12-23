// The two games share one local save. Prices and equipment IDs survive reordering.
export const kits=[
  {id:'gold',name:'Local 3 Gold',price:0,paint:'#ffca0b'},
  {id:'mint',name:'Liberty Mint',price:10,paint:'#38ffd2'},
  {id:'red',name:'Engine Red',price:30,paint:'#ff3643'},
  {id:'violet',name:'Midnight Violet',price:60,paint:'#c37aff'}
]
export function wallet(get,save){
  const key='union'
  let state={balance:0,owned:['gold'],kit:'gold'}
  function refresh(){
    try{
      const data=JSON.parse(get(key,null))
      if(data&&Number.isSafeInteger(data.balance)&&data.balance>=0&&Array.isArray(data.owned)&&
        data.owned.includes('gold')&&data.owned.includes(data.kit)&&kits.some(k=>k.id===data.kit))state=data
    }catch{} // A damaged save should never stop either game from loading.
  }
  refresh()
  function persist(){save(key,JSON.stringify(state))}
  return {
    refresh,
    get balance(){return state.balance},
    get paint(){return kits.find(k=>k.id===state.kit).paint},
    get kit(){return state.kit},
    owns:id=>state.owned.includes(id),
    earn(n){
      if(!Number.isSafeInteger(n)||n<=0)return
      state.balance+=n;persist()
    },
    equip(id){
      const kit=kits.find(k=>k.id===id)
      if(!kit)return false
      if(!state.owned.includes(id)){
        if(state.balance<kit.price)return false
        state.balance-=kit.price
        state.owned.push(id)
      }
      state.kit=id;persist();return true
    }
  }
}

// A miss breaks the chain. The next hit starts again at one.
export function ringChain(){
  let count=0,best=0,total=0
  return {
    get count(){return count},
    get best(){return best},
    get total(){return total},
    cross(hit){
      count=hit?count+1:0
      best=Math.max(count,best)
      const gain=Math.min(5,count)
      total+=gain
      return gain
    }
  }
}
