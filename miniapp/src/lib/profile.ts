import type {Level,Profile,Named} from './types'

export type InventoryKind='relics'|'puppets'|'fellows'
export const isHealingTalent=(talentId:number)=>talentId===201
export const specializationLabel=(talentId:number,healing:string)=>isHealingTalent(talentId)?(healing==='yuxin'?'愈心':'非愈心'):'待完善'
export const puppetTierLabel=(level:number)=>['一阶','二阶','三阶','四阶','五阶','六阶'][Math.floor(Math.max(0,Math.min(50,level))/10)]

export function withDefaultRelicGrades(profile:Profile,relics:Pick<Named,'id'>[]):Profile {
 return {...profile,relics:relics.map(relic=>profile.relics.find(x=>x.id===relic.id)??{id:relic.id,level:3})}
}

export function changeTalent(profile:Profile,talentId:number):Profile {
 return {...profile,default:{...profile.default,talentId,healing:isHealingTalent(talentId)?(profile.default.healing||'other'):''}}
}

// An inventory edit must also update or clear every reference in the default loadout.
export function changeInventory(profile:Profile,kind:InventoryKind,id:number,level:number|null):Profile {
 if(level!==null&&(!Number.isInteger(level)||level<(kind==='fellows'?0:1)||level>(kind==='relics'?3:kind==='puppets'?50:5)))throw new Error(kind==='relics'?'封印物等级须为1–3级':kind==='puppets'?'秘偶等级须为0–50级，0级表示未拥有':'人脉技能须为0–5星，未学习请单独选择')
 const owned=profile[kind]
 const replacement:Level|null=level===null?null:{id,level}
 const next=replacement?(owned.some(x=>x.id===id)?owned.map(x=>x.id===id?replacement:x):[...owned,replacement]):owned.filter(x=>x.id!==id)
 const defaults={...profile.default}
 if(kind==='relics')defaults.relics=defaults.relics.flatMap(x=>x.id===id?(replacement?[replacement]:[]):[x])
 else {
  const key=kind==='puppets'?'puppet':'fellow'
  if(defaults[key]?.id===id)defaults[key]=replacement
 }
 return {...profile,[kind]:next,default:defaults}
}

export function toggleDefaultRelic(profile:Profile,id:number,catalog:Pick<Named,'id'|'groupId'>[]):Profile {
 const selected=profile.default.relics.some(x=>x.id===id)
 const item=profile.relics.find(x=>x.id===id)
 if(!item)return profile
 const groupId=catalog.find(x=>x.id===id)?.groupId
 if(!groupId)return profile
 const rest=profile.default.relics.filter(x=>catalog.find(entry=>entry.id===x.id)?.groupId!==groupId)
 return {...profile,default:{...profile.default,relics:selected?profile.default.relics.filter(x=>x.id!==id):[...rest,{...item}]}}
}

export function chooseDefaultSkill(profile:Profile,kind:'puppets'|'fellows',id:number|null):Profile {
 const item=id===null?null:profile[kind].find(x=>x.id===id)
 if(id!==null&&!item)return profile
 return {...profile,default:{...profile.default,[kind==='puppets'?'puppet':'fellow']:item?{...item}:null}}
}
