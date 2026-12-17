import {Image,Text,View} from '@tarojs/components'
import sun from '../assets/pathways/UI_Character_Icon_Eulogist.png'
import audience from '../assets/pathways/UI_Character_Icon_Audience.png'
import fortuneTeller from '../assets/pathways/UI_Character_Icon_FortuneTeller.png'
import arbitrator from '../assets/pathways/UI_Character_Icon_HeadArbiter.png'
import apprentice from '../assets/pathways/UI_Character_Icon_Apprentice.png'
import warrior from '../assets/pathways/UI_Character_Icon_Warrior.png'
import mysteryPryer from '../assets/pathways/UI_Character_Icon_MysteryPryer.png'
import './character-avatar.scss'

const pathwayIcons:Partial<Record<number,string>>={
 1200001:sun,
 1200002:audience,
 1200003:fortuneTeller,
 1200004:arbitrator,
 1200005:apprentice,
 1200006:warrior,
 1200007:mysteryPryer,
}

export function CharacterAvatar({professionId,name,size='regular'}:{professionId:number;name:string;size?:'compact'|'regular'|'large'}){
 const src=pathwayIcons[professionId]
 return <View className={`character-avatar character-avatar-${size}${src?'':' character-avatar-fallback'}`}>
  {src?<Image className="character-avatar-icon" src={src} mode="aspectFit"/>:<Text>{[...name.trim()][0]||'?'}</Text>}
 </View>
}
