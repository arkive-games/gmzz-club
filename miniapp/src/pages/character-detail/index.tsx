import {useState} from 'react'
import {View,Text,Button,Picker} from '@tarojs/components'
import Taro from '@tarojs/taro'
import {Screen,Loading,ErrorState,Badge} from '../../components/Screen'
import {CharacterEditor} from '../../components/CharacterEditor'
import {CharacterAvatar} from '../../components/CharacterAvatar'
import {ProfileEditor} from '../../components/ProfileEditor'
import type {ProfileSection} from '../../components/ProfileFields'
import {specializationLabel,puppetTierLabel,type InventoryKind} from '../../lib/profile'
import {useAccountData} from '../../lib/store'
import {request} from '../../lib/api'
import {regionName} from '../../lib/regions'
import {nameOf,type Level,type Named} from '../../lib/types'
import './index.scss'

export default function CharacterDetail(){
 const id=Taro.getCurrentInstance().router?.params.id||''
 const {data,error,loading,reload}=useAccountData()
 const [editing,setEditing]=useState(false);const [profileSection,setProfileSection]=useState<ProfileSection|null>(null);const [binding,setBinding]=useState(false)
 if(loading)return <Loading/>
 if(error||!data)return <ErrorState message={error||'请先登录'} onRetry={reload}/>
 const account=data
 const character=account.state.characters.find(x=>x.id===id)
 if(!character)return <ErrorState message="角色不存在或已被删除" onRetry={reload}/>
 const current=character;const catalog=account.catalog;const clubs=account.state.clubs.filter(x=>x.role);const club=clubs.find(x=>x.id===current.club_id);const profession=catalog.professions.find(x=>x.id===current.profession_id)
 async function bind(clubId:string){if(binding)return;setBinding(true);try{await request('/clubs/'+clubId+'/characters/'+current.id,'PUT',{bound:true});await reload();Taro.showToast({title:'已绑定俱乐部',icon:'success'})}catch(e){Taro.showToast({title:(e as Error).message,icon:'none'})}finally{setBinding(false)}}
 return <Screen title={current.name} subtitle={regionName(current.region_id)+' · '+(profession?.sequenceName||profession?.name||'未设置途径')} action={<Button className="character-edit-action" size="mini" onClick={()=>setEditing(true)}>编辑</Button>}>
  <View className="card character-detail-summary">
   <View className="character-rating"><CharacterAvatar professionId={current.profession_id} name={current.name} size="large"/><View className="character-rating-content"><Text className="character-rating-label">非凡评分</Text><Text className="character-rating-value">{current.score.toLocaleString()}</Text></View></View>
   <View className="character-detail-field"><Text>大区</Text><Text>{regionName(current.region_id)}</Text></View><View className="character-detail-field"><Text>途径</Text><Text>{profession?.sequenceName||profession?.name||'未设置'}</Text></View>
  </View>
  <View className="section-head"><Text className="section-title">所属俱乐部</Text></View><View className="card character-club-card">{club?<View className="character-bound-club" onClick={()=>Taro.navigateTo({url:'/pages/club-detail/index?id='+club.id})}><View className="flex1"><Text className="character-name">{club.name}</Text><Text className="character-meta">{regionName(club.region_id)} · 查看俱乐部详情</Text></View><Text className="muted">›</Text></View>:<><Badge>未绑定俱乐部</Badge><Text className="character-detail-help">绑定已加入的俱乐部后，可以使用此角色报名活动。</Text>{clubs.length?<Picker mode="selector" range={clubs.map(x=>x.name)} value={Math.max(0,clubs.findIndex(x=>x.id===account.clubId))} onChange={e=>{const target=clubs[Number(e.detail.value)];if(target)void bind(target.id)}}><Button className="character-bind-action" loading={binding} disabled={binding}>选择并绑定俱乐部</Button></Picker>:<Button className="character-bind-action" onClick={()=>Taro.switchTab({url:'/pages/clubs/index'})}>查看可加入的俱乐部</Button>}</>}</View>
  <View className="section-head"><Text className="section-title">默认配置</Text><Button className="section-edit edit-default" onClick={()=>setProfileSection('default')}>设置</Button></View><View className="card default-loadout"><Text className="character-detail-label">默认天赋</Text><Text className="character-detail-value default-talent-value">{nameOf(catalog.talents,current.profile.default.talentId)}</Text><Text className="character-detail-label">特化技能</Text><Text className="character-detail-value specialization-value">{specializationLabel(current.profile.default.talentId,current.profile.default.healing)}</Text></View>
  <CarriedInventory onEdit={()=>setProfileSection('relics')} kind="relics" title="封印物收藏" rows={[{label:'攻击',item:current.profile.default.relics.find(x=>catalog.relics.find(entry=>entry.id===x.id)?.groupId===1)},{label:'防御',item:current.profile.default.relics.find(x=>catalog.relics.find(entry=>entry.id===x.id)?.groupId===2)},{label:'特化',item:current.profile.default.relics.find(x=>catalog.relics.find(entry=>entry.id===x.id)?.groupId===3)}]} catalog={catalog.relics}/>
  <CarriedInventory onEdit={()=>setProfileSection('puppets')} kind="puppets" title="秘偶技能" rows={[{label:'当前携带',item:current.profile.default.puppet}]} catalog={catalog.puppets}/>
  <CarriedInventory onEdit={()=>setProfileSection('fellows')} kind="fellows" title="人脉技能" rows={[{label:'当前携带',item:current.profile.default.fellow}]} catalog={catalog.fellows}/>
  {profileSection&&<ProfileEditor character={current} catalog={catalog} section={profileSection} onClose={()=>setProfileSection(null)} onSaved={reload}/>}
  {editing&&<CharacterEditor character={current} catalog={catalog} onClose={()=>setEditing(false)} onSaved={reload}/>}
 </Screen>
}
function CarriedInventory({title,rows,catalog,kind,onEdit}:{title:string;rows:{label:string;item:Level|null|undefined}[];catalog:Named[];kind:InventoryKind;onEdit:()=>void}){
 return <View className={'character-inventory carried-'+kind}>
  <View className="section-head"><Text className="section-title">{title}</Text><Button className={'section-edit edit-'+kind} onClick={onEdit}>编辑</Button></View>
  <View className="card carried-card">
   {rows.map(({label,item})=>{
    const entry=item?catalog.find(x=>x.id===item.id):undefined
    const name=item?nameOf(catalog,item.id):''
    const primary=item&&kind!=='relics'?entry?.shortName||name:label
    const secondary=item?(kind==='relics'?name:entry?.skill||'技能待完善'):'未携带'
    const level=item?(kind==='puppets'?puppetTierLabel(item.level):item.level+(kind==='relics'?'级':'星')):''
    return <View className="character-detail-field carried-row" key={label}>
     <Text className="carried-name carried-owner">{primary}</Text>
     <View className={'carried-value'+(item?'':' carried-name-empty')}>
      <Text className="carried-name">{secondary}</Text>
      {level&&<Text className="carried-level">{' · '+level}</Text>}
     </View>
    </View>
   })}
  </View>
 </View>
}
