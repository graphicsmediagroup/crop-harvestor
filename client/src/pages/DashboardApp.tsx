import { useState, useMemo } from "react";
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ComposedChart, RadarChart, Radar, PolarGrid, PolarAngleAxis } from "recharts";

const T = {
  light: { bg:"#FAFAF7",bg2:"#F5F4EF",border:"#E8E5DD",muted:"#C4BFB3",subtle:"#8A8475",text:"#5C5647",heading:"#2E2B25",black:"#1A1815",card:"#FFFFFF",olive:"#6B7C4E",oliveM:"rgba(107,124,78,0.1)",gold:"#C4A44E",goldM:"rgba(196,164,78,0.08)",red:"#B85C5C",redM:"rgba(184,92,92,0.08)",greenM:"rgba(107,124,78,0.08)",side:"#2E2B25",shadow:"0 1px 3px rgba(0,0,0,0.04)",shadowH:"0 10px 30px rgba(0,0,0,0.07)" },
  dark: { bg:"#1A1815",bg2:"#222018",border:"#333029",muted:"#4A463C",subtle:"#8A8475",text:"#B0A998",heading:"#F0EDE6",black:"#FAFAF7",card:"#222018",olive:"#8A9E68",oliveM:"rgba(138,158,104,0.15)",gold:"#D4BB72",goldM:"rgba(212,187,114,0.12)",red:"#D47A7A",redM:"rgba(212,122,122,0.12)",greenM:"rgba(138,158,104,0.12)",side:"#141210",shadow:"0 1px 3px rgba(0,0,0,0.2)",shadowH:"0 10px 30px rgba(0,0,0,0.3)" },
};
const CC = ["#6B7C4E","#C4A44E","#8A8475","#B85C5C","#5C8A8A"];
const MO = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const CROPS = ["Corn","Soybeans","Wheat","Alfalfa","Sorghum"];
const EXCAT = ["Seed","Fertilizer","Pesticides","Equipment","Labor","Fuel","Insurance","Land Rent","Utilities","Repairs"];
const ENTS = [
  {id:"e1",name:"Richardson Family Farms",state:"Iowa",acres:12000,type:"Row Crops"},
  {id:"e2",name:"Valley Harvest Co.",state:"Nebraska",acres:8500,type:"Mixed"},
  {id:"e3",name:"Prairie Holdings LLC",state:"Kansas",acres:15000,type:"Grain & Livestock"},
];

const makeTxns = () => {
  const vs = ["AgriSupply Co","FarmTech Inc","Midwest Seeds","Green Plains Fuel","County Equipment","Heritage Insurance","Pioneer Ag","Syngenta","John Deere Financial","Cargill","ADM","CHS Inc","Bayer CropScience","Nutrien","Corteva"];
  const out = [];
  for(let i=0;i<180;i++){
    const inc = Math.random()>0.65;
    const m = Math.floor(Math.random()*12), d = Math.floor(Math.random()*28)+1;
    const ent = ENTS[Math.floor(Math.random()*3)];
    const crop = CROPS[Math.floor(Math.random()*5)];
    const cat = inc?"Crop Sales":EXCAT[Math.floor(Math.random()*10)];
    out.push({
      id:`t${i}`, date:`2025-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`,
      desc: inc ? `${crop} Sale — ${["Elevator","Forward Contract","Spot Market","Co-op"][Math.floor(Math.random()*4)]}` : `${cat} — ${vs[Math.floor(Math.random()*vs.length)]}`,
      amt: inc ? Math.floor(Math.random()*160000)+20000 : -(Math.floor(Math.random()*40000)+500),
      type: inc?"income":"expense", cat, eid:ent.id, ename:ent.name, crop,
      status:["cleared","cleared","cleared","pending","reconciled"][Math.floor(Math.random()*5)],
      ai: Math.floor(Math.random()*15)+85,
      field:`Field ${String.fromCharCode(65+Math.floor(Math.random()*8))}-${Math.floor(Math.random()*20)+1}`,
      flagged: Math.random()>0.93,
      notes: Math.random()>0.75 ? ["Check PO #4421","Recurring monthly","Verify receipt","Tax deductible"][Math.floor(Math.random()*4)] : null,
    });
  }
  return out.sort((a,b)=>b.date.localeCompare(a.date));
};
const INIT_TXN = makeTxns();

const cfData = MO.map((m,i)=>{
  const inc=[120000,85000,95000,180000,140000,110000,90000,320000,480000,560000,280000,150000][i];
  const exp=[75000,68000,145000,210000,180000,95000,85000,120000,95000,80000,72000,88000][i];
  const ly=[100000,72000,88000,160000,125000,98000,82000,290000,440000,510000,250000,130000][i];
  return {month:m,income:inc,expenses:exp,net:inc-exp,cum:0,ly};
});
let c=0; cfData.forEach(d=>{c+=d.net;d.cum=c;});

const cropP = [
  {crop:"Corn",rev:1240000,cost:680000,prof:560000,ac:4200,yld:198,px:4.85,col:"#6B7C4E",lyP:510000},
  {crop:"Soybeans",rev:980000,cost:420000,prof:560000,ac:3800,yld:54,px:12.40,col:"#C4A44E",lyP:480000},
  {crop:"Wheat",rev:520000,cost:310000,prof:210000,ac:2200,yld:48,px:6.20,col:"#8A8475",lyP:195000},
  {crop:"Alfalfa",rev:380000,cost:195000,prof:185000,ac:1500,yld:6.2,px:220,col:"#5C8A8A",lyP:170000},
  {crop:"Sorghum",rev:290000,cost:175000,prof:115000,ac:1300,yld:72,px:5.10,col:"#8A5C8A",lyP:105000},
];

const comP = [
  {name:"Corn",sym:"ZC",px:4.85,ch:+0.12,pct:+2.5,unit:"bu",mo:"Dec '25",hist:[4.52,4.48,4.60,4.75,4.90,4.82,4.68,4.72,4.80,4.88,4.78,4.85]},
  {name:"Soybeans",sym:"ZS",px:12.40,ch:-0.18,pct:-1.4,unit:"bu",mo:"Nov '25",hist:[11.80,11.95,12.10,12.45,12.80,12.60,12.30,12.15,12.25,12.50,12.35,12.40]},
  {name:"Wheat",sym:"ZW",px:6.20,ch:+0.08,pct:+1.3,unit:"bu",mo:"Dec '25",hist:[5.80,5.75,5.90,6.05,6.20,6.10,5.95,5.85,6.00,6.15,6.10,6.20]},
  {name:"Sorghum",sym:"SG",px:5.10,ch:+0.05,pct:+1.0,unit:"bu",mo:"Dec '25",hist:[4.80,4.75,4.85,4.95,5.05,5.00,4.90,4.88,4.95,5.02,5.05,5.10]},
  {name:"Alfalfa",sym:"AF",px:220.00,ch:-3.50,pct:-1.6,unit:"ton",mo:"Spot",hist:[205,210,215,225,230,228,222,218,215,220,222,220]},
];
const comH = MO.map((m,i)=>({month:m,corn:comP[0].hist[i],soybeans:comP[1].hist[i],wheat:comP[2].hist[i]}));

const reports = [
  {id:"r1",name:"FSA Loan Compliance — Annual",st:"ready",type:"FSA",due:"2025-12-31",ent:"All Entities",sz:"2.4 MB"},
  {id:"r2",name:"USDA Conservation Report",st:"ready",type:"USDA",due:"2025-09-30",ent:"Richardson Family Farms",sz:"1.8 MB"},
  {id:"r3",name:"Schedule F — Tax Return",st:"generating",type:"Tax",due:"2026-04-15",ent:"All Entities",sz:"—"},
  {id:"r4",name:"Crop Insurance Acreage",st:"ready",type:"Insurance",due:"2025-07-15",ent:"Prairie Holdings LLC",sz:"3.1 MB"},
  {id:"r5",name:"PPP Loan Forgiveness Docs",st:"archived",type:"SBA",due:"2025-03-01",ent:"Valley Harvest Co.",sz:"890 KB"},
  {id:"r6",name:"Environmental Compliance — EPA",st:"pending",type:"EPA",due:"2025-11-15",ent:"Prairie Holdings LLC",sz:"—"},
  {id:"r7",name:"ARC/PLC Program Election",st:"ready",type:"FSA",due:"2025-06-01",ent:"All Entities",sz:"1.2 MB"},
  {id:"r8",name:"Fuel Tax Credit Summary",st:"ready",type:"Tax",due:"2026-04-15",ent:"All Entities",sz:"540 KB"},
];

const insights = [
  {type:"opp",title:"Optimal Sale Window",body:"Corn basis narrowing — sell 30% of inventory within 2 weeks for $0.12/bu premium.",val:"$48K"},
  {type:"warn",title:"Cost Escalation",body:"Equipment repairs up 34% YoY. Consider preventive maintenance program.",val:"$28K"},
  {type:"opp",title:"Tax Strategy",body:"Prepay 2026 seed/fertilizer before Dec 31 to reduce taxable income by $180K.",val:"$42K"},
  {type:"opt",title:"Crop Mix Shift",body:"Shift 400 acres from Sorghum to Soybeans based on 2026 projections.",val:"$65K"},
];

