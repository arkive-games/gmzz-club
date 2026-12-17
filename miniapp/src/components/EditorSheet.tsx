import {View,Text,ScrollView,Button,Picker} from '@tarojs/components'
import type {ReactNode} from 'react'
import {REGIONS,regionName} from '../lib/regions'
import './editor-sheet.scss'

export function CreateButton({label,onClick}:{label:string;onClick:()=>void}) {
 return <Button className="create-button" ariaLabel={label} onClick={onClick}><Text className="create-plus">＋</Text></Button>
}

export function EditorSheet({title,children,onClose,footer}:{title:string;children:ReactNode;onClose:()=>void;footer?:ReactNode}) {
 return <View className="sheet-mask"><View className="sheet-panel"><View className="sheet-head"><Text className="sheet-title">{title}</Text><Button className="sheet-close" ariaLabel="关闭" onClick={onClose}>×</Button></View><ScrollView scrollY className={'sheet-content'+(footer?' sheet-with-footer':'')}><View className="sheet-inner">{children}<View className="sheet-bottom"/></View></ScrollView>{footer&&<View className="sheet-footer">{footer}</View>}</View></View>
}

export function RegionPicker({value,onChange}:{value:number;onChange:(id:number)=>void}) {
 return <View><Text className="form-label">大区</Text><Picker className="region-picker" mode="selector" range={REGIONS.map(x=>x.name)} value={Math.max(0,REGIONS.findIndex(x=>x.id===value))} onChange={e=>onChange(REGIONS[Number(e.detail.value)].id)}><View className={'form-select '+(!value?'placeholder':'')}><Text>{value?regionName(value):'请选择大区'}</Text><Text>⌄</Text></View></Picker></View>
}
