import {useState} from 'react'
import {View,Text,Button,Picker,Image,Input} from '@tarojs/components'
import type {Named,Profile} from '../lib/types'
import {changeInventory,chooseDefaultSkill,puppetTierLabel,toggleDefaultRelic,type InventoryKind} from '../lib/profile'
import {inventoryIcons} from '../lib/inventory-icons'

const relicGroups=[{id:1,name:'攻击'},{id:2,name:'防御'},{id:3,name:'特化'}]

export function InventoryGrid({kind,profile,catalog,onChange,onError,defaultOnly=false}:{kind:InventoryKind;profile:Profile;catalog:Named[];onChange:(next:Profile)=>void;onError:(message:string)=>void;defaultOnly?:boolean}){
 const [group,setGroup]=useState(1)
 const relic=kind==='relics'
 const entries=relic?catalog.filter(x=>x.groupId===group):catalog
 const levels=relic?[3,2,1]:[0,1,2,3,4,5]
 const currentDefault=(id:number)=>relic?profile.default.relics.some(x=>x.id===id):profile.default[kind==='puppets'?'puppet':'fellow']?.id===id
 function update(id:number,level:number|null){try{onChange(changeInventory(profile,kind,id,level));onError('')}catch(e){onError((e as Error).message)}}
 function carry(id:number){
  if(defaultOnly&&!profile[kind].some(x=>x.id===id))return
  const next=profile[kind].some(x=>x.id===id)?profile:changeInventory(profile,kind,id,relic?3:kind==='fellows'?0:1)
  try{onChange(relic?toggleDefaultRelic(next,id,catalog):chooseDefaultSkill(next,kind,currentDefault(id)?null:id));onError('')}catch(e){onError((e as Error).message)}
 }
 return <View className={'inventory-grid-editor inventory-'+kind}>
  {relic&&<View className="inventory-tabs">{relicGroups.map(tab=><Button key={tab.id} className={'inventory-tab relic-tab-'+tab.id+(group===tab.id?' active':'')} onClick={()=>setGroup(tab.id)}><Text>{tab.name}</Text><Text className="inventory-tab-count">{profile.default.relics.some(x=>catalog.find(entry=>entry.id===x.id)?.groupId===tab.id)?'1/1':'0/1'}</Text></Button>)}</View>}
  <Text className="form-help inventory-guide">{relic?'每类六选一携带 · 等级3→2→1，1级最高':defaultOnly?'点击图标选择默认携带技能':kind==='puppets'?'输入0–50级，0级表示未拥有；每10级提升一阶。':'选择未学习或0–5星，0星也表示已学习；点击图标设为默认。'}</Text>
  <View className={'inventory-grid grid-'+kind}>
   {entries.map(entry=>{
    const item=profile[kind].find(x=>x.id===entry.id);const selected=currentDefault(entry.id)
    const image=inventoryIcons[kind+'-'+entry.id];const disabled=defaultOnly&&!item
    return <View key={entry.id} className={'inventory-tile tile-'+kind+'-'+entry.id+(selected?' selected':'')+(!item?' unowned':'')}>
     <Button className={'inventory-tile-pick pick-'+kind+'-'+entry.id} disabled={disabled} ariaLabel={entry.name+(selected?'取消默认':'设为默认')} onClick={()=>carry(entry.id)}>
      <View className={'inventory-portrait quality-'+(entry.quality||4)}>{image?<Image className="inventory-icon" mode="aspectFill" src={image}/>:<Text className="inventory-icon-fallback">{entry.name.slice(0,1)}</Text>}{selected&&<Text className="inventory-check">✓</Text>}</View>
      <Text className="inventory-tile-name">{entry.shortName||entry.name}</Text>
      {kind==='puppets'?<View className="inventory-tile-skill inventory-skill-tier"><Text className="inventory-skill-name">{entry.skill||'技能待完善'}</Text><Text className={'inventory-tier tier-puppets-'+entry.id}>{puppetTierLabel(item?.level??0)}</Text></View>:!relic&&<Text className="inventory-tile-skill">{entry.skill||'技能待完善'}</Text>}
      <Text className={'inventory-carry-label '+(selected?'carried':'')}>{selected?'默认携带':disabled?'未拥有':'设为默认'}</Text>
     </Button>
     {defaultOnly?<Text className="inventory-grade-readonly">{item?item.level+'级':'未拥有'}</Text>:kind==='puppets'?<View className="inventory-grade inventory-numeric-grade"><Input className={'inventory-level-input level-puppets-'+entry.id} type="number" maxlength={2} value={item?String(item.level):'0'} ariaLabel={entry.name+'等级（0–50，0级未拥有）'} onInput={e=>update(entry.id,e.detail.value===''||Number(e.detail.value)===0?null:Number(e.detail.value))}/><Text className="inventory-level-unit">级</Text></View>:<Picker className={'inventory-level-picker level-'+kind+'-'+entry.id} mode="selector" range={relic?levels.map(x=>x+'级'):['未学习',...levels.map(x=>x+'星')]} value={relic?Math.max(0,levels.indexOf(item?.level??3)):item?Math.max(0,levels.indexOf(item.level))+1:0} onChange={e=>update(entry.id,relic?levels[Number(e.detail.value)]:Number(e.detail.value)===0?null:levels[Number(e.detail.value)-1])}><View className="inventory-grade"><Text>{item?item.level+(relic?'级':'星'):relic?'3级':'未学习'}</Text>{!relic&&<Text className="inventory-grade-arrow">⌄</Text>}</View></Picker>}
    </View>
   })}
  </View>
 </View>
}
