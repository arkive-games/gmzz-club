import {useState} from 'react'
import {View,Text,Button} from '@tarojs/components'
import Taro,{useDidShow} from '@tarojs/taro'
import {Screen,Loading,ErrorState,Stat,Badge,EmptyState} from '../../components/Screen'
import {request,state as loadState} from '../../lib/api'
import {getActiveClubId,setActiveClubId} from '../../lib/store'
import {EventTiming} from '../../components/EventTiming'
import type {State,Detail} from '../../lib/types'
import {regionName} from '../../lib/regions'
import './index.scss'

export default function Dashboard(){
 const [state,setState]=useState<State|null>(null);const [detail,setDetail]=useState<Detail|null>(null);const [clubId,setClubId]=useState('');const [loading,setLoading]=useState(true);const [error,setError]=useState('')
 async function reload(){try{const next=await loadState();const selected=next.clubs.find(x=>x.id===getActiveClubId()&&x.role)||next.clubs.find(x=>x.role);const clubDetail=selected?await request<Detail>('/clubs/'+selected.id):null;setState(next);setClubId(selected?.id||'');setDetail(clubDetail);if(selected)setActiveClubId(selected.id);setError('')}catch(e){const failure=e as Error&{status?:number};if(failure.status!==401)setError(failure.message)}finally{setLoading(false)}}
 useDidShow(()=>{void reload()})
 if(loading)return <Loading/>
 if(error||!state)return <ErrorState message={error||'请先登录'} onRetry={reload}/>
 const active=state.clubs.find(x=>x.id===clubId);const upcoming=(detail?.events||[]).filter(e=>new Date(e.starts_at)>new Date()).sort((a,b)=>new Date(a.starts_at).getTime()-new Date(b.starts_at).getTime())
 return <Screen title="概览" subtitle="俱乐部近况与下一场集结，一目了然。">
  {active?<View className="hero overview-club"><Text className="overview-caption">当前俱乐部 · {regionName(active.region_id)}</Text><Text className="hero-title">{active.name}</Text><Text className="hero-copy">{active.description||'集结非凡，与你的伙伴一起奔赴未知。'}</Text><View className="overview-actions"><Button size="mini" onClick={()=>Taro.switchTab({url:'/pages/events/index'})}>查看日程</Button><Button size="mini" onClick={()=>Taro.navigateTo({url:'/pages/members/index'})}>成员与申请</Button></View></View>:<View className="card overview-welcome"><Text className="section-title">加入俱乐部，开启新的冒险</Text><Text className="hero-copy">先建立角色档案，再和伙伴一起参加活动。</Text><Button className="overview-discover" size="mini" onClick={()=>Taro.switchTab({url:'/pages/clubs/index'})}>发现俱乐部 ›</Button></View>}
  <View className="stats"><Stat label="俱乐部成员" value={detail?.members.length||0} caption="一起集结的伙伴"/><Stat label="俱乐部角色" value={detail?.characters.length||0} caption="已绑定的非凡档案"/><Stat label="即将开始" value={upcoming.length} caption="当前俱乐部活动"/><Stat label="活动报名" value={(detail?.signups||[]).filter(x=>upcoming.some(e=>e.id===x.event_id)).length} caption="即将开始活动的报名角色"/></View>
  <View className="section-head"><Text className="section-title">即将开始</Text><Text className="muted" onClick={()=>Taro.switchTab({url:'/pages/events/index'})}>全部日程 ›</Text></View>{upcoming.length?upcoming.slice(0,3).map(event=><View className="card" key={event.id} onClick={()=>Taro.navigateTo({url:'/pages/lineup/index?event='+event.id})}><View className="pill-row">{event.strategic&&<Badge tone="warning">战略</Badge>}<Badge tone={new Date(event.deadline)>new Date()?'success':'default'}>{new Date(event.deadline)>new Date()?'开放报名':'报名截止'}</Badge></View><Text className="event-title">{event.title}</Text><EventTiming event={event}/><Text className="event-description">{event.description||'下一次集结，期待你的参与。'}</Text></View>):<EmptyState message="暂无即将开始的活动。"/>}
 </Screen>
}