// Utils
const fmt = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:0,maximumFractionDigits:0}).format(n);
const fmtD = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2}).format(n);
const fmtK = n => Math.abs(n)>=1e6?`$${(n/1e6).toFixed(1)}M`:Math.abs(n)>=1e3?`$${(n/1e3).toFixed(0)}K`:fmt(n);
const pc = n => `${n>=0?"+":""}${n.toFixed(1)}%`;

// Sparkline
const Spark = ({data,color,w=80,h=26}) => {
  const mn=Math.min(...data),mx=Math.max(...data),r=mx-mn||1;
  const pts=data.map((v,i)=>`${(i/(data.length-1))*w},${h-((v-mn)/r)*h}`).join(" ");
  return <svg width={w} height={h}><polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;
};

// Progress Ring
const Ring = ({val,size=48,sw=3.5,color,C}) => {
  const r=(size-sw)/2,ci=2*Math.PI*r,off=ci-(val/100)*ci;
  return <svg width={size} height={size} style={{transform:"rotate(-90deg)"}}><circle cx={size/2} cy={size/2} r={r} fill="none" stroke={C.border} strokeWidth={sw}/><circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color||C.olive} strokeWidth={sw} strokeDasharray={ci} strokeDashoffset={off} strokeLinecap="round" style={{transition:"stroke-dashoffset 0.8s ease"}}/></svg>;
};

// Icon component
const I = ({n,s=18}) => {
  const p = {width:s,height:s,strokeWidth:1.6,fill:"none",stroke:"currentColor",strokeLinecap:"round",strokeLinejoin:"round"};
  const map = {
    dashboard:<svg viewBox="0 0 24 24" {...p}><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>,
    ledger:<svg viewBox="0 0 24 24" {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>,
    analytics:<svg viewBox="0 0 24 24" {...p}><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>,
    compliance:<svg viewBox="0 0 24 24" {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
    commodity:<svg viewBox="0 0 24 24" {...p}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>,
    entities:<svg viewBox="0 0 24 24" {...p}><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>,
    search:<svg viewBox="0 0 24 24" {...p}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
    download:<svg viewBox="0 0 24 24" {...p}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
    check:<svg viewBox="0 0 24 24" {...p}><polyline points="20 6 9 17 4 12"/></svg>,
    clock:<svg viewBox="0 0 24 24" {...p}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
    alert:<svg viewBox="0 0 24 24" {...p}><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
    up:<svg viewBox="0 0 24 24" {...p}><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>,
    down:<svg viewBox="0 0 24 24" {...p}><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>,
    chev:<svg viewBox="0 0 24 24" {...p}><polyline points="9 18 15 12 9 6"/></svg>,
    menu:<svg viewBox="0 0 24 24" {...p}><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
    x:<svg viewBox="0 0 24 24" {...p}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    file:<svg viewBox="0 0 24 24" {...p}><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
    refresh:<svg viewBox="0 0 24 24" {...p}><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>,
    layers:<svg viewBox="0 0 24 24" {...p}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>,
    bell:<svg viewBox="0 0 24 24" {...p}><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>,
    settings:<svg viewBox="0 0 24 24" {...p}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>,
    sun:<svg viewBox="0 0 24 24" {...p}><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg>,
    moon:<svg viewBox="0 0 24 24" {...p}><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>,
    zap:<svg viewBox="0 0 24 24" {...p}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
    target:<svg viewBox="0 0 24 24" {...p}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>,
    flag:<svg viewBox="0 0 24 24" {...p}><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>,
    eye:<svg viewBox="0 0 24 24" {...p}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
    plus:<svg viewBox="0 0 24 24" {...p}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  };
  return map[n]||null;
};

// Tooltip
const CTip = ({active,payload,label}) => {
  if(!active||!payload?.length) return null;
  return <div style={{background:"#2E2B25",color:"#fff",padding:"10px 14px",borderRadius:10,fontSize:12,boxShadow:"0 8px 30px rgba(0,0,0,0.2)"}}>
    <div style={{fontWeight:600,marginBottom:4,opacity:0.6,fontSize:11}}>{label}</div>
    {payload.map((p,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:6,padding:"2px 0"}}>
      <div style={{width:7,height:7,borderRadius:"50%",background:p.color}}/><span style={{opacity:0.7}}>{p.name}:</span>
      <span style={{fontWeight:600,marginLeft:"auto"}}>{typeof p.value==="number"&&Math.abs(p.value)>100?fmt(p.value):typeof p.value==="number"?fmtD(p.value):p.value}</span>
    </div>)}
  </div>;
};

// Stat Card
const Stat = ({label,value,change,cl,icon,spark,sColor,C}) => (
  <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:18,boxShadow:C.shadow,transition:"all 0.2s"}}
    onMouseEnter={e=>{e.currentTarget.style.boxShadow=C.shadowH;e.currentTarget.style.transform="translateY(-2px)";}}
    onMouseLeave={e=>{e.currentTarget.style.boxShadow=C.shadow;e.currentTarget.style.transform="translateY(0)";}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
      <div>
        <div style={{fontSize:10.5,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.1em",color:C.subtle,marginBottom:6}}>{label}</div>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:26,fontWeight:600,letterSpacing:"-0.02em",color:C.black}}>{value}</div>
        {change!==undefined&&<div style={{display:"flex",alignItems:"center",gap:3,fontSize:11.5,color:change>=0?C.olive:C.red,fontWeight:500,marginTop:5}}>
          <I n={change>=0?"up":"down"} s={11}/>{pc(Math.abs(change))}{cl&&<span style={{color:C.subtle,fontWeight:400,marginLeft:2}}>{cl}</span>}
        </div>}
      </div>
      <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:6}}>
        {icon&&<div style={{width:34,height:34,borderRadius:9,background:C.oliveM,display:"flex",alignItems:"center",justifyContent:"center",color:C.olive}}><I n={icon} s={16}/></div>}
        {spark&&<Spark data={spark} color={sColor||C.olive}/>}
      </div>
    </div>
  </div>
);

const Tabs = ({tabs,active,set,C}) => (
  <div style={{display:"flex",gap:3,background:C.bg2,borderRadius:10,padding:3,border:`1px solid ${C.border}`}}>
    {tabs.map(t=><button key={t.id} onClick={()=>set(t.id)} style={{
      padding:"6px 14px",borderRadius:8,border:"none",cursor:"pointer",fontSize:12,fontWeight:500,fontFamily:"inherit",
      background:active===t.id?C.card:"transparent",color:active===t.id?C.black:C.subtle,
      boxShadow:active===t.id?"0 1px 3px rgba(0,0,0,0.06)":"none",transition:"all 0.2s"
    }}>{t.label}</button>)}
  </div>
);

const Badge = ({children,color,bg}) => <span style={{display:"inline-flex",alignItems:"center",gap:3,padding:"2px 8px",borderRadius:100,fontSize:11,fontWeight:600,color,background:bg}}>{children}</span>;

// === PAGES ===

