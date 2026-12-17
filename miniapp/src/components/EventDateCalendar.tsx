import {useState} from 'react'
import {Button,Text,View} from '@tarojs/components'
import {calendarMonthDays,gameTimestamp,gameWeekday,isEventDateSelectable,shiftCalendarMonth,WEEKDAYS} from '../lib/event-time'

type Props={value:string;today:string;weekdays?:readonly number[];disabled:boolean;onChange:(date:string)=>void}

export function EventDateCalendar({value,today,weekdays,disabled,onChange}:Props){
 const [open,setOpen]=useState(false)
 const [month,setMonth]=useState(value.slice(0,7))
 const [year,monthNumber]=month.split('-').map(Number)
 const weekday=WEEKDAYS[gameWeekday(gameTimestamp({date:value,time:'00:00'}))]

 return <View className="event-date-field">
  <Text className="form-label">活动日期</Text>
  <Button className="form-select event-calendar-toggle" disabled={disabled} ariaLabel={`${open?'收起':'打开'}日历，活动日期 ${value} ${weekday}`} onClick={()=>{if(!open)setMonth(value.slice(0,7));setOpen(!open)}}>
   <Text className="event-date-value">{value}　{weekday}</Text><Text className="event-calendar-icon" ariaHidden={true}>{open?'⌃':'⌄'}</Text>
  </Button>
  {open&&<View className="event-calendar">
   <View className="event-calendar-head">
    <Button className="event-calendar-nav event-calendar-prev" ariaLabel="上个月" disabled={disabled||month<=today.slice(0,7)} onClick={()=>setMonth(shiftCalendarMonth(month,-1))}>‹</Button>
    <Text className="event-calendar-month">{year}年{monthNumber}月</Text>
    <Button className="event-calendar-nav event-calendar-next" ariaLabel="下个月" disabled={disabled} onClick={()=>setMonth(shiftCalendarMonth(month,1))}>›</Button>
   </View>
   <View className="event-calendar-grid">
    {WEEKDAYS.map(day=><Text className="event-calendar-weekday" key={day}>{day.slice(1)}</Text>)}
    {calendarMonthDays(month).map((date,index)=>date
     ? <Button key={date} className={'event-calendar-day event-calendar-day-'+date+(date===value?' is-selected':'')} ariaLabel={date} disabled={disabled||!isEventDateSelectable(date,today,weekdays)} onClick={()=>{if(!disabled&&isEventDateSelectable(date,today,weekdays)){onChange(date);setOpen(false)}}}>{Number(date.slice(-2))}</Button>
     : <View key={`empty-${index}`}/>)}
   </View>
  </View>}
 </View>
}
