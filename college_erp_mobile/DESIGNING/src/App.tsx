import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { flows, groups, palette, tabs, type Role } from './screens'

const shapes: Record<string, string> = {
  cap:'M2 10l10-5 10 5-10 5-10-5Zm4 2v5c4 3 8 3 12 0v-5m4-2v6',
  grid:'M3.5 3.5h7v7h-7zm10 0h7v7h-7zm-10 10h7v7h-7zm10 0h7v7h-7z',
  calendar:'M4 5h16v16H4zm0 5h16M8 3v4m8-4v4m-8 7h2m4 0h2m-8 3h2',
  book:'M5 3h14v18H6a2 2 0 0 1 0-4h13M5 3a2 2 0 0 0-2 2v14M8 8h7m-7 4h5',
  layers:'M2 8l10-5 10 5-10 5zm1 4 9 5 9-5M3 16l9 5 9-5',
  check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0zM8 12l3 3 5-6',
  users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-4-4M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0zm4-4a4 4 0 0 1 0 8',
  user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-14a4 4 0 1 1-8 0 4 4 0 1 1 8 0z',
  clip:'M8 5H5v16h14V5h-3m-8-2h8v5H8zm0 9h8m-8 4h6',
  file:'M6 3h8l4 4v14H6zm8 0v5h4m-9 5h6m-6 4h6',
  video:'M3 6h13v12H3zm13 4 5-3v10l-5-3',
  bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0',
  more:'M4 12h.1m7.9 0h.1m7.9 0h.1', clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zm-10-5v5l3 2',
  chevron:'m9 6 6 6-6 6', arrow:'M4 12h15m-6-6 6 6-6 6', back:'M20 12H5m6-6-6 6 6 6',
  minus:'M5 12h14', plus:'M12 5v14M5 12h14', close:'m6 6 12 12M18 6 6 18',
  download:'M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4', upload:'M12 16V4m-4 4 4-4 4 4M4 17v4h16v-4',
  wallet:'M3 6h17v14H3zm0 0 14-3v3m3 4h2v6h-7v-6zm-3 3h.1',
  settings:'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2m0 5a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  lock:'M5 10h14v11H5zm3 0V7a4 4 0 0 1 8 0v3m-4 4v3',
  logout:'M10 4H4v16h6m-1-8h12m-4-4 4 4-4 4',
  phone:'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm4 17h2',
  flow:'M9 3h6v5H9zm-5 13h5v5H4zm11 0h5v5h-5zM12 8v4m-6 4v-4h12v4',
  swatch:'M4 4h7v16H4zm7 11 6-10 5 3-7 12H8m7 0h7v-5h-4',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 11v6m0-10h.1',
  alert:'M12 3 2 20h20zm0 6v4m0 3h.1',
  signal:'M4 19v-3m5 3v-6m5 6V9m5 10V5', wifi:'M3 9a14 14 0 0 1 18 0m-15 4a9 9 0 0 1 12 0m-9 4a4 4 0 0 1 6 0m-3 3h.1',
  battery:'M3 7h16v10H3zm18 3v4M6 10h10v4H6',
}
function Icon({name, size = 20}: {name: string; size?: number}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'more' ? 3 : 1.75} strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><path d={shapes[name] || shapes.file}/></svg>
}
const tones: Record<string,string> = {purple:'bg-lavender text-[#494392]', cyan:'bg-[#e2f4f7] text-[#16627a]', green:'bg-[#e5f5ec] text-[#166638]', amber:'bg-[#fff2db] text-[#80500c]', red:'bg-[#fce9eb] text-[#9b243d]', blue:'bg-[#e8efff] text-[#31578f]'}
const card = 'rounded-2xl border border-line bg-white'
const focus = 'rounded-xl transition-colors'
function Tile({icon,tone='purple', small=false}: {icon:string; tone?:string; small?:boolean}) {
  return <span className={`grid shrink-0 place-items-center rounded-xl ${small ? 'size-8' : 'size-10'} ${tones[tone]}`}><Icon name={icon} size={small ? 16 : 19}/></span>
}
function Badge({children,tone='purple'}: {children:ReactNode; tone?:string}) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs leading-tight font-bold ${tones[tone]}`}>{children}</span>
}
function Button({children,onClick,secondary=false,type='button'}: {children:ReactNode;onClick?:()=>void;secondary?:boolean;type?:'button'|'submit'}) {
  return <button type={type} onClick={onClick} className={`${focus} inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2 text-sm font-bold ${secondary ? 'border border-line bg-white text-brand hover:bg-lavender' : 'bg-brand text-white hover:bg-[#292966]'}`}>{children}</button>
}
function Row({title,sub,icon,tone,badge,onClick}: {title:string;sub?:string;icon:string;tone?:string;badge?:ReactNode;onClick?:()=>void}) {
  const content = <><Tile icon={icon} tone={tone}/><span className="min-w-0 flex-1"><span className="block break-words text-sm leading-snug font-bold">{title}</span>{sub && <span className="mt-1 block break-words text-sm leading-snug text-muted">{sub}</span>}</span>{badge}{onClick && <span className="text-muted"><Icon name="chevron" size={16}/></span>}</>
  const style = 'flex w-full items-center gap-3 px-3 py-3 text-left'
  return onClick ? <button onClick={onClick} className={`${style} hover:bg-[#f9f8ff]`}>{content}</button> : <div className={style}>{content}</div>
}
function Heading({children,action,onClick}: {children:ReactNode;action?:string;onClick?:()=>void}) {
  return <div className="mb-1 flex min-h-9 items-center justify-between gap-2"><h2 className="text-lg leading-tight font-bold">{children}</h2>{action && <button onClick={onClick} className="flex min-h-11 items-center gap-1 rounded-lg text-sm font-bold text-brand">{action}<Icon name="chevron" size={14}/></button>}</div>
}
function Stack({children}: {children:ReactNode}) {return <div className={`${card} divide-y divide-line overflow-hidden`}>{children}</div>}

