import {useState} from 'react'
import {Text,Button} from '@tarojs/components'
import Taro from '@tarojs/taro'
import {EditorSheet} from './EditorSheet'
import {ProfileFields,type ProfileSection} from './ProfileFields'
import {request} from '../lib/api'
import {withDefaultRelicGrades} from '../lib/profile'
import type {Catalog,Character,Profile} from '../lib/types'

export function ProfileEditor({character,catalog,section,onClose,onSaved}:{character:Character;catalog:Catalog;section:ProfileSection;onClose:()=>void;onSaved:()=>Promise<void>}){
 const [profile,setProfile]=useState<Profile>(()=>withDefaultRelicGrades(JSON.parse(JSON.stringify(character.profile)),catalog.relics))
 const [error,setError]=useState('');const [saving,setSaving]=useState(false)
 const title={default:'默认配置',relics:'封印物收藏',puppets:'秘偶',fellows:'人脉'}[section]
 async function save(){setError('');setSaving(true);try{await request('/characters/'+character.id,'PUT',{name:character.name,professionId:character.profession_id,score:character.score,profile});await onSaved();onClose();Taro.showToast({title:'配置已保存',icon:'success'})}catch(e){setError((e as Error).message)}finally{setSaving(false)}}
 return <EditorSheet title={'设置'+title} onClose={onClose} footer={<>{error&&<Text className="form-error profile-error">{error}</Text>}<Button className="form-submit profile-save" loading={saving} disabled={saving} onClick={save}>保存配置</Button></>}><ProfileFields profile={profile} catalog={catalog} profession={character.profession_id} section={section} onChange={setProfile} onError={setError}/></EditorSheet>
}
