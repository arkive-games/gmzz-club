import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import ts from 'typescript'
const source=readFileSync(new URL('../src/lib/profile.ts',import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {changeInventory,toggleDefaultRelic,chooseDefaultSkill,changeTalent,specializationLabel,puppetTierLabel}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const blank=()=>({relics:[],puppets:[],fellows:[],default:{talentId:201,healing:'other',relics:[],puppet:null,fellow:null}})
const relics=[{id:2085001,groupId:1},{id:2085012,groupId:1},{id:2085004,groupId:2},{id:2085006,groupId:3}]

test('inventory level edits and removal keep defaults valid without mutating the draft',()=>{
 for(const [kind,id,key] of [['relics',2085001,'relics'],['puppets',100,'puppet'],['fellows',41000004,'fellow']]){
  let p=changeInventory(blank(),kind,id,kind==='relics'?3:1)
  p=kind==='relics'?toggleDefaultRelic(p,id,relics):chooseDefaultSkill(p,kind,id)
  const old=JSON.stringify(p)
  const next=changeInventory(p,kind,id,kind==='relics'?1:kind==='fellows'?5:50)
  assert.equal(JSON.stringify(p),old)
  assert.deepEqual(kind==='relics'?next.default.relics[0]:next.default[key],next[kind][0])
  const removed=changeInventory(next,kind,id,null)
  assert.deepEqual(removed[kind],[])
  assert.deepEqual(removed.default[key],kind==='relics'?[]:null)
 }
})

test('zero-star fellow remains learned and carried until explicitly unlearned',()=>{
 let p=changeInventory(blank(),'fellows',41000004,0)
 p=chooseDefaultSkill(p,'fellows',41000004)
 assert.deepEqual(p.default.fellow,{id:41000004,level:0})
 p=changeInventory(p,'fellows',41000004,5)
 assert.equal(p.default.fellow.level,5)
 p=changeInventory(p,'fellows',41000004,0)
 assert.equal(p.default.fellow.level,0)
 for(const stars of [-1,6,0.5])assert.throws(()=>changeInventory(p,'fellows',41000004,stars),/0–5/)
 p=changeInventory(p,'fellows',41000004,null)
 assert.deepEqual(p.fellows,[])
 assert.equal(p.default.fellow,null)
})

test('puppet skill tier advances at each ten-level boundary',()=>{
 for(const [level,label] of [[0,'一阶'],[9,'一阶'],[10,'二阶'],[19,'二阶'],[20,'三阶'],[29,'三阶'],[30,'四阶'],[39,'四阶'],[40,'五阶'],[49,'五阶'],[50,'六阶']])assert.equal(puppetTierLabel(level),label)
})
test('one relic per group, replacement keeps inventory grades, and deselection',()=>{
 let p=blank()
 for(const entry of relics)p=changeInventory(p,'relics',entry.id,entry.id===2085012?2:3)
 for(const id of [2085001,2085004,2085006])p=toggleDefaultRelic(p,id,relics)
 p=toggleDefaultRelic(p,2085012,relics)
 assert.deepEqual(p.default.relics,[{id:2085004,level:3},{id:2085006,level:3},{id:2085012,level:2}])
 assert.equal(p.relics.find(x=>x.id===2085001).level,3)
 p=toggleDefaultRelic(p,2085012,relics)
 assert.equal(p.default.relics.length,2)
 assert.strictEqual(toggleDefaultRelic(p,99,relics),p)
 assert.strictEqual(chooseDefaultSkill(p,'puppets',99),p)
})

test('relic grade boundaries are 3 through 1; absent differs from grade 0',()=>{
 for(const grade of [0,4,-1,1.5])assert.throws(()=>changeInventory(blank(),'relics',2085001,grade),/1–3/)
 for(const grade of [1,2,3])assert.equal(changeInventory(blank(),'relics',2085001,grade).relics[0].level,grade)
})
test('only one default skill, can clear it, with healing specialization reset on talent change',()=>{
 let p=changeInventory(blank(),'puppets',100,10)
 p=changeInventory(p,'puppets',200,20)
 p=chooseDefaultSkill(p,'puppets',100)
 p=chooseDefaultSkill(p,'puppets',200)
 assert.deepEqual(p.default.puppet,{id:200,level:20})
 p=chooseDefaultSkill(p,'puppets',null)
 assert.equal(p.default.puppet,null)
 p.default.healing='yuxin'
 assert.equal(specializationLabel(201,p.default.healing),'愈心')
 p=changeTalent(p,202)
 assert.equal(p.default.healing,'')
 assert.equal(specializationLabel(202,''),'待完善')
 p=changeTalent(p,201)
 assert.equal(p.default.healing,'other')
 assert.equal(specializationLabel(201,p.default.healing),'非愈心')
})
