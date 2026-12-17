// Snapshot of Arkive GMZZ servers/servers.json (2026-11-17).
export const REGIONS: {id:number;name:string}[] = [
 {
  "id": 1101,
  "name": "灰雾之上"
 },
 {
  "id": 1102,
  "name": "黑荆棘"
 },
 {
  "id": 1103,
  "name": "神弃之地"
 },
 {
  "id": 1104,
  "name": "源堡"
 },
 {
  "id": 1105,
  "name": "贝克兰德"
 },
 {
  "id": 1106,
  "name": "廷根"
 },
 {
  "id": 1107,
  "name": "混沌海"
 },
 {
  "id": 1108,
  "name": "深渊"
 },
 {
  "id": 1109,
  "name": "白银城"
 },
 {
  "id": 1110,
  "name": "霍纳奇斯"
 },
 {
  "id": 1111,
  "name": "巨人王庭"
 },
 {
  "id": 1112,
  "name": "母巢"
 },
 {
  "id": 1113,
  "name": "毁灭天灾"
 },
 {
  "id": 1201,
  "name": "愚者"
 },
 {
  "id": 1202,
  "name": "塔罗会"
 },
 {
  "id": 1203,
  "name": "福生玄黄"
 },
 {
  "id": 1204,
  "name": "命运道标"
 },
 {
  "id": 1205,
  "name": "空想家"
 },
 {
  "id": 1206,
  "name": "魔女"
 },
 {
  "id": 1207,
  "name": "黑皇帝"
 },
 {
  "id": 1208,
  "name": "死神"
 },
 {
  "id": 1209,
  "name": "征服者"
 },
 {
  "id": 1210,
  "name": "永恒烈阳"
 },
 {
  "id": 1211,
  "name": "天灾君主"
 },
 {
  "id": 1212,
  "name": "命运之轮"
 },
 {
  "id": 1213,
  "name": "万物黄昏"
 }
]
export const regionName=(id?:number)=>REGIONS.find(x=>x.id===id)?.name||'未设置大区'
