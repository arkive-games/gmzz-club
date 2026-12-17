import {useState} from 'react'
import {View,Text,Button} from '@tarojs/components'
import Taro,{useDidShow} from '@tarojs/taro'
import {state as loadState,logout} from '../../lib/api'
import type {State} from '../../lib/types'
import {ErrorState,Loading,Screen,Badge} from '../../components/Screen'
import './index.scss'
export default function Profile(){
 const [state,setState]=useState<State|null>(null);const [error,setError]=useState('');const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false)
 async function reload(){try{setState(await loadState());setError('')}catch(e){const failure=e as Error&{status?:number};if(failure.status!==401)setError(failure.message)}finally{setLoading(false)}}
 useDidShow(()=>{void reload()})
 if(loading)return <Loading/>
 if(error||!state)return <ErrorState message={error||'请先登录'} onRetry={reload}/>
 const me=state.me
 async function signOut(){const result=await Taro.showModal({title:'退出登录',content:'退出后需要重新使用微信授权登录。'});if(!result.confirm)return;setBusy(true);try{await logout()}catch(e){Taro.showToast({title:(e as Error).message,icon:'none'})}finally{setBusy(false)}}
 return <Screen title="我的" subtitle="当前账号与个人设置。"><View className="card account-card"><View className="profile-avatar"><Text>{me.display_name.slice(0,1)||'微'}</Text></View><View className="profile-main"><Text className="profile-name">{me.display_name}</Text><Badge tone={me.is_admin?'warning':'default'}>{me.is_admin?'网站管理员':'普通用户'}</Badge></View></View><View className="section-head"><Text className="section-title">账号信息</Text></View><View className="card account-info"><View className="profile-info-row"><Text className="profile-key">昵称</Text><Text className="profile-value">{me.display_name}</Text></View><View className="profile-info-row"><Text className="profile-key">用户名</Text><Text className="profile-value">{me.username}</Text></View><View className="profile-info-row"><Text className="profile-key">微信身份</Text><Text className="profile-value">{me.wechat_openid||'尚未绑定'}</Text></View></View><View className="section-head"><Text className="section-title">设置</Text></View><View className="card"><View className="profile-setting-row" onClick={()=>Taro.showModal({title:'关于诡秘俱乐部管理器',content:'管理角色档案、加入俱乐部、报名活动与查看团队配置。功能正在持续完善中。',showCancel:false})}><Text>关于俱乐部管理器</Text><Text className="muted">›</Text></View><View className="profile-setting-row" onClick={reload}><Text>刷新账号信息</Text><Text className="muted">›</Text></View></View><Button className="profile-logout" loading={busy} onClick={signOut}>退出登录</Button></Screen>
}
