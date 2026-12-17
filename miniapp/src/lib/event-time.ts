export type GameDateTime={date:string;time:string}

const minute=60*1000
const day=24*60*minute
const beijingOffset=8*60*minute
const deadlineLead=4*60*minute

export function gameDateTime(timestamp:number):GameDateTime{
 const iso=new Date(timestamp+beijingOffset).toISOString()
 return {date:iso.slice(0,10),time:iso.slice(11,16)}
}

export function gameTimestamp({date,time}:GameDateTime):number{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time))return NaN
 const timestamp=Date.parse(`${date}T${time}:00+08:00`)
 if(!Number.isFinite(timestamp))return NaN
 const roundTrip=gameDateTime(timestamp)
 return roundTrip.date===date&&roundTrip.time===time?timestamp:NaN
}

export function defaultEventTimes(now:number){
 const evening={date:gameDateTime(now).date,time:'20:00'}
 const today=gameTimestamp(evening)
 return eventTimes(today-deadlineLead>now?today:today+day)
}

export function eventTimes(start:number){
 const startValue=gameDateTime(start)
 const midnight=gameTimestamp({date:startValue.date,time:'00:00'})
 return {start:startValue,deadline:gameDateTime(Math.max(midnight,start-deadlineLead)),gather:gameDateTime(Math.max(midnight,start-30*minute))}
}

export const WEEKDAYS=['周一','周二','周三','周四','周五','周六','周日'] as const

export function gameWeekday(timestamp:number){
 return (new Date(timestamp+beijingOffset).getUTCDay()+6)%7
}

type EventPreset={id:string;title:string;time:string;strategic?:true;note?:string;description?:string}
const ordinary:EventPreset={id:'last-hunt',title:'终末猎杀',time:'20:00',description:'本服高倍时段 20:00–21:00。'}
const weekendHunt:EventPreset={...ordinary,description:'本服高倍时段 20:00–22:00。'}
const dragon:EventPreset={id:'dragon',title:'终末猎杀（猎龙）',time:'20:00'}
const strategicDragon:EventPreset={...dragon,id:'strategic-dragon',strategic:true}

export const EVENT_PRESETS:readonly (readonly EventPreset[])[]=[
 [ordinary],
 [ordinary],
 [ordinary,{id:'highland',title:'高原竞逐',time:'20:45'}],
 [ordinary,strategicDragon,{id:'frost-lord',title:'霜陨领主',time:'20:45',strategic:true}],
 [ordinary,dragon],
 [weekendHunt,strategicDragon,{id:'league',title:'四方联赛',time:'20:00',note:'本服'},{id:'city',title:'猎城战',time:'20:45',strategic:true}],
 [weekendHunt,dragon,{id:'conquest',title:'征服宣令',time:'20:45',strategic:true,description:'首场 20:45–21:10，第二场 21:15–21:40。'},{id:'playoff',title:'四方附加赛',time:'20:45',note:'有赛时'}],
]

export function presetWeekdays(id:string){
 return EVENT_PRESETS.flatMap((options,index)=>options.some(option=>option.id===id)?[index]:[])
}

export function isEventDateSelectable(date:string,today:string,weekdays?:readonly number[]){
 const midnight=gameTimestamp({date,time:'00:00'})
 return Number.isFinite(midnight)&&date>=today&&(!weekdays||weekdays.includes(gameWeekday(midnight)))
}

export function shiftCalendarMonth(month:string,offset:number){
 const first=new Date(`${month}-01T00:00:00Z`)
 first.setUTCMonth(first.getUTCMonth()+offset)
 return first.toISOString().slice(0,7)
}

export function calendarMonthDays(month:string){
 const first=gameTimestamp({date:month+'-01',time:'00:00'})
 const offset=gameWeekday(first)
 return Array.from({length:42},(_,index)=>{
  const {date}=gameDateTime(first+(index-offset)*day)
  return date.startsWith(month+'-')?date:null
 })
}

export function presetEventTimes(now:number,weekday:number,time:string){
 const today=gameTimestamp({date:gameDateTime(now).date,time})
 const upcoming=today+((weekday-gameWeekday(now)+7)%7)*day
 return eventTimes(upcoming>now?upcoming:upcoming+7*day)
}
