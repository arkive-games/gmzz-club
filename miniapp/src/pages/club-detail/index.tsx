import {useState} from 'react'
import {View,Text,Button} from '@tarojs/components'
import Taro,{useDidShow} from '@tarojs/taro'
import {Screen,Loading,ErrorState,Badge,EmptyState,Stat} from '../../components/Screen'
import {EventCreator} from '../../components/EventCreator'
import {CharacterAvatar} from '../../components/CharacterAvatar'
import {EventTiming} from '../../components/EventTiming'
import {request,state as loadState,detail as loadDetail} from '../../lib/api'
import {setActiveClubId} from '../../lib/store'
import {regionName} from '../../lib/regions'
import {nameOf,type Club,type Detail,type Catalog} from '../../lib/types'
import {catalog as loadCatalog} from '../../lib/api'
import './index.scss'

export default function ClubDetail(){
 const id=Taro.getCurrentInstance().router?.params.id||''
 const [data,setData]=useState<{club:Club;detail:Detail|null;catalog:Catalog|null}|null>(null)
 const [creatingEvent,setCreatingEvent]=useState(false)
 const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [applying,setApplying]=useState(false)
 async function reload(){try{const state=await loadState();const club=state.clubs.find(x=>x.id===id);if(!club){setData(null);setError('俱乐部不存在或已被解散');return}let detail:Detail|null=null;let catalog:Catalog|null=null;if(club.role){[detail,catalog]=await Promise.all([loadDetail(id),loadCatalog()]);setActiveClubId(id)}setData({club,detail,catalog});setError('');void Taro.setNavigationBarTitle({title:club.name})}catch(e){const failure=e as Error&{status?:number};if(failure.status!==401)setError(failure.message)}finally{setLoading(false)}}
 useDidShow(()=>{void reload()})
 if(loading)return <Loading/>
 if(error||!data)return <ErrorState message={error||'俱乐部不存在'} onRetry={reload}/>
 const {club,detail,catalog}=data
 const canCreateEvent=detail?.role==='owner'||detail?.role==='admin'
 async function apply(){setApplying(true);try{await request('/clubs/'+id+'/applications','POST',{});await reload();Taro.showToast({title:'申请已提交',icon:'success'})}catch(e){Taro.showToast({title:(e as Error).message,icon:'none'})}finally{setApplying(false)}}
 const upcoming=(detail?.events||[]).filter(x=>new Date(x.starts_at)>new Date()).sort((a,b)=>new Date(a.starts_at).getTime()-new Date(b.starts_at).getTime())
 return <Screen title={club.name} subtitle={regionName(club.region_id)+' · '+club.member_count+' 位成员'}>
  <View className="card club-detail-summary"><Badge tone={club.role?'success':club.application_status==='pending'?'warning':'default'}>{club.role==='owner'?'会长':club.role==='admin'?'俱乐部管理员':club.role?'俱乐部成员':club.application_status==='pending'?'入会审核中':'尚未加入'}</Badge><Text className="club-detail-description">{club.description||'在这里集结伙伴，共赴未知。'}</Text>{!club.role&&(club.application_status==='pending'?<Button className="detail-primary" disabled>入会申请审核中</Button>:<Button className="detail-primary club-apply" loading={applying} disabled={applying} onClick={apply}>申请加入俱乐部</Button>)}</View>
  {club.role&&detail?<>
   <View className="stats"><Stat label="俱乐部成员" value={detail.members.length} caption="一起探索的伙伴"/><Stat label="角色档案" value={detail.characters.length} caption="已绑定俱乐部"/><Stat label="近期活动" value={upcoming.length} caption="即将开始的集结"/><Stat label="活动报名" value={detail.signups.filter(x=>upcoming.some(e=>e.id===x.event_id)).length} caption="近期活动的报名角色"/></View>
   <View className="section-head"><Text className="section-title">俱乐部成员</Text><Text className="muted club-members-action" onClick={()=>{setActiveClubId(id);void Taro.navigateTo({url:'/pages/members/index'})}}>全部成员与申请 ›</Text></View><View className="card">{detail.members.slice(0,5).map(member=><View className="list-row" key={member.id}><View className="avatar"><Text>{member.display_name.slice(0,1)}</Text></View><View className="flex1"><Text className="character-name">{member.display_name}</Text></View><Badge tone={member.role==='owner'?'warning':'default'}>{member.role==='owner'?'会长':member.role==='admin'?'管理员':'成员'}</Badge></View>)}</View>
   <View className="section-head"><Text className="section-title">近期活动</Text>{canCreateEvent&&<Button className="club-create-event" size="mini" onClick={()=>setCreatingEvent(true)}>＋ 新建日程</Button>}</View>{upcoming.length?upcoming.map(event=><View className="card club-event" key={event.id} onClick={()=>{setActiveClubId(id);void Taro.navigateTo({url:'/pages/lineup/index?event='+event.id})}}><View className="pill-row">{event.strategic&&<Badge tone="warning">战略</Badge>}<Badge tone={new Date(event.deadline)>new Date()?'success':'default'}>{new Date(event.deadline)>new Date()?'开放报名':'报名截止'}</Badge></View><Text className="event-title">{event.title}</Text><EventTiming event={event}/><Text className="event-description">{event.description||'下一次集结，期待你的参与。'}</Text></View>):<EmptyState message="暂无即将开始的活动。"/>}
   <View className="section-head"><Text className="section-title">俱乐部角色</Text><Text className="muted">{detail.characters.length} 个</Text></View>{detail.characters.length?detail.characters.map(character=><View className="card club-character-row" key={character.id}><CharacterAvatar professionId={character.profession_id} name={character.name} size="compact"/><View className="flex1"><Text className="character-name">{character.name}</Text><Text className="character-meta">{catalog?nameOf(catalog.professions,character.profession_id):''} · {character.display_name}</Text></View><Text className="score">{character.score.toLocaleString()}</Text></View>):<EmptyState message="暂时没有绑定的角色。"/>}
  </>:<Text className="club-detail-note">加入后可查看俱乐部成员、角色档案和活动安排。</Text>}
  {canCreateEvent&&creatingEvent&&<EventCreator clubId={id} onClose={()=>setCreatingEvent(false)} onSaved={reload}/>}
 </Screen>
}
