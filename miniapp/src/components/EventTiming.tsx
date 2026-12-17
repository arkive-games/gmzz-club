import {Text,View} from '@tarojs/components'
import {gameDateTime} from '../lib/event-time'
import type {Event} from '../lib/types'
import './event-timing.scss'

function date(value:string){
 const {date,time}=gameDateTime(Date.parse(value))
 return `${date.slice(5).replace('-','/')} ${time}`
}

export function EventTiming({event}:{event:Event}){
 return <View className="event-timing">
  <Text>开始 {date(event.starts_at)}</Text>
  {event.gather_at&&<Text>集合 {date(event.gather_at)}</Text>}
  <Text>报名截止 {date(event.deadline)}</Text>
 </View>
}
