export const budgets=Object.freeze({
 low:{sparks:160,effects:80,trails:384,links:24,lights:24},
 medium:{sparks:320,effects:128,trails:512,links:40,lights:56},
 high:{sparks:520,effects:192,trails:768,links:64,lights:96}
});
export function pool(size){
 const items=Array.from({length:size},()=>({}));
 let count=0,limit=size,peak=0,dropped=0;
 function take(){
  if(count===limit){dropped++;return null}
  peak=Math.max(peak,count+1);return items[count++];
 }
 function erase(index){const item=items[index];items[index]=items[--count];items[count]=item}
 function clear(){count=peak=dropped=0}
 function cap(value){limit=Math.min(size,value);count=Math.min(count,limit)}
 return {items,take,erase,cap,clear,get count(){return count},get peak(){return peak},get dropped(){return dropped}};
}
