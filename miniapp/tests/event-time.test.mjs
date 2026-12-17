import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

const source=readFileSync(new URL('../src/lib/event-time.ts',import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2020}}).outputText
const {gameDateTime,gameTimestamp,defaultEventTimes,eventTimes,presetEventTimes,gameWeekday,EVENT_PRESETS,presetWeekdays,isEventDateSelectable,calendarMonthDays,shiftCalendarMonth}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))

test('Beijing activity times round-trip across a UTC day boundary',()=>{
 const input={date:'2026-11-19',time:'03:30'}
 const timestamp=gameTimestamp(input)
 assert.equal(new Date(timestamp).toISOString(),'2026-11-18T19:30:00.000Z')
 assert.deepEqual(gameDateTime(timestamp),input)
})

test('invalid date and time picker values are rejected',()=>{
 for(const [date,time] of [['2026-02-29','20:00'],['2026-11-31','20:00'],['2026-11-18','24:00'],['2026-11-18','20:60'],['','20:00']]){
  assert.ok(Number.isNaN(gameTimestamp({date,time})),`${date} ${time}`)
 }
})

test('the default moves to tomorrow when today’s deadline is reached',()=>{
 for(const [now,date] of [['2026-11-18T07:59:59Z','2026-11-18'],['2026-11-18T08:00:00Z','2026-11-19']]){
  assert.deepEqual(defaultEventTimes(Date.parse(now)),{start:{date,time:'20:00'},deadline:{date,time:'16:00'},gather:{date,time:'19:30'}})
 }
})

test('defaults stay on the selected date even if either offset crosses midnight',()=>{
 assert.deepEqual(eventTimes(Date.parse('2026-11-19T00:15:00+08:00')),{
  start:{date:'2026-11-19',time:'00:15'},deadline:{date:'2026-11-19',time:'00:00'},gather:{date:'2026-11-19',time:'00:00'},
 })
 assert.deepEqual(eventTimes(Date.parse('2026-11-19T03:45:00+08:00')),{
  start:{date:'2026-11-19',time:'03:45'},deadline:{date:'2026-11-19',time:'00:00'},gather:{date:'2026-11-19',time:'03:15'},
 })
})

test('calendar permits only future or current dates matching the selected preset',()=>{
 const today='2026-11-19'
 const dragon=presetWeekdays('strategic-dragon')
 assert.deepEqual(dragon,[3,5])
 assert.equal(isEventDateSelectable('2026-11-12',today,dragon),false)
 assert.equal(isEventDateSelectable('2026-11-19',today,dragon),true)
 assert.equal(isEventDateSelectable('2026-11-20',today,dragon),false)
 assert.equal(isEventDateSelectable('2026-11-21',today,dragon),true)
 assert.equal(isEventDateSelectable('2026-11-22',today,presetWeekdays('playoff')),true)
 assert.equal(isEventDateSelectable('2026-11-23',today,presetWeekdays('playoff')),false)
 assert.equal(isEventDateSelectable('2026-11-23',today,presetWeekdays('last-hunt')),true)
 assert.equal(isEventDateSelectable('2026-11-20',today),true)
 assert.equal(isEventDateSelectable('2026-11-31',today),false)
})

test('calendar aligns Beijing dates under Monday-first headings across months',()=>{
 const november=calendarMonthDays('2026-11')
 assert.equal(november.length,42)
 assert.equal(november[5],null)
 assert.equal(november[6],'2026-11-01')
 assert.equal(november[35],'2026-11-30')
 assert.equal(november[36],null)
 const february=calendarMonthDays('2028-02')
 assert.equal(february[29],'2028-02-29')
 assert.equal(shiftCalendarMonth('2026-12',1),'2027-01')
 assert.equal(shiftCalendarMonth('2027-01',-1),'2026-12')
})

test('weekday and closest preset date use Beijing time; late signup can be adjusted',()=>{
 assert.equal(gameWeekday(Date.parse('2026-11-22T16:01:00Z')),0)
 assert.deepEqual(presetEventTimes(Date.parse('2026-11-18T19:00:00+08:00'),2,'20:45').start,{date:'2026-11-18',time:'20:45'})
 assert.deepEqual(presetEventTimes(Date.parse('2026-11-18T20:45:00+08:00'),2,'20:45').start,{date:'2026-11-25',time:'20:45'})
 assert.deepEqual(presetEventTimes(Date.parse('2026-11-18T19:00:00+08:00'),6,'20:45').start,{date:'2026-11-22',time:'20:45'})
})

test('weekly presets preserve all confirmed times and strategic tags',()=>{
 assert.deepEqual(EVENT_PRESETS.map(day=>day.map(e=>[e.id,e.time,Boolean(e.strategic)])),[
  [['last-hunt','20:00',false]],
  [['last-hunt','20:00',false]],
  [['last-hunt','20:00',false],['highland','20:45',false]],
  [['last-hunt','20:00',false],['strategic-dragon','20:00',true],['frost-lord','20:45',true]],
  [['last-hunt','20:00',false],['dragon','20:00',false]],
  [['last-hunt','20:00',false],['strategic-dragon','20:00',true],['league','20:00',false],['city','20:45',true]],
  [['last-hunt','20:00',false],['dragon','20:00',false],['conquest','20:45',true],['playoff','20:45',false]],
 ])
 assert.equal(EVENT_PRESETS[3][1].title,EVENT_PRESETS[4][1].title)
})
