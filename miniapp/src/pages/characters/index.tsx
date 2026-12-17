import {useState} from 'react'
import {View,Text} from '@tarojs/components'
import Taro from '@tarojs/taro'
import {Screen,Loading,ErrorState,EmptyState,Badge} from '../../components/Screen'
import {CreateButton} from '../../components/EditorSheet'
import {useAccountData} from '../../lib/store'
import {CharacterEditor} from '../../components/CharacterEditor'
import {CharacterAvatar} from '../../components/CharacterAvatar'
import {nameOf,type Character,type Profile} from '../../lib/types'
import {regionName} from '../../lib/regions'
import './index.scss'

const blank=(talentId:number):Profile=>({relics:[],puppets:[],fellows:[],default:{talentId,healing:talentId===201?'other':'',relics:[],puppet:null,fellow:null}})
export default function Characters(){
 const {data,error,loading,reload}=useAccountData()
 const [editing,setEditing]=useState<Character|undefined>(undefined)
 if(loading)return <Loading/>
 if(error||!data)return <ErrorState message={error||'请先登录'} onRetry={reload}/>
 const account=data
 function create(){const p=account.catalog.professions.find(x=>account.catalog.talents.some(t=>t.professionId===x.id));const talent=account.catalog.talents.find(x=>x.professionId===p?.id)?.id||0;setEditing({id:'',user_id:account.state.me.id,club_id:null,name:'',region_id:0,profession_id:p?.id||0,score:0,profile:blank(talent)})}
 return <Screen title="角色" subtitle="记录每一份非凡，准备下一次集结。" action={<CreateButton label="创建角色" onClick={create}/>}>
  {account.state.characters.length?account.state.characters.map(character=><View className="card character" key={character.id} onClick={()=>Taro.navigateTo({url:'/pages/character-detail/index?id='+encodeURIComponent(character.id)})}><CharacterAvatar professionId={character.profession_id} name={character.name}/><View className="flex1"><Text className="character-name">{character.name}</Text><Text className="character-meta">{regionName(character.region_id)} · {nameOf(account.catalog.professions,character.profession_id)}</Text><View className="character-bottom"><Badge>{account.state.clubs.find(x=>x.id===character.club_id)?.name||'未绑定俱乐部'}</Badge><Text className="character-score">{character.score.toLocaleString()} 分</Text></View></View><Text className="character-chevron">›</Text></View>):<EmptyState message="暂时没有可查看的角色。"/>}
  {editing&&<CharacterEditor key={editing.id||'new'} character={editing} catalog={account.catalog} onClose={()=>setEditing(undefined)} onSaved={reload}/>}
 </Screen>
}