const now = new Date()
function dateLabel(offset=0, options: Intl.DateTimeFormatOptions={weekday:'long', month:'short', day:'numeric'}) {
  const d = new Date(now); d.setDate(d.getDate()+offset); return d.toLocaleDateString('en-US',options)
}
const sessions = ['Algebra practice','Functions and graphs','Weekly problem-solving','Geometry review','Practice workshop']
const courses = ['Mathematics','Applied Sciences']
const people = Array.from({length:12},(_,i)=>`Learner ${String(i+1).padStart(2,'0')}`)
const sampleAssignment = {title:'Linear equations practice', instructions:'Complete the practice questions on linear equations and show your reasoning for each answer.', due:dateLabel(3,{month:'short',day:'numeric'})}
type Variant = 'Default'|'Empty'|'Loading'|'Error'|'Success'|'Validation'
type Tab = 'Prototype'|'Design system'|'Flow map'
const control = 'min-h-11 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink'

function Art() {
  return <svg className="pointer-events-none absolute right-0 bottom-0 h-full w-[46%]" viewBox="0 0 165 132" fill="none" aria-hidden="true">
    <defs><pattern id="hero-grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 16V0H16" stroke="#a7a5fe" strokeOpacity=".19"/></pattern></defs>
    <path d="M5 0h160v132H5z" fill="url(#hero-grid)"/>
    <circle cx="104" cy="69" r="54" fill="#8581ef" fillOpacity=".12" stroke="#a9a5fa" strokeOpacity=".35"/>
    <circle cx="104" cy="69" r="42" stroke="#a9a5fa" strokeOpacity=".38" strokeDasharray="3 5"/>
    <path d="m104 39 43 22-43 22-43-22 43-22Z" fill="#7971db" stroke="#e2dfff" strokeWidth="1.35"/>
    <path d="M78 70v20c13 12 39 12 52 0V70l-26 13-26-13Z" fill="#9b91ec" stroke="#e2dfff" strokeWidth="1.35"/>
    <path d="m104 59 34 12v20m0 0-3 8h6l-3-8Z" stroke="#e9e6ff" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M52 40v12m-6-6h12m92-20v10m-5-5h10M62 91v8m-4-4h8" stroke="#d8d3ff" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
}
function Empty({icon,title,copy,action,onClick}: {icon:string;title:string;copy:string;action?:string;onClick?:()=>void}) {
  return <div className={`${card} flex flex-col items-center gap-2.5 px-5 py-7 text-center`}><Tile icon={icon}/><h3 className="font-bold">{title}</h3><p className="max-w-[255px] text-sm leading-relaxed text-muted">{copy}</p>{action && <Button secondary onClick={onClick}>{action}</Button>}</div>
}

