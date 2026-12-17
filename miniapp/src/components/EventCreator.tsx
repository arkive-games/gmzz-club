import {useRef,useState} from 'react'
import {View,Text,Input,Textarea,Picker,Button} from '@tarojs/components'
import Taro from '@tarojs/taro'
import {EditorSheet} from './EditorSheet'
import {EventDateCalendar} from './EventDateCalendar'
import {request} from '../lib/api'
import {Badge} from './Screen'
import {defaultEventTimes,EVENT_PRESETS,eventTimes,gameDateTime,gameTimestamp,gameWeekday,isEventDateSelectable,presetEventTimes,presetWeekdays,WEEKDAYS,type GameDateTime} from '../lib/event-time'
import './event-creator.scss'

type TimeField='start'|'deadline'|'gather'

export function EventCreator({clubId,onClose,onSaved}:{clubId:string;onClose:()=>void;onSaved:()=>Promise<void>}){
 const [weekday,setWeekday]=useState(()=>gameWeekday(Date.now()))
 const [selected,setSelected]=useState('')
 const preset=EVENT_PRESETS[weekday].find(item=>item.id===selected)
 const custom=selected==='custom'
 const [start,setStart]=useState(()=>defaultEventTimes(Date.now()).start)
 const [deadlineOverride,setDeadlineOverride]=useState<string|null>(null)
 const [gatherOverride,setGatherOverride]=useState<string|null>(null)
 const [title,setTitle]=useState('');const [descriptionOverride,setDescriptionOverride]=useState<string|null>(null);const [teamCount,setTeamCount]=useState('3')
 const [error,setError]=useState('');const [saving,setSaving]=useState(false)
 const submitting=useRef(false)
 const startTimestamp=gameTimestamp(start)
 const today=gameDateTime(Date.now()).date
 const allowedWeekdays=preset?presetWeekdays(preset.id):undefined
 const defaults=eventTimes(startTimestamp)
 const deadline={date:start.date,time:deadlineOverride??defaults.deadline.time}
 const gather={date:start.date,time:gatherOverride??defaults.gather.time}
 const description=descriptionOverride??EVENT_PRESETS[gameWeekday(startTimestamp)].find(item=>item.id===preset?.id)?.description??''

 function choose(id:string){
  if(id===selected||submitting.current)return
  const item=EVENT_PRESETS[weekday].find(option=>option.id===id)
  const now=Date.now()
  setStart(item?presetEventTimes(now,weekday,item.time).start:defaultEventTimes(now).start)
  setSelected(id)
  setTitle(item?.title??'');setDescriptionOverride(null);setTeamCount('3')
  setDeadlineOverride(null);setGatherOverride(null);setError('')
 }

 function changeStart(value:GameDateTime){
  if(Number.isFinite(gameTimestamp(value))){setStart(value);setError('')}
 }

 async function save(){
  if(submitting.current||!selected)return
  const titleValue=title.trim()
  const startsAt=gameTimestamp(start),deadlineAt=gameTimestamp(deadline),gatherAt=gameTimestamp(gather),now=Date.now()
  const teams=Number(teamCount)
  if(!titleValue){setError('请输入活动名称');return}
  if(!isEventDateSelectable(start.date,gameDateTime(now).date,allowedWeekdays)){setError('请选择可用的活动日期');return}
  if(!Number.isFinite(startsAt)||startsAt<=now){setError('活动开始时间须在未来');return}
  if(!Number.isFinite(deadlineAt)||deadlineAt<=now||deadlineAt>startsAt){setError('报名截止时间须在未来，且不晚于活动开始');return}
  if(!Number.isFinite(gatherAt)||gatherAt>startsAt){setError('集合时间不能晚于活动开始');return}
  if(!Number.isInteger(teams)||teams<1||teams>20){setError('团队数量须为 1–20');return}
  submitting.current=true;setSaving(true);setError('')
  try{
   await request('/clubs/'+encodeURIComponent(clubId)+'/events','POST',{
    title:titleValue,description:description.trim(),teamCount:teams,
    startsAt:new Date(startsAt).toISOString(),deadline:new Date(deadlineAt).toISOString(),
    gatherAt:new Date(gatherAt).toISOString(),strategic:preset?.strategic===true,
   })
   onClose()
   void Taro.showToast({title:'日程已创建',icon:'success'})
   void onSaved()
  }catch(e){setError((e as Error).message||'创建日程失败')}
  finally{submitting.current=false;setSaving(false)}
 }

 return <EditorSheet title="新建日程" onClose={()=>{if(!submitting.current)onClose()}} footer={<>
  {error&&<Text className="form-error event-create-error">{error}</Text>}
  <Button className="form-submit event-create-save" loading={saving} disabled={saving||!selected} onClick={save}>创建日程</Button>
 </>}>
  <View className="event-mode-switch">
   <Button className={'event-segment event-preset-mode'+(!custom?' is-active':'')} disabled={saving} onClick={()=>{if(custom){setSelected('');setError('')}}}>活动预设</Button>
   <Button className={'event-segment event-custom-mode'+(custom?' is-active':'')} disabled={saving} onClick={()=>choose('custom')}>自定义</Button>
  </View>
  {!custom&&<>
   <View className="event-weekdays">
    {WEEKDAYS.map((day,index)=><Button key={day} disabled={saving} className={'event-segment event-weekday-'+index+(index===weekday?' is-active':'')} onClick={()=>{if(index!==weekday){setWeekday(index);setSelected('');setError('')}}}>{day}</Button>)}
   </View>
   <View className="event-options">
    {EVENT_PRESETS[weekday].map(item=><Button key={item.id} disabled={saving} className={'event-preset-option event-preset-'+item.id+(selected===item.id?' is-active':'')} onClick={()=>choose(item.id)}>
     <Text className="event-preset-clock">{item.time}</Text><Text className="event-preset-title">{item.title}</Text>
     {item.strategic&&<Badge tone="warning">战略</Badge>}{item.note&&<Text className="event-preset-note">{item.note}</Text>}
    </Button>)}
   </View>
  </>}
  {!!selected&&<>
   {custom&&<>
    <Text className="form-label">活动名称</Text>
    <View className="form-input form-input-shell"><Input className="form-input-control event-title-input" ariaLabel="活动名称" maxlength={100} value={title} placeholder="例如：俱乐部友谊赛" onInput={e=>setTitle(e.detail.value)}/></View>
   </>}
   <EventDateCalendar key={`${weekday}:${selected}`} value={start.date} today={today} weekdays={allowedWeekdays} disabled={saving} onChange={date=>changeStart({...start,date})}/>
   <View className="event-time-heading"><Text>时间</Text><Text className="event-time-zone">北京时间 UTC+8</Text></View>
   <View className="event-time-inputs">
    <EventTime label="开始时间" kind="start" value={start.time} disabled={saving} onChange={time=>changeStart({...start,time})}/>
    <EventTime label="报名截止" kind="deadline" value={deadline.time} disabled={saving} onChange={time=>{setDeadlineOverride(time);setError('')}}/>
    <EventTime label="集合时间" kind="gather" value={gather.time} disabled={saving} onChange={time=>{setGatherOverride(time);setError('')}}/>
   </View>
   {gameTimestamp(deadline)<=Date.now()&&<Text className="event-time-warning">当前报名截止时间已过，请调整。</Text>}
   <Text className="form-label">团队数量</Text>
   <View className="form-input form-input-shell"><Input className="form-input-control event-team-count" type="number" ariaLabel="团队数量" maxlength={2} value={teamCount} onInput={e=>setTeamCount(e.detail.value)}/></View>
   <Text className="form-label">活动说明（选填）</Text>
   <Textarea className="event-create-description" ariaLabel="活动说明" value={description} maxlength={3000} onInput={e=>setDescriptionOverride(e.detail.value)}/>
  </>}
 </EditorSheet>
}

function EventTime({label,kind,value,disabled,onChange}:{label:string;kind:TimeField;value:string;disabled:boolean;onChange:(value:string)=>void}){
 return <View className="event-time-field">
  <Text className="event-time-label">{label}</Text>
  <Picker className={'event-clock-picker event-'+kind+'-time'} mode="time" value={value} disabled={disabled} onChange={e=>onChange(String(e.detail.value))}><View className="form-select"><Text>{value}</Text></View></Picker>
 </View>
}