const DashPage = ({C, txns:TXN}) => {
  const totI = TXN.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);
  const totE = Math.abs(TXN.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));
  const net = totI-totE, margin = (net/totI)*100;
  const iByM = MO.map((_,i)=>TXN.filter(t=>t.type==="income"&&parseInt(t.date.split("-")[1])===i+1).reduce((s,t)=>s+t.amt,0));
  const eByM = MO.map((_,i)=>Math.abs(TXN.filter(t=>t.type==="expense"&&parseInt(t.date.split("-")[1])===i+1).reduce((s,t)=>s+t.amt,0)));
  const eByCat = EXCAT.map(cat=>({name:cat,value:Math.abs(TXN.filter(t=>t.cat===cat).reduce((s,t)=>s+t.amt,0))})).filter(d=>d.value>0).sort((a,b)=>b.value-a.value).slice(0,6);
  const eTotal = eByCat.reduce((s,d)=>s+d.value,0);

  return <div style={{display:"flex",flexDirection:"column",gap:18}}>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
      <Stat label="Total Revenue" value={fmt(totI)} change={12.3} cl="vs last season" icon="commodity" spark={iByM} sColor={C.olive} C={C}/>
      <Stat label="Total Expenses" value={fmt(totE)} change={-4.7} cl="optimized" icon="down" spark={eByM} sColor={C.red} C={C}/>
      <Stat label="Net Income" value={fmt(net)} change={8.1} cl="improvement" icon="analytics" C={C}/>
      <Stat label="Net Margin" value={`${margin.toFixed(1)}%`} change={3.2} cl="vs prior year" icon="target" C={C}/>
    </div>

    {/* AI Insights */}
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:20,boxShadow:C.shadow}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600,color:C.black}}>AI Insights</div>
        <div style={{display:"flex",alignItems:"center",gap:5,fontSize:12,color:C.olive,fontWeight:600}}><I n="zap" s={14}/>Potential Savings: $183K</div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
        {insights.map((ins,i)=><div key={i} style={{padding:"14px 16px",background:C.bg2,borderRadius:10,border:`1px solid ${C.border}`,cursor:"pointer",transition:"all 0.2s"}}
          onMouseEnter={e=>{e.currentTarget.style.borderColor=C.olive;e.currentTarget.style.transform="translateY(-2px)";}}
          onMouseLeave={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.transform="translateY(0)";}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
            <div style={{width:28,height:28,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",
              background:ins.type==="opp"?C.greenM:ins.type==="warn"?C.redM:C.goldM,
              color:ins.type==="opp"?C.olive:ins.type==="warn"?C.red:C.gold}}><I n={ins.type==="opp"?"zap":ins.type==="warn"?"alert":"target"} s={14}/></div>
            <Badge color={C.olive} bg={C.greenM}>{ins.val}</Badge>
          </div>
          <div style={{fontSize:13,fontWeight:600,color:C.heading,marginBottom:3}}>{ins.title}</div>
          <div style={{fontSize:11.5,color:C.subtle,lineHeight:1.5}}>{ins.body}</div>
        </div>)}
      </div>
    </div>

    {/* Charts */}
    <div style={{display:"grid",gridTemplateColumns:"1fr 360px",gap:16}}>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:14}}>Seasonal Cash Flow</div>
        <ResponsiveContainer width="100%" height={280}>
          <ComposedChart data={cfData}>
            <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
            <XAxis dataKey="month" tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false} tickFormatter={v=>`$${(v/1000).toFixed(0)}k`}/>
            <Tooltip content={<CTip/>}/>
            <Bar dataKey="income" fill={C.olive} radius={[4,4,0,0]} name="Income" opacity={0.85}/>
            <Bar dataKey="expenses" fill={C.muted} radius={[4,4,0,0]} name="Expenses" opacity={0.5}/>
            <Line dataKey="cum" stroke={C.gold} strokeWidth={2.5} dot={false} name="Cumulative"/>
            <Line dataKey="ly" stroke={C.muted} strokeWidth={1.5} dot={false} name="Last Year" strokeDasharray="5 5" opacity={0.5}/>
            <Legend iconType="circle" iconSize={7} wrapperStyle={{fontSize:11}}/>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:10}}>Expense Distribution</div>
        <ResponsiveContainer width="100%" height={180}>
          <PieChart><Pie data={eByCat} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={78} paddingAngle={3} strokeWidth={0}>
            {eByCat.map((_,i)=><Cell key={i} fill={CC[i%CC.length]}/>)}
          </Pie><Tooltip content={<CTip/>}/></PieChart>
        </ResponsiveContainer>
        <div style={{display:"flex",flexDirection:"column",gap:7,marginTop:6}}>
          {eByCat.map((d,i)=><div key={d.name} style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{width:7,height:7,borderRadius:2,background:CC[i%CC.length],flexShrink:0}}/>
            <span style={{flex:1,fontSize:12,color:C.text}}>{d.name}</span>
            <span style={{fontSize:12,fontWeight:600,color:C.heading}}>{fmtK(d.value)}</span>
            <div style={{width:50,height:3,borderRadius:2,background:C.border,overflow:"hidden"}}><div style={{height:"100%",width:`${(d.value/eTotal)*100}%`,background:CC[i%CC.length],borderRadius:2}}/></div>
          </div>)}
        </div>
      </div>
    </div>

    {/* Commodity Ticker */}
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:16,boxShadow:C.shadow}}>
      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:10}}>
        <div style={{width:6,height:6,borderRadius:"50%",background:"#4CAF50"}}/><span style={{fontSize:10.5,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.1em",color:C.subtle}}>Live Commodities</span>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:10}}>
        {comP.map(cp=><div key={cp.sym} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",background:C.bg2,borderRadius:10,border:`1px solid ${C.border}`}}>
          <div><div style={{fontSize:10,fontWeight:700,letterSpacing:"0.05em",color:C.olive}}>{cp.sym}</div>
            <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black}}>{fmtD(cp.px)}</div></div>
          <div style={{marginLeft:"auto",textAlign:"right"}}><Spark data={cp.hist} color={cp.ch>=0?C.olive:C.red} w={48} h={18}/>
            <div style={{fontSize:10.5,fontWeight:600,color:cp.ch>=0?C.olive:C.red,marginTop:2}}>{cp.ch>=0?"▲":"▼"} {pc(cp.pct)}</div></div>
        </div>)}
      </div>
    </div>

    {/* Recent Txns */}
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,overflow:"hidden"}}>
      <div style={{padding:"16px 22px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black}}>Recent Transactions</div>
      </div>
      <table style={{width:"100%",borderCollapse:"collapse"}}>
        <thead><tr>{["Date","Description","Entity","Category","Status","Amount"].map(h=>
          <th key={h} style={{textAlign:h==="Amount"?"right":"left",padding:"9px 16px",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`,background:C.bg2}}>{h}</th>
        )}</tr></thead>
        <tbody>{TXN.slice(0,7).map(t=><tr key={t.id} style={{transition:"background 0.15s",cursor:"pointer"}}
          onMouseEnter={e=>e.currentTarget.style.background=C.bg2} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
          <td style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.subtle}}>{t.date}</td>
          <td style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`,fontWeight:500,fontSize:13}}><div style={{display:"flex",alignItems:"center",gap:5}}>{t.flagged&&<div style={{width:5,height:5,borderRadius:"50%",background:C.red}}/>}{t.desc}</div></td>
          <td style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.subtle}}>{t.ename}</td>
          <td style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={C.text} bg={C.bg2}>{t.cat}</Badge></td>
          <td style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={t.status==="cleared"?C.olive:t.status==="reconciled"?C.gold:C.subtle} bg={t.status==="cleared"?C.greenM:t.status==="reconciled"?C.goldM:C.bg2}>{t.status}</Badge></td>
          <td style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`,textAlign:"right",fontWeight:600,fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:15,color:t.amt>=0?C.olive:C.red}}>{t.amt>=0?"+":""}{fmt(t.amt)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </div>;
};

const LedgerPage = ({C, txns:TXN, addTxn}) => {
  const [search,setSearch]=useState(""); const [fType,setFType]=useState("all"); const [fEnt,setFEnt]=useState("all"); const [fCat,setFCat]=useState("all");
  const [pg,setPg]=useState(1); const [exp,setExp]=useState(null); const pp=15;
  const [showAdd,setShowAdd]=useState(false);
  const [toast,setToast]=useState(null);
  const emptyForm = {date:new Date().toISOString().split("T")[0],desc:"",amt:"",type:"expense",cat:EXCAT[0],eid:ENTS[0].id,crop:CROPS[0],field:"Field A-1",status:"pending",notes:""};
  const [form,setForm]=useState(emptyForm);
  const sel={padding:"8px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:12,fontFamily:"inherit",outline:"none",background:C.card,color:C.heading,cursor:"pointer"};

  const handleAdd = () => {
    if(!form.desc||!form.amt) return;
    const ent = ENTS.find(e=>e.id===form.eid);
    addTxn({
      id:`t${Date.now()}`, date:form.date, desc:form.desc,
      amt: form.type==="income" ? Math.abs(parseFloat(form.amt)) : -Math.abs(parseFloat(form.amt)),
      type:form.type, cat:form.type==="income"?"Crop Sales":form.cat,
      eid:form.eid, ename:ent?.name||"", crop:form.crop,
      status:form.status, ai:100, field:form.field, flagged:false, notes:form.notes||null,
    });
    setShowAdd(false); setForm(emptyForm); setPg(1);
    setToast("Transaction added successfully"); setTimeout(()=>setToast(null),3000);
  };

  const fil = useMemo(()=>{
    let d=[...TXN];
    if(search) d=d.filter(t=>t.desc.toLowerCase().includes(search.toLowerCase())||t.crop.toLowerCase().includes(search.toLowerCase())||t.field.toLowerCase().includes(search.toLowerCase()));
    if(fType!=="all") d=d.filter(t=>t.type===fType); if(fEnt!=="all") d=d.filter(t=>t.eid===fEnt); if(fCat!=="all") d=d.filter(t=>t.cat===fCat);
    return d;
  },[search,fType,fEnt,fCat,TXN]);
  const paged=fil.slice((pg-1)*pp,pg*pp), tP=Math.ceil(fil.length/pp);

  const inputSt = {width:"100%",padding:"10px 14px",border:`1px solid ${C.border}`,borderRadius:10,fontSize:13,fontFamily:"inherit",outline:"none",background:C.bg,color:C.heading,transition:"border-color 0.2s"};
  const labelSt = {fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:5,display:"block"};

  return <div style={{display:"flex",flexDirection:"column",gap:16}}>
    {/* Toast */}
    {toast&&<div style={{position:"fixed",top:20,right:20,zIndex:999,display:"flex",alignItems:"center",gap:8,padding:"12px 20px",background:C.olive,color:"#fff",borderRadius:12,boxShadow:"0 8px 30px rgba(0,0,0,0.15)",fontSize:13,fontWeight:500,animation:"fadeIn 0.3s ease"}}>
      <I n="check" s={16}/>{toast}
    </div>}

    {/* Add Transaction Modal */}
    {showAdd&&<div style={{position:"fixed",inset:0,zIndex:200,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={()=>setShowAdd(false)}>
      <div style={{position:"absolute",inset:0,background:"rgba(0,0,0,0.4)",backdropFilter:"blur(4px)"}}/>
      <div onClick={e=>e.stopPropagation()} style={{position:"relative",width:600,maxHeight:"90vh",overflowY:"auto",background:C.card,border:`1px solid ${C.border}`,borderRadius:18,boxShadow:"0 24px 80px rgba(0,0,0,0.2)",animation:"fadeIn 0.25s ease"}}>
        <div style={{padding:"22px 28px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:20,fontWeight:600,color:C.black}}>Add New Transaction</div>
          <button onClick={()=>setShowAdd(false)} style={{background:"none",border:"none",cursor:"pointer",color:C.subtle,padding:4}}><I n="x" s={18}/></button>
        </div>
        <div style={{padding:"24px 28px",display:"flex",flexDirection:"column",gap:18}}>
          {/* Type Toggle */}
          <div>
            <label style={labelSt}>Transaction Type</label>
            <div style={{display:"flex",gap:8}}>
              {[{id:"expense",label:"Expense",icon:"down"},{id:"income",label:"Income",icon:"up"}].map(tp=>
                <button key={tp.id} onClick={()=>setForm({...form,type:tp.id})} style={{
                  flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:8,padding:"12px 16px",
                  borderRadius:10,border:`2px solid ${form.type===tp.id?(tp.id==="income"?C.olive:C.red):C.border}`,
                  background:form.type===tp.id?(tp.id==="income"?C.greenM:C.redM):C.bg,
                  color:form.type===tp.id?(tp.id==="income"?C.olive:C.red):C.subtle,
                  fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer",transition:"all 0.2s",
                }}><I n={tp.icon} s={16}/>{tp.label}</button>
              )}
            </div>
          </div>

          {/* Row: Date + Amount */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
            <div><label style={labelSt}>Date</label><input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} style={inputSt}/></div>
            <div><label style={labelSt}>Amount ($)</label><input type="number" placeholder="0.00" value={form.amt} onChange={e=>setForm({...form,amt:e.target.value})} style={{...inputSt,fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600}}/></div>
          </div>

          {/* Description */}
          <div><label style={labelSt}>Description</label><input placeholder={form.type==="income"?"e.g. Corn Sale — Elevator":"e.g. Fertilizer — Nutrien"} value={form.desc} onChange={e=>setForm({...form,desc:e.target.value})} style={inputSt}/></div>

          {/* Row: Entity + Crop + Field */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:14}}>
            <div><label style={labelSt}>Entity</label><select value={form.eid} onChange={e=>setForm({...form,eid:e.target.value})} style={{...inputSt,cursor:"pointer"}}>
              {ENTS.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}
            </select></div>
            <div><label style={labelSt}>Crop</label><select value={form.crop} onChange={e=>setForm({...form,crop:e.target.value})} style={{...inputSt,cursor:"pointer"}}>
              {CROPS.map(cr=><option key={cr} value={cr}>{cr}</option>)}
            </select></div>
            <div><label style={labelSt}>Field</label><select value={form.field} onChange={e=>setForm({...form,field:e.target.value})} style={{...inputSt,cursor:"pointer"}}>
              {Array.from({length:8},(_,i)=>String.fromCharCode(65+i)).flatMap(l=>[1,5,10,15,20].map(n=>`Field ${l}-${n}`)).map(f=><option key={f} value={f}>{f}</option>)}
            </select></div>
          </div>

          {/* Row: Category + Status */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
            <div><label style={labelSt}>Category</label><select value={form.cat} onChange={e=>setForm({...form,cat:e.target.value})} disabled={form.type==="income"} style={{...inputSt,cursor:"pointer",opacity:form.type==="income"?0.5:1}}>
              {form.type==="income"?<option>Crop Sales</option>:EXCAT.map(c=><option key={c} value={c}>{c}</option>)}
            </select></div>
            <div><label style={labelSt}>Status</label><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})} style={{...inputSt,cursor:"pointer"}}>
              {["pending","cleared","reconciled"].map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
            </select></div>
          </div>

          {/* Notes */}
          <div><label style={labelSt}>Notes (optional)</label><textarea placeholder="Add any notes..." value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} rows={2} style={{...inputSt,resize:"vertical",minHeight:48}}/></div>
        </div>

        {/* Footer */}
        <div style={{padding:"18px 28px",borderTop:`1px solid ${C.border}`,display:"flex",justifyContent:"flex-end",gap:10}}>
          <button onClick={()=>setShowAdd(false)} style={{padding:"10px 22px",borderRadius:100,border:`1px solid ${C.border}`,background:C.card,fontSize:13,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading}}>Cancel</button>
          <button onClick={handleAdd} disabled={!form.desc||!form.amt} style={{
            padding:"10px 28px",borderRadius:100,border:"none",fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:!form.desc||!form.amt?"not-allowed":"pointer",
            background:!form.desc||!form.amt?C.muted:C.olive,color:"#fff",transition:"all 0.2s",
            opacity:!form.desc||!form.amt?0.5:1,
          }}><div style={{display:"flex",alignItems:"center",gap:6}}><I n="plus" s={14}/>Add Transaction</div></button>
        </div>
      </div>
    </div>}

    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
      <Stat label="Transactions" value={fil.length.toLocaleString()} icon="ledger" C={C}/>
      <Stat label="Income" value={fmt(fil.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0))} icon="up" C={C}/>
      <Stat label="Expenses" value={fmt(Math.abs(fil.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0)))} icon="down" C={C}/>
      <Stat label="Flagged" value={fil.filter(t=>t.flagged).length.toString()} icon="flag" C={C}/>
    </div>
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:14,display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",boxShadow:C.shadow}}>
      <div style={{position:"relative",flex:1,minWidth:200}}><div style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:C.muted}}><I n="search" s={14}/></div>
        <input placeholder="Search transactions..." value={search} onChange={e=>{setSearch(e.target.value);setPg(1);}} style={{width:"100%",padding:"8px 12px 8px 34px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:12.5,fontFamily:"inherit",outline:"none",background:C.bg,color:C.heading}}/></div>
      <select value={fType} onChange={e=>{setFType(e.target.value);setPg(1);}} style={sel}><option value="all">All Types</option><option value="income">Income</option><option value="expense">Expenses</option></select>
      <select value={fEnt} onChange={e=>{setFEnt(e.target.value);setPg(1);}} style={sel}><option value="all">All Entities</option>{ENTS.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select>
      <select value={fCat} onChange={e=>{setFCat(e.target.value);setPg(1);}} style={sel}><option value="all">All Categories</option><option value="Crop Sales">Crop Sales</option>{EXCAT.map(c=><option key={c} value={c}>{c}</option>)}</select>
      <button onClick={()=>setShowAdd(true)} style={{display:"inline-flex",alignItems:"center",gap:5,padding:"8px 16px",background:C.olive,color:"#fff",border:"none",borderRadius:100,fontSize:12,fontWeight:600,fontFamily:"inherit",cursor:"pointer",transition:"all 0.2s"}}><I n="plus" s={13}/> Add New</button>
      <button style={{display:"inline-flex",alignItems:"center",gap:5,padding:"8px 16px",background:C.heading,color:C.bg,border:"none",borderRadius:100,fontSize:12,fontWeight:500,fontFamily:"inherit",cursor:"pointer"}}><I n="download" s={13}/> Export</button>
    </div>
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,overflow:"hidden"}}>
      <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse"}}>
        <thead><tr>{["","Date","Description","Entity","Crop","Field","Category","Status","AI","Amount"].map(h=>
          <th key={h} style={{textAlign:h==="Amount"?"right":"left",padding:"10px 12px",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`,background:C.bg2,whiteSpace:"nowrap"}}>{h}</th>
        )}</tr></thead>
        <tbody>{paged.map(t=><>
          <tr key={t.id} onClick={()=>setExp(exp===t.id?null:t.id)} style={{cursor:"pointer",transition:"background 0.15s",background:exp===t.id?C.bg2:"transparent"}}
            onMouseEnter={e=>{if(exp!==t.id)e.currentTarget.style.background=C.bg2;}} onMouseLeave={e=>{if(exp!==t.id)e.currentTarget.style.background="transparent";}}>
            <td style={{padding:"11px 6px 11px 12px",borderBottom:`1px solid ${C.bg2}`,width:16}}><div style={{color:C.muted,transform:exp===t.id?"rotate(90deg)":"none",transition:"transform 0.2s"}}><I n="chev" s={12}/></div></td>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.subtle,whiteSpace:"nowrap"}}>{t.date}</td>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`,fontWeight:500,fontSize:13,maxWidth:220}}><div style={{display:"flex",alignItems:"center",gap:5,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.flagged&&<div style={{width:5,height:5,borderRadius:"50%",background:C.red,flexShrink:0}}/>}{t.desc}</div></td>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.subtle}}>{t.ename}</td>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={C.olive} bg={C.oliveM}>{t.crop}</Badge></td>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.subtle}}>{t.field}</td>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={C.text} bg={C.bg2}>{t.cat}</Badge></td>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={t.status==="cleared"?C.olive:t.status==="reconciled"?C.gold:C.subtle} bg={t.status==="cleared"?C.greenM:t.status==="reconciled"?C.goldM:C.bg2}>{t.status}</Badge></td>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`}}><div style={{display:"flex",alignItems:"center",gap:5}}>
              <div style={{width:34,height:3,borderRadius:2,background:C.border,overflow:"hidden"}}><div style={{height:"100%",width:`${t.ai}%`,background:t.ai>95?C.olive:t.ai>90?C.gold:C.red,borderRadius:2}}/></div>
              <span style={{fontSize:10.5,color:C.subtle}}>{t.ai}%</span></div></td>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`,textAlign:"right",fontWeight:600,fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:15,color:t.amt>=0?C.olive:C.red,whiteSpace:"nowrap"}}>{t.amt>=0?"+":""}{fmt(t.amt)}</td>
          </tr>
          {exp===t.id&&<tr key={`${t.id}d`}><td colSpan={10} style={{padding:0,borderBottom:`1px solid ${C.border}`}}>
            <div style={{padding:"14px 22px 14px 40px",background:C.bg2,display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
              <div><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:3}}>ID</div><div style={{fontSize:12.5,fontWeight:500}}>{t.id}</div></div>
              <div><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:3}}>AI Confidence</div><div style={{fontSize:12.5}}><strong>{t.ai}%</strong></div></div>
              <div><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:3}}>Notes</div><div style={{fontSize:12.5}}>{t.notes||"—"}</div></div>
              <div style={{display:"flex",gap:6,alignItems:"flex-end"}}>
                {["Edit","Split","Flag"].map(a=><button key={a} style={{padding:"5px 12px",borderRadius:100,border:`1px solid ${C.border}`,background:C.card,fontSize:11.5,fontFamily:"inherit",cursor:"pointer",color:a==="Flag"?C.red:C.heading}}>{a}</button>)}
              </div>
            </div>
          </td></tr>}
        </>)}</tbody>
      </table></div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 18px",borderTop:`1px solid ${C.bg2}`}}>
        <div style={{fontSize:12,color:C.subtle}}>Showing {(pg-1)*pp+1}–{Math.min(pg*pp,fil.length)} of {fil.length}</div>
        <div style={{display:"flex",gap:4}}>{Array.from({length:Math.min(tP,7)},(_,i)=>i+1).map(p=>
          <button key={p} onClick={()=>setPg(p)} style={{width:30,height:30,borderRadius:8,border:`1px solid ${pg===p?C.olive:C.border}`,background:pg===p?C.olive:C.card,color:pg===p?"#fff":C.heading,fontSize:12,fontFamily:"inherit",cursor:"pointer",fontWeight:pg===p?600:400}}>{p}</button>
        )}{tP>7&&<span style={{padding:"6px 3px",color:C.subtle}}>...</span>}</div>
      </div>
    </div>
  </div>;
};

const AnalyticsPage = ({C}) => {
  const [view,setView]=useState("overview");
  const seasonal = [{season:"Planting",ms:[2,3,4]},{season:"Growing",ms:[5,6,7]},{season:"Harvest",ms:[8,9,10]},{season:"Off-Season",ms:[11,0,1]}]
    .map(s=>{ const inc=s.ms.reduce((a,m)=>a+cfData[m].income,0),exp=s.ms.reduce((a,m)=>a+cfData[m].expenses,0); return{...s,income:inc,expenses:exp,net:inc-exp,margin:((inc-exp)/inc*100)};});

  return <div style={{display:"flex",flexDirection:"column",gap:18}}>
    <Tabs tabs={[{id:"overview",label:"Overview"},{id:"crops",label:"Crop Analysis"},{id:"seasonal",label:"Seasonal"},{id:"performance",label:"Performance"}]} active={view} set={setView} C={C}/>

    {view==="overview"&&<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:14}}>Revenue vs Expenses</div>
        <ResponsiveContainer width="100%" height={290}><AreaChart data={cfData}>
          <defs><linearGradient id="gi" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.olive} stopOpacity={0.25}/><stop offset="100%" stopColor={C.olive} stopOpacity={0}/></linearGradient>
          <linearGradient id="ge" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.red} stopOpacity={0.15}/><stop offset="100%" stopColor={C.red} stopOpacity={0}/></linearGradient></defs>
          <CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="month" tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false}/>
          <YAxis tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false} tickFormatter={v=>`$${(v/1000).toFixed(0)}k`}/>
          <Tooltip content={<CTip/>}/><Area type="monotone" dataKey="income" stroke={C.olive} fill="url(#gi)" strokeWidth={2.5} name="Revenue"/>
          <Area type="monotone" dataKey="expenses" stroke={C.red} fill="url(#ge)" strokeWidth={2} name="Expenses"/><Legend iconType="circle" iconSize={7} wrapperStyle={{fontSize:11}}/>
        </AreaChart></ResponsiveContainer>
      </div>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:14}}>Cumulative Net</div>
        <ResponsiveContainer width="100%" height={290}><AreaChart data={cfData}>
          <defs><linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.gold} stopOpacity={0.2}/><stop offset="100%" stopColor={C.gold} stopOpacity={0}/></linearGradient></defs>
          <CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="month" tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false}/>
          <YAxis tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false} tickFormatter={v=>`$${(v/1000).toFixed(0)}k`}/>
          <Tooltip content={<CTip/>}/><Area type="monotone" dataKey="cum" stroke={C.gold} fill="url(#gc)" strokeWidth={2.5} name="Cumulative Net"/>
        </AreaChart></ResponsiveContainer>
      </div>
    </div>}

    {view==="crops"&&<>
      <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:14}}>
        {cropP.map(cp=>{const yoy=((cp.prof-cp.lyP)/cp.lyP*100); return <div key={cp.crop} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:18,boxShadow:C.shadow,transition:"all 0.2s"}}
          onMouseEnter={e=>{e.currentTarget.style.boxShadow=C.shadowH;e.currentTarget.style.transform="translateY(-3px)";}} onMouseLeave={e=>{e.currentTarget.style.boxShadow=C.shadow;e.currentTarget.style.transform="translateY(0)";}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
            <span style={{fontSize:11,fontWeight:700,letterSpacing:"0.05em",color:cp.col}}>{cp.crop}</span>
            <div style={{position:"relative",display:"flex",alignItems:"center",justifyContent:"center"}}><Ring val={(cp.prof/cp.rev)*100} size={40} sw={3} color={cp.col} C={C}/><span style={{position:"absolute",fontSize:9,fontWeight:700,color:C.heading}}>{((cp.prof/cp.rev)*100).toFixed(0)}%</span></div>
          </div>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:22,fontWeight:600,color:C.black}}>{fmt(cp.prof)}</div>
          <div style={{display:"flex",alignItems:"center",gap:3,fontSize:11,color:yoy>=0?C.olive:C.red,fontWeight:500,marginTop:3}}><I n={yoy>=0?"up":"down"} s={10}/>{pc(yoy)} YoY</div>
          <div style={{marginTop:12,paddingTop:10,borderTop:`1px solid ${C.border}`,display:"flex",flexDirection:"column",gap:4}}>
            {[["Revenue",fmt(cp.rev)],["Costs",fmt(cp.cost)],["Yield",`${cp.yld} ${cp.crop==="Alfalfa"?"t":"bu"}/ac`],["Acres",cp.ac.toLocaleString()]].map(([l,v])=>
              <div key={l} style={{display:"flex",justifyContent:"space-between",fontSize:11}}><span style={{color:C.subtle}}>{l}</span><span style={{fontWeight:500}}>{v}</span></div>
            )}
          </div>
        </div>;})}
      </div>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:14}}>Revenue Comparison</div>
        <ResponsiveContainer width="100%" height={280}><BarChart data={cropP}>
          <CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="crop" tick={{fontSize:12,fill:C.subtle}} axisLine={false} tickLine={false}/>
          <YAxis tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false} tickFormatter={v=>fmtK(v)}/><Tooltip content={<CTip/>}/>
          <Bar dataKey="rev" name="Revenue" fill={C.olive} radius={[6,6,0,0]}/><Bar dataKey="cost" name="Costs" fill={C.muted} radius={[6,6,0,0]} opacity={0.5}/>
          <Bar dataKey="prof" name="Profit" fill={C.gold} radius={[6,6,0,0]}/><Legend iconType="circle" iconSize={7} wrapperStyle={{fontSize:11}}/>
        </BarChart></ResponsiveContainer>
      </div>
    </>}

    {view==="seasonal"&&<>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
        {seasonal.map(s=><div key={s.season} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:18,boxShadow:C.shadow}}>
          <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:C.olive,marginBottom:8}}>{s.season}</div>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:24,fontWeight:600,color:s.net>=0?C.heading:C.red}}>{fmt(s.net)}</div>
          <div style={{display:"flex",justifyContent:"space-between",marginTop:10,fontSize:11.5}}><span style={{color:C.subtle}}>In: {fmtK(s.income)}</span><span style={{color:C.subtle}}>Out: {fmtK(s.expenses)}</span></div>
          <div style={{marginTop:8,height:5,borderRadius:3,background:C.border,overflow:"hidden"}}><div style={{height:"100%",width:`${Math.max(0,Math.min(100,s.margin))}%`,background:s.net>=0?C.olive:C.red,borderRadius:3}}/></div>
          <div style={{textAlign:"right",fontSize:11,fontWeight:600,color:s.net>=0?C.olive:C.red,marginTop:3}}>{s.margin.toFixed(1)}%</div>
        </div>)}
      </div>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:14}}>Seasonal Comparison</div>
        <ResponsiveContainer width="100%" height={300}><BarChart data={seasonal}>
          <CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="season" tick={{fontSize:12,fill:C.subtle}} axisLine={false} tickLine={false}/>
          <YAxis tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false} tickFormatter={v=>fmtK(v)}/><Tooltip content={<CTip/>}/>
          <Bar dataKey="income" name="Revenue" fill={C.olive} radius={[6,6,0,0]}/><Bar dataKey="expenses" name="Expenses" fill={C.muted} radius={[6,6,0,0]} opacity={0.5}/>
          <Bar dataKey="net" name="Net" fill={C.gold} radius={[6,6,0,0]}/><Legend iconType="circle" iconSize={7} wrapperStyle={{fontSize:11}}/>
        </BarChart></ResponsiveContainer>
      </div>
    </>}

    {view==="performance"&&<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:14}}>YoY Profit Growth</div>
        <ResponsiveContainer width="100%" height={280}><BarChart data={cropP.map(c=>({crop:c.crop,thisYear:c.prof,lastYear:c.lyP}))}>
          <CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="crop" tick={{fontSize:12,fill:C.subtle}} axisLine={false} tickLine={false}/>
          <YAxis tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false} tickFormatter={v=>fmtK(v)}/><Tooltip content={<CTip/>}/>
          <Bar dataKey="lastYear" name="Last Year" fill={C.muted} radius={[6,6,0,0]} opacity={0.4}/><Bar dataKey="thisYear" name="This Year" fill={C.olive} radius={[6,6,0,0]}/>
          <Legend iconType="circle" iconSize={7} wrapperStyle={{fontSize:11}}/>
        </BarChart></ResponsiveContainer>
      </div>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:14}}>Cost per Acre</div>
        <div style={{display:"flex",flexDirection:"column",gap:14,marginTop:16}}>
          {cropP.map(cp=>{const cpa=cp.cost/cp.ac,rpa=cp.rev/cp.ac; return <div key={cp.crop}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:5,fontSize:12.5}}><span style={{fontWeight:600,color:C.heading}}>{cp.crop}</span><span style={{fontSize:12,color:C.subtle}}>{fmt(cpa)}/ac cost · {fmt(rpa)}/ac rev</span></div>
            <div style={{display:"flex",gap:2,height:10,borderRadius:5,overflow:"hidden",background:C.border}}>
              <div style={{width:`${(cpa/rpa)*100}%`,background:cp.col,opacity:0.45,borderRadius:"5px 0 0 5px"}}/>
              <div style={{width:`${((rpa-cpa)/rpa)*100}%`,background:cp.col,borderRadius:"0 5px 5px 0"}}/>
            </div>
          </div>;})}
        </div>
      </div>
    </div>}
  </div>;
};

const CompPage = ({C}) => {
  const [gen,setGen]=useState(null);
  const go = id => { setGen(id); setTimeout(()=>setGen(null),2500); };
  const ss={ready:{c:C.olive,bg:C.greenM,ic:"check"},generating:{c:C.gold,bg:C.goldM,ic:"clock"},pending:{c:C.subtle,bg:C.bg2,ic:"clock"},archived:{c:C.muted,bg:C.bg2,ic:"file"}};
  return <div style={{display:"flex",flexDirection:"column",gap:18}}>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
      <Stat label="Ready" value={reports.filter(r=>r.st==="ready").length.toString()} icon="check" C={C}/>
      <Stat label="Pending" value={reports.filter(r=>r.st==="pending"||r.st==="generating").length.toString()} icon="clock" C={C}/>
      <Stat label="Audit Trail" value="2,847" icon="compliance" C={C}/>
      <Stat label="Compliance Score" value="98.4%" icon="target" C={C}/>
    </div>
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,overflow:"hidden"}}>
      <div style={{padding:"16px 22px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black}}>Compliance Reports</div>
        <button style={{display:"inline-flex",alignItems:"center",gap:5,padding:"7px 16px",background:C.heading,color:C.bg,border:"none",borderRadius:100,fontSize:12,fontWeight:500,fontFamily:"inherit",cursor:"pointer"}}><I n="plus" s={13}/> New</button>
      </div>
      <table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr>{["Report","Type","Entity","Due","Size","Status","Actions"].map(h=>
        <th key={h} style={{textAlign:"left",padding:"9px 14px",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`,background:C.bg2}}>{h}</th>)}</tr></thead>
        <tbody>{reports.map(r=>{const s=gen===r.id?ss.generating:ss[r.st]; return <tr key={r.id} style={{transition:"background 0.15s"}} onMouseEnter={e=>e.currentTarget.style.background=C.bg2} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
          <td style={{padding:"13px 14px",borderBottom:`1px solid ${C.bg2}`,fontWeight:500}}><div style={{display:"flex",alignItems:"center",gap:8}}><div style={{color:C.olive}}><I n="file" s={15}/></div>{r.name}</div></td>
          <td style={{padding:"13px 14px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={C.text} bg={C.bg2}>{r.type}</Badge></td>
          <td style={{padding:"13px 14px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.subtle}}>{r.ent}</td>
          <td style={{padding:"13px 14px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.subtle}}>{r.due}</td>
          <td style={{padding:"13px 14px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.muted}}>{r.sz}</td>
          <td style={{padding:"13px 14px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={s.c} bg={s.bg}><I n={gen===r.id?"clock":s.ic} s={11}/> {gen===r.id?"Generating...":r.st}</Badge></td>
          <td style={{padding:"13px 14px",borderBottom:`1px solid ${C.bg2}`}}><div style={{display:"flex",gap:5}}>
            {(r.st==="ready"||r.st==="archived")&&<button style={{display:"inline-flex",alignItems:"center",gap:3,padding:"4px 10px",borderRadius:100,border:`1px solid ${C.border}`,background:C.card,fontSize:11,fontFamily:"inherit",cursor:"pointer",color:C.heading}}><I n="download" s={11}/></button>}
            {r.st!=="archived"&&<button onClick={()=>go(r.id)} style={{display:"inline-flex",alignItems:"center",gap:3,padding:"4px 10px",borderRadius:100,border:`1px solid ${C.border}`,background:C.card,fontSize:11,fontFamily:"inherit",cursor:"pointer",color:C.heading}}><I n="refresh" s={11}/></button>}
            <button style={{display:"inline-flex",alignItems:"center",padding:"4px 8px",borderRadius:100,border:`1px solid ${C.border}`,background:C.card,fontSize:11,fontFamily:"inherit",cursor:"pointer",color:C.subtle}}><I n="eye" s={11}/></button>
          </div></td>
        </tr>;})}</tbody>
      </table>
    </div>
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
      <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:14}}>Audit Trail</div>
      {[{t:"12m ago",a:"Auto-categorized",d:"Seed purchase $12,400 → Seed / Corn / A-12",tp:"ok"},{t:"1h ago",a:"Duplicate flagged",d:"John Deere $8,750 — needs review",tp:"warn"},{t:"2h ago",a:"Report exported",d:"FSA Compliance (PDF, 2.4 MB)",tp:"info"},{t:"3h ago",a:"Variance alert",d:"Fertilizer 23% above avg for B-7",tp:"warn"},{t:"5h ago",a:"Reconciliation done",d:"47 September transactions matched",tp:"ok"}]
        .map((item,i)=><div key={i} style={{display:"flex",gap:12,padding:"13px 0",borderBottom:i<4?`1px solid ${C.bg2}`:"none"}}>
          <div style={{width:32,height:32,borderRadius:8,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",background:item.tp==="warn"?C.redM:item.tp==="ok"?C.greenM:C.goldM,color:item.tp==="warn"?C.red:item.tp==="ok"?C.olive:C.gold}}><I n={item.tp==="warn"?"alert":item.tp==="ok"?"check":"file"} s={14}/></div>
          <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600,color:C.heading}}>{item.a}</div><div style={{fontSize:12,color:C.subtle,marginTop:2}}>{item.d}</div></div>
          <div style={{fontSize:11,color:C.muted,flexShrink:0}}>{item.t}</div>
        </div>)}
    </div>
  </div>;
};

const ComPage = ({C}) => {
  const [sel,setSel]=useState("all");
  return <div style={{display:"flex",flexDirection:"column",gap:18}}>
    <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:14}}>
      {comP.map(cp=><div key={cp.sym} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:16,boxShadow:C.shadow,transition:"all 0.2s",cursor:"pointer"}}
        onMouseEnter={e=>{e.currentTarget.style.boxShadow=C.shadowH;e.currentTarget.style.transform="translateY(-3px)";}} onMouseLeave={e=>{e.currentTarget.style.boxShadow=C.shadow;e.currentTarget.style.transform="translateY(0)";}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}><span style={{fontSize:10,fontWeight:700,letterSpacing:"0.05em",color:C.olive}}>{cp.sym}</span>
          <Badge color={cp.ch>=0?C.olive:C.red} bg={cp.ch>=0?C.greenM:C.redM}>{cp.ch>=0?"▲":"▼"} {pc(cp.pct)}</Badge></div>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:24,fontWeight:600,color:C.black}}>{fmtD(cp.px)}</div>
        <div style={{fontSize:11,color:C.subtle,marginTop:2}}>per {cp.unit} · {cp.mo}</div>
        <div style={{marginTop:8}}><Spark data={cp.hist} color={cp.ch>=0?C.olive:C.red} w={110} h={26}/></div>
      </div>)}
    </div>
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black}}>Price History — 12 Month</div>
        <Tabs tabs={[{id:"all",label:"All"},{id:"corn",label:"Corn"},{id:"soybeans",label:"Soybeans"},{id:"wheat",label:"Wheat"}]} active={sel} set={setSel} C={C}/>
      </div>
      <ResponsiveContainer width="100%" height={300}><LineChart data={comH}>
        <CartesianGrid strokeDasharray="3 3" stroke={C.border}/><XAxis dataKey="month" tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false}/>
        <YAxis tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false} tickFormatter={v=>`$${v.toFixed(2)}`} domain={["auto","auto"]}/>
        <Tooltip content={<CTip/>}/>
        {(sel==="all"||sel==="corn")&&<Line type="monotone" dataKey="corn" stroke={C.olive} strokeWidth={2.5} dot={false} name="Corn"/>}
        {(sel==="all"||sel==="soybeans")&&<Line type="monotone" dataKey="soybeans" stroke={C.gold} strokeWidth={2.5} dot={false} name="Soybeans"/>}
        {(sel==="all"||sel==="wheat")&&<Line type="monotone" dataKey="wheat" stroke={C.subtle} strokeWidth={2.5} dot={false} name="Wheat"/>}
        <Legend iconType="circle" iconSize={7} wrapperStyle={{fontSize:11}}/>
      </LineChart></ResponsiveContainer>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:12}}>Local Basis</div>
        <table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr>{["Commodity","Futures","Basis","Cash"].map(h=><th key={h} style={{textAlign:"left",padding:"8px 10px",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`}}>{h}</th>)}</tr></thead>
          <tbody>{[{n:"Corn",f:4.85,b:-0.35},{n:"Soybeans",f:12.40,b:-0.55},{n:"Wheat",f:6.20,b:-0.42}].map(b=><tr key={b.n}>
            <td style={{padding:"11px 10px",borderBottom:`1px solid ${C.bg2}`,fontWeight:500}}>{b.n}</td><td style={{padding:"11px 10px",borderBottom:`1px solid ${C.bg2}`}}>{fmtD(b.f)}</td>
            <td style={{padding:"11px 10px",borderBottom:`1px solid ${C.bg2}`,color:C.red,fontWeight:500}}>{fmtD(b.b)}</td>
            <td style={{padding:"11px 10px",borderBottom:`1px solid ${C.bg2}`,fontWeight:600,fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:16}}>{fmtD(b.f+b.b)}</td>
          </tr>)}</tbody></table>
      </div>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:12}}>Forward Contracts</div>
        <table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr>{["Crop","Bushels","Price","Value","Delivery"].map(h=><th key={h} style={{textAlign:"left",padding:"8px 10px",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`}}>{h}</th>)}</tr></thead>
          <tbody>{[{c:"Corn",b:50000,p:4.92,d:"Dec '25"},{c:"Soybeans",b:25000,p:12.75,d:"Nov '25"},{c:"Wheat",b:20000,p:6.35,d:"Jul '26"},{c:"Corn",b:30000,p:5.05,d:"Mar '26"}].map((ct,i)=><tr key={i}>
            <td style={{padding:"11px 10px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={C.olive} bg={C.oliveM}>{ct.c}</Badge></td>
            <td style={{padding:"11px 10px",borderBottom:`1px solid ${C.bg2}`,fontSize:13}}>{ct.b.toLocaleString()}</td>
            <td style={{padding:"11px 10px",borderBottom:`1px solid ${C.bg2}`,fontWeight:600}}>{fmtD(ct.p)}</td>
            <td style={{padding:"11px 10px",borderBottom:`1px solid ${C.bg2}`,fontWeight:600,color:C.olive}}>{fmtK(ct.b*ct.p)}</td>
            <td style={{padding:"11px 10px",borderBottom:`1px solid ${C.bg2}`,color:C.subtle,fontSize:12}}>{ct.d}</td>
          </tr>)}</tbody></table>
      </div>
    </div>
  </div>;
};

const EntPage = ({C, txns:TXN}) => {
  const [sel,setSel]=useState(null);
  const es = ENTS.map(e=>{const tx=TXN.filter(t=>t.eid===e.id);const inc=tx.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0),exp=Math.abs(tx.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));
    return{...e,inc,exp,net:inc-exp,cnt:tx.length,margin:((inc-exp)/inc*100)};});
  const det = sel ? es.find(e=>e.id===sel) : null;

  return <div style={{display:"flex",flexDirection:"column",gap:18}}>
    <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16}}>
      {es.map(e=><div key={e.id} onClick={()=>setSel(e.id)} style={{background:C.card,border:sel===e.id?`2px solid ${C.olive}`:`1px solid ${C.border}`,borderRadius:14,padding:22,cursor:"pointer",boxShadow:C.shadow,transition:"all 0.2s"}}
        onMouseEnter={ev=>{ev.currentTarget.style.boxShadow=C.shadowH;ev.currentTarget.style.transform="translateY(-3px)";}} onMouseLeave={ev=>{ev.currentTarget.style.boxShadow=C.shadow;ev.currentTarget.style.transform="translateY(0)";}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
          <div><div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600,color:C.black}}>{e.name}</div>
            <div style={{fontSize:12,color:C.subtle,marginTop:2}}>{e.state} · {e.acres.toLocaleString()} ac · {e.type}</div></div>
          <div style={{position:"relative",display:"flex",alignItems:"center",justifyContent:"center"}}><Ring val={Math.max(0,e.margin)} size={46} sw={3.5} color={e.margin>=0?C.olive:C.red} C={C}/><span style={{position:"absolute",fontSize:9,fontWeight:700,color:C.heading}}>{e.margin.toFixed(0)}%</span></div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,paddingTop:12,borderTop:`1px solid ${C.border}`}}>
          {[["Revenue",fmt(e.inc),C.olive],["Expenses",fmt(e.exp),C.heading],["Net",fmt(e.net),e.net>=0?C.olive:C.red]].map(([l,v,co])=>
            <div key={l}><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:3}}>{l}</div><div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:16,fontWeight:600,color:co}}>{v}</div></div>)}
        </div>
      </div>)}
    </div>
    {det&&<div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,overflow:"hidden"}}>
      <div style={{padding:"18px 22px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div><div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:19,fontWeight:600,color:C.black}}>{det.name}</div><div style={{fontSize:12.5,color:C.subtle,marginTop:2}}>{det.state} · {det.acres.toLocaleString()} acres · {det.type}</div></div>
        <button style={{display:"inline-flex",alignItems:"center",gap:5,padding:"8px 16px",background:C.heading,color:C.bg,border:"none",borderRadius:100,fontSize:12,fontWeight:500,fontFamily:"inherit",cursor:"pointer"}}><I n="download" s={13}/> Export</button>
      </div>
      <div style={{padding:22}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:18}}>
          {[["Revenue",fmt(det.inc),C.olive],["Expenses",fmt(det.exp),C.heading],["Net Income",fmt(det.net),det.net>=0?C.olive:C.red],["Transactions",det.cnt.toString(),C.heading]].map(([l,v,co])=>
            <div key={l} style={{padding:14,background:C.bg2,borderRadius:10,border:`1px solid ${C.border}`}}><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:5}}>{l}</div><div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:20,fontWeight:600,color:co}}>{v}</div></div>)}
        </div>
        <table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr>{["Date","Description","Category","Amount"].map(h=>
          <th key={h} style={{textAlign:h==="Amount"?"right":"left",padding:"9px 12px",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`}}>{h}</th>)}</tr></thead>
          <tbody>{TXN.filter(t=>t.eid===det.id).slice(0,8).map(t=><tr key={t.id} style={{transition:"background 0.15s"}} onMouseEnter={e=>e.currentTarget.style.background=C.bg2} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.subtle}}>{t.date}</td>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`,fontWeight:500}}>{t.desc}</td>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={C.text} bg={C.bg2}>{t.cat}</Badge></td>
            <td style={{padding:"11px 12px",borderBottom:`1px solid ${C.bg2}`,textAlign:"right",fontWeight:600,fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:15,color:t.amt>=0?C.olive:C.red}}>{t.amt>=0?"+":""}{fmt(t.amt)}</td>
          </tr>)}</tbody></table>
      </div>
    </div>}
  </div>;
};

