import {View,Text,Picker} from '@tarojs/components'
import {nameOf,type Catalog,type Profile} from '../lib/types'
import {changeTalent,isHealingTalent,type InventoryKind} from '../lib/profile'
import {InventoryGrid} from './InventoryGrid'
import './profile-fields.scss'

export type ProfileSection='default'|InventoryKind
export function ProfileFields({profile,catalog,profession,section,onChange,onError}:{profile:Profile;catalog:Catalog;profession:number;section:ProfileSection;onChange:(next:Profile)=>void;onError:(message:string)=>void}) {
 const talents=catalog.talents.filter(x=>x.professionId===profession)
 return <View className="profile-fields">
  {section==='default'?<View className="profile-default-editor">
   <Text className="form-label">默认天赋</Text><Picker className="default-talent-picker" mode="selector" range={talents.map(x=>x.name)} value={Math.max(0,talents.findIndex(x=>x.id===profile.default.talentId))} onChange={e=>{const talent=talents[Number(e.detail.value)];if(talent)onChange(changeTalent(profile,talent.id))}}><View className="form-select"><Text>{nameOf(talents,profile.default.talentId)}</Text><Text>⌄</Text></View></Picker>
   <Text className="form-label">特化技能</Text>{isHealingTalent(profile.default.talentId)?<Picker className="specialization-picker" mode="selector" range={['愈心','非愈心']} value={profile.default.healing==='yuxin'?0:1} onChange={e=>onChange({...profile,default:{...profile.default,healing:Number(e.detail.value)===0?'yuxin':'other'}})}><View className="form-select"><Text>{profile.default.healing==='yuxin'?'愈心':'非愈心'}</Text><Text>⌄</Text></View></Picker>:<View className="form-select specialization-unavailable"><Text>待完善，暂不可选择</Text></View>}
  </View>:<InventoryGrid kind={section} profile={profile} catalog={catalog[section]} onChange={onChange} onError={onError}/>}
 </View>
}