export default function App() {
  const [role,setRole]=useState<Role>('Teacher')
  const [tab,setTab]=useState<Tab>('Prototype')
  const [view,setView]=useState('home')
  const [backstack,setBackstack]=useState<string[]>([])
  const [state,setState]=useState<Variant>('Default')
  const [mapOpen,setMapOpen]=useState(false)
  const [own,setOwn]=useState('')
  const [records,setRecords]=useState<Record<number,Record<string,string>>>({})
  const [marks,setMarks]=useState<Record<string,string>>({})
  const [day,setDay]=useState(0)
  const [courseId,setCourse]=useState(0)
  const [personId,setPerson]=useState(0)
  const [sessionId,setSession]=useState(0)
  const [noticesRead,setNoticesRead]=useState<string[]>([])
  const [assignments,setAssignments]=useState([sampleAssignment])
  const [assignmentId,setAssignment]=useState(0)
  const [submitted,setSubmitted]=useState(false)
  const [filter,setFilter]=useState('All')
  const [message,setMessage]=useState('')
  const [validation,setValidation]=useState(false)
  const [demo,setDemo]=useState(false)
  const scroll=useRef<HTMLDivElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const previousFocus=useRef<HTMLElement|null>(null)
  const teacher=role==='Teacher'
  const name=teacher?'Riya Teacher':'Avery Demo'
  const first=teacher?'Riya':'Avery'
  const initials=teacher?'RT':'AD'
  const screen=groups[role].flatMap(g=>g.screens).find(s=>s[0]===view) || groups[role][0].screens[0]
  const chosen=assignments[assignmentId] || assignments[0]
  const isForm=['login','create','submit','mark'].includes(view)
  const confirm=view==='logout'
  const states: Variant[]=confirm ? ['Default','Success'] : isForm ? ['Default','Loading','Error','Success','Validation'] : ['Default','Empty','Loading','Error','Success']
  const saved=Object.keys(records).map(Number)
  const pending=sessions.length-saved.length
  const recorded=Object.values(records).flatMap(entry=>Object.values(entry))
  const present=13+recorded.filter(mark=>mark==='Present').length
  const absent=13+recorded.filter(mark=>mark==='Absent').length
  const rate=Math.round(100*present/(present+absent))

  useEffect(()=>{scroll.current?.scrollTo(0,0)},[view,role,state])
  useEffect(()=>{
    if (confirm && state==='Default' && dialog.current && !dialog.current.open) {
      previousFocus.current=document.activeElement instanceof HTMLElement ? document.activeElement : null
      dialog.current.showModal()
    }
    return ()=>{if(dialog.current?.open) dialog.current.close(); if(confirm) previousFocus.current?.focus()}
  },[confirm,state])

  function reset(next='home') {
    setState('Default');setView(next);setBackstack([]);setValidation(false);setMessage('');setFilter('All');setDay(0)
  }
  function go(next:string, direct=false) {
    if (next!==view) setBackstack(direct ? [] : [...backstack,view])
    setView(next);setState('Default');setValidation(false);setMessage('');setFilter('All')
    if(next==='login') setDemo(false)
  }
  function back() {
    setView(backstack.at(-1) || 'home');setBackstack(backstack.slice(0,-1));setState('Default');setValidation(false);setMessage('');setFilter('All')
  }
  function changeRole(next:Role) {if (next!==role) {setRole(next); reset(); setCourse(0); setAssignment(0)}}
  function select(next:string) {setTab('Prototype');go(next,true);setMapOpen(false)}
  function notice(text:string) {setMessage(text)}
  function downloadText(title:string) {
    const url=URL.createObjectURL(new Blob([`${title}\n\nSkillora design prototype only. No real academic file is attached.`],{type:'text/plain'}))
    const link=document.createElement('a');link.href=url;link.download=`${title}.txt`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notice('Sample file downloaded.')
  }
  function openCourse(i:number) {setCourse(i);go('course')}
  function openAssignment(i:number) {setAssignment(i);go('assignment')}
  function openSession(i:number) {setSession(i);setMarks({});go('mark')}
  function onForm(e:FormEvent<HTMLFormElement>, kind:string) {
    e.preventDefault();const form=new FormData(e.currentTarget)
    if(kind==='login') {
      if(!form.get('email') || !String(form.get('email')).includes('@') || !form.get('password')) {setValidation(true);return}
      if(!demo) {notice('This prototype does not connect to your account. Use the demo account.');return}
      reset();notice('Signed in to the demo workspace.')
    }
    if(kind==='create') {
      const title=String(form.get('title') || '').trim(), instructions=String(form.get('instructions') || '').trim(), due=String(form.get('due') || '')
      if(!title || !instructions || !due) {setValidation(true);return}
      setAssignment(assignments.length);setAssignments([...assignments,{title,instructions,due:new Date(`${due}T12:00:00`).toLocaleDateString('en-US',{month:'short',day:'numeric'})}]);go('assignment');notice('Assignment created in this preview.')
    }
    if(kind==='submit') {
      const file=form.get('file');if(!(file instanceof File) || !file.name) {setValidation(true);return}
      setSubmitted(true);go('assignment');notice('Sample submission confirmed. No file was uploaded.')
    }
  }
  const navGroup=groups[role]
  const roleLabel=teacher?'Faculty workspace':'Learning workspace'
  const tabActive=(id:string)=>view===id || id==='courses' && ['course','materials'].includes(view) || id==='attendance' && ['mark','history'].includes(view) || id==='more' && !tabs[role].some(([k])=>k===view) && !['mark','history','course','materials'].includes(view)

  function dashboard() {
    const metrics = teacher ? [
      ['2','Courses','book','purple','courses'],['3','Batches','layers','blue','batches'],['12','Students','users','cyan','students'],[String(pending),'Pending','check','amber','attendance']
    ] : [['1','Course','book','purple','courses'],['1','Batch','layers','blue','batches'],['—','Attendance','check','green','attendance'],[submitted?'0':'1','Task due','clip','amber','assignments']]
    const quick=teacher ? [['Mark attendance','check','purple','attendance'],['Assignments','clip','blue','assignments'],['My students','users','cyan','students'],['Study materials','book','green','materials']] : [['Attendance','check','purple','attendance'],['Assignments','clip','blue','assignments'],['Downloads','download','cyan','downloads'],['Live classes','video','green','live']]
    return <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-muted"><Icon name="calendar" size={16}/>{dateLabel()}</div>
      <section className="relative isolate overflow-hidden rounded-[20px] border border-[#474489] bg-[#34346e] px-4.5 py-5 text-white">
        <Art/><div className="relative w-[69%]"><div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-[.115em] text-[#eeebff] uppercase"><span className="size-1.5 rounded-full bg-[#bdadff]"/>{roleLabel}</div>
        <h1 className="text-[29px] leading-[1.05] font-bold tracking-tight">Hello, {first}!</h1>
        <p className="mt-2 text-sm leading-snug text-[#efedff]">{teacher ? 'Here’s what’s happening in your classes.' : 'Here’s what’s ahead on your learning journey.'}</p></div>
      </section>
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">{metrics.map(([value,label,icon,tone,id])=><button onClick={()=>go(id)} key={label} className={`${card} flex min-w-0 flex-col items-start gap-1 px-1.5 pt-2.5 pb-2 text-left hover:border-[#b9b4e6] sm:px-2.5`}><Tile icon={icon} tone={tone} small/><span className="mt-0.5 text-[22px] leading-none font-bold">{value}</span><span className="max-w-full text-xs font-semibold tracking-tight text-muted [overflow-wrap:anywhere]">{label}</span></button>)}</div>
      {!teacher && <Stack><Row title="Mathematics" sub="Grade 8 · Student demo batch" icon="book" onClick={()=>openCourse(0)}/></Stack>}
      <section><Heading action="View all" onClick={()=>go('timetable')}>{teacher ? 'Today’s schedule' : 'Upcoming classes'}</Heading>
        {teacher ? <Stack><div className="flex items-center gap-3 px-3 py-3"><Tile icon="calendar"/><div><p className="text-sm font-bold">No classes scheduled today</p><p className="mt-0.5 text-sm text-muted">Sessions from assigned batches appear here.</p></div></div></Stack> : <Stack><Row title="Linear equations" sub={`10:00 AM · ${dateLabel(1,{weekday:'short',month:'short',day:'numeric'})}`} icon="calendar" onClick={()=>{setDay(1);go('timetable')}}/></Stack>}
      </section>
      <section><Heading>Quick actions</Heading><div className="grid grid-cols-2 gap-2">{quick.map(([label,icon,tone,id])=><button key={id} onClick={()=>go(id)} className={`${card} flex min-h-14 items-center gap-2 px-2.5 py-2 text-left text-sm leading-tight font-bold hover:bg-lavender`}><Tile icon={icon} tone={tone} small/>{label}</button>)}</div></section>
      {teacher ? <>
        <section><Heading>Teacher attendance</Heading><div className={`${card} space-y-3 p-3`}><p className="text-sm text-muted">{own ? `Today’s status: ${own}.` : 'Record your own attendance for today.'}</p>{own ? <Badge tone={own==='Present'?'green':'red'}>{own}</Badge> : <div className="grid grid-cols-2 gap-2">{['Present','Absent'].map(v=><button key={v} onClick={()=>{setOwn(v);notice('Today’s attendance recorded in this preview.')}} className={`min-h-11 rounded-xl text-sm font-bold ${tones[v==='Present'?'green':'red']}`}>{v}</button>)}</div>}</div></section>
        <section><Heading action="Attendance" onClick={()=>go('attendance')}>Upcoming tasks</Heading><Stack>{sessions.map((s,i)=>!saved.includes(i) && <Row key={s} title={s} sub="Attendance to review" icon="clip" tone="amber" onClick={()=>openSession(i)}/>)}{!pending && <Row title="No pending attendance" icon="check" tone="green"/>}</Stack></section>
      </> : <>
        <section><Heading action="View all" onClick={()=>go('assignments')}>Pending assignments</Heading><Stack>{submitted ? <Row title="You’re all caught up" icon="check" tone="green"/> : <Row title={sampleAssignment.title} sub={`Due ${sampleAssignment.due}`} icon="clip" tone="amber" onClick={()=>openAssignment(0)}/>}</Stack></section>
        <section><Heading action="View all" onClick={()=>go('notices')}>Latest notices</Heading><Stack><Row title="Course materials available" sub="Mathematics · Study materials" icon="bell" onClick={()=>go('notices')}/></Stack></section>
      </>}
    </div>
  }

  function populated() {
    switch(view) {
      case 'home': return dashboard()
      case 'timetable': return <><div className={`${card} flex items-center justify-between p-1`}><button aria-label="Previous day" onClick={()=>setDay(day-1)} className="grid size-11 place-items-center rounded-xl hover:bg-lavender"><Icon name="back" size={17}/></button><strong className="text-center text-sm">{dateLabel(day)}</strong><button aria-label="Next day" onClick={()=>setDay(day+1)} className="grid size-11 place-items-center rounded-xl hover:bg-lavender"><Icon name="arrow" size={17}/></button></div><Heading>{day===0?'Today’s schedule':'Scheduled sessions'}</Heading>{day===1 ? <Stack><Row title={teacher?'Algebra practice':'Linear equations'} sub="10:00–11:00 AM · Mathematics" icon="calendar" onClick={()=>teacher?openSession(0):go('live')}/></Stack> : <Empty title="No classes scheduled" copy={teacher?'Only sessions assigned to your batches appear here.':'Only sessions for your enrolled batch appear here.'} icon="calendar"/>}</>
      case 'batches': return <Stack>{(teacher?['Mathematics · Batch A','Mathematics · Batch B','Applied Sciences · Batch A']:['Student demo batch']).map((s,i)=><Row key={s} title={s} sub={teacher?'Assigned batch':'Mathematics · Enrolled'} icon="layers" tone="blue" onClick={()=>teacher?(go('students'),setFilter(['Batch A','Batch B','Sciences'][i])):openCourse(0)}/>)}</Stack>
      case 'students': return <><label className="block text-sm font-bold">Assigned batch<select value={filter} onChange={e=>setFilter(e.target.value)} className={`${control} mt-1`}><option value="All">All batches</option>{['Batch A','Batch B','Sciences'].map(s=><option key={s}>{s}</option>)}</select></label><Stack>{people.map((p,i)=>(filter==='All'||filter===['Batch A','Batch B','Sciences'][Math.floor(i/4)]) && <Row key={p} title={p} sub={`${['Batch A','Batch B','Sciences'][Math.floor(i/4)]} · Assigned roster`} icon="user" tone="cyan" onClick={()=>{setPerson(i);go('student')}}/>)}</Stack></>
      case 'student': return <><Stack><Row title={people[personId]} sub="Anonymized learner record" icon="user" tone="cyan"/><Row title="Assigned batch" sub={['Batch A','Batch B','Sciences'][Math.floor(personId/4)]} icon="layers"/></Stack><p className="text-sm text-muted">Personal contact details and individual performance are not shown in this preview.</p></>
      case 'courses': return <Stack>{courses.slice(0,teacher?2:1).map((s,i)=><Row key={s} title={s} sub={teacher?`${i===0?2:1} assigned ${i===0?'batches':'batch'}`:'Grade 8 · Student demo batch'} icon="book" tone={i===0?'purple':'cyan'} onClick={()=>openCourse(i)}/>)}</Stack>
      case 'course': return <><Stack><Row title={courses[courseId]} sub={teacher?'Assigned course':'Enrolled course · Grade 8'} icon="book"/><Row title="My Batches" icon="layers" onClick={()=>go('batches')}/><Row title="Study Materials" sub="Reference files and worksheets" icon="file" onClick={()=>go('materials')}/></Stack></>
      case 'materials': case 'downloads': return <><Heading>{view==='materials'?courses[courseId]:'Available files'}</Heading><Stack>{['Revision notes','Practice worksheet'].map((s,i)=><Row key={s} title={s} sub={`${courses[courseId]} · Sample file`} tone={i?'cyan':'purple'} icon="download" onClick={()=>downloadText(s)}/>)}</Stack></>
      case 'attendance': return <><div className={`${card} space-y-3 p-4`}><div className="flex items-center gap-3"><Tile icon="check" tone="green"/><div><h2 className="font-bold">{teacher?'Assigned-batch overview':'Overall attendance'}</h2><p className="text-sm text-muted">{teacher?'Recorded marks only':'No attendance recorded yet'}</p></div></div>{teacher && <><p className="text-2xl font-bold">{rate}%</p><progress className="block h-2 w-full accent-[#16803d]" value={rate} max={100} aria-label="Percent present"/><p className="text-sm text-muted">{present} present · {absent} absent (sample aggregate)</p></>}</div>
        <Stack><Row title="Attendance History" icon="clock" onClick={()=>go('history')}/></Stack>{teacher && <><Heading>Pending sessions · {pending}</Heading><Stack>{sessions.map((s,i)=>!saved.includes(i)&&<Row key={s} title={s} sub="Existing session · Mathematics" icon="check" tone="amber" onClick={()=>openSession(i)}/>)}{!pending && <Row title="No pending sessions" icon="check" tone="green"/>}</Stack></>}</>
      case 'history': return teacher ? <Stack>{[...saved.map(i=>sessions[i]),'Foundations review','Research skills'].map(s=><Row key={s} title={s} sub="Mathematics · Assigned batch" icon="clock" badge={<Badge tone="green">Recorded</Badge>}/>)}</Stack> : <Empty icon="check" title="No attendance records" copy="Attendance will appear after a session is recorded for your batch."/>
      case 'mark': return <><Stack><Row title={sessions[sessionId]} sub="Mathematics · Batch A" icon="calendar"/></Stack><Heading>Session roster</Heading><div className={`${card} divide-y divide-line`}>{people.slice(0,4).map(p=><div key={p} className="flex min-h-16 flex-wrap items-center justify-between gap-2 px-3 py-2"><span className="text-sm font-bold">{p}</span><div className="flex gap-1" role="group" aria-label={p}>{['Present','Absent'].map((v,i)=><button aria-pressed={marks[p]===v} key={v} onClick={()=>setMarks({...marks,[p]:v})} className={`min-h-11 rounded-lg px-2.5 text-sm font-bold ${marks[p]===v?tones[i?'red':'green']:'bg-surface text-muted'}`}>{v}</button>)}</div></div>)}</div>
        {(validation || state==='Validation') && <p role="alert" className="text-sm font-semibold text-[#9b243d]">Select a status for each learner.</p>}
        <Button onClick={()=>{if(Object.keys(marks).length<4){setValidation(true);return}setRecords({...records,[sessionId]:marks});go('history');notice('Attendance saved in this preview.')}}>Save attendance</Button></>
      case 'assignments': {const list = teacher ? assignments : assignments.slice(0,1); return <>{teacher && <Button onClick={()=>go('create')}><Icon name="plus" size={17}/>Create assignment</Button>}<Stack>{list.map((a,i)=><Row key={`${a.title}-${i}`} title={a.title} sub={`Mathematics · Due ${a.due}`} icon="clip" tone="amber" badge={!teacher?<Badge tone={submitted?'green':'amber'}>{submitted?'Submitted':'Pending'}</Badge>:undefined} onClick={()=>openAssignment(i)}/>)}</Stack></>}
      case 'assignment': return <><div className={`${card} space-y-3 p-4`}><Badge tone={!teacher&&submitted?'green':'amber'}>{teacher?'Assignment':submitted?'Submitted':'Pending'}</Badge><h2 className="text-xl font-bold">{chosen.title}</h2><p className="text-sm text-muted">Mathematics · Due {chosen.due}</p><p className="text-sm leading-relaxed">{chosen.instructions}</p></div>{!teacher&&!submitted && <Button onClick={()=>go('submit')}><Icon name="upload" size={17}/>Submit assignment</Button>}</>
      case 'create': case 'submit': return <form noValidate onSubmit={e=>onForm(e,view)} className={`${card} grid gap-4 p-4`}>{view==='create' ? <><Field name="title" label="Assignment title"/><Field name="due" label="Due date" type="date"/><label className="grid gap-1.5 text-sm font-bold">Instructions<textarea name="instructions" className={control} rows={4} placeholder="Describe the task" required/></label></> : <><h2 className="text-lg font-bold">{chosen.title}</h2><Field name="file" label="Attach your work" type="file"/><p className="text-sm text-muted">This prototype does not upload the file.</p></>}{(validation||state==='Validation')&&<p role="alert" className="text-sm font-semibold text-[#9b243d]">{view==='create'?'Enter a title, due date and instructions.':'Choose a file before submitting.'}</p>}<Button type="submit">{view==='create'?'Create assignment':'Confirm submission'}</Button></form>
      case 'live': return <Stack><Row title="Mathematics discussion" sub={`Scheduled · ${dateLabel(1,{weekday:'short',month:'short',day:'numeric'})}, 10:00 AM`} icon="video" tone="blue" badge={<Badge>Upcoming</Badge>}/></Stack>
      case 'fees': return <><Stack><Row title="Fee overview" sub="No outstanding balance in this demo" icon="wallet" tone="green"/></Stack><Heading>Receipts</Heading><Stack><Row title="Sample receipt" sub="Read-only · Preview file" icon="download" onClick={()=>downloadText('Sample receipt')}/></Stack></>
      case 'notices': {const options=teacher?[['Attendance reminder','Review pending session attendance','attendance'],['Course materials available','Mathematics · Study materials','materials']]:[['Course materials available','Mathematics · Study materials','materials']];return <Stack>{options.map(([title,sub,id])=><Row key={title} title={title} sub={sub} icon="bell" badge={!noticesRead.includes(`${role}:${id}`)&&<Badge>New</Badge>} onClick={()=>{setNoticesRead([...noticesRead,`${role}:${id}`]);go(id)}}/>)}</Stack>}
      case 'profile': return <><div className={`${card} flex flex-col items-center gap-2 p-5 text-center`}><div className="grid size-16 place-items-center rounded-full bg-lavender text-xl font-bold text-brand">{initials}</div><h2 className="text-xl font-bold">{name}</h2><Badge>{role}</Badge></div><Stack><Row title={teacher?'Workspace':'Admission number'} sub={teacher?'Teaching workspace':'STU-DEMO-001'} icon={teacher?'cap':'user'}/><Row title={teacher?'Assigned scope':'Enrollment'} sub={teacher?'3 assigned batches':'Grade 8 · Demo Learning Center'} icon="layers"/></Stack></>
      case 'settings': return <Stack><Row title="My Profile" sub="View your workspace information" icon="user" onClick={()=>go('profile')}/><Row title="Sign out" sub="End the preview session" icon="logout" tone="red" onClick={()=>go('logout')}/></Stack>
      case 'more': return <><Stack><Row title={name} sub={roleLabel} icon="user" onClick={()=>go('profile')}/></Stack><Heading>Academics</Heading><Stack>{(teacher?['batches','students','courses','assignments','live']:['batches','attendance','assignments','materials','downloads','live','fees']).map(id=>{const s=navGroup.flatMap(g=>g.screens).find(x=>x[0]===id)!;return <Row key={id} title={s[1]} icon={s[2]} onClick={()=>go(id)}/>})}</Stack><Heading>Account</Heading><Stack><Row title="Notifications" icon="bell" onClick={()=>go('notices')}/><Row title="Settings" icon="settings" onClick={()=>go('settings')}/><Row title="Sign out" icon="logout" tone="red" onClick={()=>go('logout')}/></Stack></>
      case 'login': return <div className="space-y-4"><div className="relative isolate overflow-hidden rounded-2xl bg-night p-5 text-white"><Art/><div className="relative max-w-[70%]"><Badge>{role} portal</Badge><h1 className="mt-3 text-[29px] leading-tight font-bold">Welcome back.</h1><p className="mt-1 text-sm text-[#dedffa]">Your workspace awaits.</p></div></div><form key={demo?'demo':'blank'} noValidate onSubmit={e=>onForm(e,'login')} className={`${card} grid gap-3 p-4`}><Field name="email" type="email" label="Email" value={demo?`${first.toLowerCase()}@example.test`:undefined}/><Field name="password" type="password" label="Password" value={demo?'prototype-only':undefined}/>{(validation||state==='Validation')&&<p role="alert" className="text-sm font-semibold text-[#9b243d]">Enter a valid email and password.</p>}<Button type="submit">Sign in</Button></form><Stack><Row title={`Use ${role.toLowerCase()} demo account`} sub="Fill sample credentials for this preview" icon={teacher?'cap':'user'} onClick={()=>{setDemo(true);setValidation(false)}}/></Stack></div>
      case 'logout': return <Stack><Row title={name} sub={roleLabel} icon="user"/><Row title="Settings" icon="settings" onClick={()=>go('settings')}/></Stack>
    }
  }

  function deviceBody() {
    if(state==='Loading') return <div role="status" className="space-y-3"><span className="text-sm font-semibold text-muted">Loading {screen[1].toLowerCase()}…</span>{[100,72,72].map((h,i)=><div key={i} style={{height:h}} className={`${card} flex animate-pulse items-center gap-3 p-3`}><span className="size-10 rounded-xl bg-lavender"/><span className="h-3 w-1/2 rounded bg-line"/></div>)}</div>
    if(state==='Empty') return <Empty icon={screen[2]} title={view==='notices'?'You’re all caught up':view==='home'?'No activity to show':`No ${screen[1].replace(/^My /,'').toLowerCase()} to show`} copy="When records for this workspace are available, they’ll appear here."/>
    if(state==='Error') return <Empty icon="alert" title="Something went wrong" copy="This screen couldn’t load. Try again to return to the preview." action="Try again" onClick={()=>setState('Default')}/>
    if(state==='Success') return <Empty icon="check" title={view==='logout'?'Signed out':view==='mark'?'Attendance saved':view==='create'?'Assignment created':view==='submit'?'Submission confirmed':view==='login'?'Signed in':'You’re all set'} copy="This confirmation is a design preview. No live records were changed." action={view==='logout'?'Back to sign in':'Continue'} onClick={()=>view==='logout'?reset('login'):setState('Default')}/>
    return populated()
  }

  function device() {
    const dark=view==='login'
    return <div className="mx-auto flex h-[min(844px,calc(100dvh-168px))] min-h-[610px] w-full max-w-[390px] flex-col overflow-hidden rounded-[36px] border-[7px] border-night bg-surface font-mobile shadow-[0_22px_55px_-28px_#34345d85,0_2px_10px_#25254a24] max-sm:h-[min(820px,calc(100dvh-150px))]">
      <div className={`relative flex h-8 shrink-0 items-center justify-between px-5 pt-0.5 text-sm font-bold ${dark?'bg-night text-white':'bg-white text-ink'}`}>
        <span>9:41</span><span aria-hidden="true" className="absolute left-1/2 size-2 -translate-x-1/2 rounded-full bg-[#090d16]"/><span className="flex items-center gap-1"><Icon size={13} name="signal"/><Icon size={13} name="wifi"/><Icon size={17} name="battery"/></span>
      </div>
      <div className={`flex h-[55px] shrink-0 items-center justify-between gap-2 border-b px-3 ${dark?'border-[#29344a] bg-night text-white':'border-line bg-white'}`}>
        {view==='home' || dark ? <div className="flex items-center gap-2"><span className="grid size-9 place-items-center rounded-xl bg-brand text-white"><Icon name="cap" size={20}/></span><div><p className="text-base leading-none font-bold">Skillora</p><p className={`mt-1 text-sm leading-none ${dark?'text-[#dfdef5]':'text-muted'}`}>Institute ERP</p></div></div> : <div className="flex min-w-0 items-center gap-1"><button aria-label="Go back" onClick={back} className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-lavender"><Icon name="back"/></button><p className="text-lg leading-tight font-bold">{screen[1]}</p></div>}
        {!dark && <div className="flex shrink-0 items-center gap-0.5"><button aria-label="Notifications" onClick={()=>go('notices')} className="relative grid size-11 place-items-center rounded-xl text-muted hover:bg-lavender"><Icon name="bell"/>{noticesRead.filter(x=>x.startsWith(role)).length<(teacher?2:1)&&<span className="absolute top-2.5 right-2.5 size-2 rounded-full border border-white bg-[#625bc2]"/>}</button>{view==='home' && <button aria-label="My profile" onClick={()=>go('profile')} className="grid size-11 place-items-center rounded-full hover:bg-lavender"><span className="grid size-8 place-items-center rounded-full bg-lavender text-xs font-bold text-brand">{initials}</span></button>}</div>}
      </div>
      <div ref={scroll} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-3.5 pt-3.5 pb-5 [scrollbar-width:none]">
        {message && <div role="status" className={`flex min-h-11 items-center gap-2 rounded-xl p-2.5 text-sm font-semibold ${tones.green}`}><Icon name="info" size={16}/><span className="flex-1">{message}</span><button onClick={()=>setMessage('')} aria-label="Dismiss message" className="grid size-11 shrink-0 place-items-center"><Icon name="close" size={16}/></button></div>}
        {deviceBody()}
      </div>
      {!dark && <nav aria-label={`${role} app navigation`} className="grid shrink-0 grid-cols-4 border-t border-line bg-white px-1.5 pt-1.5">{tabs[role].map(([id,label,icon])=><button key={id} aria-current={tabActive(id)?'page':undefined} onClick={()=>go(id,true)} className={`flex min-h-[51px] flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-bold ${tabActive(id)?'text-brand':'text-muted'}`}><span className={`grid h-6 w-12 place-items-center rounded-full ${tabActive(id)?'bg-lavender':''}`}><Icon name={icon} size={17}/></span>{label}</button>)}</nav>}
      <div className={`flex h-4 shrink-0 justify-center pt-1.5 ${dark?'bg-night':'bg-white'}`} aria-hidden="true"><div className={`h-1 w-[96px] rounded-full ${dark?'bg-white':'bg-night'}`}/></div>
    </div>
  }

  const library = <>{navGroup.map(g=><section key={g.title} className="mb-4"><h3 className="mb-1 flex items-center justify-between px-2 text-xs font-bold tracking-[.12em] text-muted uppercase">{g.title}<span className="tracking-normal">{g.screens.length}</span></h3>{g.screens.map(([id,label,icon])=><button key={id} onClick={()=>select(id)} aria-current={view===id&&tab==='Prototype'?'page':undefined} className={`flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm ${view===id&&tab==='Prototype'?'bg-lavender font-bold text-brand':'font-medium text-muted hover:bg-surface hover:text-ink'}`}><Icon name={icon} size={16}/><span className="flex-1">{label}</span>{view===id&&tab==='Prototype' && <Icon name="chevron" size={14}/>}</button>)}</section>)}</>
  return <div className="min-h-dvh">
    <header className="relative z-10 flex min-h-[69px] flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line bg-white px-5 py-2 lg:px-7">
      <div className="flex items-center gap-2.5"><span className="grid size-10 place-items-center rounded-[13px] bg-brand text-white"><Icon name="cap" size={22}/></span><div><div className="text-base leading-tight font-extrabold tracking-tight">Skillora</div><div className="text-xs font-medium text-muted">Mobile design review</div></div></div>
      <nav aria-label="Design views" className="order-3 flex w-full items-center justify-center sm:order-none sm:w-auto sm:gap-2">{([['Prototype','phone'],['Design system','swatch'],['Flow map','flow']] as [Tab,string][]).map(([label,icon])=><button key={label} aria-current={tab===label?'page':undefined} onClick={()=>{setTab(label);setMapOpen(false)}} className={`flex min-h-11 items-center gap-1.5 rounded-[10px] px-2.5 text-sm font-semibold sm:px-3 ${tab===label?'bg-lavender text-brand':'text-muted hover:bg-surface'}`}><Icon name={icon} size={16}/>{label}</button>)}</nav>
      <a href="./skillora-design.zip" download title="Download design ZIP" className="flex min-h-11 items-center gap-2 rounded-[10px] border border-line bg-white px-3 text-sm font-bold text-ink hover:bg-surface"><Icon name="download" size={16}/><span>Export ZIP</span></a>
    </header>
    <div className="grid lg:grid-cols-[222px_minmax(0,1fr)_264px] xl:grid-cols-[248px_minmax(0,1fr)_288px]">
      <aside aria-label="Screen library" className="hidden min-h-[calc(100dvh-69px)] border-r border-line bg-white lg:block">
        <div className="px-4 pt-5"><div className="mb-4"><h2 className="text-[17px] font-extrabold tracking-tight">Screen library</h2><p className="mt-1 text-sm text-muted">Browse by workspace</p></div><Roles role={role} change={changeRole}/></div>
        <div className="mt-4 max-h-[calc(100dvh-200px)] overflow-y-auto px-3 pr-2">{library}</div>
      </aside>
      <main className="min-w-0 bg-[#f4f5fb] [background-image:radial-gradient(#d7daea_0.85px,transparent_0.85px)] [background-size:18px_18px]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-[#f8f9fd] px-4 py-2 lg:hidden"><Roles role={role} change={changeRole}/><button onClick={()=>setMapOpen(!mapOpen)} aria-expanded={mapOpen} className="flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-sm font-bold"><Icon name="grid" size={16}/>Screens</button>{mapOpen&&<div className="max-h-[48vh] w-full overflow-auto rounded-xl border border-line bg-white p-3">{library}</div>}</div>
        {tab==='Prototype' ? <div className="mx-auto max-w-[610px] px-3 pb-5 pt-3.5 sm:px-6 sm:pt-4">
          <div className="mx-auto mb-3 flex max-w-[390px] items-center justify-between gap-2 px-1"><div className="flex min-h-8 items-center gap-2 text-sm font-bold text-ink"><span className="size-2 rounded-full bg-[#645cc0] ring-4 ring-lavender"/>{role} prototype</div><span className="flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-xs font-bold text-muted"><Icon name="phone" size={13}/> Android · 390 × 844</span></div>
          {device()}
          <p className="mt-3 text-center text-xs font-semibold text-muted">INTERACTIVE PREVIEW <span className="px-1.5">/</span> SAMPLE DATA ONLY</p>
        </div> : <div className="mx-auto max-w-[960px] px-4 py-6 sm:px-7 sm:py-8">{tab==='Design system'?<System/>:<FlowMap role={role} select={select}/>}</div>}
      </main>
      <aside aria-label="Design inspector" className="border-l border-line bg-white px-4 pt-5 pb-6 sm:px-5">
        <div className="mb-4 flex items-center justify-between gap-2"><h2 className="text-[17px] font-extrabold tracking-tight">Inspector</h2><Badge tone="green"><span className="mr-1.5 inline-block size-1.5 rounded-full bg-[#16803d] align-middle"/>Design review</Badge></div>
        <div className={`${card} space-y-2.5 p-3.5`}><div className="flex items-center gap-3"><Tile icon={tab==='Prototype'?screen[2]:tab==='Flow map'?'flow':'swatch'}/><div><p className="text-xs font-bold tracking-[.10em] text-muted uppercase">{tab==='Prototype'?'Current screen':'Review board'}</p><h3 className="mt-0.5 text-sm font-extrabold">{tab==='Prototype'?screen[1]:tab}</h3></div></div><p className="text-sm leading-relaxed text-muted">{tab==='Prototype'?screen[3]:tab==='Flow map'?'Select a step to open the corresponding screen in the device.':'Shared components, typography and colors for both workspaces.'}</p></div>
        {tab==='Prototype' && <section className="mt-5"><h3 className="text-sm font-extrabold">Screen states</h3><p className="mt-1 text-sm leading-snug text-muted">Preview variations of this screen.</p><div className="mt-2.5 grid grid-cols-2 gap-1.5">{states.map(s=><button key={s} aria-pressed={state===s} onClick={()=>{setState(s);setMessage('')}} className={`min-h-11 rounded-lg border px-1.5 text-sm font-semibold ${state===s?'border-[#c9c5ef] bg-lavender text-brand':'border-line bg-white text-muted hover:bg-surface'}`}>{s}</button>)}</div></section>}
        <section className="mt-5 border-t border-line pt-4"><h3 className="text-sm font-extrabold">Workspace notes</h3><div className="mt-2.5 flex items-start gap-2 rounded-xl bg-surface p-3 text-sm leading-relaxed text-muted"><span className="mt-0.5 text-brand"><Icon name="info" size={16}/></span><p>{teacher?'Teacher views are limited to assigned batches and anonymized learner records.':'Student views show only the sample learner’s own enrollment and academic records.'}</p></div><p className="mt-3 text-sm leading-relaxed text-muted">Prototype actions stay in this session. Screens not pictured in the references are brief-based and need source verification.</p></section>
      </aside>
    </div>
    {confirm && state==='Default' && <dialog ref={dialog} onCancel={e=>{e.preventDefault();back()}} aria-labelledby="logout-title" className="m-auto w-[min(90vw,350px)] rounded-[23px] border border-line bg-white p-5 text-ink shadow-2xl backdrop:bg-night/55"><Tile icon="logout" tone="red"/><h2 id="logout-title" className="mt-3 text-xl font-bold">Sign out?</h2><p className="mt-2 text-sm leading-relaxed text-muted">You’ll return to the {role.toLowerCase()} sign-in screen.</p><div className="mt-5 flex justify-end gap-2"><Button secondary onClick={back}>Cancel</Button><Button onClick={()=>{setDemo(false);setState('Success')}}>Sign out</Button></div></dialog>}
  </div>
}

function Field({name,label,type='text',value}: {name:string;label:string;type?:string;value?:string}) {
  return <label className="grid min-w-0 gap-1.5 text-sm font-bold">{label}<input name={name} type={type} defaultValue={value} className={control} required/></label>
}
function Roles({role,change}: {role:Role;change:(r:Role)=>void}) {
  return <div className="flex rounded-xl border border-line bg-surface p-1" role="group" aria-label="Workspace role">{(['Teacher','Student'] as Role[]).map(r=><button key={r} aria-pressed={role===r} onClick={()=>change(r)} className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-bold ${role===r?'bg-white text-brand shadow-[0_1px_3px_#20204018]':'text-muted hover:text-brand'}`}><Icon name={r==='Teacher'?'cap':'user'} size={15}/>{r}</button>)}</div>
}
function System() {
  return <div className="space-y-5"><div><Badge>FOUNDATIONS</Badge><h1 className="mt-2 text-3xl font-extrabold tracking-tight">Design system</h1><p className="mt-1 text-sm text-muted">One visual language across both Android workspaces.</p></div>
    <section className={`${card} p-4 sm:p-5`}><Heading>Color palette</Heading><div className="grid grid-cols-2 gap-3 md:grid-cols-3">{palette.map(([name,color])=><div key={color} className="overflow-hidden rounded-xl border border-line"><div className="h-12 border-b border-line" style={{background:color}}/><div className="p-2.5"><p className="text-sm font-bold">{name}</p><p className="text-sm text-muted">{color}</p></div></div>)}</div></section>
    <section className={`${card} space-y-2 p-4 font-mobile sm:p-5`}><Heading>Typography · Roboto</Heading><p className="text-[29px] font-bold">Display / 29 Bold</p><p className="text-lg font-bold">Section title / 18 Bold</p><p className="text-sm text-muted">Body and controls / 14 Regular–Bold</p><p className="text-xs font-bold text-brand">Badge / 12 Bold</p></section>
    <section className={`${card} space-y-3 p-4 sm:p-5`}><Heading>Mobile components</Heading><div className="flex flex-wrap gap-2"><Button>Primary action</Button><Button secondary>Secondary</Button></div><Field name="sample" label="Input field"/><div className="flex flex-wrap gap-2"><Badge tone="green">Present</Badge><Badge tone="red">Absent</Badge><Badge tone="amber">Pending</Badge></div><progress className="block h-2 w-full accent-[#16803d]" value={75} max={100} aria-label="Example progress"/><Stack><Row title="Notification list item" sub="Supporting text" icon="bell" badge={<Badge>New</Badge>}/></Stack><Empty icon="file" title="Nothing to show yet" copy="New records will appear here when available."/><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-2xl bg-surface p-3"><p className="text-sm font-bold">App bar + bottom navigation</p><div className="my-2 flex items-center gap-2 rounded-lg bg-white p-2"><Icon name="back"/><span className="text-sm font-bold">Screen title</span></div><div className="flex justify-between rounded-lg bg-white p-2 text-brand">{['grid','calendar','check','more'].map(n=><Icon key={n} name={n}/>)}</div></div><div className="rounded-2xl bg-surface px-3 pt-3"><p className="mb-2 text-sm font-bold">Bottom sheet specimen</p><div className="space-y-2 rounded-t-2xl bg-white p-2.5"><div className="mx-auto h-1 w-9 rounded-full bg-line"/><p className="text-sm font-bold">Choose a batch</p><Badge>Batch A</Badge></div></div></div><div className="rounded-2xl border border-line p-3"><p className="font-bold">Confirmation dialog</p><p className="mt-1 text-sm text-muted">A destructive action always offers a way to cancel.</p></div></section>
  </div>
}
function FlowMap({role,select}: {role:Role;select:(id:string)=>void}) {
  const lookup=(label:string)=>label==='Home'?'home':groups[role].flatMap(g=>g.screens).find(x=>x[1]===label)?.[0]
  return <div className="space-y-4"><div><Badge>NAVIGATION</Badge><h1 className="mt-2 text-3xl font-extrabold tracking-tight">{role} flow map</h1><p className="mt-1 text-sm text-muted">Review the primary paths. Select any step to open it in the device.</p></div>{flows[role].map((flow,i)=><section key={i} className={`${card} p-4`}><p className="mb-2 text-xs font-bold tracking-widest text-muted uppercase">Flow {String(i+1).padStart(2,'0')}</p><div className="flex flex-wrap items-center gap-1.5">{flow.map((s,j)=><div key={`${s}-${j}`} className="flex items-center gap-1.5">{j>0&&<span className="text-muted"><Icon name="arrow" size={14}/></span>}<button onClick={()=>{const id=lookup(s);if(id)select(id)}} className="min-h-11 rounded-lg border border-line bg-surface px-2.5 text-left text-sm font-bold text-brand hover:bg-lavender">{s}</button></div>)}</div></section>)}</div>
}