// === NAV & APP ===
const NAV = [
  {id:"dashboard",label:"Dashboard",icon:"dashboard",section:"Main"},
  {id:"ledger",label:"Smart Ledger",icon:"ledger",section:"Main"},
  {id:"analytics",label:"Analytics",icon:"analytics",section:"Intelligence"},
  {id:"compliance",label:"Compliance",icon:"compliance",section:"Intelligence"},
  {id:"commodity",label:"Commodities",icon:"commodity",section:"Market"},
  {id:"entities",label:"Entities",icon:"entities",section:"Management"},
];
const TITLES = {dashboard:"Dashboard",ledger:"Smart Ledger",analytics:"Seasonal Analytics",compliance:"Compliance & Reports",commodity:"Commodity Center",entities:"Entity Management"};

export default function App() {
  const [pg,setPg]=useState("dashboard");
  const [dark,setDark]=useState(false);
  const [sideOpen,setSideOpen]=useState(true);
  const [notifOpen,setNotifOpen]=useState(false);
  const [txns,setTxns]=useState(INIT_TXN);
  const addTxn = (t) => setTxns(prev => [t,...prev]);
  const C = dark ? T.dark : T.light;

  const sections = [...new Set(NAV.map(n=>n.section))];

  return <>
    <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap" rel="stylesheet"/>
    <style>{`*{margin:0;padding:0;box-sizing:border-box;}::-webkit-scrollbar{width:5px;}::-webkit-scrollbar-track{background:transparent;}::-webkit-scrollbar-thumb{background:${C.border};border-radius:3px;}button:hover{opacity:0.92;}input:focus,select:focus{border-color:${C.olive}!important;}@keyframes fadeIn{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:translateY(0);}}`}</style>
    <div style={{display:"flex",height:"100vh",fontFamily:"'DM Sans',-apple-system,sans-serif",background:C.bg,color:C.heading,fontSize:14}}>
      {/* Sidebar */}
      <div style={{width:sideOpen?250:0,minWidth:sideOpen?250:0,background:C.side,color:"#fff",display:"flex",flexDirection:"column",transition:"all 0.3s ease",overflow:"hidden",zIndex:50}}>
        <div style={{padding:"22px 18px 18px",borderBottom:`1px solid rgba(255,255,255,0.06)`}}>
          <div style={{display:"flex",alignItems:"center",gap:9}}><div style={{width:32,height:32,background:C.olive,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",color:"white",flexShrink:0}}><I n="layers" s={16}/></div>
            <span style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,letterSpacing:"-0.02em",whiteSpace:"nowrap"}}>Harvest Ledger</span></div>
        </div>
        <div style={{padding:"10px 8px 6px"}}>
          <div style={{padding:"10px 14px",margin:"4px 0",background:"rgba(255,255,255,0.04)",borderRadius:8,border:"1px solid rgba(255,255,255,0.06)"}}>
            <div style={{fontSize:9.5,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.1em",color:C.subtle,marginBottom:5}}>Active Entity</div>
            <select style={{width:"100%",padding:"6px 8px",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:6,color:"white",fontSize:12,fontFamily:"inherit",outline:"none",cursor:"pointer"}}>
              <option>All Entities</option>{ENTS.map(e=><option key={e.id}>{e.name}</option>)}
            </select>
          </div>
        </div>
        <div style={{flex:1,padding:"4px 0",overflowY:"auto"}}>
          {sections.map(sec=><div key={sec}>
            <div style={{padding:"14px 20px 6px",fontSize:9.5,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.12em",color:C.subtle,whiteSpace:"nowrap"}}>{sec}</div>
            {NAV.filter(n=>n.section===sec).map(item=><div key={item.id} onClick={()=>setPg(item.id)} style={{
              display:"flex",alignItems:"center",gap:9,padding:"9px 14px",margin:"2px 8px",borderRadius:8,cursor:"pointer",fontSize:13,fontWeight:pg===item.id?500:400,
              color:pg===item.id?"white":"rgba(250,250,247,0.5)",background:pg===item.id?"rgba(107,124,78,0.25)":"transparent",transition:"all 0.2s",whiteSpace:"nowrap",
            }} onMouseEnter={e=>{if(pg!==item.id)e.currentTarget.style.background="rgba(255,255,255,0.04)";}} onMouseLeave={e=>{if(pg!==item.id)e.currentTarget.style.background="transparent";}}>
              <I n={item.icon} s={17}/>{item.label}
            </div>)}
          </div>)}
        </div>
        <div style={{padding:"14px 18px",borderTop:"1px solid rgba(255,255,255,0.06)"}}>
          <div style={{display:"flex",alignItems:"center",gap:9}}>
            <div style={{width:30,height:30,borderRadius:"50%",background:C.olive,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:11,fontWeight:600}}>AR</div>
            <div style={{flex:1,minWidth:0}}><div style={{fontSize:12.5,fontWeight:500,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>Alex Richardson</div><div style={{fontSize:11,color:C.subtle}}>Professional</div></div>
            <div style={{color:C.subtle,cursor:"pointer"}}><I n="settings" s={15}/></div>
          </div>
        </div>
      </div>

      {/* Main */}
      <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 24px",borderBottom:`1px solid ${C.border}`,background:C.card,flexShrink:0}}>
          <div style={{display:"flex",alignItems:"center",gap:14}}>
            <button onClick={()=>setSideOpen(!sideOpen)} style={{background:"none",border:"none",cursor:"pointer",color:C.heading,display:"flex",padding:3}}><I n={sideOpen?"x":"menu"} s={18}/></button>
            <h1 style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:21,fontWeight:600,letterSpacing:"-0.02em"}}>{TITLES[pg]}</h1>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{position:"relative"}}><input placeholder="Search..." style={{width:200,padding:"7px 12px 7px 32px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:12,fontFamily:"inherit",outline:"none",background:C.bg,color:C.heading}}/>
              <div style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:C.muted}}><I n="search" s={13}/></div></div>
            <button onClick={()=>setDark(!dark)} style={{background:"none",border:`1px solid ${C.border}`,borderRadius:8,padding:7,cursor:"pointer",color:C.subtle,display:"flex"}}><I n={dark?"sun":"moon"} s={15}/></button>
            <div style={{position:"relative"}}>
              <button onClick={()=>setNotifOpen(!notifOpen)} style={{background:"none",border:`1px solid ${C.border}`,borderRadius:8,padding:7,cursor:"pointer",color:C.subtle,display:"flex",position:"relative"}}><I n="bell" s={15}/><div style={{position:"absolute",top:4,right:4,width:6,height:6,borderRadius:"50%",background:C.red}}/></button>
              {notifOpen&&<div style={{position:"absolute",top:"calc(100% + 8px)",right:0,width:340,background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadowH,zIndex:100,overflow:"hidden"}}>
                <div style={{padding:"14px 16px",borderBottom:`1px solid ${C.border}`,fontWeight:600,fontSize:13}}>Notifications</div>
                {notifications.map(n=><div key={n.id} style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`,background:n.read?"transparent":C.bg2,cursor:"pointer",transition:"background 0.15s"}}
                  onMouseEnter={e=>e.currentTarget.style.background=C.bg2} onMouseLeave={e=>e.currentTarget.style.background=n.read?"transparent":C.bg2}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div style={{fontSize:12.5,fontWeight:600,color:C.heading}}>{n.title}</div>
                    <div style={{fontSize:10,color:C.muted}}>{n.time}</div>
                  </div>
                  <div style={{fontSize:12,color:C.subtle,marginTop:3}}>{n.body}</div>
                </div>)}
              </div>}
            </div>
          </div>
        </div>
        <div style={{flex:1,overflow:"auto",padding:24}} onClick={()=>notifOpen&&setNotifOpen(false)}>
          <div style={{animation:"fadeIn 0.3s ease"}} key={pg}>
            {pg==="dashboard"&&<DashPage C={C} txns={txns}/>}
            {pg==="ledger"&&<LedgerPage C={C} txns={txns} addTxn={addTxn}/>}
            {pg==="analytics"&&<AnalyticsPage C={C}/>}
            {pg==="compliance"&&<CompPage C={C}/>}
            {pg==="commodity"&&<ComPage C={C}/>}
            {pg==="entities"&&<EntPage C={C} txns={txns}/>}
          </div>
        </div>
      </div>
    </div>
  </>;
}

const notifications = [
  {id:1,title:"Variance Detected",body:"Fertilizer costs 23% above 3-year average for Field B-7",time:"12m ago",read:false},
  {id:2,title:"Report Ready",body:"FSA Loan Compliance report generated successfully",time:"1h ago",read:false},
  {id:3,title:"Commodity Alert",body:"Corn futures up 2.5% — consider forward contracts",time:"2h ago",read:false},
  {id:4,title:"Duplicate Flagged",body:"Potential duplicate: John Deere Financial $8,750",time:"3h ago",read:true},
  {id:5,title:"Reconciliation Complete",body:"47 September transactions matched",time:"5h ago",read:true},
];
