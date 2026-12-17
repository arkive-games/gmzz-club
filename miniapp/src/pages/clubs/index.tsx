import {useEffect,useState} from 'react'
import {View,Text,Button,Input} from '@tarojs/components'
import Taro,{useDidShow} from '@tarojs/taro'
import {Screen,Loading,ErrorState,Badge,EmptyState} from '../../components/Screen'
import {CreateButton,EditorSheet,RegionPicker} from '../../components/EditorSheet'
import {request,state as loadState} from '../../lib/api'
import {regionName} from '../../lib/regions'
import type {State} from '../../lib/types'
import './index.scss'

type UserOption={id:string;username:string;display_name:string}
export default function Clubs(){
 const [state,setState]=useState<State|null>(null)
 const [creating,setCreating]=useState(false)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 async function reload(){try{setState(await loadState());setError('')}catch(e){const failure=e as Error&{status?:number};if(failure.status!==401)setError(failure.message)}finally{setLoading(false)}}
 useDidShow(()=>{void reload()})
 if(loading)return <Loading/>
 if(error||!state)return <ErrorState message={error||'请先登录'} onRetry={reload}/>
 const account=state
 return <Screen title="俱乐部" subtitle="发现伙伴，一起开启下一场冒险。" action={account.me.is_admin?<CreateButton label="创建俱乐部" onClick={()=>setCreating(true)}/>:undefined}>
  {account.clubs.length?account.clubs.map(club=><View className="card club-row" key={club.id} onClick={()=>Taro.navigateTo({url:'/pages/club-detail/index?id='+encodeURIComponent(club.id)})}><View className="club-mark"><Text>{club.name.slice(0,1)}</Text></View><View className="flex1"><Text className="character-name">{club.name}</Text><Text className="character-meta">{regionName(club.region_id)} · {club.member_count} 位成员</Text></View>{club.role?<Badge tone="success">已加入</Badge>:club.application_status==='pending'?<Badge tone="warning">审核中</Badge>:<Text className="club-chevron">›</Text>}</View>):<EmptyState message="暂时没有可查看的俱乐部。"/>}
  {creating&&<ClubCreator me={account.me} onClose={()=>setCreating(false)} onSaved={reload}/>}
 </Screen>
}

function ClubCreator({me,onClose,onSaved}:{me:UserOption;onClose:()=>void;onSaved:()=>Promise<void>}){
 const [name,setName]=useState('');const [region,setRegion]=useState(0);const [query,setQuery]=useState('');const [users,setUsers]=useState<UserOption[]>([]);const [owners,setOwners]=useState<UserOption[]>([me]);const [searching,setSearching]=useState(false);const [error,setError]=useState('');const [saving,setSaving]=useState(false);const [searchError,setSearchError]=useState('')
 useEffect(()=>{let live=true;setUsers([]);setSearchError('');setSearching(!!query.trim());if(!query.trim())return;const timer=setTimeout(()=>{void request<UserOption[]>('/users?q='+encodeURIComponent(query.trim())).then(next=>{if(live)setUsers(next)}).catch(e=>{if(live)setSearchError((e as Error).message)}).finally(()=>{if(live)setSearching(false)})},250);return()=>{live=false;clearTimeout(timer)}},[query])
 function toggle(user:UserOption){setOwners([user])}
 async function save(){if(!region){setError('请选择大区');return}if(!name.trim()){setError('请输入俱乐部名字');return}if(!owners.length){setError('请选择一位会长');return}setError('');setSaving(true);try{await request('/clubs','POST',{name:name.trim(),regionId:region,ownerIds:owners.map(x=>x.id)});await onSaved();onClose();Taro.showToast({title:'俱乐部已创建',icon:'success'})}catch(e){setError((e as Error).message)}finally{setSaving(false)}}
 return <EditorSheet title="创建俱乐部" onClose={onClose}><RegionPicker value={region} onChange={setRegion}/><Text className="form-label">俱乐部名字</Text><Input className="form-input club-name-input" value={name} maxlength={60} placeholder="为新的冒险命名" onInput={e=>setName(e.detail.value)}/><Text className="form-label">选择会长 <Text className="muted">仅一位 · 默认自己</Text></Text>{owners.length>0&&<View className="owner-chips">{owners.map(user=><View className="owner-chip" key={user.id} onClick={()=>toggle(user)}><Text>{user.display_name}</Text><Text>✓</Text></View>)}</View>}<Input className="form-input owner-search" value={query} maxlength={60} placeholder="搜索用户昵称或用户名" onInput={e=>setQuery(e.detail.value)}/><Text className="form-help">默认由自己担任会长，也可搜索并选择其他用户。</Text>{searching?<Text className="form-help">正在搜索…</Text>:searchError?<Text className="form-error">{searchError}</Text>:query.trim()&&!users.length?<Text className="form-help">未找到匹配的用户</Text>:users.map(user=><View className={'owner-result '+(owners.some(x=>x.id===user.id)?'chosen':'')} key={user.id} onClick={()=>toggle(user)}><View className="avatar"><Text>{user.display_name.slice(0,1)}</Text></View><View className="flex1"><Text className="owner-name">{user.display_name}{user.id===me.id?'（我）':''}</Text><Text className="owner-username">{user.username}</Text></View><Text className="owner-check">{owners.some(x=>x.id===user.id)?'✓':'＋'}</Text></View>)}{error&&<Text className="form-error">{error}</Text>}<Button className="form-submit club-create-submit" disabled={saving} loading={saving} onClick={save}>创建俱乐部</Button></EditorSheet>
}
