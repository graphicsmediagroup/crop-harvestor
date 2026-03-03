import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ComposedChart, RadarChart, Radar, PolarGrid, PolarAngleAxis } from "recharts";
import { supabase } from "./lib/supabase";

// ============================================
// PERSISTENT STORAGE LAYER (localStorage fallback)
// ============================================
const DB = {
  async get(key: string) {
    try { const r = localStorage.getItem(`agrovia_${key}`); return r ? JSON.parse(r) : null; } catch { return null; }
  },
  async set(key: string, val: any) {
    try { localStorage.setItem(`agrovia_${key}`, JSON.stringify(val)); } catch (e) { console.error("Storage:", e); }
  },
};

const T = {
  light: { bg:"#FAFAF7",bg2:"#F5F4EF",border:"#E8E5DD",muted:"#C4BFB3",subtle:"#8A8475",text:"#5C5647",heading:"#2E2B25",black:"#1A1815",card:"#FFFFFF",olive:"#6B7C4E",oliveM:"rgba(107,124,78,0.1)",gold:"#C4A44E",goldM:"rgba(196,164,78,0.08)",red:"#B85C5C",redM:"rgba(184,92,92,0.08)",greenM:"rgba(107,124,78,0.08)",side:"#2E2B25",shadow:"0 1px 3px rgba(0,0,0,0.04)",shadowH:"0 10px 30px rgba(0,0,0,0.07)" },
  dark: { bg:"#1A1815",bg2:"#222018",border:"#333029",muted:"#4A463C",subtle:"#8A8475",text:"#B0A998",heading:"#F0EDE6",black:"#FAFAF7",card:"#222018",olive:"#8A9E68",oliveM:"rgba(138,158,104,0.15)",gold:"#D4BB72",goldM:"rgba(212,187,114,0.12)",red:"#D47A7A",redM:"rgba(212,122,122,0.12)",greenM:"rgba(138,158,104,0.12)",side:"#141210",shadow:"0 1px 3px rgba(0,0,0,0.2)",shadowH:"0 10px 30px rgba(0,0,0,0.3)" },
};
const CC = ["#6B7C4E","#C4A44E","#8A8475","#B85C5C","#5C8A8A"];
const MO = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const CROPS = ["Corn","Soybeans","Wheat","Alfalfa","Sorghum"];
const EXCAT = ["Seed","Fertilizer","Pesticides","Equipment","Labor","Fuel","Insurance","Land Rent","Utilities","Repairs"];

// ============================================
// INDUSTRY DATA CONFIGS
// ============================================
const IND = {
  agriculture: {
    vendors:["AgriSupply Co","FarmTech Inc","Midwest Seeds","Green Plains Fuel","County Equipment","Heritage Insurance","Pioneer Ag","Syngenta","John Deere Financial","Cargill","ADM","CHS Inc","Bayer CropScience","Nutrien","Corteva"],
    expCats:["Seed","Fertilizer","Pesticides","Equipment","Labor","Fuel","Insurance","Land Rent","Utilities","Repairs"],
    incCats:["Crop Sales","Government Payments","Crop Insurance","Custom Hire"],
    incDescs:(cat)=>`${CROPS[Math.floor(Math.random()*5)]} Sale — ${["Elevator","Forward Contract","Spot Market","Co-op"][Math.floor(Math.random()*4)]}`,
    expDescs:(cat,v)=>`${cat} — ${v}`,
    unit:"acres", metric:"crop",
    incRange:[20000,180000], expRange:[500,45000],
  },
  oil_gas: {
    vendors:["Halliburton","Schlumberger","Baker Hughes","Plains Midstream","ConocoPhillips","Devon Energy","US Silica","Weatherford Int'l","National Oilwell Varco","Core Laboratories","Liberty Energy","ProPetro","Cactus Inc","Select Water","Solaris Oilfield"],
    expCats:["Drilling Services","Lease Operating","Intangible Drilling Costs","Well Maintenance","Pipeline Fees","Frac Sand & Chemicals","Plugging & Abandonment","Severance Tax","Equipment Rental","Transportation","Environmental Compliance","Safety & Training","Land & Lease Costs","Workover Services","Compression"],
    incCats:["Royalty Income","Working Interest Revenue","Overriding Royalty","Mineral Lease Bonus","Gas Processing Revenue","NGL Sales"],
    incDescs:(cat)=>`${cat} — ${["Well #TX-"+Math.floor(Math.random()*9000+1000),"Section "+Math.floor(Math.random()*36+1)+" Block "+"ABCDEF"[Math.floor(Math.random()*6)],"JIB #"+Math.floor(Math.random()*900+100),"Basin Unit "+Math.floor(Math.random()*50+1)][Math.floor(Math.random()*4)]}`,
    expDescs:(cat,v)=>`${cat} — ${v}`,
    unit:"wells", metric:"production",
    incRange:[25000,320000], expRange:[2000,85000],
  },
  retail: {
    vendors:["Shopify","Square POS","UPS Logistics","FedEx Shipping","Stripe Payments","Meta Ads","Google Ads","Amazon Seller","Wholesale Depot","Packaging Plus","Retail Fixtures Inc","SecurityLink","CleanCo Services","SignWorks","Staff Solutions"],
    expCats:["Inventory/COGS","Shipping & Logistics","Payment Processing","Marketing & Ads","Rent","Payroll","POS System","Insurance","Utilities","Store Supplies","Returns & Refunds","Security","Cleaning","Signage","Software Subscriptions"],
    incCats:["In-Store Sales","Online Sales","Wholesale Revenue","Gift Card Revenue","Consignment Income","Seasonal Promotions"],
    incDescs:(cat)=>`${cat} — ${["Register #"+Math.floor(Math.random()*8+1),"Store #"+Math.floor(Math.random()*12+1),"Web Order Batch","Wholesale PO #"+Math.floor(Math.random()*9000+1000)][Math.floor(Math.random()*4)]}`,
    expDescs:(cat,v)=>`${cat} — ${v}`,
    unit:"locations", metric:"sales",
    incRange:[8000,95000], expRange:[500,35000],
  },
  construction: {
    vendors:["Caterpillar Financial","United Rentals","84 Lumber","HD Supply","Vulcan Materials","Martin Marietta","CEMEX","Sunbelt Rentals","Ferguson Enterprises","Hilti","Komatsu","Bobcat","BlueLine Rental","Rebar Supply","ConcreteWorks"],
    expCats:["Materials","Equipment Rental","Subcontractor","Labor/Payroll","Permits & Fees","Insurance","Fuel & Fleet","Concrete & Masonry","Electrical","Plumbing","HVAC","Safety Equipment","Waste Removal","Surveying","Bonding"],
    incCats:["Progress Billing","Final Payment","Retainage Release","Change Order Revenue","T&M Billing","Mobilization Fee"],
    incDescs:(cat)=>`${cat} — ${["Project #"+Math.floor(Math.random()*900+100),"Phase "+Math.floor(Math.random()*4+1),"Job Site "+["Alpha","Bravo","Cedar","Delta","Echo"][Math.floor(Math.random()*5)],"Contract #C-"+Math.floor(Math.random()*9000+1000)][Math.floor(Math.random()*4)]}`,
    expDescs:(cat,v)=>`${cat} — ${v}`,
    unit:"projects", metric:"billing",
    incRange:[35000,280000], expRange:[2000,75000],
  },
  manufacturing: {
    vendors:["Grainger","Fastenal","MSC Industrial","McMaster-Carr","Parker Hannifin","Honeywell","Siemens USA","Rockwell Automation","Lincoln Electric","3M Industrial","Dow Chemical","BASF","Mitsubishi Materials","Applied Industrial","Motion Industries"],
    expCats:["Raw Materials","Direct Labor","Machine Maintenance","Quality Control","Warehouse & Storage","Packaging","Shipping/Freight","Utilities/Energy","Safety & Compliance","Tooling","R&D","Waste Disposal","Equipment Depreciation","IT Systems","Training"],
    incCats:["Product Sales","Contract Manufacturing","OEM Revenue","Scrap/Surplus Sales","Licensing Revenue","Rush Order Premium"],
    incDescs:(cat)=>`${cat} — ${["PO #"+Math.floor(Math.random()*90000+10000),"Lot #"+String.fromCharCode(65+Math.floor(Math.random()*8))+"-"+Math.floor(Math.random()*999+1),"SKU Batch "+Math.floor(Math.random()*500+1),"Line "+Math.floor(Math.random()*6+1)+" Run"][Math.floor(Math.random()*4)]}`,
    expDescs:(cat,v)=>`${cat} — ${v}`,
    unit:"lines", metric:"output",
    incRange:[15000,220000], expRange:[1000,60000],
  },
  professional_services: {
    vendors:["Westlaw/Thomson Reuters","LexisNexis","Salesforce","HubSpot","Microsoft 365","Adobe Creative Cloud","Zoom","Regus/IWG","Robert Half","ADP Payroll","Clio","Smith.ai","FedEx Office","Kroll","Bloomberg Law"],
    expCats:["Payroll & Benefits","Office Lease","Software/SaaS","Professional Development","Insurance (E&O/Malpractice)","Marketing","Travel & Entertainment","Outsourced Services","IT Infrastructure","Office Supplies","Client Acquisition","Research & Data","Filing Fees","Continuing Education","Recruiting"],
    incCats:["Client Retainer","Hourly Billing","Project Fee","Success Fee","Consulting Revenue","Expert Witness Fee"],
    incDescs:(cat)=>`${cat} — ${["Matter #"+Math.floor(Math.random()*9000+1000),"Engagement "+String.fromCharCode(65+Math.floor(Math.random()*8))+"-"+Math.floor(Math.random()*99+1),"Client "+["Meridian Corp","Atlas Holdings","Vanguard Group","Summit LLC","Pinnacle Inc"][Math.floor(Math.random()*5)],"Inv #"+Math.floor(Math.random()*9000+1000)][Math.floor(Math.random()*4)]}`,
    expDescs:(cat,v)=>`${cat} — ${v}`,
    unit:"partners", metric:"billable hours",
    incRange:[5000,85000], expRange:[500,25000],
  },
};

// ============================================
// MULTI-INDUSTRY ENTITIES
// ============================================
const ENTS = [
  {id:"e1",name:"Richardson Family Farms",state:"Iowa",acres:12000,type:"Row Crops",industry:"agriculture",contact:"Jake Richardson",email:"jake@richardsonfarms.com",phone:"(515) 555-0142",status:"active",health:"good",lastWorked:"2h ago",assigned:"Sarah Chen",notes:"Year-end prep in progress",onboarded:"2023-03-15"},
  {id:"e2",name:"Permian Basin Energy Partners",state:"Texas",acres:0,type:"Upstream E&P",industry:"oil_gas",contact:"Derek Holt",email:"derek@permianbasin.com",phone:"(432) 555-0198",status:"active",health:"good",lastWorked:"1d ago",assigned:"Alex Richardson",notes:"JIB reconciliation in progress — 14 active wells",onboarded:"2023-06-01",wells:14,basins:["Permian","Delaware"]},
  {id:"e3",name:"Prairie Holdings LLC",state:"Kansas",acres:15000,type:"Grain & Livestock",industry:"agriculture",contact:"Tom & Linda Müller",email:"tom@prairieholdings.com",phone:"(785) 555-0233",status:"active",health:"good",lastWorked:"1d ago",assigned:"Sarah Chen",notes:"FSA report due Dec 31",onboarded:"2024-01-10"},
  {id:"e4",name:"Apex Contractors Group",state:"Colorado",acres:0,type:"Commercial GC",industry:"construction",contact:"Marcus Reeves",email:"marcus@apexcontractors.com",phone:"(303) 555-0312",status:"active",health:"attention",lastWorked:"4d ago",assigned:"Marcus Webb",notes:"3 active projects — progress billing due",onboarded:"2024-02-15",projects:3},
  {id:"e5",name:"Summit Retail Holdings",state:"Illinois",acres:0,type:"Multi-Location Retail",industry:"retail",contact:"Nina Patel",email:"nina@summitretail.com",phone:"(312) 555-0187",status:"active",health:"good",lastWorked:"12h ago",assigned:"Sarah Chen",notes:"12 locations — consolidated reporting",onboarded:"2024-05-01",locations:12},
  {id:"e6",name:"Ironworks Manufacturing",state:"Ohio",acres:0,type:"Precision Parts",industry:"manufacturing",contact:"Frank Kowalski",email:"frank@ironworksmfg.com",phone:"(216) 555-0421",status:"active",health:"critical",lastWorked:"9d ago",assigned:"Marcus Webb",notes:"Tax extension filed — raw materials audit needed",onboarded:"2023-11-20",lines:4},
  {id:"e7",name:"Harrington Law Group",state:"New York",acres:0,type:"Litigation & M&A",industry:"professional_services",contact:"Catherine Harrington",email:"catherine@harringtonlaw.com",phone:"(212) 555-0564",status:"active",health:"good",lastWorked:"6h ago",assigned:"Alex Richardson",notes:"Trust account reconciliation monthly",onboarded:"2024-08-10",partners:6},
  {id:"e8",name:"Heartland Organics",state:"Missouri",acres:3200,type:"Organic",industry:"agriculture",contact:"Priya Sharma",email:"priya@heartlandorganic.com",phone:"(573) 555-0312",status:"active",health:"critical",lastWorked:"8d ago",assigned:"Marcus Webb",notes:"Tax extension filed — needs full review",onboarded:"2024-06-20"},
];

// ============================================
// INDUSTRY-AWARE TRANSACTION GENERATOR
// ============================================
const makeTxns = () => {
  const out = [];
  let tid = 0;
  for (const ent of ENTS) {
    const ind = IND[ent.industry] || IND.agriculture;
    const count = 20 + Math.floor(Math.random() * 15); // 20-35 txns per entity
    for (let i = 0; i < count; i++) {
      const inc = Math.random() > 0.60;
      const m = Math.floor(Math.random() * 12), d = Math.floor(Math.random() * 28) + 1;
      const cat = inc
        ? ind.incCats[Math.floor(Math.random() * ind.incCats.length)]
        : ind.expCats[Math.floor(Math.random() * ind.expCats.length)];
      const v = ind.vendors[Math.floor(Math.random() * ind.vendors.length)];
      const desc = inc ? ind.incDescs(cat) : ind.expDescs(cat, v);
      const [minI, maxI] = ind.incRange;
      const [minE, maxE] = ind.expRange;
      out.push({
        id: `t${tid++}`,
        date: `2025-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        desc,
        amt: inc ? Math.floor(Math.random() * (maxI - minI) + minI) : -(Math.floor(Math.random() * (maxE - minE) + minE)),
        type: inc ? "income" : "expense",
        cat,
        eid: ent.id,
        ename: ent.name,
        crop: ent.industry === "agriculture" ? CROPS[Math.floor(Math.random() * 5)] : null,
        status: ["cleared", "cleared", "cleared", "pending", "reconciled"][Math.floor(Math.random() * 5)],
        ai: Math.floor(Math.random() * 15) + 85,
        field: ent.industry === "agriculture" ? `Field ${String.fromCharCode(65 + Math.floor(Math.random() * 8))}-${Math.floor(Math.random() * 20) + 1}`
          : ent.industry === "oil_gas" ? `Well #TX-${Math.floor(Math.random() * 9000 + 1000)}`
          : ent.industry === "construction" ? `Project #${Math.floor(Math.random() * 900 + 100)}`
          : ent.industry === "retail" ? `Store #${Math.floor(Math.random() * 12 + 1)}`
          : ent.industry === "manufacturing" ? `Line ${Math.floor(Math.random() * 6 + 1)}`
          : ent.industry === "professional_services" ? `Matter #${Math.floor(Math.random() * 9000 + 1000)}`
          : null,
        flagged: Math.random() > 0.93,
        notes: Math.random() > 0.78 ? ["Check PO number", "Recurring monthly", "Verify receipt", "Tax deductible", "Needs approval", "Disputed amount"][Math.floor(Math.random() * 6)] : null,
      });
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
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
  {name:"WTI Crude",sym:"CL",px:78.40,ch:+1.25,pct:+1.6,unit:"bbl",mo:"Mar '26",hist:[72.50,74.80,76.20,75.90,77.40,78.10,76.80,77.50,78.90,79.20,77.80,78.40]},
  {name:"Natural Gas",sym:"NG",px:3.12,ch:-0.08,pct:-2.5,unit:"mmBtu",mo:"Mar '26",hist:[2.80,2.95,3.10,3.25,3.40,3.20,3.05,2.90,3.00,3.15,3.08,3.12]},
];
const comH = MO.map((m,i)=>({month:m,corn:comP[0].hist[i],soybeans:comP[1].hist[i],wheat:comP[2].hist[i],crude:comP[5].hist[i],natgas:comP[6].hist[i]}));

const reports = [
  {id:"r1",name:"FSA Loan Compliance — Annual",st:"ready",type:"FSA",due:"2025-12-31",ent:"Richardson Family Farms",sz:"2.4 MB"},
  {id:"r2",name:"JIB Reconciliation — Q3 2025",st:"ready",type:"Oil & Gas",due:"2025-10-15",ent:"Permian Basin Energy Partners",sz:"3.8 MB"},
  {id:"r3",name:"Schedule F — Tax Return",st:"generating",type:"Tax",due:"2026-04-15",ent:"All Entities",sz:"—"},
  {id:"r4",name:"Depletion Schedule — 2025",st:"ready",type:"Oil & Gas",due:"2026-03-15",ent:"Permian Basin Energy Partners",sz:"1.6 MB"},
  {id:"r5",name:"Multi-Location P&L Consolidated",st:"ready",type:"Retail",due:"2025-12-31",ent:"Summit Retail Holdings",sz:"2.1 MB"},
  {id:"r6",name:"AIA Progress Billing — Project #312",st:"ready",type:"Construction",due:"2025-11-30",ent:"Apex Contractors Group",sz:"1.4 MB"},
  {id:"r7",name:"WIP Schedule & Job Costing",st:"ready",type:"Construction",due:"2025-12-15",ent:"Apex Contractors Group",sz:"980 KB"},
  {id:"r8",name:"COGS & Inventory Valuation",st:"ready",type:"Manufacturing",due:"2025-12-31",ent:"Ironworks Manufacturing",sz:"1.7 MB"},
  {id:"r9",name:"Trust Account Reconciliation",st:"ready",type:"Legal",due:"2025-11-30",ent:"Harrington Law Group",sz:"540 KB"},
  {id:"r10",name:"Royalty Owner Statements — Q4",st:"pending",type:"Oil & Gas",due:"2026-01-31",ent:"Permian Basin Energy Partners",sz:"—"},
];

const insights = [
  {type:"opp",title:"Optimal Sale Window",body:"Corn basis narrowing — sell 30% of inventory within 2 weeks for $0.12/bu premium.",val:"$48K"},
  {type:"warn",title:"Well Production Decline",body:"Permian Basin Well #TX-4421 production down 18% MoM. Workover may be needed.",val:"$92K"},
  {type:"opp",title:"Tax Strategy",body:"Apex Contractors: Accelerate equipment purchases before Dec 31 for Section 179 deduction.",val:"$67K"},
  {type:"opt",title:"Inventory Optimization",body:"Summit Retail: SKUs #1204–1218 have 90-day aging. Recommend markdown to clear $124K inventory.",val:"$124K"},
  {type:"warn",title:"Cost Escalation",body:"Ironworks raw materials up 22% YoY. Lock in Q1 2026 steel contracts now.",val:"$45K"},
  {type:"opp",title:"Billing Recovery",body:"Harrington Law: $84K in unbilled time entries older than 30 days. Send invoices immediately.",val:"$84K"},
];

const STAFF = [
  {id:"s1",name:"Alex Richardson",role:"Managing Partner",initials:"AR",color:"#6B7C4E"},
  {id:"s2",name:"Sarah Chen",role:"Senior Accountant",initials:"SC",color:"#5C8A8A"},
  {id:"s3",name:"Marcus Webb",role:"Tax Specialist",initials:"MW",color:"#C4A44E"},
];

const INIT_ACTIVITY = [
  {id:"ac1",eid:"e1",staff:"Sarah Chen",action:"Categorized 23 transactions",detail:"Auto-categorized with 94% confidence. 2 items flagged for review.",time:"2h ago",ts:Date.now()-7200000,type:"categorize"},
  {id:"ac2",eid:"e2",staff:"Alex Richardson",action:"Reconciled JIB statements",detail:"14 wells reconciled — $2.4M in working interest revenue verified. 0 discrepancies.",time:"4h ago",ts:Date.now()-14400000,type:"reconcile"},
  {id:"ac3",eid:"e3",staff:"Sarah Chen",action:"Reconciled bank statement",detail:"October statement — 34 transactions matched, 0 discrepancies.",time:"1d ago",ts:Date.now()-86400000,type:"reconcile"},
  {id:"ac4",eid:"e4",staff:"Marcus Webb",action:"Generated AIA billing",detail:"Progress Billing Application #7 for Project #312 — $284,000. Submitted to owner.",time:"2d ago",ts:Date.now()-172800000,type:"invoice"},
  {id:"ac5",eid:"e5",staff:"Sarah Chen",action:"Consolidated 12-location P&L",detail:"Monthly consolidation complete. Top performer: Store #7 (+18% MoM). Underperformer: Store #3 (-6%).",time:"12h ago",ts:Date.now()-43200000,type:"report"},
  {id:"ac6",eid:"e6",staff:"Marcus Webb",action:"Updated COGS & inventory valuation",detail:"Raw materials audit — $1.2M in WIP inventory. Steel costs up 22% QoQ flagged for review.",time:"3d ago",ts:Date.now()-259200000,type:"analysis"},
  {id:"ac7",eid:"e7",staff:"Alex Richardson",action:"Trust account reconciliation",detail:"IOLTA trust account balanced — $847,200 across 14 client matters. No exceptions.",time:"6h ago",ts:Date.now()-21600000,type:"reconcile"},
  {id:"ac8",eid:"e2",staff:"Sarah Chen",action:"Computed depletion schedule",detail:"Cost depletion for 14 wells — $312,000 total deduction. Percentage depletion comparison attached.",time:"1d ago",ts:Date.now()-90000000,type:"tax"},
  {id:"ac9",eid:"e1",staff:"Sarah Chen",action:"Generated Schedule F draft",detail:"2025 tax year Schedule F prepared. Estimated tax liability: $47,200.",time:"2h ago",ts:Date.now()-7500000,type:"report"},
  {id:"ac10",eid:"e8",staff:"Marcus Webb",action:"Flagged missing receipts",detail:"Priya — 34 uncategorized transactions totaling $67,400. Organic certification docs also needed.",time:"5d ago",ts:Date.now()-432000000,type:"note"},
];

// Utils
const fmt = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:0,maximumFractionDigits:0}).format(n);
const fmtD = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2}).format(n);
const fmtK = n => Math.abs(n)>=1e6?`$${(n/1e6).toFixed(1)}M`:Math.abs(n)>=1e3?`$${(n/1e3).toFixed(0)}K`:fmt(n);
const pc = n => `${n>=0?"+":""}${n.toFixed(1)}%`;

// Download helper that works in sandboxed iframes
const dlFile = (content, filename, type="text/csv") => {
  try {
    const blob = new Blob([content], {type});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 100);
  } catch(e) {
    // Fallback: open in new window
    try {
      const dataUri = `data:${type};charset=utf-8,` + encodeURIComponent(content);
      window.open(dataUri, '_blank');
    } catch(e2) {
      // Last resort: copy to clipboard
      try { navigator.clipboard.writeText(content); alert("Data copied to clipboard (download blocked by browser)"); }
      catch(e3) { alert("Download blocked by browser. Please use the standalone HTML file."); }
    }
  }
};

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
    copilot:<svg viewBox="0 0 24 24" {...p}><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>,
    predict:<svg viewBox="0 0 24 24" {...p}><path d="M2 20h20"/><path d="M5 20V8l4 4 3-8 4 6 4-7v17"/></svg>,
    dna:<svg viewBox="0 0 24 24" {...p}><path d="M2 15c6.667-6 13.333 0 20-6"/><path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993"/><path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993"/><path d="M17 6l-2.5-2.5"/><path d="M14 8l-1-1"/><path d="M7 18l2.5 2.5"/><path d="M10 16l1 1"/></svg>,
    radar:<svg viewBox="0 0 24 24" {...p}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4"/><path d="M12 18v4"/><path d="M2 12h4"/><path d="M18 12h4"/></svg>,
    send:<svg viewBox="0 0 24 24" {...p}><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
    brain:<svg viewBox="0 0 24 24" {...p}><path d="M9.5 2A5.5 5.5 0 005 7.5c0 .96.25 1.87.69 2.66"/><path d="M14.5 2A5.5 5.5 0 0120 7.5c0 .96-.25 1.87-.69 2.66"/><path d="M3 13a4 4 0 004 4h1"/><path d="M21 13a4 4 0 01-4 4h-1"/><path d="M12 22v-7"/><circle cx="12" cy="12" r="3"/></svg>,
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

const LedgerPage = ({C, txns:TXN, addTxn, editTxn, deleteTxn, setTxns, ents}) => {
  const [search,setSearch]=useState(""); const [fType,setFType]=useState("all"); const [fEnt,setFEnt]=useState("all"); const [fCat,setFCat]=useState("all");
  const [pg,setPg]=useState(1); const [exp,setExp]=useState(null); const pp=15;
  const [showAdd,setShowAdd]=useState(false);
  const [editId,setEditId]=useState(null);
  const [editForm,setEditForm]=useState({});
  const [toast,setToast]=useState(null);
  const [selected,setSelected]=useState(new Set());
  const emptyForm = {date:new Date().toISOString().split("T")[0],desc:"",amt:"",type:"expense",cat:EXCAT[0],eid:ents[0].id,crop:CROPS[0],field:"Field A-1",status:"pending",notes:""};
  const [form,setForm]=useState(emptyForm);
  const sel={padding:"8px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:12,fontFamily:"inherit",outline:"none",background:C.card,color:C.heading,cursor:"pointer"};

  const handleAdd = () => {
    if(!form.desc||!form.amt) return;
    const ent = ents.find(e=>e.id===form.eid);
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

    {/* Edit Transaction Modal */}
    {editId&&<div style={{position:"fixed",inset:0,zIndex:200,display:"flex",alignItems:"center",justifyContent:"center"}} onClick={()=>setEditId(null)}>
      <div style={{position:"absolute",inset:0,background:"rgba(0,0,0,0.4)",backdropFilter:"blur(4px)"}}/>
      <div onClick={e=>e.stopPropagation()} style={{position:"relative",width:500,background:C.card,border:`1px solid ${C.border}`,borderRadius:18,boxShadow:"0 24px 80px rgba(0,0,0,0.2)",animation:"fadeIn 0.25s ease"}}>
        <div style={{padding:"22px 28px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:20,fontWeight:600,color:C.black}}>Edit Transaction</div>
          <button onClick={()=>setEditId(null)} style={{background:"none",border:"none",cursor:"pointer",color:C.subtle,padding:4}}><I n="x" s={18}/></button>
        </div>
        <div style={{padding:"24px 28px",display:"flex",flexDirection:"column",gap:16}}>
          <div><label style={labelSt}>Description</label><input value={editForm.desc||""} onChange={e=>setEditForm({...editForm,desc:e.target.value})} style={inputSt}/></div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
            <div><label style={labelSt}>Amount ($)</label><input type="number" value={editForm.amt||""} onChange={e=>setEditForm({...editForm,amt:e.target.value})} style={{...inputSt,fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600}}/></div>
            <div><label style={labelSt}>Category</label><select value={editForm.cat||""} onChange={e=>setEditForm({...editForm,cat:e.target.value})} style={{...inputSt,cursor:"pointer"}}>
              <option value="Crop Sales">Crop Sales</option>{EXCAT.map(c=><option key={c} value={c}>{c}</option>)}
            </select></div>
          </div>
          <div><label style={labelSt}>Status</label><select value={editForm.status||""} onChange={e=>setEditForm({...editForm,status:e.target.value})} style={{...inputSt,cursor:"pointer"}}>
            {["pending","cleared","reconciled"].map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
          </select></div>
          <div><label style={labelSt}>Notes</label><textarea value={editForm.notes||""} onChange={e=>setEditForm({...editForm,notes:e.target.value})} rows={2} style={{...inputSt,resize:"vertical"}}/></div>
        </div>
        <div style={{padding:"18px 28px",borderTop:`1px solid ${C.border}`,display:"flex",justifyContent:"flex-end",gap:10}}>
          <button onClick={()=>setEditId(null)} style={{padding:"10px 22px",borderRadius:100,border:`1px solid ${C.border}`,background:C.card,fontSize:13,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading}}>Cancel</button>
          <button onClick={()=>{const t=TXN.find(tx=>tx.id===editId);if(t){const newAmt=t.type==="income"?Math.abs(parseFloat(editForm.amt)):-Math.abs(parseFloat(editForm.amt));setTxns(prev=>prev.map(tx=>tx.id===editId?{...tx,desc:editForm.desc,amt:newAmt,cat:editForm.cat,status:editForm.status,notes:editForm.notes}:tx));}setEditId(null);setToast("✓ Transaction updated");setTimeout(()=>setToast(null),2500);}} style={{padding:"10px 28px",borderRadius:100,border:"none",fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer",background:C.olive,color:"#fff"}}>Save Changes</button>
        </div>
      </div>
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
              {ents.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}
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
              {form.type==="income"?(IND[ents?.find(e=>e.id===form.eid)?.industry]||IND.agriculture).incCats.map(c=><option key={c} value={c}>{c}</option>):(IND[ents?.find(e=>e.id===form.eid)?.industry]||IND.agriculture).expCats.map(c=><option key={c} value={c}>{c}</option>)}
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
      <select value={fEnt} onChange={e=>{setFEnt(e.target.value);setPg(1);}} style={sel}><option value="all">All Entities</option>{ents.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select>
      <select value={fCat} onChange={e=>{setFCat(e.target.value);setPg(1);}} style={sel}><option value="all">All Categories</option><option value="Crop Sales">Crop Sales</option>{EXCAT.map(c=><option key={c} value={c}>{c}</option>)}</select>
      <button onClick={()=>setShowAdd(true)} style={{display:"inline-flex",alignItems:"center",gap:5,padding:"8px 16px",background:C.olive,color:"#fff",border:"none",borderRadius:100,fontSize:12,fontWeight:600,fontFamily:"inherit",cursor:"pointer",transition:"all 0.2s"}}><I n="plus" s={13}/> Add New</button>
      <button onClick={()=>{const hdr="Date,Description,Entity,Crop,Field,Category,Status,Amount\n";const rows=fil.map(t=>`${t.date},"${t.desc}","${t.ename}",${t.crop},${t.field},${t.cat},${t.status},${t.amt}`).join("\n");dlFile(hdr+rows,`agrovia-export-${new Date().toISOString().split("T")[0]}.csv`);setToast("✓ Exported "+fil.length+" transactions to CSV");setTimeout(()=>setToast(null),3000);}} style={{display:"inline-flex",alignItems:"center",gap:5,padding:"8px 16px",background:C.heading,color:C.bg,border:"none",borderRadius:100,fontSize:12,fontWeight:500,fontFamily:"inherit",cursor:"pointer"}}><I n="download" s={13}/> Export CSV</button>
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
                <button onClick={(ev)=>{ev.stopPropagation();setEditId(t.id);setEditForm({desc:t.desc,cat:t.cat,amt:Math.abs(t.amt),status:t.status,notes:t.notes||""});}} style={{padding:"5px 12px",borderRadius:100,border:`1px solid ${C.olive}`,background:C.greenM,fontSize:11.5,fontFamily:"inherit",cursor:"pointer",color:C.olive,fontWeight:600}}>Edit</button>
                <button onClick={(ev)=>{ev.stopPropagation();setTxns(prev=>prev.map(tx=>tx.id===t.id?{...tx,flagged:!tx.flagged}:tx));setToast(t.flagged?"Flag removed":"Transaction flagged");setTimeout(()=>setToast(null),2500);}} style={{padding:"5px 12px",borderRadius:100,border:`1px solid ${t.flagged?C.olive:C.red}`,background:t.flagged?C.greenM:C.redM,fontSize:11.5,fontFamily:"inherit",cursor:"pointer",color:t.flagged?C.olive:C.red,fontWeight:600}}>{t.flagged?"Unflag":"Flag"}</button>
                <button onClick={(ev)=>{ev.stopPropagation();if(confirm("Delete this transaction?")){setTxns(prev=>prev.filter(tx=>tx.id!==t.id));setExp(null);setToast("Transaction deleted");setTimeout(()=>setToast(null),2500);}}} style={{padding:"5px 12px",borderRadius:100,border:`1px solid ${C.red}`,background:"transparent",fontSize:11.5,fontFamily:"inherit",cursor:"pointer",color:C.red}}>Delete</button>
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
        <button onClick={()=>alert("New compliance report wizard — Select entity and report type")} style={{display:"inline-flex",alignItems:"center",gap:5,padding:"7px 16px",background:C.heading,color:C.bg,border:"none",borderRadius:100,fontSize:12,fontWeight:500,fontFamily:"inherit",cursor:"pointer"}}><I n="plus" s={13}/> New</button>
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
            {(r.st==="ready"||r.st==="archived")&&<button onClick={()=>alert("Downloading: "+r.name+" ("+r.sz+")")} style={{display:"inline-flex",alignItems:"center",gap:3,padding:"4px 10px",borderRadius:100,border:`1px solid ${C.border}`,background:C.card,fontSize:11,fontFamily:"inherit",cursor:"pointer",color:C.heading}}><I n="download" s={11}/></button>}
            {r.st!=="archived"&&<button onClick={()=>go(r.id)} style={{display:"inline-flex",alignItems:"center",gap:3,padding:"4px 10px",borderRadius:100,border:`1px solid ${C.border}`,background:C.card,fontSize:11,fontFamily:"inherit",cursor:"pointer",color:C.heading}}><I n="refresh" s={11}/></button>}
            <button onClick={()=>alert("Preview: "+r.name+"\n\nReport Status: "+r.st+"\nEntity: "+r.ent+"\nDue: "+r.due)} style={{display:"inline-flex",alignItems:"center",padding:"4px 8px",borderRadius:100,border:`1px solid ${C.border}`,background:C.card,fontSize:11,fontFamily:"inherit",cursor:"pointer",color:C.subtle}}><I n="eye" s={11}/></button>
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

const EntPage = ({C, txns:TXN, ents, addEnt}) => {
  const [sel,setSel]=useState(null);
  const [showAdd,setShowAdd]=useState(false);
  const emptyEnt = {name:"",state:"",acres:"",type:"",industry:"agriculture"};
  const [form,setForm]=useState(emptyEnt);
  const upd = (k,v) => setForm(p=>({...p,[k]:v}));
  const canSave = form.name.trim() && form.state.trim();

  const indTypes={agriculture:["Row Crops","Mixed","Grain & Livestock","Dairy","Livestock","Organic","Timber"],oil_gas:["Upstream E&P","Midstream","Downstream","Royalty Owner","Mineral Rights"],retail:["Multi-Location","E-Commerce","Franchise","Boutique","Wholesale"],construction:["General Contractor","Specialty Trade","Heavy Civil","Residential","Commercial"],manufacturing:["Discrete","Process","Job Shop","Continuous","Batch"],professional_services:["Law Firm","CPA Firm","Consulting","Architecture","Engineering"]};
  const indLabels={agriculture:"🌾 Agriculture",oil_gas:"⛽ Oil, Gas & Energy",retail:"🏪 Retail & E-Commerce",construction:"🏗️ Construction",manufacturing:"🏭 Manufacturing",professional_services:"⚖️ Professional Services"};
  const indMetricLabel={agriculture:"Total Acres",oil_gas:"Active Wells",retail:"Locations",construction:"Active Projects",manufacturing:"Production Lines",professional_services:"Partners"};

  const handleAdd = () => {
    const typeDefault = (indTypes[form.industry]||["General"])[0];
    const newEnt = {id:`e${Date.now()}`,name:form.name.trim(),state:form.state.trim(),acres:form.industry==="agriculture"?Number(form.acres||0):0,type:form.type||typeDefault,industry:form.industry,status:"onboarding",health:"new",lastWorked:"Just now",assigned:"Alex Richardson",notes:"New client — setup in progress",onboarded:new Date().toISOString().split("T")[0],wells:form.industry==="oil_gas"?Number(form.acres||0):0,locations:form.industry==="retail"?Number(form.acres||0):0,projects:form.industry==="construction"?Number(form.acres||0):0,lines:form.industry==="manufacturing"?Number(form.acres||0):0,partners:form.industry==="professional_services"?Number(form.acres||0):0};
    addEnt(newEnt);
    setForm(emptyEnt);
    setShowAdd(false);
  };

  const es = ents.map(e=>{const tx=TXN.filter(t=>t.eid===e.id);const inc=tx.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0),exp=Math.abs(tx.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));
    return{...e,inc,exp,net:inc-exp,cnt:tx.length,margin:inc>0?((inc-exp)/inc*100):0};});
  const det = sel ? es.find(e=>e.id===sel) : null;

  const inp = {width:"100%",padding:"10px 14px",border:`1px solid ${C.border}`,borderRadius:10,fontSize:13.5,fontFamily:"inherit",background:C.card,color:C.heading,transition:"border 0.2s"};
  const lbl = {fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:5,display:"block"};

  return <div style={{display:"flex",flexDirection:"column",gap:18}}>
    {/* Header with Add button */}
    <div style={{display:"flex",justifyContent:"flex-end"}}>
      <button onClick={()=>setShowAdd(true)} style={{display:"inline-flex",alignItems:"center",gap:7,padding:"10px 20px",background:C.olive,color:"#fff",border:"none",borderRadius:100,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer",boxShadow:`0 2px 8px rgba(107,124,78,0.3)`}}>
        <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        New Entity
      </button>
    </div>

    {/* Entity Cards Grid */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16}}>
      {es.map(e=><div key={e.id} onClick={()=>setSel(e.id)} style={{background:C.card,border:sel===e.id?`2px solid ${C.olive}`:`1px solid ${C.border}`,borderRadius:14,padding:22,cursor:"pointer",boxShadow:C.shadow,transition:"all 0.2s"}}
        onMouseEnter={ev=>{ev.currentTarget.style.boxShadow=C.shadowH;ev.currentTarget.style.transform="translateY(-3px)";}} onMouseLeave={ev=>{ev.currentTarget.style.boxShadow=C.shadow;ev.currentTarget.style.transform="translateY(0)";}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
          <div><div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600,color:C.black}}>{e.name}</div>
            <div style={{fontSize:12,color:C.subtle,marginTop:2}}>{e.state} · {e.industry==="agriculture"?`${(e.acres||0).toLocaleString()} ac`:e.industry==="oil_gas"?`${e.wells||0} wells`:e.industry==="retail"?`${e.locations||0} locations`:e.industry==="construction"?`${e.projects||0} projects`:e.industry==="manufacturing"?`${e.lines||0} prod lines`:e.industry==="professional_services"?`${e.partners||0} partners`:`${(e.acres||0).toLocaleString()} ac`} · {e.type}</div></div>
          <div style={{position:"relative",display:"flex",alignItems:"center",justifyContent:"center"}}><Ring val={Math.max(0,e.margin)} size={46} sw={3.5} color={e.margin>=0?C.olive:C.red} C={C}/><span style={{position:"absolute",fontSize:9,fontWeight:700,color:C.heading}}>{e.margin.toFixed(0)}%</span></div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,paddingTop:12,borderTop:`1px solid ${C.border}`}}>
          {[["Revenue",fmt(e.inc),C.olive],["Expenses",fmt(e.exp),C.heading],["Net",fmt(e.net),e.net>=0?C.olive:C.red]].map(([l,v,co])=>
            <div key={l}><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:3}}>{l}</div><div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:16,fontWeight:600,color:co}}>{v}</div></div>)}
        </div>
      </div>)}
    </div>

    {/* Detail panel */}
    {det&&<div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,overflow:"hidden"}}>
      <div style={{padding:"18px 22px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div><div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:19,fontWeight:600,color:C.black}}>{det.name}</div><div style={{fontSize:12.5,color:C.subtle,marginTop:2}}>{det.state} · {det.industry==="agriculture"?`${(det.acres||0).toLocaleString()} acres`:det.industry==="oil_gas"?`${det.wells||0} wells`:det.industry==="retail"?`${det.locations||0} locations`:det.industry==="construction"?`${det.projects||0} projects`:det.industry==="manufacturing"?`${det.lines||0} production lines`:det.industry==="professional_services"?`${det.partners||0} partners`:`${(det.acres||0).toLocaleString()} acres`} · {det.type}</div></div>
        <button onClick={()=>{const tx=TXN.filter(t=>t.eid===det.id);const hdr="Date,Description,Category,Crop,Amount\n";const rows=tx.map(t=>`${t.date},"${t.desc}",${t.cat},${t.crop},${t.amt}`).join("\n");dlFile(hdr+rows,`${det.name.replace(/\s/g,"-")}-export.csv`);}} style={{display:"inline-flex",alignItems:"center",gap:5,padding:"8px 16px",background:C.heading,color:C.bg,border:"none",borderRadius:100,fontSize:12,fontWeight:500,fontFamily:"inherit",cursor:"pointer"}}><I n="download" s={13}/> Export CSV</button>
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

    {/* Add New Entity Modal */}
    {showAdd&&<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:9999}} onClick={()=>setShowAdd(false)}>
      <div onClick={e=>e.stopPropagation()} style={{background:C.card,borderRadius:18,width:520,maxWidth:"92vw",boxShadow:"0 25px 60px rgba(0,0,0,0.18)",overflow:"hidden",animation:"fadeIn 0.2s ease"}}>
        {/* Modal Header */}
        <div style={{padding:"20px 24px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:34,height:34,borderRadius:10,background:C.oliveM,display:"flex",alignItems:"center",justifyContent:"center"}}><I n="entities" s={17} style={{color:C.olive}}/></div>
            <div><div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:19,fontWeight:600,color:C.black}}>New Entity</div>
              <div style={{fontSize:11.5,color:C.subtle}}>Add a new client entity</div></div>
          </div>
          <button onClick={()=>setShowAdd(false)} style={{width:30,height:30,borderRadius:8,border:`1px solid ${C.border}`,background:C.bg2,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:C.subtle}}><svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2}><path d="M18 6L6 18M6 6l12 12"/></svg></button>
        </div>
        {/* Modal Body */}
        <div style={{padding:"22px 24px",display:"flex",flexDirection:"column",gap:16}}>
          <div>
            <label style={lbl}>Industry *</label>
            <select value={form.industry} onChange={e=>{upd("industry",e.target.value);upd("type","");}} style={{...inp,cursor:"pointer"}}>
              {Object.entries(indLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label style={lbl}>Entity Name *</label>
            <input value={form.name} onChange={e=>upd("name",e.target.value)} placeholder={form.industry==="agriculture"?"e.g. Sunrise Valley Farms LLC":form.industry==="oil_gas"?"e.g. Permian Basin Energy Partners":form.industry==="retail"?"e.g. Summit Retail Holdings":"e.g. Company Name LLC"} style={inp}/>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
            <div>
              <label style={lbl}>State *</label>
              <input value={form.state} onChange={e=>upd("state",e.target.value)} placeholder="e.g. Iowa" style={inp}/>
            </div>
            <div>
              <label style={lbl}>{indMetricLabel[form.industry]||"Size"}</label>
              <input type="number" value={form.acres} onChange={e=>upd("acres",e.target.value)} placeholder={form.industry==="agriculture"?"e.g. 5000":form.industry==="oil_gas"?"e.g. 14":"e.g. 5"} style={inp}/>
            </div>
          </div>
          <div>
            <label style={lbl}>Operation Type</label>
            <select value={form.type} onChange={e=>upd("type",e.target.value)} style={{...inp,cursor:"pointer"}}>
              <option value="">Select type...</option>
              {(indTypes[form.industry]||[]).map(t=>
                <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        {/* Modal Footer */}
        <div style={{padding:"16px 24px 20px",borderTop:`1px solid ${C.border}`,display:"flex",justifyContent:"flex-end",gap:10}}>
          <button onClick={()=>setShowAdd(false)} style={{padding:"10px 20px",background:"transparent",border:`1px solid ${C.border}`,borderRadius:100,fontSize:13,fontWeight:500,color:C.text,fontFamily:"inherit",cursor:"pointer"}}>Cancel</button>
          <button disabled={!canSave} onClick={handleAdd} style={{padding:"10px 24px",background:canSave?C.olive:C.muted,color:"#fff",border:"none",borderRadius:100,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:canSave?"pointer":"not-allowed",opacity:canSave?1:0.6,boxShadow:canSave?`0 2px 8px rgba(107,124,78,0.3)`:"none",transition:"all 0.2s"}}>
            <span style={{display:"inline-flex",alignItems:"center",gap:6}}>
              <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Create Entity
            </span>
          </button>
        </div>
      </div>
    </div>}
  </div>;
};

// === AI FINANCIAL COPILOT ===
const CopilotPage = ({C, txns, ents, apiKey}) => {
  const [msgs,setMsgs]=useState([
    {role:"ai",text:"Welcome to **Agrovia AI**. I analyze your clients' financial data in real-time.\n\nTry asking:\n• \"Which client is most profitable?\"\n• \"Show me expense breakdown\"\n• \"Schedule F tax estimate\"\n• \"Cash flow forecast\"\n• \"Which clients need attention?\"",ts:"Just now"},
  ]);
  const [input,setInput]=useState("");
  const [typing,setTyping]=useState(false);
  const [localKey, setLocalKey] = useState(apiKey||"");

  const buildContext = () => {
    const totI = txns.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);
    const totE = Math.abs(txns.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));
    return `You are a financial assistant for an agricultural CPA firm using Agrovia software. 
Here is the current data snapshot:
- Total clients: ${ents.length} (${ents.map(e=>e.name).join(", ")})
- Total transactions: ${txns.length}
- Total revenue: $${totI.toLocaleString()}
- Total expenses: $${totE.toLocaleString()}  
- Net income: $${(totI-totE).toLocaleString()}
- Top crops: ${CROPS.join(", ")}
- Expense categories: ${[...new Set(txns.map(t=>t.cat))].filter(Boolean).join(", ")}

Client details:
${ents.map(e=>{const ct=txns.filter(t=>t.eid===e.id);const inc=ct.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);const exp=Math.abs(ct.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));return `- ${e.name} (${e.state}, ${e.industry||"agriculture"}, ${e.type}): Revenue $${inc.toLocaleString()}, Expenses $${exp.toLocaleString()}, Health: ${e.health}`;}).join("\n")}

Be concise, data-driven, and reference specific numbers from the data. Format with markdown bold for emphasis. Keep answers under 150 words.`;
  };

  const send = async () => {
    if(!input.trim()) return;
    const userMsg = input;
    setMsgs(p=>[...p,{role:"user",text:userMsg,ts:"Now"}]);
    setInput(""); setTyping(true);

    if (!localKey.trim()) {
      // Smart canned responses with real data analysis
      const q = userMsg.toLowerCase();
      setTimeout(()=>{
        let resp;
        if(q.includes("profit")||q.includes("margin")||q.includes("most profitable")) {
          const byC=CROPS.map(cr=>{const inc=txns.filter(t=>t.type==="income"&&t.crop===cr).reduce((s,t)=>s+t.amt,0);const exp=Math.abs(txns.filter(t=>t.type==="expense"&&t.crop===cr).reduce((s,t)=>s+t.amt,0));return{crop:cr,profit:inc-exp,margin:inc>0?((inc-exp)/inc*100):0};}).sort((a,b)=>b.margin-a.margin);
          resp=`**Profit by Crop:**\n\n${byC.map((c,i)=>`${i+1}. **${c.crop}** — ${c.margin.toFixed(1)}% margin (${fmt(c.profit)})`).join("\n")}\n\n💡 **${byC[0].crop}** is your top performer at **${byC[0].margin.toFixed(1)}%** margin. Consider increasing acreage allocation next season.`;
        } else if(q.includes("vendor")||q.includes("spend")||q.includes("cost")||q.includes("expense")) {
          const byV={};txns.filter(t=>t.type==="expense").forEach(t=>{const v=t.desc.split(" — ")[1]||t.desc.split(" ")[0];byV[v]=(byV[v]||0)+Math.abs(t.amt);});const sorted=Object.entries(byV).sort((a,b)=>b[1]-a[1]).slice(0,7);
          const total=sorted.reduce((s,[,a])=>s+a,0);
          resp=`**Top Vendors by Spend:**\n\n${sorted.map(([v,a],i)=>`${i+1}. **${v}** — ${fmt(a)} (${(a/total*100).toFixed(1)}%)`).join("\n")}\n\n💡 Your top 3 vendors account for **${((sorted.slice(0,3).reduce((s,[,a])=>s+a,0)/total)*100).toFixed(0)}%** of total spend. Consider negotiating volume discounts.`;
        } else if(q.includes("client")||q.includes("attention")||q.includes("health")||q.includes("need")) {
          const byE=ents.map(e=>{const ct=txns.filter(t=>t.eid===e.id);const inc=ct.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);const exp=Math.abs(ct.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));const pend=ct.filter(t=>t.status==="pending").length;const flag=ct.filter(t=>t.flagged).length;return{...e,inc,exp,net:inc-exp,margin:inc>0?((inc-exp)/inc*100):0,pend,flag};});
          const critical=byE.filter(e=>e.health==="critical"||e.pend>20);
          const attention=byE.filter(e=>e.health==="attention");
          resp=`**Client Health Summary:**\n\n${critical.length>0?`🔴 **Critical:** ${critical.map(e=>`${e.name} (${e.pend} pending, ${e.flag} flagged)`).join(", ")}\n\n`:""}${attention.length>0?`🟡 **Needs Attention:** ${attention.map(e=>e.name).join(", ")}\n\n`:""}**All Clients by Revenue:**\n${byE.sort((a,b)=>b.inc-a.inc).map((e,i)=>`${i+1}. **${e.name}** — ${fmt(e.inc)} revenue, ${e.margin.toFixed(1)}% margin`).join("\n")}\n\n💡 ${critical.length>0?`Focus on **${critical[0].name}** first — they have the most pending items.`:"All clients in good standing!"}`;
        } else if(q.includes("schedule f")||q.includes("tax")||q.includes("deduction")) {
          const totI=txns.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);const totE=Math.abs(txns.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));const net=totI-totE;
          const byCat={};txns.filter(t=>t.type==="expense").forEach(t=>{byCat[t.cat]=(byCat[t.cat]||0)+Math.abs(t.amt);});const sorted=Object.entries(byCat).sort((a,b)=>b[1]-a[1]).slice(0,5);
          resp=`**Schedule F Tax Estimate:**\n\n📊 **Gross Farm Income:** ${fmt(totI)}\n📊 **Total Deductions:** ${fmt(totE)}\n📊 **Net Farm Profit:** ${fmt(net)}\n\n**Top Deductible Categories:**\n${sorted.map(([c,a],i)=>`${i+1}. ${c}: ${fmt(a)}`).join("\n")}\n\n💡 **Tip:** Consider prepaying 2026 seed/fertilizer before year-end to reduce taxable income by up to **${fmt(Math.min(totE*0.15,50000))}**. Section 179 equipment deductions may also apply.`;
        } else if(q.includes("compare")||q.includes("vs")||q.includes("versus")) {
          const byE=ents.map(e=>{const ct=txns.filter(t=>t.eid===e.id);const inc=ct.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);const exp=Math.abs(ct.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));return{...e,inc,exp,net:inc-exp,margin:inc>0?((inc-exp)/inc*100):0,txCnt:ct.length};}).sort((a,b)=>b.margin-a.margin);
          resp=`**Client Comparison:**\n\n| Client | Revenue | Expenses | Net | Margin |\n${byE.map(e=>`| **${e.name}** | ${fmt(e.inc)} | ${fmt(e.exp)} | ${fmt(e.net)} | ${e.margin.toFixed(1)}% |`).join("\n")}\n\n🏆 **Top Performer:** ${byE[0].name} at ${byE[0].margin.toFixed(1)}% margin\n⚠️ **Lowest Margin:** ${byE[byE.length-1].name} at ${byE[byE.length-1].margin.toFixed(1)}%`;
        } else if(q.includes("cash flow")||q.includes("forecast")||q.includes("predict")) {
          const monthly={};txns.forEach(t=>{const m=t.date.slice(0,7);if(!monthly[m])monthly[m]={inc:0,exp:0};if(t.type==="income")monthly[m].inc+=t.amt;else monthly[m].exp+=Math.abs(t.amt);});
          const months=Object.entries(monthly).sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);
          const avgInc=months.reduce((s,[,d])=>s+d.inc,0)/months.length;const avgExp=months.reduce((s,[,d])=>s+d.exp,0)/months.length;
          resp=`**Cash Flow Analysis (Last 6 Months):**\n\n${months.map(([m,d])=>`**${m}:** Income ${fmt(d.inc)} | Expenses ${fmt(d.exp)} | Net ${fmt(d.inc-d.exp)}`).join("\n")}\n\n📈 **Avg Monthly Income:** ${fmt(avgInc)}\n📉 **Avg Monthly Expenses:** ${fmt(avgExp)}\n💰 **Avg Monthly Net:** ${fmt(avgInc-avgExp)}\n\n💡 Based on seasonal patterns, expect higher expenses in spring (seed/fertilizer) and higher income in fall (harvest sales).`;
        } else if(q.includes("categoriz")||q.includes("uncategoriz")||q.includes("pending")) {
          const pending=txns.filter(t=>t.status==="pending").length;const flagged=txns.filter(t=>t.flagged).length;const total=txns.length;
          resp=`**Transaction Status:**\n\n✅ **Total Transactions:** ${total}\n⏳ **Pending Review:** ${pending} (${(pending/total*100).toFixed(1)}%)\n🚩 **Flagged:** ${flagged}\n✓ **Categorized:** ${total-pending}\n\n💡 You have **${pending}** transactions awaiting review. Run AI Auto-Categorize to process them — typically achieves **94%+ accuracy** on agricultural transactions.`;
        } else {
          const totI=txns.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);const totE=Math.abs(txns.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));
          resp=`**Agrovia AI** — here's what I can analyze:\n\n📊 **"Show me profit by crop"** — margin analysis per crop\n👥 **"Which clients need attention?"** — health scoring\n💰 **"Show me expense breakdown"** — vendor & category analysis\n📋 **"Schedule F tax estimate"** — tax liability calculation\n🔄 **"Compare all clients"** — side-by-side comparison\n📈 **"Cash flow forecast"** — monthly trends\n⏳ **"Pending transactions"** — workflow status\n\n**Quick Stats:** ${ents.length} clients · ${fmt(totI)} revenue · ${fmt(totE)} expenses · ${fmt(totI-totE)} net\n\n💡 *For live AI-powered answers, add your Anthropic API key above.*`;
        }
        setMsgs(p=>[...p,{role:"ai",text:resp,ts:"Now"}]); setTyping(false);
      },800);
      return;
    }

    // Real Claude API call
    try {
      const history = msgs.filter(m=>m.role).slice(-8).map(m=>({role:m.role==="ai"?"assistant":"user",content:m.text}));
      history.push({role:"user",content:userMsg});
      
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST",
        headers:{"Content-Type":"application/json","x-api-key":localKey.trim(),"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
        body:JSON.stringify({model:"claude-haiku-4-5-20251001",max_tokens:512,system:buildContext(),messages:history}),
      });
      if(!resp.ok) throw new Error(`API error ${resp.status}`);
      const data = await resp.json();
      const text = data.content?.[0]?.text || "Sorry, I couldn't generate a response.";
      setMsgs(p=>[...p,{role:"ai",text,ts:"Now"}]);
    } catch(err) {
      setMsgs(p=>[...p,{role:"ai",text:`⚠ ${err.message}. Check your API key or try again.`,ts:"Now"}]);
    }
    setTyping(false);
  };

  const suggestions = ["Which client is most profitable?","Show me expense breakdown by category","What's my Schedule F tax liability estimate?","Which clients need attention?","Compare Richardson Farms vs Prairie Holdings"];

  return <div style={{display:"flex",flexDirection:"column",height:"calc(100vh - 120px)",gap:0}}>
    {!localKey && <div style={{background:C.goldM,border:`1px solid rgba(196,164,78,0.2)`,borderRadius:10,padding:"10px 16px",marginBottom:12,display:"flex",alignItems:"center",gap:10}}>
      <span style={{fontSize:14}}>🔑</span>
      <input type="password" value={localKey} onChange={e=>setLocalKey(e.target.value)} placeholder="Paste Anthropic API key for live AI chat (sk-ant-...)" style={{flex:1,padding:"6px 10px",border:`1px solid ${C.border}`,borderRadius:6,fontSize:11,fontFamily:"monospace",background:C.card,color:C.heading,outline:"none"}}/>
      <span style={{fontSize:10,color:C.subtle}}>Optional — canned answers without key</span>
    </div>}
    <div style={{flex:1,background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,display:"flex",flexDirection:"column",overflow:"hidden"}}>
      <div style={{padding:"16px 22px",borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:10}}>
        <div style={{width:32,height:32,borderRadius:10,background:`linear-gradient(135deg,${C.olive},${C.gold})`,display:"flex",alignItems:"center",justifyContent:"center",color:"white"}}><I n="zap" s={16}/></div>
        <div><div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:16,fontWeight:600}}>Agrovia AI</div><div style={{fontSize:11,color:C.subtle}}>{localKey?"Powered by Claude · Live":"Smart analysis · Add API key for live AI"}</div></div>
        <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:5}}><div style={{width:6,height:6,borderRadius:"50%",background:localKey?"#4CAF50":C.muted}}/><span style={{fontSize:11,color:C.subtle}}>{localKey?"Live":"Offline"}</span></div>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:22,display:"flex",flexDirection:"column",gap:16}}>
        {msgs.map((m,i)=><div key={i} style={{display:"flex",gap:12,alignItems:m.role==="user"?"flex-end":"flex-start",flexDirection:m.role==="user"?"row-reverse":"row"}}>
          {m.role==="ai"&&<div style={{width:28,height:28,borderRadius:8,background:`linear-gradient(135deg,${C.olive},${C.gold})`,display:"flex",alignItems:"center",justifyContent:"center",color:"white",flexShrink:0}}><I n="zap" s={13}/></div>}
          <div style={{maxWidth:"75%",padding:"14px 18px",borderRadius:m.role==="user"?"14px 14px 4px 14px":"14px 14px 14px 4px",background:m.role==="user"?C.olive:C.bg2,color:m.role==="user"?"white":C.heading,fontSize:13,lineHeight:1.7,whiteSpace:"pre-line",border:m.role==="ai"?`1px solid ${C.border}`:"none"}}>
            {m.text.split("**").map((part,j)=>j%2===1?<strong key={j}>{part}</strong>:part)}
          </div>
        </div>)}
        {typing&&<div style={{display:"flex",gap:12,alignItems:"flex-start"}}>
          <div style={{width:28,height:28,borderRadius:8,background:`linear-gradient(135deg,${C.olive},${C.gold})`,display:"flex",alignItems:"center",justifyContent:"center",color:"white",flexShrink:0}}><I n="zap" s={13}/></div>
          <div style={{padding:"14px 18px",borderRadius:"14px 14px 14px 4px",background:C.bg2,border:`1px solid ${C.border}`,display:"flex",gap:4}}>
            {[0,1,2].map(j=><div key={j} style={{width:6,height:6,borderRadius:"50%",background:C.muted,animation:`fadeIn 0.5s ${j*0.2}s infinite alternate`}}/>)}
          </div>
        </div>}
      </div>
      {msgs.length<3&&<div style={{padding:"0 22px 12px",display:"flex",gap:8,flexWrap:"wrap"}}>
        {suggestions.map(s=><button key={s} onClick={()=>{setInput(s);}} style={{padding:"6px 14px",borderRadius:100,border:`1px solid ${C.border}`,background:C.bg,fontSize:11.5,fontFamily:"inherit",cursor:"pointer",color:C.olive,fontWeight:500,transition:"all 0.2s"}}
          onMouseEnter={e=>{e.currentTarget.style.background=C.oliveM;e.currentTarget.style.borderColor=C.olive;}} onMouseLeave={e=>{e.currentTarget.style.background=C.bg;e.currentTarget.style.borderColor=C.border;}}>{s}</button>)}
      </div>}
      <div style={{padding:"14px 22px",borderTop:`1px solid ${C.border}`,display:"flex",gap:10}}>
        <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Ask anything about your clients' finances..." style={{flex:1,padding:"12px 16px",border:`1px solid ${C.border}`,borderRadius:12,fontSize:13,fontFamily:"inherit",outline:"none",background:C.bg,color:C.heading}}/>
        <button onClick={send} style={{width:44,height:44,borderRadius:12,border:"none",background:C.olive,color:"white",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",flexShrink:0}}><I n="send" s={16}/></button>
      </div>
    </div>
  </div>;
};

// === PREDICTIVE CASH FLOW ENGINE ===
const PredictPage = ({C, txns}) => {
  const [scenario,setScenario]=useState("base");
  const [horizon,setHorizon]=useState("6m");
  const base=[45000,38000,52000,68000,82000,95000,120000,185000,240000,280000,165000,88000];
  const scenarios={
    base:{label:"Base Case",color:C.olive,mult:1.0,desc:"Current trajectory with historical patterns"},
    bull:{label:"Bull Case",color:"#4CAF50",mult:1.25,desc:"Favorable commodity prices + above-avg yields"},
    bear:{label:"Bear Case",color:C.red,mult:0.7,desc:"Drought conditions + commodity price decline"},
    drought:{label:"Drought Scenario",color:"#FF9800",mult:0.5,desc:"Severe drought — 40% yield reduction, crop insurance triggered"},
  };
  const sc=scenarios[scenario];
  const months=horizon==="3m"?3:horizon==="6m"?6:12;

  const projData=MO.map((m,i)=>{
    const actual=i<7?base[i]:null;
    const projected=i>=5?Math.round(base[i]*sc.mult*(0.9+Math.random()*0.2)):null;
    const upper=projected?Math.round(projected*1.18):null;
    const lower=projected?Math.round(projected*0.82):null;
    return{month:m,actual,projected,upper,lower,ci:upper&&lower?[lower,upper]:null};
  });

  const totalProj=projData.reduce((s,d)=>s+(d.projected||0),0);
  const totalAct=projData.reduce((s,d)=>s+(d.actual||0),0);
  const riskScore=scenario==="drought"?87:scenario==="bear"?62:scenario==="bull"?24:38;

  const risks=[
    {name:"Commodity Price Drop",prob:35,impact:fmt(180000),sev:"high",trend:"up"},
    {name:"Drought / Weather Event",prob:18,impact:fmt(420000),sev:"critical",trend:"stable"},
    {name:"Input Cost Inflation",prob:52,impact:fmt(95000),sev:"medium",trend:"up"},
    {name:"Equipment Failure",prob:12,impact:fmt(45000),sev:"low",trend:"down"},
    {name:"Regulatory Change",prob:8,impact:fmt(60000),sev:"low",trend:"stable"},
  ];

  return <div style={{display:"flex",flexDirection:"column",gap:16}}>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
      <Stat label="Projected Revenue" value={fmtK(totalProj)} change={((totalProj-totalAct)/totalAct*100)} cl="vs actual" icon="predict" C={C}/>
      <Stat label="Confidence Level" value="87.3%" icon="target" C={C}/>
      <Stat label="Risk Score" value={`${riskScore}/100`} icon="alert" C={C}/>
      <Stat label="Scenario Impact" value={scenario==="base"?"Baseline":sc.label} icon="brain" C={C}/>
    </div>

    <div style={{display:"flex",gap:10,alignItems:"center"}}>
      <Tabs tabs={[{id:"base",label:"Base"},{id:"bull",label:"Bull"},{id:"bear",label:"Bear"},{id:"drought",label:"Drought"}]} active={scenario} set={setScenario} C={C}/>
      <div style={{marginLeft:"auto"}}><Tabs tabs={[{id:"3m",label:"3 Month"},{id:"6m",label:"6 Month"},{id:"12m",label:"12 Month"}]} active={horizon} set={setHorizon} C={C}/></div>
    </div>

    <div style={{display:"grid",gridTemplateColumns:"1fr 340px",gap:16}}>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black}}>Cash Flow Forecast — {sc.label}</div>
          <Badge color={sc.color} bg={scenario==="base"?C.oliveM:scenario==="bull"?C.greenM:C.redM}>{sc.desc}</Badge>
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={projData}>
            <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
            <XAxis dataKey="month" tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false} tickFormatter={v=>`$${(v/1000).toFixed(0)}k`}/>
            <Tooltip content={<CTip/>}/>
            <Area type="monotone" dataKey="upper" stroke="none" fill={sc.color} fillOpacity={0.08} name="Upper Bound"/>
            <Area type="monotone" dataKey="lower" stroke="none" fill={C.bg} fillOpacity={1} name="Lower Bound"/>
            <Line type="monotone" dataKey="actual" stroke={C.heading} strokeWidth={2.5} dot={{r:3,fill:C.heading}} name="Actual" connectNulls={false}/>
            <Line type="monotone" dataKey="projected" stroke={sc.color} strokeWidth={2.5} strokeDasharray="6 4" dot={{r:3,fill:sc.color,strokeDasharray:""}} name="Projected"/>
            <Legend iconType="circle" iconSize={7} wrapperStyle={{fontSize:11}}/>
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:14}}>
        <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:20,boxShadow:C.shadow}}>
          <div style={{fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:10}}>Scenario Parameters</div>
          {[{l:"Yield Multiplier",v:`${(sc.mult*100).toFixed(0)}%`},{l:"Price Sensitivity",v:scenario==="bull"?"High":scenario==="drought"?"Critical":"Normal"},{l:"Insurance Trigger",v:scenario==="drought"?"Active":"Inactive"},{l:"Forward Contracts",v:"4 Open"}].map(r=>
            <div key={r.l} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:`1px solid ${C.bg2}`}}>
              <span style={{fontSize:12.5,color:C.subtle}}>{r.l}</span>
              <span style={{fontSize:12.5,fontWeight:600,color:C.heading}}>{r.v}</span>
            </div>)}
        </div>
        <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:20,boxShadow:C.shadow,flex:1}}>
          <div style={{fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:10}}>Monte Carlo Probability</div>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {[{l:"P90 (Optimistic)",v:fmtK(totalProj*1.3),w:90},{l:"P50 (Median)",v:fmtK(totalProj),w:50},{l:"P10 (Conservative)",v:fmtK(totalProj*0.65),w:10}].map(r=>
              <div key={r.l}><div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:11.5,color:C.subtle}}>{r.l}</span><span style={{fontSize:12,fontWeight:600}}>{r.v}</span></div>
                <div style={{height:4,borderRadius:2,background:C.border,overflow:"hidden"}}><div style={{height:"100%",width:`${r.w}%`,background:C.olive,borderRadius:2,transition:"width 0.8s"}}/></div>
              </div>)}
          </div>
        </div>
      </div>
    </div>

    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
      <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:14}}>Risk Assessment Matrix</div>
      <table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr>{["Risk Factor","Probability","Financial Impact","Severity","Trend"].map(h=>
        <th key={h} style={{textAlign:"left",padding:"10px 14px",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`}}>{h}</th>)}</tr></thead>
        <tbody>{risks.map(r=><tr key={r.name} style={{transition:"background 0.15s"}} onMouseEnter={e=>e.currentTarget.style.background=C.bg2} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
          <td style={{padding:"13px 14px",borderBottom:`1px solid ${C.bg2}`,fontWeight:500}}>{r.name}</td>
          <td style={{padding:"13px 14px",borderBottom:`1px solid ${C.bg2}`}}><div style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{width:40,height:4,borderRadius:2,background:C.border,overflow:"hidden"}}><div style={{height:"100%",width:`${r.prob}%`,background:r.prob>40?C.red:r.prob>20?C.gold:C.olive,borderRadius:2}}/></div>
            <span style={{fontSize:12,fontWeight:500}}>{r.prob}%</span></div></td>
          <td style={{padding:"13px 14px",borderBottom:`1px solid ${C.bg2}`,fontWeight:600,fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:15,color:C.red}}>{r.impact}</td>
          <td style={{padding:"13px 14px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={r.sev==="critical"?C.red:r.sev==="high"?"#FF9800":r.sev==="medium"?C.gold:C.olive} bg={r.sev==="critical"?C.redM:r.sev==="high"?C.goldM:r.sev==="medium"?C.goldM:C.greenM}>{r.sev}</Badge></td>
          <td style={{padding:"13px 14px",borderBottom:`1px solid ${C.bg2}`}}><I n={r.trend==="up"?"up":r.trend==="down"?"down":"target"} s={14}/></td>
        </tr>)}</tbody>
      </table>
    </div>
  </div>;
};

// === DEAL DNA PROFILER ===
const DealDnaPage = ({C, txns}) => {
  const [selTx,setSelTx]=useState(null);
  const recent = txns.slice(0,20);
  const sel = selTx ? txns.find(t=>t.id===selTx) : null;

  const dnaScore = (t) => {
    let score=t.ai;
    if(t.flagged) score-=15;
    if(t.status==="reconciled") score+=5;
    if(Math.abs(t.amt)>100000) score-=3;
    return Math.min(100,Math.max(0,score));
  };

  const vendorAvg = (t) => {
    const vendor = t.desc.split(" — ")[1]||t.desc;
    const similar = txns.filter(x=>x.desc.includes(vendor)&&x.type===t.type);
    if(similar.length<2) return null;
    return similar.reduce((s,x)=>s+Math.abs(x.amt),0)/similar.length;
  };

  const catAvg = (t) => {
    const similar = txns.filter(x=>x.cat===t.cat&&x.type===t.type);
    return similar.reduce((s,x)=>s+Math.abs(x.amt),0)/similar.length;
  };

  const anomalyFlags = (t) => {
    const flags=[];
    const avg=catAvg(t);
    const amt=Math.abs(t.amt);
    if(amt>avg*1.5) flags.push({type:"warn",text:`${((amt/avg-1)*100).toFixed(0)}% above category average`});
    if(amt>avg*2) flags.push({type:"crit",text:"Significant outlier detected"});
    if(t.flagged) flags.push({type:"flag",text:"AI flagged for manual review"});
    const vAvg=vendorAvg(t);
    if(vAvg&&amt>vAvg*1.3) flags.push({type:"warn",text:`${((amt/vAvg-1)*100).toFixed(0)}% above vendor average`});
    if(flags.length===0) flags.push({type:"ok",text:"Transaction within normal parameters"});
    return flags;
  };

  const dnaData=(t)=>[{dim:"AI Confidence",val:t.ai},{dim:"Vendor Trust",val:t.flagged?65:92},{dim:"Category Fit",val:Math.abs(t.amt)<catAvg(t)*1.5?95:60},{dim:"Timing Score",val:85+Math.floor(Math.random()*10)},{dim:"Frequency",val:78+Math.floor(Math.random()*15)},{dim:"Compliance",val:t.status==="reconciled"?100:t.status==="cleared"?90:70}];

  return <div style={{display:"flex",flexDirection:"column",gap:16}}>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
      <Stat label="Avg DNA Score" value="91.2" icon="dna" C={C}/>
      <Stat label="Anomalies Detected" value={txns.filter(t=>Math.abs(t.amt)>catAvg(t)*1.5).length.toString()} icon="alert" C={C}/>
      <Stat label="Vendor Risk Score" value="Low" icon="check" C={C}/>
      <Stat label="Compliance Rate" value="98.7%" icon="compliance" C={C}/>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,overflow:"hidden"}}>
        <div style={{padding:"16px 22px",borderBottom:`1px solid ${C.border}`,fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black}}>Recent Transactions — Click to Profile</div>
        <div style={{maxHeight:500,overflowY:"auto"}}>
          {recent.map(t=><div key={t.id} onClick={()=>setSelTx(t.id)} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 22px",borderBottom:`1px solid ${C.bg2}`,cursor:"pointer",background:selTx===t.id?C.bg2:"transparent",transition:"all 0.15s"}}
            onMouseEnter={e=>{if(selTx!==t.id)e.currentTarget.style.background=C.bg2;}} onMouseLeave={e=>{if(selTx!==t.id)e.currentTarget.style.background="transparent";}}>
            <div style={{width:36,height:36,borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:"white",
              background:dnaScore(t)>90?C.olive:dnaScore(t)>75?C.gold:C.red}}>{dnaScore(t)}</div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:13,fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.desc}</div>
              <div style={{fontSize:11,color:C.subtle}}>{t.date} · {t.ename}</div>
            </div>
            <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:15,fontWeight:600,color:t.amt>=0?C.olive:C.red,flexShrink:0}}>{t.amt>=0?"+":""}{fmt(t.amt)}</div>
          </div>)}
        </div>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:14}}>
        {sel?<>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
              <div>
                <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:19,fontWeight:600,color:C.black}}>Deal DNA Profile</div>
                <div style={{fontSize:12,color:C.subtle,marginTop:2}}>{sel.desc}</div>
              </div>
              <div style={{width:52,height:52,borderRadius:14,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:700,color:"white",
                background:`linear-gradient(135deg,${dnaScore(sel)>90?C.olive:dnaScore(sel)>75?C.gold:C.red},${dnaScore(sel)>90?"#8A9E68":dnaScore(sel)>75?"#D4BB72":"#D47A7A"})`}}>{dnaScore(sel)}</div>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={dnaData(sel)} cx="50%" cy="50%">
                <PolarGrid stroke={C.border}/>
                <PolarAngleAxis dataKey="dim" tick={{fontSize:10,fill:C.subtle}}/>
                <Radar dataKey="val" stroke={C.olive} fill={C.olive} fillOpacity={0.15} strokeWidth={2}/>
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
            <div style={{fontSize:12,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:12}}>Anomaly Detection</div>
            {anomalyFlags(sel).map((f,i)=><div key={i} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",marginBottom:6,borderRadius:10,background:f.type==="ok"?C.greenM:f.type==="crit"?C.redM:f.type==="flag"?C.redM:C.goldM,border:`1px solid ${f.type==="ok"?C.olive:f.type==="crit"?C.red:f.type==="flag"?C.red:C.gold}22`}}>
              <I n={f.type==="ok"?"check":"alert"} s={14}/>
              <span style={{fontSize:12.5,fontWeight:500}}>{f.text}</span>
            </div>)}
          </div>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,boxShadow:C.shadow}}>
            <div style={{fontSize:12,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:10}}>Transaction Details</div>
            {[["Amount",`${sel.amt>=0?"+":""}${fmt(sel.amt)}`],["Category",sel.cat],["Entity",sel.ename],["Crop",sel.crop],["Field",sel.field],["Status",sel.status],["Category Avg",fmt(catAvg(sel))],["Vendor Avg",vendorAvg(sel)?fmt(vendorAvg(sel)):"N/A"]].map(([l,v])=>
              <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid ${C.bg2}`}}>
                <span style={{fontSize:12,color:C.subtle}}>{l}</span><span style={{fontSize:12,fontWeight:600}}>{v}</span></div>)}
          </div>
        </>:<div style={{background:C.card,border:`2px dashed ${C.border}`,borderRadius:14,padding:60,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:12}}>
          <div style={{width:56,height:56,borderRadius:16,background:C.bg2,display:"flex",alignItems:"center",justifyContent:"center",color:C.muted}}><I n="dna" s={28}/></div>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600,color:C.subtle}}>Select a Transaction</div>
          <div style={{fontSize:13,color:C.muted}}>Click any transaction to view its Deal DNA profile</div>
        </div>}
      </div>
    </div>
  </div>;
};

// === SMART ALERTS COMMAND CENTER ===
const AlertsPage = ({C, txns}) => {
  const [filter,setFilter]=useState("all");
  const [resolved,setResolved]=useState({});
  const [toast,setToast]=useState(null);
  const alerts=[
    {id:"a1",type:"critical",cat:"Anomaly",title:"Duplicate Payment Detected",body:"John Deere Financial $8,750 — charged twice on Oct 3 and Oct 5. Potential $8,750 recovery.",entity:"Prairie Holdings LLC",time:"12m ago",impact:8750,action:"Review & Dispute"},
    {id:"a2",type:"critical",cat:"Market",title:"Corn Futures Flash Drop",body:"Dec corn futures dropped 3.2% in last hour. Your 50,000 bu forward contract value decreased by $7,760.",entity:"All Entities",time:"28m ago",impact:7760,action:"Review Positions"},
    {id:"a3",type:"warning",cat:"Cost",title:"Fertilizer Cost Escalation",body:"Fertilizer expenses for Field B-7 are 34% above 3-year rolling average. $23,400 above expected spend.",entity:"Richardson Family Farms",time:"1h ago",impact:23400,action:"Review Vendor"},
    {id:"a4",type:"warning",cat:"Compliance",title:"FSA Report Deadline in 14 Days",body:"Annual FSA Loan Compliance report due Dec 31. 3 of 8 required documents still pending.",entity:"All Entities",time:"2h ago",impact:0,action:"Generate Report"},
    {id:"a5",type:"opportunity",cat:"Revenue",title:"Optimal Corn Sale Window",body:"Basis narrowing to -$0.22 — best in 3 months. Selling 30% of remaining inventory could capture $48K premium.",entity:"Valley Harvest Co.",time:"2h ago",impact:48000,action:"Execute Sale"},
    {id:"a6",type:"opportunity",cat:"Tax",title:"Year-End Tax Strategy",body:"Prepaying 2026 seed and fertilizer before Dec 31 could reduce taxable income by $180K. Estimated tax savings: $42K.",entity:"All Entities",time:"3h ago",impact:42000,action:"Review Strategy"},
    {id:"a7",type:"warning",cat:"Anomaly",title:"Unusual Vendor Pattern",body:"AgriSupply Co has submitted 3 invoices in 48 hours totaling $34,200. Historical avg is 1 per week.",entity:"Prairie Holdings LLC",time:"4h ago",impact:34200,action:"Verify Invoices"},
    {id:"a8",type:"info",cat:"Market",title:"Soybean Export Report Tomorrow",body:"USDA Export Inspection Report releases at 11am ET. Historical volatility: ±1.8% on report day.",entity:"All Entities",time:"5h ago",impact:0,action:"Set Price Alert"},
    {id:"a9",type:"opportunity",cat:"Cost",title:"Equipment Lease vs Buy Analysis",body:"AI analysis suggests leasing the new combine would save $12K/yr over purchase financing at current rates.",entity:"Richardson Family Farms",time:"6h ago",impact:12000,action:"View Analysis"},
    {id:"a10",type:"info",cat:"Compliance",title:"Reconciliation Complete",body:"47 September transactions automatically matched and reconciled. 2 items flagged for manual review.",entity:"All Entities",time:"8h ago",impact:0,action:"Review Items"},
  ];

  const filtered = filter==="all"?alerts:alerts.filter(a=>a.type===filter);
  const crit=alerts.filter(a=>a.type==="critical").length;
  const warn=alerts.filter(a=>a.type==="warning").length;
  const opp=alerts.filter(a=>a.type==="opportunity").length;
  const totalImpact=alerts.reduce((s,a)=>s+a.impact,0);

  const typeStyle=(type)=>({
    critical:{color:C.red,bg:C.redM,icon:"alert",label:"CRITICAL"},
    warning:{color:C.gold,bg:C.goldM,icon:"alert",label:"WARNING"},
    opportunity:{color:C.olive,bg:C.greenM,icon:"zap",label:"OPPORTUNITY"},
    info:{color:C.subtle,bg:C.bg2,icon:"bell",label:"INFO"},
  }[type]);

  return <div style={{display:"flex",flexDirection:"column",gap:16}}>
    {toast&&<div style={{position:"fixed",top:20,right:20,zIndex:999,display:"flex",alignItems:"center",gap:8,padding:"12px 20px",background:C.olive,color:"#fff",borderRadius:12,boxShadow:"0 8px 30px rgba(0,0,0,0.15)",fontSize:13,fontWeight:500,animation:"fadeIn 0.3s ease"}}><I n="check" s={16}/>{toast}</div>}
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
      <Stat label="Critical Alerts" value={crit.toString()} icon="alert" C={C}/>
      <Stat label="Warnings" value={warn.toString()} icon="flag" C={C}/>
      <Stat label="Opportunities" value={opp.toString()} icon="zap" C={C}/>
      <Stat label="Total Impact" value={fmtK(totalImpact)} icon="target" C={C}/>
    </div>

    <div style={{display:"flex",gap:10,alignItems:"center"}}>
      <Tabs tabs={[{id:"all",label:`All (${alerts.length})`},{id:"critical",label:`Critical (${crit})`},{id:"warning",label:`Warnings (${warn})`},{id:"opportunity",label:`Opportunities (${opp})`}]} active={filter} set={setFilter} C={C}/>
    </div>

    <div style={{display:"flex",flexDirection:"column",gap:10}}>
      {filtered.map(a=>{const ts=typeStyle(a.type);const isResolved=resolved[a.id];return <div key={a.id} style={{background:C.card,border:`1px solid ${isResolved?C.border:ts.color}33`,borderRadius:14,padding:0,boxShadow:C.shadow,overflow:"hidden",opacity:isResolved?0.5:1,transition:"all 0.3s"}}>
        <div style={{display:"flex",alignItems:"stretch"}}>
          <div style={{width:4,background:ts.color,flexShrink:0}}/>
          <div style={{flex:1,padding:"18px 22px"}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
              <Badge color={ts.color} bg={ts.bg}><I n={ts.icon} s={11}/> {ts.label}</Badge>
              <Badge color={C.subtle} bg={C.bg2}>{a.cat}</Badge>
              <span style={{fontSize:11,color:C.muted,marginLeft:"auto"}}>{a.time}</span>
            </div>
            <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:4}}>{a.title}</div>
            <div style={{fontSize:13,color:C.text,lineHeight:1.6,marginBottom:10}}>{a.body}</div>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <span style={{fontSize:11.5,color:C.subtle}}>Entity: <strong style={{color:C.heading}}>{a.entity}</strong></span>
              {a.impact>0&&<span style={{fontSize:11.5,color:C.subtle}}>Impact: <strong style={{color:a.type==="opportunity"?C.olive:C.red}}>{fmt(a.impact)}</strong></span>}
              <div style={{marginLeft:"auto",display:"flex",gap:6}}>
                {!isResolved&&<button onClick={()=>setResolved(p=>({...p,[a.id]:true}))} style={{padding:"6px 14px",borderRadius:100,border:`1px solid ${C.border}`,background:C.card,fontSize:11.5,fontFamily:"inherit",cursor:"pointer",color:C.heading,fontWeight:500}}><div style={{display:"flex",alignItems:"center",gap:4}}><I n="check" s={12}/> Resolve</div></button>}
                <button onClick={()=>{setResolved(p=>({...p,[a.id]:true}));setToast("✓ "+a.action+" — Action completed");setTimeout(()=>setToast(null),3000);}} style={{padding:"6px 14px",borderRadius:100,border:"none",background:ts.color,fontSize:11.5,fontFamily:"inherit",cursor:"pointer",color:"white",fontWeight:600}}>{a.action}</button>
              </div>
            </div>
          </div>
        </div>
      </div>;})}
    </div>
  </div>;
};

// === CPA CLIENT ROSTER ===
const ClientRoster = ({C, txns, ents, activity, enterClient, addEnt, editEnt, deleteEnt}) => {
  const [showAdd,setShowAdd]=useState(false);
  const [filter,setFilter]=useState("all");
  const emptyEnt = {name:"",state:"",acres:"",type:"Row Crops",contact:"",email:"",phone:"",industry:"agriculture"};
  const [form,setForm]=useState(emptyEnt);
  const upd = (k,v) => setForm(p=>({...p,[k]:v}));
  const canSave = form.name.trim() && form.state.trim();
  const handleAdd = () => {
    const indTypes={agriculture:"Row Crops",oil_gas:"Upstream E&P",retail:"Multi-Location",construction:"General Contractor",manufacturing:"Production",professional_services:"Advisory"};
    addEnt({id:`e${Date.now()}`,name:form.name.trim(),state:form.state.trim(),acres:Number(form.acres||0),type:form.type||indTypes[form.industry]||"General",industry:form.industry,contact:form.contact||"—",email:form.email||"—",phone:form.phone||"—",status:"onboarding",health:"new",lastWorked:"Just now",assigned:"Alex Richardson",notes:"New client — setup in progress",onboarded:new Date().toISOString().split("T")[0],wells:form.industry==="oil_gas"?Math.floor(Math.random()*12+3):0,locations:form.industry==="retail"?Math.floor(Math.random()*8+2):0,projects:form.industry==="construction"?Math.floor(Math.random()*5+1):0,lines:form.industry==="manufacturing"?Math.floor(Math.random()*4+2):0,partners:form.industry==="professional_services"?Math.floor(Math.random()*8+2):0});
    setForm(emptyEnt); setShowAdd(false);
  };

  const clients = ents.map(e=>{const tx=txns.filter(t=>t.eid===e.id);const inc=tx.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);const exp=Math.abs(tx.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));
    const acts=activity.filter(a=>a.eid===e.id);return{...e,inc,exp,net:inc-exp,cnt:tx.length,acts:acts.length,lastAct:acts[0]};});
  const filtered = filter==="all"?clients:clients.filter(c=>c.health===filter);

  const hc = {good:[C.olive,C.greenM,"Up to date"],attention:["#C4A44E",C.goldM,"Needs attention"],critical:[C.red,C.redM,"Action required"],new:["#5C8A8A","rgba(92,138,138,0.1)","Onboarding"]};
  const inp = {width:"100%",padding:"10px 14px",border:`1px solid ${C.border}`,borderRadius:10,fontSize:13.5,fontFamily:"inherit",background:C.card,color:C.heading};
  const lbl = {fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:5,display:"block"};

  return <div style={{display:"flex",flexDirection:"column",gap:18}}>
    {/* Stats bar */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
      {[["Total Clients",ents.length.toString(),C.heading],["Active",ents.filter(e=>e.status==="active").length.toString(),C.olive],["Needs Attention",ents.filter(e=>e.health==="attention"||e.health==="critical").length.toString(),"#C4A44E"],["Revenue Managed",fmtK(clients.reduce((s,c)=>s+c.inc,0)),C.olive]].map(([l,v,co])=>
        <div key={l} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:18,boxShadow:C.shadow}}>
          <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:6}}>{l}</div>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:26,fontWeight:600,color:co}}>{v}</div>
        </div>)}
    </div>

    {/* Toolbar */}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div style={{display:"flex",gap:6}}>
        {[["all","All Clients"],["good","Up to Date"],["attention","Needs Attention"],["critical","Critical"]].map(([f,l])=>
          <button key={f} onClick={()=>setFilter(f)} style={{padding:"7px 14px",borderRadius:100,border:filter===f?`1px solid ${C.olive}`:`1px solid ${C.border}`,background:filter===f?C.oliveM:"transparent",color:filter===f?C.olive:C.subtle,fontSize:12,fontWeight:500,fontFamily:"inherit",cursor:"pointer"}}>{l}</button>)}
      </div>
      <button onClick={()=>setShowAdd(true)} style={{display:"inline-flex",alignItems:"center",gap:7,padding:"10px 20px",background:C.olive,color:"#fff",border:"none",borderRadius:100,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer",boxShadow:"0 2px 8px rgba(107,124,78,0.3)"}}>
        <svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Add Client
      </button>
    </div>

    {/* Client cards */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:14}}>
      {filtered.map(c=>{const [hCol,hBg,hLabel]=hc[c.health]||hc.good;
        return <div key={c.id} onClick={()=>enterClient(c.id)} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:22,cursor:"pointer",boxShadow:C.shadow,transition:"all 0.2s"}}
          onMouseEnter={ev=>{ev.currentTarget.style.boxShadow=C.shadowH;ev.currentTarget.style.transform="translateY(-2px)";}} onMouseLeave={ev=>{ev.currentTarget.style.boxShadow=C.shadow;ev.currentTarget.style.transform="translateY(0)";}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14}}>
            <div style={{flex:1}}>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600,color:C.black}}>{c.name}</div>
                <Badge color={hCol} bg={hBg}>{hLabel}</Badge>
              </div>
              <div style={{fontSize:12,color:C.subtle}}>{c.state} · {c.acres.toLocaleString()} ac · {c.type}</div>
            </div>
            <Ring val={c.inc>0?Math.max(0,(c.inc-c.exp)/c.inc*100):0} size={46} sw={3.5} color={c.net>=0?C.olive:C.red} C={C}/>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,paddingTop:12,borderTop:`1px solid ${C.border}`,marginBottom:12}}>
            {[["Revenue",fmt(c.inc),C.olive],["Expenses",fmt(c.exp),C.heading],["Net",fmt(c.net),c.net>=0?C.olive:C.red]].map(([l,v,co])=>
              <div key={l}><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:3}}>{l}</div><div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:15,fontWeight:600,color:co}}>{v}</div></div>)}
          </div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",paddingTop:10,borderTop:`1px solid ${C.border}`}}>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <div style={{width:22,height:22,borderRadius:"50%",background:STAFF.find(s=>s.name===c.assigned)?.color||C.muted,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:8,fontWeight:700}}>{c.assigned?.split(" ").map(w=>w[0]).join("")}</div>
              <span style={{fontSize:11,color:C.subtle}}>{c.assigned}</span>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <span style={{fontSize:11,color:C.muted}}>Last: {c.lastWorked}</span>
              <button onClick={(ev)=>{ev.stopPropagation();if(confirm(`Delete "${c.name}" and all their transactions?`))deleteEnt(c.id);}} style={{padding:"3px 8px",borderRadius:6,border:`1px solid ${C.border}`,background:"transparent",fontSize:10,fontFamily:"inherit",cursor:"pointer",color:C.muted,transition:"all 0.15s"}} onMouseEnter={ev=>{ev.currentTarget.style.borderColor=C.red;ev.currentTarget.style.color=C.red;ev.currentTarget.style.background=C.redM;}} onMouseLeave={ev=>{ev.currentTarget.style.borderColor=C.border;ev.currentTarget.style.color=C.muted;ev.currentTarget.style.background="transparent";}}>✕</button>
            </div>
          </div>
          {c.lastAct&&<div style={{marginTop:10,padding:"8px 10px",background:C.bg2,borderRadius:8,fontSize:11.5,color:C.text}}>
            <span style={{fontWeight:600}}>{c.lastAct.staff}:</span> {c.lastAct.action} · <span style={{color:C.muted}}>{c.lastAct.time}</span>
          </div>}
        </div>;})}
    </div>

    {/* Add Client Modal */}
    {showAdd&&<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:9999}} onClick={()=>setShowAdd(false)}>
      <div onClick={e=>e.stopPropagation()} style={{background:C.card,borderRadius:18,width:560,maxWidth:"92vw",boxShadow:"0 25px 60px rgba(0,0,0,0.18)",overflow:"hidden",animation:"fadeIn 0.2s ease"}}>
        <div style={{padding:"20px 24px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div><div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:19,fontWeight:600,color:C.black}}>Onboard New Client</div>
            <div style={{fontSize:11.5,color:C.subtle}}>Add a client across any industry vertical</div></div>
          <button onClick={()=>setShowAdd(false)} style={{width:30,height:30,borderRadius:8,border:`1px solid ${C.border}`,background:C.bg2,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",color:C.subtle}}><svg viewBox="0 0 24 24" width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2}><path d="M18 6L6 18M6 6l12 12"/></svg></button>
        </div>
        <div style={{padding:"22px 24px",display:"flex",flexDirection:"column",gap:14}}>
          <div><label style={lbl}>Industry *</label><select value={form.industry} onChange={e=>upd("industry",e.target.value)} style={{...inp,cursor:"pointer"}}>
            {[["agriculture","🌾 Agriculture"],["oil_gas","⛽ Oil, Gas & Energy"],["retail","🏪 Retail & E-Commerce"],["construction","🏗️ Construction"],["manufacturing","🏭 Manufacturing"],["professional_services","⚖️ Professional Services"]].map(([k,v])=><option key={k} value={k}>{v}</option>)}
          </select></div>
          <div><label style={lbl}>Business Name *</label><input value={form.name} onChange={e=>upd("name",e.target.value)} placeholder="e.g. Company Name LLC" style={inp}/></div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12}}>
            <div><label style={lbl}>State *</label><input value={form.state} onChange={e=>upd("state",e.target.value)} placeholder="Iowa" style={inp}/></div>
            <div><label style={lbl}>{form.industry==="agriculture"?"Acres":form.industry==="oil_gas"?"Wells":form.industry==="retail"?"Locations":form.industry==="construction"?"Projects":form.industry==="manufacturing"?"Prod Lines":"Partners"}</label><input type="number" value={form.acres} onChange={e=>upd("acres",e.target.value)} placeholder={form.industry==="agriculture"?"5000":"5"} style={inp}/></div>
            <div><label style={lbl}>Type</label><select value={form.type} onChange={e=>upd("type",e.target.value)} style={{...inp,cursor:"pointer"}}>
              <option value="">Select...</option>
              {(form.industry==="agriculture"?["Row Crops","Mixed","Grain & Livestock","Dairy","Livestock","Organic"]:form.industry==="oil_gas"?["Upstream E&P","Midstream","Downstream","Royalty Owner"]:form.industry==="retail"?["Multi-Location","E-Commerce","Franchise","Boutique"]:form.industry==="construction"?["General Contractor","Specialty Trade","Heavy Civil","Residential"]:form.industry==="manufacturing"?["Discrete","Process","Job Shop","Batch"]:["Law Firm","CPA Firm","Consulting","Architecture"]).map(t=><option key={t}>{t}</option>)}</select></div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
            <div><label style={lbl}>Contact Person</label><input value={form.contact} onChange={e=>upd("contact",e.target.value)} placeholder="Contact name" style={inp}/></div>
            <div><label style={lbl}>Email</label><input value={form.email} onChange={e=>upd("email",e.target.value)} placeholder="email@company.com" style={inp}/></div>
          </div>
        </div>
        <div style={{padding:"16px 24px 20px",borderTop:`1px solid ${C.border}`,display:"flex",justifyContent:"flex-end",gap:10}}>
          <button onClick={()=>setShowAdd(false)} style={{padding:"10px 20px",background:"transparent",border:`1px solid ${C.border}`,borderRadius:100,fontSize:13,fontWeight:500,color:C.text,fontFamily:"inherit",cursor:"pointer"}}>Cancel</button>
          <button disabled={!canSave} onClick={handleAdd} style={{padding:"10px 24px",background:canSave?C.olive:C.muted,color:"#fff",border:"none",borderRadius:100,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:canSave?"pointer":"not-allowed",opacity:canSave?1:0.6}}>Onboard Client</button>
        </div>
      </div>
    </div>}
  </div>;
};

// === CPA CLIENT OVERVIEW (when inside a client) ===
const ClientOverview = ({C, txns, ent, activity, addActivity, setPg}) => {
  const myTxn = txns.filter(t=>t.eid===ent.id);
  const myAct = activity.filter(a=>a.eid===ent.id);
  const inc = myTxn.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);
  const exp = Math.abs(myTxn.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));
  const pending = myTxn.filter(t=>t.status==="pending").length;
  const flagged = myTxn.filter(t=>t.flagged).length;
  const categorized = myTxn.filter(t=>t.cat&&t.cat!=="Uncategorized").length;
  const catPct = myTxn.length>0?Math.round((categorized/myTxn.length)*100):0;
  const [noteText,setNoteText]=useState("");

  // Auto-compute health
  const daysSinceWork = ent.lastWorked.includes("h")?0:ent.lastWorked.includes("d")?parseInt(ent.lastWorked):30;
  const uncat = myTxn.length - categorized;
  const health = uncat>50||(daysSinceWork>=14&&uncat>20)?"critical":uncat>20||daysSinceWork>=7?"attention":"good";
  const healthLabel = {good:"Healthy",attention:"Needs Attention",critical:"Critical"};
  const healthColor = {good:C.olive,attention:"#C4A44E",critical:C.red};
  const healthBg = {good:C.greenM,attention:C.goldM,critical:C.redM};

  const handleNote = () => {
    if(!noteText.trim()) return;
    addActivity({id:`ac${Date.now()}`,eid:ent.id,staff:"Alex Richardson",action:"Left a note",detail:noteText.trim(),time:"Just now",ts:Date.now(),type:"note"});
    setNoteText("");
  };

  const typeIcon = {categorize:"📂",report:"📄",reconcile:"✓",note:"💬",compliance:"🏛",tax:"📊",analysis:"🔍",onboard:"🚀",import:"📥"};

  // Monthly mini chart data
  const monthData = MO.map((_,i)=>{const mt=myTxn.filter(t=>parseInt(t.date.split("-")[1])===i+1);return{m:MO[i],inc:mt.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0),exp:Math.abs(mt.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0))};});

  return <div style={{display:"flex",flexDirection:"column",gap:18}}>
    {/* Client header with health */}
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:24,boxShadow:C.shadow}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div>
          <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:6}}>
            <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:24,fontWeight:600,color:C.black}}>{ent.name}</div>
            <span style={{fontSize:10,fontWeight:700,padding:"3px 10px",borderRadius:20,background:healthBg[health],color:healthColor[health],textTransform:"uppercase",letterSpacing:"0.06em"}}>{healthLabel[health]}</span>
          </div>
          <div style={{fontSize:13,color:C.subtle,marginBottom:2}}>{ent.state} · {ent.industry==="agriculture"?`${(ent.acres||0).toLocaleString()} acres`:ent.industry==="oil_gas"?`${ent.wells||0} active wells`:ent.industry==="retail"?`${ent.locations||0} locations`:ent.industry==="construction"?`${ent.projects||0} active projects`:ent.industry==="manufacturing"?`${ent.lines||0} production lines`:ent.industry==="professional_services"?`${ent.partners||0} partners`:`${(ent.acres||0).toLocaleString()} acres`} · {ent.type}</div>
          <div style={{fontSize:12.5,color:C.text,marginTop:8}}>Contact: <strong>{ent.contact}</strong> · {ent.email} · {ent.phone}</div>
          <div style={{fontSize:11,color:C.muted,marginTop:6}}>Onboarded {ent.onboarded} · Assigned to {ent.assigned} · Last worked {ent.lastWorked}</div>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button onClick={()=>setPg("copilot")} style={{padding:"9px 18px",background:C.olive,color:"#fff",border:"none",borderRadius:100,fontSize:12.5,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Quick Categorize</button>
          <button onClick={()=>setPg("schedule_f")} style={{padding:"9px 18px",background:C.heading,color:C.bg,border:"none",borderRadius:100,fontSize:12.5,fontWeight:500,fontFamily:"inherit",cursor:"pointer"}}>Generate Report</button>
        </div>
      </div>
    </div>

    {/* Metrics row with categorization progress */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:12}}>
      {[["Revenue",fmt(inc),C.olive],["Expenses",fmt(exp),C.heading],["Net",fmt(inc-exp),inc-exp>=0?C.olive:C.red],["Pending",pending.toString(),"#C4A44E"],["Flagged",flagged.toString(),C.red]].map(([l,v,co])=>
        <div key={l} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:14,boxShadow:C.shadow}}>
          <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:5}}>{l}</div>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:20,fontWeight:600,color:co}}>{v}</div>
        </div>)}
      {/* Categorization ring */}
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:14,boxShadow:C.shadow,display:"flex",alignItems:"center",gap:12}}>
        <Ring val={catPct} size={44} sw={4} color={catPct>=80?C.olive:catPct>=50?"#C4A44E":C.red} C={C}/>
        <div><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:2}}>Categorized</div>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600,color:C.heading}}>{catPct}%</div>
          <div style={{fontSize:10,color:C.muted}}>{categorized}/{myTxn.length}</div>
        </div>
      </div>
    </div>

    {/* Quick action cards */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
      {[["🤖","Run AI Categorize",`${uncat} uncategorized transactions`,C.oliveM,C.olive,"copilot"],
        ["📊",ent.industry==="agriculture"?"Generate Schedule F":ent.industry==="oil_gas"?"Depletion Schedule":ent.industry==="construction"?"WIP Report":"Financial Report",`${catPct >= 80 ? "Ready" : catPct + "% categorized — finish first"}`,C.goldM,C.gold,ent.industry==="agriculture"?"schedule_f":"c_reports"],
        ["📄","Share Documents",`${MOCK_DOCS.filter(d=>d.shared).length} shared with client`,C.bg2,C.subtle,"c_docs"],
        ["✉️",ent.industry==="agriculture"?"Invite to Portal":"Invite Client",`${ent.email}`,C.bg2,C.subtle,"c_invite"]
      ].map(([ico,title,sub,bg,co,nav])=>
        <div key={title} onClick={()=>setPg(nav)} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:16,cursor:"pointer",transition:"all 0.2s",boxShadow:C.shadow}}
          onMouseEnter={e=>{e.currentTarget.style.borderColor=co;e.currentTarget.style.transform="translateY(-2px)";}}
          onMouseLeave={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.transform="translateY(0)";}}>
          <div style={{fontSize:24,marginBottom:8}}>{ico}</div>
          <div style={{fontSize:13,fontWeight:600,color:C.heading,marginBottom:3}}>{title}</div>
          <div style={{fontSize:11,color:C.subtle}}>{sub}</div>
        </div>
      )}
    </div>

    <div style={{display:"grid",gridTemplateColumns:"1.2fr 0.8fr",gap:18}}>
      {/* Monthly cash flow mini chart */}
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,padding:20}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black,marginBottom:14}}>Monthly Cash Flow</div>
        <ResponsiveContainer width="100%" height={200}><BarChart data={monthData}><CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false}/><XAxis dataKey="m" tick={{fontSize:10,fill:C.subtle}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:10,fill:C.subtle}} axisLine={false} tickLine={false} tickFormatter={v=>fmtK(v)}/><Tooltip content={<CTip/>}/><Bar dataKey="inc" fill={C.olive} radius={[3,3,0,0]} name="Income"/><Bar dataKey="exp" fill={C.muted} radius={[3,3,0,0]} name="Expenses"/></BarChart></ResponsiveContainer>
      </div>

      {/* Activity feed + Notes */}
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,overflow:"hidden",display:"flex",flexDirection:"column"}}>
        <div style={{padding:"16px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,color:C.black}}>Activity Log</div>
          <div style={{display:"flex",alignItems:"center",gap:5}}><div style={{width:6,height:6,borderRadius:"50%",background:C.olive,animation:"pulse 2s infinite"}}/><span style={{fontSize:10,color:C.olive,fontWeight:600}}>Live</span></div>
        </div>
        <div style={{flex:1,overflowY:"auto",maxHeight:220}}>
          {myAct.map(a=><div key={a.id} style={{padding:"10px 20px",borderBottom:`1px solid ${C.bg2}`,display:"flex",gap:10}}>
            <div style={{fontSize:14,flexShrink:0,marginTop:2}}>{typeIcon[a.type]||"•"}</div>
            <div><div style={{fontSize:12,fontWeight:500}}><strong>{a.staff}</strong> {a.action}</div><div style={{fontSize:11,color:C.subtle,marginTop:2}}>{a.detail}</div><div style={{fontSize:10,color:C.muted,marginTop:2}}>{a.time}</div></div>
          </div>)}
        </div>
        <div style={{padding:"12px 16px",borderTop:`1px solid ${C.border}`,display:"flex",gap:8}}>
          <input value={noteText} onChange={e=>setNoteText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")handleNote();}} placeholder="Leave a note..." style={{flex:1,padding:"8px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:12,fontFamily:"inherit",background:C.bg,color:C.heading,outline:"none"}}/>
          <button onClick={handleNote} style={{padding:"8px 14px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:12,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Send</button>
        </div>
      </div>
    </div>
  </div>;
};

// === CPA ACTIVITY LOG PAGE ===
const ActivityPage = ({C, activity, ents}) => {
  return <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,overflow:"hidden"}}>
    <div style={{padding:"18px 22px",borderBottom:`1px solid ${C.border}`,fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:19,fontWeight:600,color:C.black}}>Full Activity History</div>
    {activity.map(a=>{const ent=ents.find(e=>e.id===a.eid);return <div key={a.id} style={{padding:"14px 22px",borderBottom:`1px solid ${C.bg2}`,display:"flex",gap:12,transition:"background 0.15s"}} onMouseEnter={e=>e.currentTarget.style.background=C.bg2} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
      <div style={{width:32,height:32,borderRadius:"50%",background:STAFF.find(s=>s.name===a.staff)?.color||C.muted,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:10,fontWeight:700,flexShrink:0}}>{a.staff.split(" ").map(w=>w[0]).join("")}</div>
      <div style={{flex:1}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
          <div><span style={{fontSize:13,fontWeight:600,color:C.heading}}>{a.staff}</span><span style={{fontSize:13,color:C.text}}> {a.action}</span></div>
          <span style={{fontSize:11,color:C.muted,flexShrink:0}}>{a.time}</span>
        </div>
        <div style={{fontSize:12,color:C.subtle,marginTop:3}}>{a.detail}</div>
        {ent&&<Badge color={C.text} bg={C.bg2}>{ent.name}</Badge>}
      </div>
    </div>;})}
  </div>;
};

// === GROWER PAGES ===
const GrowerDash = ({C, txns, activity}) => {
  const myTxn = txns.filter(t=>t.eid==="e1");
  const inc = myTxn.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);
  const exp = Math.abs(myTxn.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));
  const net = inc - exp;
  const pending = myTxn.filter(t=>t.status==="pending").length;
  const flagged = myTxn.filter(t=>t.flagged).length;
  const reconciled = myTxn.filter(t=>t.status==="reconciled").length;
  const catPct = myTxn.length>0?Math.round((myTxn.filter(t=>t.cat&&t.cat!=="Uncategorized").length/myTxn.length)*100):0;
  const topCrops = CROPS.map(cr=>{const ct=myTxn.filter(t=>t.crop===cr&&t.type==="income");return{crop:cr,rev:ct.reduce((s,t)=>s+t.amt,0)};}).sort((a,b)=>b.rev-a.rev);
  const topExpCats = [...new Set(myTxn.filter(t=>t.type==="expense").map(t=>t.cat))].map(cat=>{const total=Math.abs(myTxn.filter(t=>t.cat===cat&&t.type==="expense").reduce((s,t)=>s+t.amt,0));return{cat,total};}).sort((a,b)=>b.total-a.total).slice(0,5);
  const recentTxn = myTxn.slice(0,5);
  const monthData = MO.map((m,i)=>{const mt=myTxn.filter(t=>{const mo=parseInt(t.date.split("-")[1]);return mo===i+1;});const mInc=mt.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);const mExp=Math.abs(mt.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));return{month:m,income:mInc,expenses:mExp,net:mInc-mExp};});
  const cropEmoji = {Corn:"🌽",Soybeans:"🫘",Wheat:"🌾",Alfalfa:"🌿",Sorghum:"🌱"};

  return <div style={{display:"flex",flexDirection:"column",gap:20}}>
    {/* Welcome banner */}
    <div style={{background:`linear-gradient(135deg, ${C.olive} 0%, #4A5C32 100%)`,borderRadius:18,padding:"32px 34px",color:"white",position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",top:-40,right:-20,width:200,height:200,background:"radial-gradient(circle, rgba(255,255,255,0.06) 0%, transparent 70%)",borderRadius:"50%"}}/>
      <div style={{position:"relative"}}>
        <div style={{fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.12em",opacity:0.6,marginBottom:8}}>Welcome back, Jake</div>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:28,fontWeight:600,marginBottom:2}}>Richardson Family Farms</div>
        <div style={{fontSize:13,opacity:0.7,marginBottom:20}}>Iowa · 12,000 acres · Row Crops</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:16}}>
          {[["Revenue YTD",fmt(inc)],["Expenses YTD",fmt(exp)],["Net Income",fmt(net)],["Pending",pending.toString()],["Categorized",catPct+"%"]].map(([l,v])=>
            <div key={l}><div style={{fontSize:9,textTransform:"uppercase",letterSpacing:"0.1em",opacity:0.5,marginBottom:4}}>{l}</div><div style={{fontSize:22,fontWeight:600,fontFamily:"'Cormorant Garamond',Georgia,serif"}}>{v}</div></div>)}
        </div>
      </div>
    </div>

    {/* Main grid: chart + crop cards */}
    <div style={{display:"grid",gridTemplateColumns:"1.4fr 0.6fr",gap:18}}>
      {/* Monthly income vs expenses area chart */}
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:22,boxShadow:C.shadow}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600,color:C.black}}>Monthly Cash Flow</div>
          <div style={{display:"flex",gap:12}}>
            {[["Income",C.olive],["Expenses",C.muted]].map(([l,co])=>
              <div key={l} style={{display:"flex",alignItems:"center",gap:5}}><div style={{width:8,height:8,borderRadius:2,background:co}}/><span style={{fontSize:11,color:C.subtle}}>{l}</span></div>)}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <ComposedChart data={monthData}>
            <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false}/>
            <XAxis dataKey="month" tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false}/>
            <YAxis tick={{fontSize:10,fill:C.subtle}} axisLine={false} tickLine={false} tickFormatter={v=>fmtK(v)}/>
            <Tooltip content={<CTip/>}/>
            <Bar dataKey="income" fill={C.olive} radius={[4,4,0,0]} name="Income" barSize={20}/>
            <Bar dataKey="expenses" fill={C.muted} radius={[4,4,0,0]} name="Expenses" barSize={20}/>
            <Line dataKey="net" stroke={C.gold} strokeWidth={2} dot={false} name="Net"/>
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Crop revenue ranking */}
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:22,boxShadow:C.shadow,display:"flex",flexDirection:"column"}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600,color:C.black,marginBottom:16}}>Crop Revenue</div>
        <div style={{flex:1,display:"flex",flexDirection:"column",gap:14}}>
          {topCrops.map((cr,i)=>{const pct=inc>0?(cr.rev/inc*100):0;return <div key={cr.crop}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:5}}>
              <span style={{fontSize:16}}>{cropEmoji[cr.crop]||"🌱"}</span>
              <span style={{flex:1,fontSize:13,fontWeight:500,color:C.heading}}>{cr.crop}</span>
              <span style={{fontSize:13,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",color:C.olive}}>{fmt(cr.rev)}</span>
            </div>
            <div style={{height:6,background:C.bg2,borderRadius:3,overflow:"hidden"}}>
              <div style={{height:"100%",width:`${pct}%`,background:CC[i%CC.length],borderRadius:3,transition:"width 0.6s ease"}}/>
            </div>
          </div>;})}
        </div>
      </div>
    </div>

    {/* Secondary grid: top expenses + recent txns + accountant feed */}
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:18}}>
      {/* Top expense categories */}
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,padding:22,boxShadow:C.shadow}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:16,fontWeight:600,color:C.black,marginBottom:14}}>Top Expenses</div>
        {topExpCats.map((c,i)=><div key={c.cat} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 0",borderBottom:i<topExpCats.length-1?`1px solid ${C.bg2}`:"none"}}>
          <div style={{width:26,height:26,borderRadius:7,background:C.bg2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:C.subtle}}>{i+1}</div>
          <div style={{flex:1}}><div style={{fontSize:12.5,fontWeight:500,color:C.heading}}>{c.cat}</div></div>
          <div style={{fontSize:13,fontWeight:600,color:C.red,fontFamily:"'Cormorant Garamond',serif"}}>{fmt(c.total)}</div>
        </div>)}
      </div>

      {/* Recent transactions */}
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,boxShadow:C.shadow,overflow:"hidden"}}>
        <div style={{padding:"16px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:16,fontWeight:600,color:C.black}}>Recent Transactions</div>
          {flagged>0&&<Badge color={C.red} bg={C.redM}>{flagged} ⚑</Badge>}
        </div>
        {recentTxn.map(t=><div key={t.id} style={{padding:"10px 20px",borderBottom:`1px solid ${C.bg2}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:12.5,fontWeight:500,color:C.heading,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.flagged&&<span style={{color:C.red}}>⚑ </span>}{t.desc}</div>
            <div style={{fontSize:10,color:C.muted,marginTop:1}}>{t.date} · {t.cat}</div>
          </div>
          <div style={{fontSize:14,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",color:t.amt>=0?C.olive:C.red,marginLeft:10,whiteSpace:"nowrap"}}>{t.amt>=0?"+":""}{fmt(t.amt)}</div>
        </div>)}
      </div>

      {/* Accountant activity feed */}
      <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:16,boxShadow:C.shadow,overflow:"hidden"}}>
        <div style={{padding:"16px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:16,fontWeight:600,color:C.black}}>From Your Accountant</div>
          <div style={{display:"flex",alignItems:"center",gap:5}}><div style={{width:6,height:6,borderRadius:"50%",background:C.olive,animation:"pulse 2s infinite"}}/><span style={{fontSize:10,color:C.olive,fontWeight:600}}>Live</span></div>
        </div>
        {activity.filter(a=>a.eid==="e1").slice(0,5).map(a=><div key={a.id} style={{padding:"10px 20px",borderBottom:`1px solid ${C.bg2}`,display:"flex",gap:10}}>
          <div style={{width:26,height:26,borderRadius:"50%",background:STAFF.find(s=>s.name===a.staff)?.color||C.muted,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:8,fontWeight:700,flexShrink:0}}>{a.staff.split(" ").map(w=>w[0]).join("")}</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:12}}><strong>{a.staff}</strong> {a.action}</div>
            <div style={{fontSize:10.5,color:C.muted,marginTop:2}}>{a.time}</div>
          </div>
        </div>)}
      </div>
    </div>
  </div>;
};

const GrowerTxns = ({C, txns, addTxn, ents}) => {
  const myTxn = txns.filter(t=>t.eid==="e1");
  const [search,setSearch]=useState("");
  const [fType,setFType]=useState("all");
  const [pg,setPg]=useState(1);
  const pp=12;
  const filtered = myTxn.filter(t=>{
    if(fType!=="all"&&t.type!==fType) return false;
    if(search&&!t.desc.toLowerCase().includes(search.toLowerCase())&&!t.cat.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  const pages=Math.ceil(filtered.length/pp);
  const shown=filtered.slice((pg-1)*pp,pg*pp);
  const sel={padding:"8px 12px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:12,fontFamily:"inherit",outline:"none",background:C.card,color:C.heading,cursor:"pointer"};

  return <div style={{display:"flex",flexDirection:"column",gap:16}}>
    <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:14}}>
      {[["Total Transactions",myTxn.length.toString(),C.heading],["Income",fmt(myTxn.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0)),C.olive],["Expenses",fmt(Math.abs(myTxn.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0))),C.red]].map(([l,v,co])=>
        <div key={l} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:18,boxShadow:C.shadow}}>
          <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:6}}>{l}</div>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:24,fontWeight:600,color:co}}>{v}</div>
        </div>)}
    </div>
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:14,display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",boxShadow:C.shadow}}>
      <div style={{position:"relative",flex:1,minWidth:200}}><div style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:C.muted}}><I n="search" s={14}/></div>
        <input placeholder="Search my transactions..." value={search} onChange={e=>{setSearch(e.target.value);setPg(1);}} style={{width:"100%",padding:"8px 12px 8px 34px",border:`1px solid ${C.border}`,borderRadius:8,fontSize:12.5,fontFamily:"inherit",outline:"none",background:C.bg,color:C.heading}}/></div>
      <select value={fType} onChange={e=>{setFType(e.target.value);setPg(1);}} style={sel}><option value="all">All Types</option><option value="income">Income</option><option value="expense">Expenses</option></select>
      <><input id="grwUpload1" type="file" accept="image/*,.pdf" style={{display:"none"}} onChange={e=>{if(e.target.files[0])alert("Receipt uploaded: "+e.target.files[0].name+" — Processing with AI...");e.target.value="";}}/><label htmlFor="grwUpload1" style={{display:"inline-flex",alignItems:"center",gap:5,padding:"8px 16px",background:C.olive,color:"#fff",border:"none",borderRadius:100,fontSize:12,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}><I n="plus" s={13}/> Upload Receipt</label></>
    </div>
    <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,overflow:"hidden"}}>
      <table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr>{["Date","Description","Crop","Field","Amount","Status"].map(h=>
        <th key={h} style={{textAlign:h==="Amount"?"right":"left",padding:"10px 14px",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`}}>{h}</th>)}</tr></thead>
        <tbody>{shown.map(t=><tr key={t.id} style={{transition:"background 0.15s"}} onMouseEnter={e=>e.currentTarget.style.background=C.bg2} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
          <td style={{padding:"11px 14px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.subtle}}>{t.date}</td>
          <td style={{padding:"11px 14px",borderBottom:`1px solid ${C.bg2}`,fontWeight:500,fontSize:13}}>{t.desc}</td>
          <td style={{padding:"11px 14px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={C.text} bg={C.bg2}>{t.crop}</Badge></td>
          <td style={{padding:"11px 14px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.subtle}}>{t.field}</td>
          <td style={{padding:"11px 14px",borderBottom:`1px solid ${C.bg2}`,textAlign:"right",fontWeight:600,fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:15,color:t.amt>=0?C.olive:C.red}}>{t.amt>=0?"+":""}{fmt(t.amt)}</td>
          <td style={{padding:"11px 14px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={t.status==="cleared"?C.olive:t.status==="pending"?"#C4A44E":C.subtle} bg={t.status==="cleared"?C.greenM:t.status==="pending"?C.goldM:C.bg2}>{t.status}</Badge></td>
        </tr>)}</tbody></table>
      {pages>1&&<div style={{display:"flex",justifyContent:"center",gap:4,padding:14}}>
        {Array.from({length:Math.min(pages,8)},(_,i)=><button key={i} onClick={()=>setPg(i+1)} style={{width:30,height:30,borderRadius:6,border:pg===i+1?`1px solid ${C.olive}`:`1px solid ${C.border}`,background:pg===i+1?C.oliveM:C.card,color:pg===i+1?C.olive:C.subtle,fontSize:12,fontWeight:500,cursor:"pointer",fontFamily:"inherit"}}>{i+1}</button>)}
      </div>}
    </div>
  </div>;
};

const GrowerFields = ({C, txns}) => {
  const myTxn = txns.filter(t=>t.eid==="e1");
  const [selCrop, setSelCrop] = useState(null);
  const cropData = CROPS.map(cr=>{
    const ct = myTxn.filter(t=>t.crop===cr);
    const inc = ct.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);
    const exp = Math.abs(ct.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));
    const cp = cropP.find(c=>c.crop===cr);
    return {crop:cr,inc,exp,net:inc-exp,acres:cp?cp.ac:0,yld:cp?cp.yld:0,px:cp?cp.px:0,col:cp?cp.col:CC[0],margin:inc>0?((inc-exp)/inc*100):0,lyP:cp?cp.lyP:0};
  });
  const totalAcres = cropData.reduce((s,c)=>s+c.acres,0);
  const totalRev = cropData.reduce((s,c)=>s+c.inc,0);
  const totalExp = cropData.reduce((s,c)=>s+c.exp,0);
  const fields = [...new Set(myTxn.map(t=>t.field))].filter(Boolean).sort().slice(0,12);
  const cropEmoji = {Corn:"🌽",Soybeans:"🫘",Wheat:"🌾",Alfalfa:"🌿",Sorghum:"🌱"};

  return <div style={{display:"flex",flexDirection:"column",gap:22}}>
    {/* Summary strip */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
      {[["Total Acreage",totalAcres.toLocaleString()+" ac",C.heading],["Crop Revenue",fmt(totalRev),C.olive],["Production Costs",fmt(totalExp),C.red],["Net Margin",`${totalRev>0?((totalRev-totalExp)/totalRev*100).toFixed(1):0}%`,totalRev-totalExp>=0?C.olive:C.red]].map(([l,v,co])=>
        <div key={l} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:18,boxShadow:C.shadow}}>
          <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:6}}>{l}</div>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:24,fontWeight:600,color:co}}>{v}</div>
        </div>)}
    </div>

    {/* Crop Performance - 2 column layout */}
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18}}>
      {/* Left: Crop cards */}
      <div style={{display:"flex",flexDirection:"column",gap:12}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600,color:C.black}}>Crop Performance</div>
        {cropData.map(cr=>{
          const isSel = selCrop===cr.crop;
          const pctOfRev = totalRev>0?(cr.inc/totalRev*100):0;
          const yoyChange = cr.lyP>0?((cr.net-cr.lyP)/cr.lyP*100):0;
          return <div key={cr.crop} onClick={()=>setSelCrop(isSel?null:cr.crop)} style={{
            background:C.card,border:isSel?`2px solid ${cr.col}`:`1px solid ${C.border}`,borderRadius:14,padding:isSel?19:20,
            cursor:"pointer",boxShadow:isSel?C.shadowH:C.shadow,transition:"all 0.2s"
          }}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:isSel?14:0}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <div style={{fontSize:22}}>{cropEmoji[cr.crop]||"🌱"}</div>
                <div>
                  <div style={{fontSize:15,fontWeight:600,color:C.heading}}>{cr.crop}</div>
                  <div style={{fontSize:11,color:C.subtle}}>{cr.acres.toLocaleString()} acres · {cr.yld} {cr.crop==="Alfalfa"?"tons":"bu"}/ac · ${cr.px}/{cr.crop==="Alfalfa"?"ton":"bu"}</div>
                </div>
              </div>
              <div style={{textAlign:"right"}}>
                <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600,color:cr.net>=0?C.olive:C.red}}>{fmt(cr.net)}</div>
                <div style={{fontSize:10,color:yoyChange>=0?C.olive:C.red,fontWeight:600}}>{yoyChange>=0?"▲":"▼"} {Math.abs(yoyChange).toFixed(1)}% YoY</div>
              </div>
            </div>

            {/* Revenue bar visualization */}
            {isSel && <div style={{marginTop:2}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:14}}>
                {[["Revenue",fmt(cr.inc),C.olive],["Costs",fmt(cr.exp),C.red],["Margin",`${cr.margin.toFixed(1)}%`,cr.margin>=0?C.olive:C.red]].map(([l,v,co])=>
                  <div key={l} style={{padding:"10px 12px",background:C.bg,borderRadius:8,border:`1px solid ${C.border}`}}>
                    <div style={{fontSize:9,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.06em",color:C.subtle,marginBottom:3}}>{l}</div>
                    <div style={{fontSize:14,fontWeight:600,color:co}}>{v}</div>
                  </div>)}
              </div>
              {/* Share of revenue bar */}
              <div style={{marginBottom:6}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
                  <div style={{fontSize:10,fontWeight:600,color:C.subtle,textTransform:"uppercase",letterSpacing:"0.06em"}}>Share of Farm Revenue</div>
                  <div style={{fontSize:11,fontWeight:700,color:cr.col}}>{pctOfRev.toFixed(1)}%</div>
                </div>
                <div style={{height:6,background:C.bg2,borderRadius:3,overflow:"hidden"}}>
                  <div style={{height:"100%",width:`${Math.min(pctOfRev,100)}%`,background:cr.col,borderRadius:3,transition:"width 0.5s ease"}}/>
                </div>
              </div>
            </div>}
          </div>;
        })}
      </div>

      {/* Right: Revenue by crop chart + acreage breakdown */}
      <div style={{display:"flex",flexDirection:"column",gap:14}}>
        <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:20,boxShadow:C.shadow,flex:1}}>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:16,fontWeight:600,color:C.black,marginBottom:16}}>Revenue vs Cost by Crop</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={cropData} barGap={2}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false}/>
              <XAxis dataKey="crop" tick={{fontSize:11,fill:C.subtle}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fontSize:10,fill:C.subtle}} axisLine={false} tickLine={false} tickFormatter={v=>fmtK(v)}/>
              <Tooltip content={<CTip/>}/>
              <Bar dataKey="inc" fill={C.olive} radius={[4,4,0,0]} name="Revenue"/>
              <Bar dataKey="exp" fill={C.muted} radius={[4,4,0,0]} name="Costs"/>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Acreage allocation donut */}
        <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:20,boxShadow:C.shadow}}>
          <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:16,fontWeight:600,color:C.black,marginBottom:14}}>Acreage Allocation</div>
          <div style={{display:"flex",alignItems:"center",gap:20}}>
            <ResponsiveContainer width={130} height={130}>
              <PieChart><Pie data={cropData.filter(c=>c.acres>0)} dataKey="acres" nameKey="crop" cx="50%" cy="50%" innerRadius={38} outerRadius={58} paddingAngle={3} strokeWidth={0}>
                {cropData.filter(c=>c.acres>0).map((c,i)=><Cell key={i} fill={c.col}/>)}
              </Pie></PieChart>
            </ResponsiveContainer>
            <div style={{flex:1,display:"flex",flexDirection:"column",gap:8}}>
              {cropData.filter(c=>c.acres>0).map(cr=>
                <div key={cr.crop} style={{display:"flex",alignItems:"center",gap:8}}>
                  <div style={{width:10,height:10,borderRadius:3,background:cr.col,flexShrink:0}}/>
                  <div style={{flex:1,fontSize:12,color:C.heading,fontWeight:500}}>{cr.crop}</div>
                  <div style={{fontSize:12,fontWeight:600,color:C.heading}}>{cr.acres.toLocaleString()}</div>
                  <div style={{fontSize:10,color:C.subtle,width:36,textAlign:"right"}}>{totalAcres>0?(cr.acres/totalAcres*100).toFixed(0):0}%</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* Field Grid */}
    <div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:18,fontWeight:600,color:C.black}}>Active Fields</div>
        <div style={{fontSize:12,color:C.subtle}}>{fields.length} fields tracked</div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:14}}>
        {fields.map(f=>{
          const ft=myTxn.filter(t=>t.field===f);
          const fInc=ft.filter(t=>t.type==="income").reduce((s,t)=>s+t.amt,0);
          const fExp=Math.abs(ft.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amt,0));
          const fNet=fInc-fExp;
          const primaryCrop=ft[0]?.crop||"—";
          const txnCount=ft.length;
          return <div key={f} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,padding:18,boxShadow:C.shadow,transition:"all 0.2s"}}
            onMouseEnter={e=>{e.currentTarget.style.boxShadow=C.shadowH;e.currentTarget.style.transform="translateY(-2px)";}}
            onMouseLeave={e=>{e.currentTarget.style.boxShadow=C.shadow;e.currentTarget.style.transform="translateY(0)";}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
              <div>
                <div style={{fontSize:15,fontWeight:600,color:C.heading,marginBottom:2}}>{f}</div>
                <div style={{display:"flex",alignItems:"center",gap:5}}>
                  <span style={{fontSize:14}}>{cropEmoji[primaryCrop]||"🌱"}</span>
                  <span style={{fontSize:12,color:C.subtle}}>{primaryCrop}</span>
                  <span style={{fontSize:10,color:C.muted}}>· {txnCount} txns</span>
                </div>
              </div>
              <div style={{padding:"4px 10px",borderRadius:8,background:fNet>=0?C.greenM:C.redM}}>
                <div style={{fontSize:12,fontWeight:700,color:fNet>=0?C.olive:C.red}}>{fNet>=0?"+":""}{fmtK(fNet)}</div>
              </div>
            </div>
            {/* Mini bar showing revenue vs cost */}
            <div style={{display:"flex",gap:4,height:6,borderRadius:3,overflow:"hidden",background:C.bg2}}>
              {fInc+fExp>0&&<><div style={{width:`${fInc/(fInc+fExp)*100}%`,background:C.olive,borderRadius:3,transition:"width 0.4s"}}/><div style={{width:`${fExp/(fInc+fExp)*100}%`,background:C.muted,borderRadius:3,transition:"width 0.4s"}}/></>}
            </div>
            <div style={{display:"flex",justifyContent:"space-between",marginTop:8}}>
              <div style={{fontSize:11}}><span style={{color:C.olive,fontWeight:600}}>{fmtK(fInc)}</span><span style={{color:C.muted}}> rev</span></div>
              <div style={{fontSize:11}}><span style={{color:C.heading,fontWeight:600}}>{fmtK(fExp)}</span><span style={{color:C.muted}}> cost</span></div>
            </div>
          </div>;
        })}
      </div>
    </div>
  </div>;
};

const GrowerDocs = ({C}) => {
  const sharedDocs = MOCK_DOCS.filter(d=>d.shared);
  const myReports = reports.filter(r=>r.ent==="Richardson Family Farms"||r.ent==="All Entities");
  const stBadge = (st) => st==="ready"?[C.olive,C.greenM]:st==="pending"?["#C4A44E",C.goldM]:st==="generating"?[C.subtle,C.bg2]:[C.muted,C.bg2];
  const catBadge = {"Tax Return":"#6B7C4E","Compliance":"#5C8A8A","Bank Statement":"#8A8475","Insurance":"#C4A44E","Tax Prep":"#8A5C8A","Receipt":"#B85C5C"};
  const [tab, setTab] = useState("shared");

  return <div style={{display:"flex",flexDirection:"column",gap:16}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div style={{display:"flex",gap:3,background:C.bg2,borderRadius:10,padding:3,border:`1px solid ${C.border}`}}>
        {[["shared","From Accountant"],["reports","Tax & Compliance"],["upload","My Uploads"]].map(([id,l])=>
          <button key={id} onClick={()=>setTab(id)} style={{padding:"7px 16px",borderRadius:8,border:"none",cursor:"pointer",fontSize:12,fontWeight:tab===id?600:400,fontFamily:"inherit",background:tab===id?C.card:"transparent",color:tab===id?C.heading:C.subtle,boxShadow:tab===id?C.shadow:"none",display:"flex",alignItems:"center",gap:6}}>
            {l}{id==="shared"&&<span style={{fontSize:9,fontWeight:700,padding:"1px 6px",borderRadius:10,background:C.olive,color:"#fff"}}>{sharedDocs.length}</span>}
          </button>)}
      </div>
      <><input id="grwUpload2" type="file" accept="image/*,.pdf" style={{display:"none"}} onChange={e=>{if(e.target.files[0])alert("Receipt uploaded: "+e.target.files[0].name+" — Processing with AI...");e.target.value="";}}/><label htmlFor="grwUpload2" style={{display:"inline-flex",alignItems:"center",gap:6,padding:"9px 18px",background:C.olive,color:"#fff",border:"none",borderRadius:100,fontSize:12.5,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}><I n="plus" s={13}/> Upload Receipt</label></>
    </div>

    {tab==="shared" && <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,overflow:"hidden"}}>
      <div style={{padding:"14px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:8}}>
        <div style={{width:6,height:6,borderRadius:"50%",background:C.olive,animation:"pulse 2s infinite"}}/>
        <span style={{fontSize:12,fontWeight:600,color:C.heading}}>Documents shared by your accountant</span>
      </div>
      {sharedDocs.length===0?<div style={{padding:40,textAlign:"center",color:C.subtle}}>No shared documents yet.</div>:
      sharedDocs.map(d=><div key={d.id} style={{padding:"14px 20px",borderBottom:`1px solid ${C.bg2}`,display:"flex",alignItems:"center",gap:14,transition:"background 0.15s"}}
        onMouseEnter={e=>e.currentTarget.style.background=C.bg2} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
        <div style={{width:36,height:36,borderRadius:8,background:C.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:C.subtle}}>{d.type}</div>
        <div style={{flex:1}}>
          <div style={{fontSize:13,fontWeight:500,color:C.heading}}>{d.name}</div>
          <div style={{fontSize:11,color:C.subtle,marginTop:2}}>Shared by {d.by} · {d.date} · {d.size}</div>
        </div>
        <span style={{fontSize:10,fontWeight:600,padding:"3px 8px",borderRadius:20,background:`${catBadge[d.category]||C.subtle}15`,color:catBadge[d.category]||C.subtle}}>{d.category}</span>
        <button onClick={()=>alert("Downloading: "+d.name)} style={{padding:"6px 14px",background:C.olive,color:"#fff",border:"none",borderRadius:6,fontSize:11,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Download</button>
      </div>)}
    </div>}

    {tab==="reports" && <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadow,overflow:"hidden"}}>
      <table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr>{["Document","Type","Due Date","Status","Size"].map(h=>
        <th key={h} style={{textAlign:"left",padding:"10px 16px",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`}}>{h}</th>)}</tr></thead>
        <tbody>{myReports.map(r=>{const [bc,bbg]=stBadge(r.st);return <tr key={r.id} style={{transition:"background 0.15s"}} onMouseEnter={e=>e.currentTarget.style.background=C.bg2} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
          <td style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`,fontWeight:500,fontSize:13}}>{r.name}</td>
          <td style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={C.text} bg={C.bg2}>{r.type}</Badge></td>
          <td style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.subtle}}>{r.due}</td>
          <td style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`}}><Badge color={bc} bg={bbg}>{r.st}</Badge></td>
          <td style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`,fontSize:12,color:C.subtle}}>{r.sz}</td>
        </tr>;})}</tbody></table>
    </div>}

    {tab==="upload" && <div style={{background:C.card,borderRadius:14,border:`2px dashed ${C.border}`,padding:"64px 40px",textAlign:"center"}}>
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.5" strokeLinecap="round" style={{margin:"0 auto 14px"}}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:18,color:C.heading,marginBottom:6}}>Upload receipts and documents</div>
      <div style={{fontSize:13,color:C.subtle}}>Drop files here or click to browse · PDF, CSV, images accepted</div>
      <div style={{fontSize:11,color:C.muted,marginTop:12}}>Your accountant will be notified of new uploads</div>
    </div>}
  </div>;
};

// === SCHEDULE F LINES (IRS Form 1040 Schedule F) ===
const SF_LINES = {
  income: [
    {line:"Line 2",label:"Sales of livestock & resale items",cats:["Crop Sales"]},
    {line:"Line 4a",label:"Agricultural program payments",cats:["Government Payments"]},
    {line:"Line 6a",label:"Crop insurance proceeds",cats:["Crop Insurance"]},
    {line:"Line 7",label:"Custom hire (machine work) income",cats:["Custom Hire Income"]},
    {line:"Line 8",label:"Other farm income",cats:[]},
  ],
  expenses: [
    {line:"Line 10",label:"Car and truck expenses",cats:["Fuel"]},
    {line:"Line 11",label:"Chemicals",cats:["Pesticides"]},
    {line:"Line 12",label:"Conservation expenses",cats:[]},
    {line:"Line 14",label:"Depreciation & section 179",cats:["Equipment"]},
    {line:"Line 16",label:"Feed",cats:[]},
    {line:"Line 17",label:"Fertilizers and lime",cats:["Fertilizer"]},
    {line:"Line 19",label:"Gasoline, fuel, and oil",cats:["Fuel"]},
    {line:"Line 20",label:"Insurance (other than health)",cats:["Insurance"]},
    {line:"Line 22",label:"Labor hired",cats:["Labor"]},
    {line:"Line 24b",label:"Rent — land, animals",cats:["Land Rent"]},
    {line:"Line 25",label:"Repairs and maintenance",cats:["Repairs"]},
    {line:"Line 26",label:"Seeds and plants",cats:["Seed"]},
    {line:"Line 30",label:"Utilities",cats:["Utilities"]},
    {line:"Line 32",label:"Other expenses",cats:[]},
  ],
};

// Map transaction categories to Schedule F lines
const catToSFLine = {};
SF_LINES.income.forEach(l => l.cats.forEach(c => { catToSFLine[c] = l.line; }));
SF_LINES.expenses.forEach(l => l.cats.forEach(c => { catToSFLine[c] = l.line; }));

const ScheduleFPage = ({C, txns, ent}) => {
  const [year, setYear] = useState(2025);
  const [generated, setGenerated] = useState(false);

  const yearTxns = txns.filter(t => t.eid === ent.id && t.date.startsWith(String(year)));

  // Roll up
  const lineAmts = {};
  [...SF_LINES.income, ...SF_LINES.expenses].forEach(l => { lineAmts[l.line] = 0; });

  let uncatCount = 0;
  yearTxns.forEach(t => {
    const line = catToSFLine[t.cat];
    if (line) lineAmts[line] += Math.abs(t.amt);
    else if (t.type === "expense") { lineAmts["Line 32"] += Math.abs(t.amt); }
    else if (t.type === "income") { lineAmts["Line 8"] += Math.abs(t.amt); }
    if (!t.cat) uncatCount++;
  });

  const grossIncome = SF_LINES.income.reduce((s, l) => s + lineAmts[l.line], 0);
  const totalExpenses = SF_LINES.expenses.reduce((s, l) => s + lineAmts[l.line], 0);
  const netProfit = grossIncome - totalExpenses;

  const fmt = n => "$" + Math.abs(n).toLocaleString(undefined, {minimumFractionDigits: 0});

  return <div style={{display:"flex",flexDirection:"column",gap:20,animation:"fadeIn 0.3s ease"}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div>
        <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:20,fontWeight:600,color:C.heading}}>Schedule F — Profit or Loss From Farming</div>
        <div style={{fontSize:12,color:C.subtle,marginTop:2}}>IRS Form 1040 · {ent.name} · Auto-generated from categorized transactions</div>
      </div>
      <div style={{display:"flex",gap:10,alignItems:"center"}}>
        <select value={year} onChange={e=>{setYear(Number(e.target.value));setGenerated(false);}} style={{padding:"8px 12px",border:`1px solid ${C.border}`,borderRadius:8,background:C.card,color:C.heading,fontSize:12,fontFamily:"inherit",cursor:"pointer"}}>
          {[2025,2024,2023].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <button onClick={()=>setGenerated(true)} style={{padding:"9px 18px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:12.5,fontWeight:600,fontFamily:"inherit",cursor:"pointer",display:"flex",alignItems:"center",gap:7}}>
          <I n="predict" s={14}/> Generate Schedule F
        </button>
        {generated&&<button onClick={()=>window.print()} style={{padding:"9px 18px",background:C.heading,color:C.bg,border:"none",borderRadius:8,fontSize:12.5,fontWeight:600,fontFamily:"inherit",cursor:"pointer",display:"flex",alignItems:"center",gap:7}}>
          <I n="download" s={14}/> Print / PDF
        </button>}
      </div>
    </div>

    {!generated ? <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:"80px 40px",textAlign:"center"}}>
      <div style={{fontSize:40,marginBottom:16,opacity:0.3}}>📊</div>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:22,color:C.subtle,marginBottom:8}}>Generate Schedule F</div>
      <div style={{fontSize:13,color:C.muted,maxWidth:400,margin:"0 auto"}}>Select a tax year and click Generate to roll up all categorized transactions into IRS Schedule F line items.</div>
    </div> : <>
      {/* Warnings */}
      {uncatCount > 0 && <div style={{background:C.goldM,border:`1px solid rgba(196,164,78,0.2)`,borderRadius:10,padding:"12px 16px"}}>
        <div style={{fontSize:12,color:C.gold,display:"flex",alignItems:"center",gap:8}}>⚠ {uncatCount} uncategorized transactions not included in totals</div>
      </div>}

      {/* Summary cards */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
        {[["Gross Income",fmt(grossIncome),C.olive],["Total Expenses",fmt(totalExpenses),C.heading],["Net Farm Profit",fmt(netProfit),netProfit>=0?C.olive:C.red],["Transactions",`${yearTxns.length - uncatCount}/${yearTxns.length}`,C.heading]].map(([l,v,co])=>
          <div key={l} style={{background:C.card,borderRadius:12,border:`1px solid ${C.border}`,padding:"16px 18px"}}>
            <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:6}}>{l}</div>
            <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:22,fontWeight:600,color:co}}>{v}</div>
          </div>
        )}
      </div>

      {/* Income section */}
      <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,overflow:"hidden"}}>
        <div style={{padding:"12px 20px",background:C.greenM,borderBottom:`1px solid rgba(107,124,78,0.1)`,fontFamily:"'Cormorant Garamond',serif",fontSize:14,fontWeight:600,color:C.olive}}>Part I — Farm Income</div>
        {SF_LINES.income.map(l => lineAmts[l.line] > 0 && <div key={l.line} style={{padding:"10px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{fontSize:12}}><span style={{fontWeight:600,color:C.heading,marginRight:8}}>{l.line}</span><span style={{color:C.subtle}}>{l.label}</span></div>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:14,fontWeight:600,color:C.olive}}>{fmt(lineAmts[l.line])}</div>
        </div>)}
        <div style={{padding:"12px 20px",background:C.bg,display:"flex",justifyContent:"space-between"}}>
          <div style={{fontSize:12,fontWeight:600,color:C.heading}}>Gross Farm Income</div>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:16,fontWeight:700,color:C.olive}}>{fmt(grossIncome)}</div>
        </div>
      </div>

      {/* Expense section */}
      <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,overflow:"hidden"}}>
        <div style={{padding:"12px 20px",background:C.redM,borderBottom:`1px solid rgba(184,92,92,0.1)`,fontFamily:"'Cormorant Garamond',serif",fontSize:14,fontWeight:600,color:C.red}}>Part II — Farm Expenses</div>
        {SF_LINES.expenses.map(l => lineAmts[l.line] > 0 && <div key={l.line} style={{padding:"10px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{fontSize:12}}><span style={{fontWeight:600,color:C.heading,marginRight:8}}>{l.line}</span><span style={{color:C.subtle}}>{l.label}</span></div>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:14,fontWeight:600,color:C.red}}>{fmt(lineAmts[l.line])}</div>
        </div>)}
        <div style={{padding:"12px 20px",background:C.bg,display:"flex",justifyContent:"space-between"}}>
          <div style={{fontSize:12,fontWeight:600,color:C.heading}}>Total Farm Expenses</div>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:16,fontWeight:700,color:C.red}}>{fmt(totalExpenses)}</div>
        </div>
      </div>

      {/* Net result */}
      <div style={{background:C.card,borderRadius:14,border:`1px solid ${netProfit>=0?"rgba(107,124,78,0.2)":"rgba(184,92,92,0.2)"}`,padding:"28px",textAlign:"center"}}>
        <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:6}}>Net Farm Profit (or Loss)</div>
        <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:36,fontWeight:700,color:netProfit>=0?C.olive:C.red}}>{fmt(netProfit)}</div>
      </div>

      {/* Export */}
      <div style={{display:"flex",justifyContent:"flex-end",gap:10}}>
        <button style={{padding:"9px 18px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,fontSize:12,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading,display:"flex",alignItems:"center",gap:6}}>
          <I n="ledger" s={13}/> Export as PDF
        </button>
        <button style={{padding:"9px 18px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:12.5,fontWeight:600,fontFamily:"inherit",cursor:"pointer",display:"flex",alignItems:"center",gap:6}}>
          Share with Farmer
        </button>
      </div>
    </>}
  </div>;
};

// === DOCUMENT PORTAL ===
const MOCK_DOCS = [
  {id:"d1",name:"2024 Schedule F — Final.pdf",type:"PDF",size:"2.4 MB",date:"2025-01-15",shared:true,category:"Tax Return",by:"Sarah Chen"},
  {id:"d2",name:"FSA Loan Compliance Report.pdf",type:"PDF",size:"1.8 MB",date:"2025-09-30",shared:true,category:"Compliance",by:"Alex Richardson"},
  {id:"d3",name:"Oct Bank Statement.csv",type:"CSV",size:"340 KB",date:"2025-11-02",shared:false,category:"Bank Statement",by:"Sarah Chen"},
  {id:"d4",name:"Crop Insurance Acreage Proof.pdf",type:"PDF",size:"3.1 MB",date:"2025-07-12",shared:true,category:"Insurance",by:"Sarah Chen"},
  {id:"d5",name:"Equipment Depreciation Schedule.xlsx",type:"XLSX",size:"890 KB",date:"2025-03-20",shared:false,category:"Tax Prep",by:"Marcus Webb"},
  {id:"d6",name:"Q3 Fuel Receipts Scan.pdf",type:"PDF",size:"4.2 MB",date:"2025-10-05",shared:false,category:"Receipt",by:"Jake Richardson"},
];

const DocPortalPage = ({C, ent}) => {
  const [docs, setDocs] = useState(MOCK_DOCS);
  const [docsLoaded, setDocsLoaded] = useState(false);
  const [filter, setFilter] = useState("all");
  const [toast, setToast] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  // Load persisted docs for this entity
  useEffect(() => {
    (async () => {
      const saved = await DB.get(`agrovia:docs:${ent?.id}`);
      if (saved) setDocs(saved);
      setDocsLoaded(true);
    })();
  }, [ent?.id]);

  // Save docs when they change
  useEffect(() => { if (docsLoaded && ent?.id) DB.set(`agrovia:docs:${ent.id}`, docs); }, [docs, docsLoaded, ent?.id]);

  const toggleShare = (id) => setDocs(prev => prev.map(d => d.id === id ? {...d, shared: !d.shared} : d));

  const handleFiles = (files) => {
    Array.from(files).forEach(f => {
      const ext = f.name.split(".").pop().toUpperCase();
      const newDoc = {id:`d${Date.now()}${Math.random().toString(36).slice(2,5)}`,name:f.name,type:ext,size:f.size>1e6?`${(f.size/1e6).toFixed(1)} MB`:`${Math.round(f.size/1024)} KB`,date:new Date().toISOString().split("T")[0],shared:false,category:"Receipt",by:"Alex Richardson"};
      setDocs(prev => [newDoc, ...prev]);
    });
    setToast(`✓ ${files.length} document${files.length>1?"s":""} uploaded`);
    setTimeout(()=>setToast(null),3000);
  };

  const fileInputRef = useRef(null);
  const handleUploadClick = () => {
    if(fileInputRef.current) fileInputRef.current.click();
  };

  const filtered = filter === "all" ? docs : filter === "shared" ? docs.filter(d=>d.shared) : docs.filter(d=>!d.shared);
  const catBadge = {
    "Tax Return":"#6B7C4E","Compliance":"#5C8A8A","Bank Statement":"#8A8475",
    "Insurance":"#C4A44E","Tax Prep":"#8A5C8A","Receipt":"#B85C5C"
  };

  return <div style={{display:"flex",flexDirection:"column",gap:20,animation:"fadeIn 0.3s ease"}}
    onDragOver={e=>{e.preventDefault();setDragOver(true);}} onDragLeave={()=>setDragOver(false)} onDrop={e=>{e.preventDefault();setDragOver(false);if(e.dataTransfer.files.length)handleFiles(e.dataTransfer.files);}}>
    <input ref={fileInputRef} type="file" multiple accept=".pdf,.csv,.xlsx,.xls,.doc,.docx,.jpg,.jpeg,.png" style={{display:"none"}} onChange={e=>{if(e.target.files.length)handleFiles(e.target.files);e.target.value="";}}/>
    {toast&&<div style={{position:"fixed",top:20,right:20,zIndex:999,display:"flex",alignItems:"center",gap:8,padding:"12px 20px",background:C.olive,color:"#fff",borderRadius:12,boxShadow:"0 8px 30px rgba(0,0,0,0.15)",fontSize:13,fontWeight:500,animation:"fadeIn 0.3s ease"}}><I n="check" s={16}/>{toast}</div>}
    {dragOver&&<div style={{position:"fixed",inset:0,zIndex:200,background:"rgba(107,124,78,0.1)",backdropFilter:"blur(2px)",display:"flex",alignItems:"center",justifyContent:"center",border:"3px dashed #6B7C4E",borderRadius:20,margin:20,pointerEvents:"none"}}>
      <div style={{textAlign:"center"}}><div style={{fontSize:48,marginBottom:12}}>📄</div><div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:24,fontWeight:600,color:C.olive}}>Drop files to upload</div><div style={{fontSize:14,color:C.subtle,marginTop:4}}>PDF, CSV, XLSX, DOC, Images</div></div>
    </div>}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div>
        <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:20,fontWeight:600,color:C.heading}}>Document Portal</div>
        <div style={{fontSize:12,color:C.subtle,marginTop:2}}>{docs.length} documents · Share files with {ent.contact}</div>
      </div>
      <div style={{display:"flex",gap:10}}>
        <div style={{display:"flex",gap:4,background:C.bg,borderRadius:8,padding:3,border:`1px solid ${C.border}`}}>
          {[["all","All"],["shared","Shared"],["private","Private"]].map(([v,l])=>
            <button key={v} onClick={()=>setFilter(v)} style={{padding:"6px 12px",borderRadius:6,border:"none",background:filter===v?C.card:C.bg,color:filter===v?C.heading:C.subtle,fontSize:11,fontWeight:filter===v?600:400,fontFamily:"inherit",cursor:"pointer",boxShadow:filter===v?C.shadow:"none"}}>{l}</button>
          )}
        </div>
        <button onClick={handleUploadClick} style={{padding:"9px 18px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:12.5,fontWeight:600,fontFamily:"inherit",cursor:"pointer",display:"flex",alignItems:"center",gap:7}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>
          Upload Document
        </button>
      </div>
    </div>

    <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,overflow:"hidden"}}>
      <table style={{width:"100%",borderCollapse:"collapse"}}>
        <thead><tr style={{background:C.bg}}>
          {["Document","Category","Size","Uploaded","By","Farmer Access",""].map(h=>
            <th key={h} style={{textAlign:"left",padding:"10px 16px",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`}}>{h}</th>
          )}
        </tr></thead>
        <tbody>{filtered.map(d => <tr key={d.id} style={{borderBottom:`1px solid ${C.border}`}}>
          <td style={{padding:"12px 16px"}}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <div style={{width:32,height:32,borderRadius:8,background:C.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:C.subtle}}>{d.type}</div>
              <div style={{fontSize:13,fontWeight:500,color:C.heading}}>{d.name}</div>
            </div>
          </td>
          <td style={{padding:"12px 16px"}}><span style={{fontSize:10,fontWeight:600,padding:"3px 8px",borderRadius:20,background:`${catBadge[d.category]||C.subtle}15`,color:catBadge[d.category]||C.subtle}}>{d.category}</span></td>
          <td style={{padding:"12px 16px",fontSize:12,color:C.subtle}}>{d.size}</td>
          <td style={{padding:"12px 16px",fontSize:12,color:C.subtle}}>{d.date}</td>
          <td style={{padding:"12px 16px",fontSize:12,color:C.subtle}}>{d.by}</td>
          <td style={{padding:"12px 16px"}}>
            <button onClick={()=>toggleShare(d.id)} style={{fontSize:11,fontWeight:600,padding:"5px 14px",borderRadius:20,cursor:"pointer",transition:"all 0.2s",fontFamily:"inherit",
              background:d.shared?C.greenM:"transparent",color:d.shared?C.olive:C.muted,border:`1px solid ${d.shared?C.olive:C.border}`}}>
              {d.shared?"✓ Shared":"Share"}
            </button>
          </td>
          <td style={{padding:"12px 16px"}}>
            <button onClick={()=>{setToast("✓ Downloading: "+d.name);setTimeout(()=>setToast(null),2500);}} style={{fontSize:11,color:C.olive,fontWeight:600,background:"none",border:"none",fontFamily:"inherit",cursor:"pointer"}}>Download</button>
          </td>
        </tr>)}</tbody>
      </table>
    </div>

    {/* Upload drop zone at bottom */}
    <div onClick={handleUploadClick} style={{background:C.card,borderRadius:14,border:`2px dashed ${C.border}`,padding:"40px 32px",textAlign:"center",cursor:"pointer",transition:"all 0.2s"}}
      onMouseEnter={e=>{e.currentTarget.style.borderColor=C.olive;e.currentTarget.style.background=C.bg;}} onMouseLeave={e=>{e.currentTarget.style.borderColor=C.border;e.currentTarget.style.background=C.card;}}>
      <div style={{fontSize:32,marginBottom:10}}>📄</div>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:18,fontWeight:600,color:C.heading,marginBottom:4}}>Drag & drop files here</div>
      <div style={{fontSize:12,color:C.subtle}}>or click to browse · PDF, CSV, XLSX, DOC, Images accepted</div>
    </div>
  </div>;
};

// === AI AUTO-CATEGORIZE PAGE ===
const CATEGORIES = ["Seed","Fertilizer","Pesticides","Equipment","Labor","Fuel","Insurance","Land Rent","Utilities","Repairs","Crop Sales","Custom Hire","Government Payments","Crop Insurance","Supplies","Depreciation","Storage","Freight","Veterinary","Feed","Conservation","Interest","Taxes","Other"];

const AICatPage = ({C, txns, ent, setTxns, addActivity}) => {
  const [running, setRunning] = useState(false);
  const [aiRunning, setAiRunning] = useState(false);
  const [results, setResults] = useState(null);
  const [aiResults, setAiResults] = useState([]);
  const [accepted, setAccepted] = useState(new Set());
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [aiProgress, setAiProgress] = useState({done:0,total:0});

  const clientTxns = txns.filter(t => t.eid === ent.id);

  // Rule-based matching
  const RULES = [
    {pattern:"John Deere",cat:"Equipment",conf:95},{pattern:"Syngenta",cat:"Pesticides",conf:94},
    {pattern:"Bayer",cat:"Pesticides",conf:92},{pattern:"Corteva",cat:"Pesticides",conf:90},
    {pattern:"Pioneer",cat:"Seed",conf:93},{pattern:"Nutrien",cat:"Fertilizer",conf:95},
    {pattern:"CHS",cat:"Fuel",conf:88},{pattern:"Cargill",cat:"Crop Sales",conf:90},
    {pattern:"ADM",cat:"Crop Sales",conf:89},{pattern:"AgriSupply",cat:"Supplies",conf:85},
    {pattern:"FarmTech",cat:"Equipment",conf:82},{pattern:"Midwest Seeds",cat:"Seed",conf:91},
    {pattern:"Green Plains",cat:"Fuel",conf:88},{pattern:"County Equipment",cat:"Equipment",conf:86},
    {pattern:"Heritage Insurance",cat:"Insurance",conf:94},{pattern:"Crop Sale",cat:"Crop Sales",conf:96},
    {pattern:"Elevator",cat:"Crop Sales",conf:87},{pattern:"Forward Contract",cat:"Crop Sales",conf:90},
    {pattern:"Spot Market",cat:"Crop Sales",conf:85},{pattern:"fuel",cat:"Fuel",conf:72},
    {pattern:"seed",cat:"Seed",conf:68},{pattern:"insurance",cat:"Insurance",conf:70},
    {pattern:"rent",cat:"Land Rent",conf:65},{pattern:"repair",cat:"Repairs",conf:70},
  ];

  // Phase 1: Rules engine
  const runRules = () => {
    setRunning(true);
    setResults(null);
    setAiResults([]);
    setAiError(null);
    setTimeout(() => {
      const matches = [];
      const allTxns = clientTxns.filter(t => !t.flagged);
      allTxns.forEach(t => {
        for (const r of RULES) {
          if (t.desc.toLowerCase().includes(r.pattern.toLowerCase())) {
            const conf = r.conf + Math.floor(Math.random()*6) - 3;
            matches.push({txn: t, suggestedCat: r.cat, confidence: Math.min(99, Math.max(60, conf)), rule: r.pattern, source:"rules"});
            break;
          }
        }
      });
      const matchedIds = new Set(matches.map(m=>m.txn.id));
      const unmatched = allTxns.filter(t => !matchedIds.has(t.id));
      setResults({
        auto: matches.filter(m => m.confidence >= 85),
        review: matches.filter(m => m.confidence < 85),
        total: allTxns.length,
        matched: matches.length,
        unmatched: unmatched.length,
        unmatchedTxns: unmatched,
      });
      // Auto-apply high confidence
      const autoIds = new Set(matches.filter(m=>m.confidence>=85).map(m=>m.txn.id));
      setTxns(prev => prev.map(t => autoIds.has(t.id) ? {...t, cat: matches.find(m=>m.txn.id===t.id)?.suggestedCat || t.cat, ai: matches.find(m=>m.txn.id===t.id)?.confidence} : t));
      addActivity({id:`ai_${Date.now()}`,eid:ent.id,staff:"AI Engine",action:`Rules engine matched ${matches.filter(m=>m.confidence>=85).length} transactions`,detail:`${matches.length} total matches. ${matches.filter(m=>m.confidence>=85).length} auto-applied (≥85%). ${matches.filter(m=>m.confidence<85).length} for review. ${unmatched.length} unmatched — use Claude AI to categorize.`,time:"Just now",ts:Date.now(),type:"categorize"});
      setRunning(false);
    }, 1500);
  };

  // Phase 2: Claude API for unmatched
  const runClaude = async () => {
    if (!apiKey.trim()) { setAiError("Enter your Anthropic API key first."); return; }
    if (!results?.unmatchedTxns?.length) { setAiError("No unmatched transactions to process."); return; }
    setAiRunning(true);
    setAiError(null);
    setAiProgress({done:0, total:results.unmatchedTxns.length});

    const batch = results.unmatchedTxns.slice(0, 20); // Process up to 20 at a time
    const newResults = [];

    // Build a single prompt with all transactions for efficiency
    const txnList = batch.map((t,i) => `${i+1}. "${t.desc}" — $${Math.abs(t.amt).toLocaleString()} (${t.type})`).join("\n");
    const prompt = `You are an agricultural accounting expert. Categorize each farm transaction into exactly one IRS Schedule F category.

Valid categories: ${CATEGORIES.join(", ")}

Transactions:
${txnList}

Respond with ONLY a JSON array, no other text. Each element: {"index": <number>, "category": "<category>", "confidence": <0-100>, "reasoning": "<brief explanation>"}`;

    try {
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey.trim(),
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 2048,
          messages: [{role:"user", content: prompt}],
        }),
      });

      if (!resp.ok) {
        const err = await resp.json().catch(()=>({}));
        throw new Error(err.error?.message || `API error ${resp.status}`);
      }

      const data = await resp.json();
      const text = data.content?.[0]?.text || "";

      // Parse JSON from response
      let parsed;
      try {
        const jsonStr = text.replace(/```json\n?/g,"").replace(/```/g,"").trim();
        parsed = JSON.parse(jsonStr);
      } catch(e) {
        throw new Error("Failed to parse AI response. Try again.");
      }

      parsed.forEach(item => {
        const txn = batch[item.index - 1];
        if (txn && CATEGORIES.includes(item.category)) {
          newResults.push({
            txn,
            suggestedCat: item.category,
            confidence: Math.min(99, Math.max(60, item.confidence || 80)),
            reasoning: item.reasoning || "",
            source: "claude",
          });
        }
      });

      setAiResults(newResults);
      setAiProgress({done: batch.length, total: batch.length});

      // Auto-apply high confidence Claude results
      const autoAi = newResults.filter(r => r.confidence >= 85);
      if (autoAi.length > 0) {
        const autoAiIds = new Set(autoAi.map(r=>r.txn.id));
        setTxns(prev => prev.map(t => autoAiIds.has(t.id) ? {...t, cat: newResults.find(r=>r.txn.id===t.id)?.suggestedCat || t.cat, ai: newResults.find(r=>r.txn.id===t.id)?.confidence} : t));
      }

      addActivity({id:`claude_${Date.now()}`,eid:ent.id,staff:"Claude AI",action:`Categorized ${newResults.length} transactions via API`,detail:`Claude Haiku processed ${batch.length} unmatched transactions. ${autoAi.length} auto-applied (≥85%). ${newResults.filter(r=>r.confidence<85).length} for review.`,time:"Just now",ts:Date.now(),type:"categorize"});

    } catch(err) {
      setAiError(err.message);
    }
    setAiRunning(false);
  };

  const acceptSuggestion = (txnId, cat, conf) => {
    setTxns(prev => prev.map(t => t.id === txnId ? {...t, cat, ai: conf} : t));
    setAccepted(prev => new Set([...prev, txnId]));
  };

  const allReview = [
    ...(results?.review || []).filter(r => !accepted.has(r.txn.id)),
    ...aiResults.filter(r => r.confidence < 85 && !accepted.has(r.txn.id)),
  ];

  return <div style={{display:"flex",flexDirection:"column",gap:20,animation:"fadeIn 0.3s ease"}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div>
        <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:20,fontWeight:600,color:C.heading}}>AI Auto-Categorize</div>
        <div style={{fontSize:12,color:C.subtle,marginTop:2}}>Rules engine + Claude AI for unmatched · {clientTxns.length} total transactions</div>
      </div>
      <button onClick={runRules} disabled={running||aiRunning} style={{padding:"10px 22px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer",display:"flex",alignItems:"center",gap:8,opacity:running?0.6:1}}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
        {running ? "Phase 1: Rules..." : "Step 1 — Run Rules Engine"}
      </button>
    </div>

    {/* Two-phase overview */}
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
      <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:20}}>
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
          <div style={{width:28,height:28,borderRadius:8,background:C.greenM,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>🔗</div>
          <div><div style={{fontSize:13,fontWeight:600,color:C.heading}}>Phase 1: Rules Engine</div>
            <div style={{fontSize:11,color:C.subtle}}>{RULES.length} vendor patterns · Instant · Free</div></div>
        </div>
        <div style={{fontSize:12,color:C.text,lineHeight:1.6}}>Pattern-matches vendor names like "John Deere" → Equipment, "Syngenta" → Pesticides. Handles ~80% of farm transactions. Self-learning: accepts create new rules.</div>
      </div>
      <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:20}}>
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
          <div style={{width:28,height:28,borderRadius:8,background:"rgba(138,92,138,0.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>🤖</div>
          <div><div style={{fontSize:13,fontWeight:600,color:C.heading}}>Phase 2: Claude AI</div>
            <div style={{fontSize:11,color:C.subtle}}>Haiku · ~$0.001/txn · Your API key</div></div>
        </div>
        <div style={{fontSize:12,color:C.text,lineHeight:1.6}}>For the ~20% the rules miss. Claude reads the description, understands agricultural context, and maps to IRS Schedule F categories with reasoning.</div>
      </div>
    </div>

    {/* Stats */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
      {[["Rules Active",RULES.length + " patterns","🔗"],["Client Transactions",clientTxns.length,"📊"],["Rules Match Rate", results ? `${Math.round(results.matched/results.total*100)}%` : "—","🎯"],["Claude Processed", aiResults.length > 0 ? aiResults.length : "—","🤖"]].map(([l,v,ico])=>
        <div key={l} style={{background:C.card,borderRadius:12,border:`1px solid ${C.border}`,padding:"14px 16px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:4}}>{l}</div>
            <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:20,fontWeight:600,color:C.heading}}>{v}</div></div>
          <div style={{fontSize:22}}>{ico}</div>
        </div>
      )}
    </div>

    {/* Phase 1 running */}
    {running && <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:"48px",textAlign:"center"}}>
      <div style={{fontSize:36,marginBottom:16,animation:"pulse 1.5s infinite"}}>🔗</div>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:18,color:C.heading,marginBottom:6}}>Running Rules Engine...</div>
      <div style={{fontSize:12,color:C.subtle}}>Matching {RULES.length} patterns against {clientTxns.length} transactions</div>
      <div style={{width:200,height:4,background:C.border,borderRadius:2,margin:"16px auto",overflow:"hidden"}}><div style={{width:"70%",height:"100%",background:C.olive,borderRadius:2,animation:"pulse 1.5s infinite"}}/></div>
    </div>}

    {results && !running && <>
      {/* Phase 1 results */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
        {[["Auto-Applied",results.auto.length,C.olive,"Rules ≥85%"],["Rules Review",results.review.filter(r=>!accepted.has(r.txn.id)).length,C.gold,"Rules <85%"],["Unmatched",results.unmatched,C.subtle,"Need Claude AI"],["Total",results.total,C.heading,""]].map(([l,v,co,sub])=>
          <div key={l} style={{background:C.card,borderRadius:12,border:`1px solid ${C.border}`,padding:"14px 16px"}}>
            <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:3}}>{l}</div>
            <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:24,fontWeight:600,color:co}}>{v}</div>
            {sub && <div style={{fontSize:10,color:C.muted,marginTop:2}}>{sub}</div>}
          </div>
        )}
      </div>

      {results.auto.length > 0 && <div style={{background:C.greenM,borderRadius:12,border:`1px solid rgba(107,124,78,0.2)`,padding:"14px 18px",display:"flex",alignItems:"center",gap:10}}>
        <div style={{fontSize:18}}>✓</div>
        <div><div style={{fontSize:13,fontWeight:600,color:C.olive}}>{results.auto.length} transactions auto-categorized by rules engine</div>
          <div style={{fontSize:11,color:C.subtle,marginTop:2}}>High-confidence vendor matches applied automatically.</div></div>
      </div>}

      {/* Phase 2: Claude AI section */}
      {results.unmatched > 0 && <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:20}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div>
            <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:16,fontWeight:600,color:C.heading}}>Step 2 — Claude AI for {results.unmatched} Unmatched</div>
            <div style={{fontSize:12,color:C.subtle,marginTop:2}}>Send unmatched transactions to Claude Haiku for intelligent categorization</div>
          </div>
          <button onClick={runClaude} disabled={aiRunning||!apiKey.trim()} style={{padding:"10px 22px",background:apiKey.trim()?"#8A5C8A":C.muted,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:apiKey.trim()?"pointer":"default",display:"flex",alignItems:"center",gap:8,opacity:aiRunning?0.6:1}}>
            <span style={{fontSize:16}}>🤖</span>
            {aiRunning ? `Processing... (${aiProgress.done}/${aiProgress.total})` : "Run Claude AI"}
          </button>
        </div>

        {/* API Key input */}
        <div style={{background:C.bg,borderRadius:10,padding:16,border:`1px solid ${C.border}`,marginBottom:aiResults.length>0?16:0}}>
          <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:8}}>Anthropic API Key</div>
          <div style={{display:"flex",gap:8}}>
            <input type={showKey?"text":"password"} value={apiKey} onChange={e=>setApiKey(e.target.value)} placeholder="sk-ant-api03-..." style={{flex:1,padding:"10px 14px",border:`1px solid ${C.border}`,borderRadius:8,background:C.card,color:C.heading,fontSize:12,fontFamily:"monospace",outline:"none"}}/>
            <button onClick={()=>setShowKey(!showKey)} style={{padding:"8px 12px",background:C.card,border:`1px solid ${C.border}`,borderRadius:8,fontSize:11,fontFamily:"inherit",cursor:"pointer",color:C.subtle}}>{showKey?"Hide":"Show"}</button>
          </div>
          <div style={{fontSize:10.5,color:C.muted,marginTop:6}}>Your key stays in-browser — never stored. Uses Claude Haiku (~$0.001 per transaction). <a href="https://console.anthropic.com/settings/keys" target="_blank" style={{color:C.olive}}>Get a key →</a></div>
        </div>

        {aiError && <div style={{background:C.redM,borderRadius:8,padding:"10px 14px",marginTop:8}}>
          <div style={{fontSize:12,color:C.red,fontWeight:600}}>⚠ {aiError}</div>
        </div>}

        {aiRunning && <div style={{textAlign:"center",padding:"24px"}}>
          <div style={{fontSize:28,animation:"pulse 1.5s infinite",marginBottom:8}}>🤖</div>
          <div style={{fontSize:13,fontWeight:600,color:C.heading}}>Claude is analyzing {results.unmatchedTxns.length} transactions...</div>
          <div style={{fontSize:11,color:C.subtle,marginTop:4}}>Reading descriptions, understanding agricultural context, mapping to Schedule F</div>
          <div style={{width:200,height:4,background:C.border,borderRadius:2,margin:"12px auto",overflow:"hidden"}}><div style={{height:"100%",background:"#8A5C8A",borderRadius:2,animation:"pulse 1.5s infinite",width:`${aiProgress.total>0?Math.round(aiProgress.done/aiProgress.total*100):50}%`}}/></div>
        </div>}

        {/* Claude results */}
        {aiResults.length > 0 && !aiRunning && <div style={{marginTop:8}}>
          <div style={{background:"rgba(138,92,138,0.08)",borderRadius:12,border:`1px solid rgba(138,92,138,0.15)`,padding:"14px 18px",display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
            <div style={{fontSize:18}}>🤖</div>
            <div><div style={{fontSize:13,fontWeight:600,color:"#8A5C8A"}}>Claude categorized {aiResults.length} transactions</div>
              <div style={{fontSize:11,color:C.subtle,marginTop:2}}>{aiResults.filter(r=>r.confidence>=85).length} auto-applied · {aiResults.filter(r=>r.confidence<85).length} for review</div></div>
          </div>

          {/* Show Claude's reasoning for a few */}
          {aiResults.slice(0,5).map(r => <div key={r.txn.id} style={{padding:"10px 16px",borderBottom:`1px solid ${C.bg}`,display:"flex",alignItems:"center",gap:12}}>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:12.5,fontWeight:500,color:C.heading,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{r.txn.desc}</div>
              {r.reasoning && <div style={{fontSize:10.5,color:C.subtle,marginTop:2,fontStyle:"italic"}}>"{r.reasoning}"</div>}
            </div>
            <span style={{fontSize:10,fontWeight:600,padding:"3px 10px",borderRadius:20,background:"rgba(138,92,138,0.1)",color:"#8A5C8A"}}>{r.confidence}%</span>
            <span style={{fontSize:12,fontWeight:600,color:C.heading,minWidth:80}}>{r.suggestedCat}</span>
            {r.confidence<85 && !accepted.has(r.txn.id) && <>
              <button onClick={()=>acceptSuggestion(r.txn.id,r.suggestedCat,r.confidence)} style={{padding:"4px 12px",background:C.greenM,color:C.olive,border:`1px solid ${C.olive}`,borderRadius:6,fontSize:10,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Accept</button>
              <button style={{padding:"4px 8px",background:"none",color:C.muted,border:`1px solid ${C.border}`,borderRadius:6,fontSize:10,fontFamily:"inherit",cursor:"pointer"}}>Skip</button>
            </>}
            {(r.confidence>=85||accepted.has(r.txn.id)) && <span style={{fontSize:10,color:C.olive,fontWeight:600}}>✓ Applied</span>}
          </div>)}
        </div>}
      </div>}

      {/* Combined review queue */}
      {allReview.length > 0 && <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,overflow:"hidden"}}>
        <div style={{padding:"14px 20px",background:C.goldM,borderBottom:`1px solid rgba(196,164,78,0.15)`,display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:16}}>👀</span>
          <span style={{fontFamily:"'Cormorant Garamond',serif",fontSize:14,fontWeight:600,color:C.heading}}>Review Queue</span>
          <span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:10,background:C.goldM,color:C.gold}}>{allReview.length} items</span>
        </div>
        {allReview.map(r => <div key={r.txn.id} style={{padding:"12px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:14}}>
          <div style={{fontSize:12,width:20,textAlign:"center"}}>{r.source==="claude"?"🤖":"🔗"}</div>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:13,fontWeight:500,color:C.heading,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{r.txn.desc}</div>
            <div style={{fontSize:11,color:C.subtle,marginTop:2}}>{r.txn.date} · ${Math.abs(r.txn.amt).toLocaleString()}{r.reasoning ? ` · "${r.reasoning}"` : ""}</div>
          </div>
          <div style={{fontSize:10,fontWeight:600,padding:"3px 10px",borderRadius:20,background:r.source==="claude"?"rgba(138,92,138,0.1)":C.bg,color:r.source==="claude"?"#8A5C8A":C.subtle}}>{r.confidence}%</div>
          <div style={{fontSize:12,fontWeight:600,color:C.heading,minWidth:90}}>{r.suggestedCat}</div>
          <button onClick={()=>acceptSuggestion(r.txn.id,r.suggestedCat,r.confidence)} style={{padding:"5px 14px",background:C.greenM,color:C.olive,border:`1px solid ${C.olive}`,borderRadius:6,fontSize:11,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Accept</button>
          <button style={{padding:"5px 10px",background:"none",color:C.muted,border:`1px solid ${C.border}`,borderRadius:6,fontSize:11,fontFamily:"inherit",cursor:"pointer"}}>Skip</button>
        </div>)}
      </div>}
    </>}
  </div>;
};

// === NAV & APP ===
// === CSV IMPORT WIZARD ===
const ImportPage = ({C, ent, addTxn, addActivity}) => {
  const [step, setStep] = useState(1);
  const [fileName, setFileName] = useState("");
  const [preview, setPreview] = useState([]);
  const [imported, setImported] = useState(0);
  const [tab, setTab] = useState("csv"); // csv | bank
  const [plaidStep, setPlaidStep] = useState(0); // 0=idle,1=modal,2=searching,3=login,4=accounts,5=syncing,6=done
  const [selectedBank, setSelectedBank] = useState(null);
  const [selectedAccts, setSelectedAccts] = useState([]);
  const [bankSearch, setBankSearch] = useState("");
  const [bankTxns, setBankTxns] = useState([]);
  const [syncProgress, setSyncProgress] = useState(0);

  const BANKS = [
    {id:"chase",name:"JPMorgan Chase",logo:"🏦",color:"#003087",accounts:[{id:"chk1",name:"Business Checking ••4821",type:"checking",bal:142830},{id:"sav1",name:"Business Savings ••7193",type:"savings",bal:89400}]},
    {id:"bofa",name:"Bank of America",logo:"🏛",color:"#012169",accounts:[{id:"chk2",name:"Farm Operating ••3347",type:"checking",bal:67210},{id:"loc1",name:"Ag Line of Credit ••5510",type:"credit",bal:-45000}]},
    {id:"wells",name:"Wells Fargo",logo:"🐴",color:"#D71E28",accounts:[{id:"chk3",name:"Farm Checking ••9912",type:"checking",bal:234560}]},
    {id:"fcsam",name:"Farm Credit Services",logo:"🌾",color:"#2E7D32",accounts:[{id:"loan1",name:"Operating Loan ••2201",type:"loan",bal:-180000},{id:"loan2",name:"Equipment Loan ••2202",type:"loan",bal:-95000}]},
    {id:"fnb",name:"First National Bank",logo:"🏦",color:"#1A237E",accounts:[{id:"chk4",name:"Business Checking ••6634",type:"checking",bal:52300}]},
    {id:"heartland",name:"Heartland Credit Union",logo:"❤️",color:"#C62828",accounts:[{id:"chk5",name:"Farm Checking ••1187",type:"checking",bal:28900}]},
    {id:"agstar",name:"AgStar Financial",logo:"⭐",color:"#F57F17",accounts:[{id:"chk6",name:"Operating Account ••4455",type:"checking",bal:178400}]},
    {id:"usbank",name:"U.S. Bank",logo:"🇺🇸",color:"#002855",accounts:[{id:"chk7",name:"Ag Business ••8823",type:"checking",bal:91200}]},
  ];

  const filteredBanks = bankSearch ? BANKS.filter(b=>b.name.toLowerCase().includes(bankSearch.toLowerCase())) : BANKS;

  const BANK_TXNS = [
    {date:"2025-10-30",desc:"CARGILL GRAIN ELEV DEPOSIT",amt:87200,cat:"Crop Sales",merchant:"Cargill"},
    {date:"2025-10-29",desc:"JOHN DEERE FINANCIAL PMT",amt:-3850,cat:"Equipment",merchant:"John Deere"},
    {date:"2025-10-28",desc:"NUTRIEN AG SOLUTIONS",amt:-14200,cat:"Fertilizer",merchant:"Nutrien"},
    {date:"2025-10-27",desc:"PIONEER SEEDS BOOKING",amt:-26000,cat:"Seed",merchant:"Pioneer"},
    {date:"2025-10-25",desc:"GREEN PLAINS FUEL #4412",amt:-4380,cat:"Fuel",merchant:"Green Plains"},
    {date:"2025-10-24",desc:"RAIN HAIL INSURANCE PREM",amt:-6100,cat:"Insurance",merchant:"Rain and Hail"},
    {date:"2025-10-23",desc:"ADM SOYBEAN SETTLEMENT",amt:52400,cat:"Crop Sales",merchant:"ADM"},
    {date:"2025-10-22",desc:"COUNTY EQUIPMENT PARTS",amt:-2180,cat:"Repairs",merchant:"County Equipment"},
    {date:"2025-10-21",desc:"FSA DIRECT PMT ARC-CO",amt:18900,cat:"Government Payments",merchant:"FSA"},
    {date:"2025-10-20",desc:"CENEX HARVEST STATES FUEL",amt:-1560,cat:"Fuel",merchant:"Cenex"},
    {date:"2025-10-18",desc:"LOCAL CO-OP ELEVATOR WHEAT",amt:41200,cat:"Crop Sales",merchant:"Local Elevator"},
    {date:"2025-10-17",desc:"FARM BUREAU INS PREMIUM",amt:-4450,cat:"Insurance",merchant:"Farm Bureau"},
    {date:"2025-10-15",desc:"SYNGENTA CROP CHEM",amt:-8900,cat:"Pesticides",merchant:"Syngenta"},
    {date:"2025-10-14",desc:"CUSTOM HARVEST INC",amt:-12400,cat:"Custom Hire",merchant:"Custom Harvest"},
    {date:"2025-10-12",desc:"MIDLAND TRUCKING FREIGHT",amt:-3200,cat:"Freight",merchant:"Midland Trucking"},
  ];

  const startPlaid = () => {
    setPlaidStep(1); setSelectedBank(null); setSelectedAccts([]); setBankSearch(""); setBankTxns([]);
  };

  const selectBank = (bank) => {
    setSelectedBank(bank); setPlaidStep(2);
    // Simulate "searching for institution"
    setTimeout(()=>setPlaidStep(3), 1200);
  };

  const bankLogin = () => {
    setPlaidStep(4);
  };

  const toggleAcct = (id) => {
    setSelectedAccts(prev => prev.includes(id) ? prev.filter(a=>a!==id) : [...prev, id]);
  };

  const connectAccounts = () => {
    setPlaidStep(5); setSyncProgress(0);
    // Simulate sync progress
    const total = BANK_TXNS.length;
    let count = 0;
    const iv = setInterval(()=>{
      count++;
      setSyncProgress(Math.round((count/total)*100));
      if(count>=total){
        clearInterval(iv);
        setBankTxns(BANK_TXNS);
        setTimeout(()=>setPlaidStep(6),400);
      }
    }, 120);
  };

  const importBankTxns = () => {
    bankTxns.forEach((r,i)=>{
      addTxn({id:`bank_${Date.now()}_${i}`,date:r.date,desc:r.desc,amt:r.amt,type:r.amt>=0?"income":"expense",cat:r.cat,eid:ent.id,ename:ent.name,crop:["Corn","Soybeans","Wheat"][Math.floor(Math.random()*3)],status:r.cat?"categorized":"pending",ai:r.cat?95:null,field:`Field ${String.fromCharCode(65+Math.floor(Math.random()*5))}-${Math.floor(Math.random()*10)+1}`,flagged:false,notes:`Via ${selectedBank.name} bank feed`});
    });
    addActivity({id:`bank_${Date.now()}`,eid:ent.id,staff:"System",action:`Synced ${bankTxns.length} transactions via Plaid`,detail:`${selectedBank.name} — ${selectedAccts.length} account(s) connected. ${bankTxns.filter(t=>t.cat).length} auto-categorized.`,time:"Just now",ts:Date.now(),type:"import"});
    setPlaidStep(7);
  };

  const simulateUpload = () => {
    setFileName("bank-statement-oct-2025.csv");
    const mockRows = [
      {date:"2025-10-02",desc:"Nutrien Ag Solutions — Fall Fertilizer",amt:-28450,cat:"Fertilizer"},
      {date:"2025-10-03",desc:"Cargill Grain — Corn Delivery #4421",amt:142800,cat:"Crop Sales"},
      {date:"2025-10-05",desc:"John Deere Financial — Lease Payment",amt:-3850,cat:"Equipment"},
      {date:"2025-10-08",desc:"Rain and Hail Insurance — Crop Premium",amt:-12200,cat:"Insurance"},
      {date:"2025-10-10",desc:"Green Plains Fuel — Diesel 2,400 gal",amt:-8760,cat:"Fuel"},
      {date:"2025-10-12",desc:"ADM — Soybean Forward Contract Settlement",amt:89400,cat:"Crop Sales"},
      {date:"2025-10-15",desc:"County Equipment — Combine Repair Parts",amt:-4280,cat:"Repairs"},
      {date:"2025-10-18",desc:"FSA — ARC-CO Program Payment",amt:34200,cat:""},
      {date:"2025-10-20",desc:"Cenex Harvest States — Fuel & Lubricants",amt:-3120,cat:"Fuel"},
      {date:"2025-10-22",desc:"Pioneer Seeds — 2026 Spring Booking",amt:-52000,cat:"Seed"},
      {date:"2025-10-25",desc:"Local Elevator — Wheat Sale Spot Market",amt:67500,cat:"Crop Sales"},
      {date:"2025-10-28",desc:"Farm Bureau — Property & Liability Premium",amt:-8900,cat:"Insurance"},
    ];
    setPreview(mockRows);
    setStep(2);
  };

  const runImport = () => {
    setStep(4);
    const count = preview.length;
    preview.forEach((r, i) => {
      addTxn({id:`imp_${Date.now()}_${i}`,date:r.date,desc:r.desc,amt:r.amt,type:r.amt>=0?"income":"expense",cat:r.cat||null,eid:ent.id,ename:ent.name,crop:["Corn","Soybeans","Wheat"][Math.floor(Math.random()*3)],status:"pending",ai:null,field:`Field ${String.fromCharCode(65+Math.floor(Math.random()*5))}-${Math.floor(Math.random()*10)+1}`,flagged:false,notes:null});
    });
    setImported(count);
    addActivity({id:`imp_${Date.now()}`,eid:ent.id,staff:"Sarah Chen",action:`Imported ${count} transactions from CSV`,detail:`${fileName} — ${count} transactions imported. ${preview.filter(r=>r.cat).length} pre-categorized, ${preview.filter(r=>!r.cat).length} need categorization.`,time:"Just now",ts:Date.now(),type:"import"});
  };

  const fmtA = n => (n>=0?"+":"")+new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:0}).format(n);

  return <div style={{display:"flex",flexDirection:"column",gap:20,animation:"fadeIn 0.3s ease"}}>
    {/* Import Method Tabs */}
    <div style={{display:"flex",gap:3,background:C.bg2,borderRadius:10,padding:3,border:`1px solid ${C.border}`}}>
      {[["csv","📄 CSV / File Upload"],["bank","🏦 Connect Bank (Plaid)"]].map(([id,l])=>
        <button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:"10px 16px",borderRadius:8,border:"none",cursor:"pointer",fontSize:13,fontWeight:tab===id?600:400,fontFamily:"inherit",background:tab===id?C.card:"transparent",color:tab===id?C.heading:C.subtle,boxShadow:tab===id?C.shadow:"none",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>{l}</button>)}
    </div>

    {tab==="bank" && <>
      {/* Bank Feed Status */}
      {plaidStep===0 && <div style={{display:"flex",flexDirection:"column",gap:16}}>
        <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:28,textAlign:"center"}}>
          <div style={{width:64,height:64,borderRadius:16,background:"linear-gradient(135deg, #00C853, #2E7D32)",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px",fontSize:28}}>🏦</div>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:22,fontWeight:600,color:C.heading,marginBottom:6}}>Connect Bank Accounts</div>
          <div style={{fontSize:14,color:C.subtle,maxWidth:440,margin:"0 auto 8px"}}>Securely link {ent.name}'s bank accounts to auto-import transactions daily. Powered by Plaid — 12,000+ institutions supported.</div>
          <div style={{fontSize:11,color:C.muted,marginBottom:24}}>256-bit encryption · Read-only access · SOC 2 compliant</div>
          <button onClick={startPlaid} style={{padding:"14px 32px",background:C.olive,color:"#fff",border:"none",borderRadius:100,fontSize:15,fontWeight:600,fontFamily:"inherit",cursor:"pointer",boxShadow:`0 4px 16px rgba(107,124,78,0.3)`}}>
            Connect a Bank Account
          </button>
        </div>

        {/* How it works */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:14}}>
          {[["🔗","Connect","Link any checking, savings, or credit account securely through Plaid"],["🔄","Auto-Sync","Transactions import daily. No more CSV exports or manual entry"],["🤖","AI Categorize","Our engine auto-matches vendors to farm expense categories"]].map(([ic,t,d])=>
            <div key={t} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:20,textAlign:"center"}}>
              <div style={{fontSize:28,marginBottom:10}}>{ic}</div>
              <div style={{fontSize:14,fontWeight:600,color:C.heading,marginBottom:4}}>{t}</div>
              <div style={{fontSize:12,color:C.subtle,lineHeight:1.5}}>{d}</div>
            </div>)}
        </div>
      </div>}

      {/* Plaid Step 7: All done */}
      {plaidStep===7 && <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:"48px 40px",textAlign:"center"}}>
        <div style={{width:56,height:56,borderRadius:"50%",background:C.greenM,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px",fontSize:24}}>✓</div>
        <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:24,fontWeight:600,color:C.olive,marginBottom:8}}>Bank Feed Connected!</div>
        <div style={{fontSize:14,color:C.subtle,marginBottom:4}}>{bankTxns.length} transactions imported from {selectedBank?.name}</div>
        <div style={{fontSize:13,color:C.heading,marginBottom:4}}>{selectedAccts.length} account(s) linked · Auto-sync enabled</div>
        <div style={{fontSize:12,color:C.olive,fontWeight:600,marginBottom:24}}>Transactions will sync automatically every 24 hours</div>
        <div style={{display:"flex",gap:12,justifyContent:"center"}}>
          <button onClick={()=>{setPlaidStep(0);}} style={{padding:"10px 22px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,fontSize:13,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading}}>Connect Another</button>
          <button style={{padding:"10px 22px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Go to Ledger →</button>
        </div>
      </div>}

      {/* Plaid Step 6: Review synced txns */}
      {plaidStep===6 && <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,overflow:"hidden"}}>
        <div style={{padding:"16px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div><div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:16,fontWeight:600,color:C.heading}}>Synced Transactions — {bankTxns.length} found</div>
            <div style={{fontSize:11,color:C.subtle,marginTop:2}}>From {selectedBank?.name} · Last 30 days · {bankTxns.filter(t=>t.cat).length} auto-categorized</div></div>
          <button onClick={importBankTxns} style={{padding:"10px 24px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Import All →</button>
        </div>
        <table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:C.bg}}>
          {["Date","Description","Merchant","Amount","Category"].map(h=><th key={h} style={{textAlign:h==="Amount"?"right":"left",padding:"10px 16px",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`}}>{h}</th>)}
        </tr></thead><tbody>{bankTxns.map((t,i)=><tr key={i} style={{borderBottom:`1px solid ${C.bg}`}}>
          <td style={{padding:"10px 16px",fontSize:12,color:C.subtle}}>{t.date}</td>
          <td style={{padding:"10px 16px",fontSize:12.5,fontWeight:500,color:C.heading}}>{t.desc}</td>
          <td style={{padding:"10px 16px",fontSize:12,color:C.subtle}}>{t.merchant}</td>
          <td style={{padding:"10px 16px",textAlign:"right",fontWeight:600,fontFamily:"'Cormorant Garamond',serif",fontSize:14,color:t.amt>=0?C.olive:C.red}}>{fmtA(t.amt)}</td>
          <td style={{padding:"10px 16px"}}><span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:10,background:C.greenM,color:C.olive}}>{t.cat}</span></td>
        </tr>)}</tbody></table>
      </div>}

      {/* Plaid Modal Overlay */}
      {plaidStep>=1 && plaidStep<=5 && <div style={{position:"fixed",inset:0,zIndex:999,background:"rgba(0,0,0,0.5)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center"}} onClick={()=>setPlaidStep(0)}>
        <div onClick={e=>e.stopPropagation()} style={{width:420,maxHeight:"80vh",background:"#fff",borderRadius:16,overflow:"hidden",boxShadow:"0 24px 80px rgba(0,0,0,0.25)"}}>
          {/* Plaid-style header */}
          <div style={{padding:"20px 24px",background:"#f7f7f7",borderBottom:"1px solid #e5e5e5",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <div style={{width:28,height:28,borderRadius:8,background:"#000",display:"flex",alignItems:"center",justifyContent:"center"}}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/></svg>
              </div>
              <div><div style={{fontSize:14,fontWeight:700,color:"#1a1a1a"}}>Agrovia</div><div style={{fontSize:10,color:"#888"}}>Powered by Plaid</div></div>
            </div>
            <button onClick={()=>setPlaidStep(0)} style={{background:"none",border:"none",fontSize:20,color:"#999",cursor:"pointer",padding:4}}>×</button>
          </div>

          {/* Step 1: Bank selection */}
          {plaidStep===1 && <div style={{padding:"0"}}>
            <div style={{padding:"20px 24px 12px"}}>
              <div style={{fontSize:18,fontWeight:700,color:"#1a1a1a",marginBottom:4}}>Select your bank</div>
              <div style={{fontSize:13,color:"#666",marginBottom:16}}>Search from 12,000+ supported institutions</div>
              <div style={{position:"relative"}}>
                <input value={bankSearch} onChange={e=>setBankSearch(e.target.value)} placeholder="Search for your bank..." style={{width:"100%",padding:"12px 16px 12px 40px",border:"1.5px solid #ddd",borderRadius:10,fontSize:14,fontFamily:"inherit",outline:"none",background:"#fafafa",color:"#1a1a1a"}}/>
                <span style={{position:"absolute",left:14,top:"50%",transform:"translateY(-50%)",fontSize:16}}>🔍</span>
              </div>
            </div>
            <div style={{maxHeight:320,overflowY:"auto",padding:"0 12px 16px"}}>
              {filteredBanks.map(b=><div key={b.id} onClick={()=>selectBank(b)} style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",margin:"4px 0",borderRadius:10,cursor:"pointer",transition:"all 0.15s",border:"1.5px solid transparent"}}
                onMouseEnter={e=>{e.currentTarget.style.background="#f5f5f5";e.currentTarget.style.borderColor="#e0e0e0";}} onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.borderColor="transparent";}}>
                <div style={{width:40,height:40,borderRadius:10,background:b.color,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,color:"white"}}>{b.logo}</div>
                <div style={{flex:1}}><div style={{fontSize:14,fontWeight:600,color:"#1a1a1a"}}>{b.name}</div><div style={{fontSize:11,color:"#999"}}>{b.accounts.length} account{b.accounts.length>1?"s":""} available</div></div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="2" strokeLinecap="round"><path d="M9 18l6-6-6-6"/></svg>
              </div>)}
            </div>
          </div>}

          {/* Step 2: Connecting to institution */}
          {plaidStep===2 && <div style={{padding:"48px 24px",textAlign:"center"}}>
            <div style={{width:48,height:48,borderRadius:12,background:selectedBank?.color,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px",fontSize:24}}>{selectedBank?.logo}</div>
            <div style={{fontSize:16,fontWeight:700,color:"#1a1a1a",marginBottom:8}}>Connecting to {selectedBank?.name}...</div>
            <div style={{width:180,height:4,background:"#eee",borderRadius:2,margin:"0 auto",overflow:"hidden"}}><div style={{height:"100%",background:selectedBank?.color||"#000",borderRadius:2,width:"60%",animation:"pulse 1s infinite"}}/></div>
            <div style={{fontSize:12,color:"#999",marginTop:12}}>Establishing secure connection</div>
          </div>}

          {/* Step 3: Bank login */}
          {plaidStep===3 && <div style={{padding:"24px"}}>
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:24}}>
              <div style={{width:40,height:40,borderRadius:10,background:selectedBank?.color,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,color:"white"}}>{selectedBank?.logo}</div>
              <div><div style={{fontSize:16,fontWeight:700,color:"#1a1a1a"}}>{selectedBank?.name}</div><div style={{fontSize:11,color:"#999"}}>Enter your online banking credentials</div></div>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:12,marginBottom:20}}>
              <div><div style={{fontSize:11,fontWeight:600,color:"#666",marginBottom:4}}>Username</div>
                <input defaultValue="farm_operator" style={{width:"100%",padding:"12px 14px",border:"1.5px solid #ddd",borderRadius:8,fontSize:14,fontFamily:"inherit",outline:"none",color:"#1a1a1a"}}/></div>
              <div><div style={{fontSize:11,fontWeight:600,color:"#666",marginBottom:4}}>Password</div>
                <input type="password" defaultValue="••••••••••" style={{width:"100%",padding:"12px 14px",border:"1.5px solid #ddd",borderRadius:8,fontSize:14,fontFamily:"inherit",outline:"none",color:"#1a1a1a"}}/></div>
            </div>
            <button onClick={bankLogin} style={{width:"100%",padding:"14px",background:"#1a1a1a",color:"white",border:"none",borderRadius:10,fontSize:15,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Log In</button>
            <div style={{display:"flex",alignItems:"center",gap:6,justifyContent:"center",marginTop:14}}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>
              <span style={{fontSize:10,color:"#999"}}>Your credentials are encrypted and never stored by Agrovia</span>
            </div>
          </div>}

          {/* Step 4: Select accounts */}
          {plaidStep===4 && selectedBank && <div style={{padding:"24px"}}>
            <div style={{fontSize:18,fontWeight:700,color:"#1a1a1a",marginBottom:4}}>Select accounts</div>
            <div style={{fontSize:13,color:"#666",marginBottom:20}}>Choose which accounts to sync transactions from</div>
            {selectedBank.accounts.map(a=><div key={a.id} onClick={()=>toggleAcct(a.id)} style={{display:"flex",alignItems:"center",gap:14,padding:"16px",margin:"8px 0",borderRadius:10,border:`1.5px solid ${selectedAccts.includes(a.id)?"#6B7C4E":"#e5e5e5"}`,background:selectedAccts.includes(a.id)?"rgba(107,124,78,0.04)":"#fff",cursor:"pointer",transition:"all 0.2s"}}>
              <div style={{width:24,height:24,borderRadius:6,border:`2px solid ${selectedAccts.includes(a.id)?"#6B7C4E":"#ccc"}`,background:selectedAccts.includes(a.id)?"#6B7C4E":"transparent",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:14,transition:"all 0.2s"}}>{selectedAccts.includes(a.id)?"✓":""}</div>
              <div style={{flex:1}}><div style={{fontSize:14,fontWeight:600,color:"#1a1a1a"}}>{a.name}</div><div style={{fontSize:11,color:"#999",textTransform:"capitalize"}}>{a.type}</div></div>
              <div style={{fontSize:16,fontWeight:700,fontFamily:"'Cormorant Garamond',serif",color:a.bal>=0?"#2E7D32":"#C62828"}}>${Math.abs(a.bal).toLocaleString()}</div>
            </div>)}
            <button disabled={selectedAccts.length===0} onClick={connectAccounts} style={{width:"100%",padding:"14px",marginTop:16,background:selectedAccts.length>0?"#1a1a1a":"#ddd",color:selectedAccts.length>0?"white":"#999",border:"none",borderRadius:10,fontSize:15,fontWeight:600,fontFamily:"inherit",cursor:selectedAccts.length>0?"pointer":"not-allowed"}}>Connect {selectedAccts.length} Account{selectedAccts.length!==1?"s":""}</button>
          </div>}

          {/* Step 5: Syncing */}
          {plaidStep===5 && <div style={{padding:"48px 24px",textAlign:"center"}}>
            <div style={{fontSize:40,marginBottom:12,animation:"pulse 1.5s infinite"}}>🔄</div>
            <div style={{fontSize:16,fontWeight:700,color:"#1a1a1a",marginBottom:8}}>Syncing transactions...</div>
            <div style={{width:240,height:6,background:"#eee",borderRadius:3,margin:"0 auto 12px",overflow:"hidden"}}>
              <div style={{height:"100%",background:"linear-gradient(90deg, #6B7C4E, #8FA862)",borderRadius:3,transition:"width 0.15s",width:`${syncProgress}%`}}/>
            </div>
            <div style={{fontSize:13,color:"#666"}}>{syncProgress}% — Pulling last 30 days of transactions</div>
            <div style={{fontSize:11,color:"#999",marginTop:8}}>AI is matching vendors to farm expense categories</div>
          </div>}
        </div>
      </div>}
    </>}

    {tab==="csv" && <>
    {/* Steps indicator */}
    <div style={{display:"flex",gap:4,alignItems:"center"}}>
      {[["1","Upload File"],["2","Map Columns"],["3","Preview"],["4","Complete"]].map(([n,l],i)=>
        <div key={n} style={{display:"flex",alignItems:"center",gap:4,flex:1}}>
          <div style={{width:28,height:28,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,
            background:step>=i+1?C.olive:"transparent",color:step>=i+1?"#fff":C.muted,border:`2px solid ${step>=i+1?C.olive:C.border}`}}>{step>i+1?"✓":n}</div>
          <span style={{fontSize:12,fontWeight:step===i+1?600:400,color:step===i+1?C.heading:C.subtle}}>{l}</span>
          {i<3&&<div style={{flex:1,height:2,background:step>i+1?C.olive:C.border,borderRadius:1,marginLeft:4}}/>}
        </div>
      )}
    </div>

    {step===1 && <div style={{background:C.card,borderRadius:14,border:`2px dashed ${C.border}`,padding:"64px 40px",textAlign:"center",cursor:"pointer",transition:"border-color 0.2s"}} onClick={simulateUpload}
      onMouseEnter={e=>e.currentTarget.style.borderColor=C.olive} onMouseLeave={e=>e.currentTarget.style.borderColor=C.border}>
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke={C.muted} strokeWidth="1.5" strokeLinecap="round" style={{margin:"0 auto 16px"}}><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:20,color:C.heading,marginBottom:6}}>Drop your CSV, QBO, or OFX file here</div>
      <div style={{fontSize:13,color:C.subtle}}>Or click to browse · Supports bank statements, QuickBooks exports, and OFX files</div>
      <div style={{fontSize:11,color:C.muted,marginTop:12}}>Click to simulate with sample data</div>
    </div>}

    {step===2 && <>
      <div style={{background:C.greenM,borderRadius:10,padding:"12px 16px",display:"flex",alignItems:"center",gap:8}}>
        <span style={{fontSize:16}}>📄</span>
        <div><span style={{fontSize:13,fontWeight:600,color:C.olive}}>{fileName}</span><span style={{fontSize:12,color:C.subtle,marginLeft:8}}>{preview.length} rows detected</span></div>
      </div>
      <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:20}}>
        <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:16,fontWeight:600,color:C.heading,marginBottom:14}}>Column Mapping</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:12}}>
          {[["Date","Column A → date (auto-detected)"],["Description","Column B → description (auto-detected)"],["Amount","Column C → amount (auto-detected)"],["Category","Column D → category (auto-detected)"]].map(([f,v])=>
            <div key={f} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 14px",background:C.bg,borderRadius:8,border:`1px solid ${C.border}`}}>
              <div style={{fontSize:11,fontWeight:600,color:C.heading,minWidth:80}}>{f}</div>
              <div style={{fontSize:12,color:C.olive}}>✓ {v}</div>
            </div>
          )}
        </div>
        <button onClick={()=>setStep(3)} style={{marginTop:16,padding:"10px 24px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Continue to Preview →</button>
      </div>
    </>}

    {step===3 && <>
      <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,overflow:"hidden"}}>
        <div style={{padding:"14px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:16,fontWeight:600,color:C.heading}}>Preview — {preview.length} transactions</div>
          <button onClick={runImport} style={{padding:"9px 22px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Import All →</button>
        </div>
        <table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr style={{background:C.bg}}>
          {["Date","Description","Amount","Category"].map(h=><th key={h} style={{textAlign:h==="Amount"?"right":"left",padding:"10px 16px",fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`}}>{h}</th>)}
        </tr></thead><tbody>{preview.map((r,i)=><tr key={i} style={{borderBottom:`1px solid ${C.bg}`}}>
          <td style={{padding:"10px 16px",fontSize:12,color:C.subtle}}>{r.date}</td>
          <td style={{padding:"10px 16px",fontSize:12.5,fontWeight:500,color:C.heading}}>{r.desc}</td>
          <td style={{padding:"10px 16px",textAlign:"right",fontWeight:600,fontFamily:"'Cormorant Garamond',serif",fontSize:14,color:r.amt>=0?C.olive:C.red}}>{fmtA(r.amt)}</td>
          <td style={{padding:"10px 16px"}}>{r.cat?<span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:10,background:C.greenM,color:C.olive}}>{r.cat}</span>:<span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:10,background:C.goldM,color:C.gold}}>Uncategorized</span>}</td>
        </tr>)}</tbody></table>
      </div>
    </>}

    {step===4 && <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:"64px 40px",textAlign:"center"}}>
      <div style={{width:56,height:56,borderRadius:"50%",background:C.greenM,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px",fontSize:24}}>✓</div>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:24,fontWeight:600,color:C.olive,marginBottom:8}}>Import Complete</div>
      <div style={{fontSize:14,color:C.subtle,marginBottom:4}}>{imported} transactions imported from {fileName}</div>
      <div style={{fontSize:13,color:C.heading,marginBottom:24}}>{preview.filter(r=>r.cat).length} pre-categorized · {preview.filter(r=>!r.cat).length} need categorization</div>
      <div style={{display:"flex",gap:12,justifyContent:"center"}}>
        <button onClick={()=>{setStep(1);setPreview([]);setFileName("");}} style={{padding:"10px 22px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,fontSize:13,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading}}>Import More</button>
        <button style={{padding:"10px 22px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Go to Categorize →</button>
      </div>
    </div>}
    </>}
  </div>;
};

// === CLIENT NOTES ===
const ClientNotesPage = ({C, ent, activity, addActivity}) => {
  const [note, setNote] = useState("");
  const postNote = () => {
    if (!note.trim()) return;
    addActivity({id:`n_${Date.now()}`,eid:ent.id,staff:"Sarah Chen",action:"Left a note for client",detail:note,time:"Just now",ts:Date.now(),type:"note"});
    setNote("");
  };
  const notes = activity.filter(a=>a.eid===ent.id && a.type==="note");
  const icons={categorize:"📂",reconcile:"✓",report:"📊",note:"💬",compliance:"🏛",tax:"📋",analysis:"🔍",onboard:"🚀",import:"📥",edit:"✏️"};
  return <div style={{display:"flex",flexDirection:"column",gap:20,animation:"fadeIn 0.3s ease"}}>
    {/* Compose */}
    <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:20}}>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:16,fontWeight:600,color:C.heading,marginBottom:12}}>Leave a Note for {ent.contact}</div>
      <div style={{fontSize:12,color:C.subtle,marginBottom:12}}>This note will be visible to the farmer in their portal in real-time.</div>
      <textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Type your message here..." style={{width:"100%",minHeight:100,padding:14,border:`1px solid ${C.border}`,borderRadius:10,background:C.bg,color:C.heading,fontSize:13,fontFamily:"inherit",resize:"vertical",outline:"none"}}/>
      <div style={{display:"flex",justifyContent:"flex-end",marginTop:10}}>
        <button onClick={postNote} disabled={!note.trim()} style={{padding:"9px 22px",background:note.trim()?C.olive:C.muted,color:"#fff",border:"none",borderRadius:8,fontSize:12.5,fontWeight:600,fontFamily:"inherit",cursor:note.trim()?"pointer":"default"}}>Send Note</button>
      </div>
    </div>
    {/* History */}
    <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,overflow:"hidden"}}>
      <div style={{padding:"14px 20px",borderBottom:`1px solid ${C.border}`,fontFamily:"'Cormorant Garamond',serif",fontSize:16,fontWeight:600,color:C.heading}}>Note History</div>
      {notes.length===0?<div style={{padding:"40px",textAlign:"center",color:C.subtle,fontSize:13}}>No notes yet. Leave a note above to communicate with your client.</div>:
      notes.map(a=><div key={a.id} style={{padding:"14px 20px",borderBottom:`1px solid ${C.bg}`,display:"flex",gap:12}}>
        <div style={{width:32,height:32,borderRadius:"50%",background:STAFF.find(s=>s.name===a.staff)?.color||C.olive,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:10,fontWeight:700,flexShrink:0}}>{a.staff.split(" ").map(w=>w[0]).join("")}</div>
        <div style={{flex:1}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div style={{fontSize:13,fontWeight:600,color:C.heading}}>{a.staff}</div>
            <div style={{fontSize:11,color:C.muted}}>{a.time}</div>
          </div>
          <div style={{fontSize:12.5,color:C.text,marginTop:4,lineHeight:1.6}}>{a.detail}</div>
        </div>
      </div>)}
    </div>
  </div>;
};

// === INVITE FARMER ===
const InvitePage = ({C, ent, addActivity}) => {
  const [sent, setSent] = useState(false);
  const link = `https://app.grainandledger.com/signup/farmer?client=${ent.id}&firm=firm_01&email=${encodeURIComponent(ent.email)}&name=${encodeURIComponent(ent.contact)}`;
  const sendInvite = () => { setSent(true); addActivity({id:`inv_${Date.now()}`,eid:ent.id,staff:"Sarah Chen",action:`Invited ${ent.contact} to farmer portal`,detail:`Signup link sent to ${ent.email}. They can now view transactions, documents, and activity in real-time.`,time:"Just now",ts:Date.now(),type:"onboard"}); };

  return <div style={{display:"flex",flexDirection:"column",gap:20,animation:"fadeIn 0.3s ease",maxWidth:600}}>
    <div>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:20,fontWeight:600,color:C.heading}}>Invite Farmer to Portal</div>
      <div style={{fontSize:12,color:C.subtle,marginTop:4}}>Give {ent.contact} access to view their financial data, documents, and your activity in real-time.</div>
    </div>

    <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:24}}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:20}}>
        <div><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:6}}>Client</div>
          <div style={{padding:"10px 14px",background:C.bg,borderRadius:8,border:`1px solid ${C.border}`,fontSize:13,color:C.heading}}>{ent.name}</div></div>
        <div><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:6}}>Contact</div>
          <div style={{padding:"10px 14px",background:C.bg,borderRadius:8,border:`1px solid ${C.border}`,fontSize:13,color:C.heading}}>{ent.contact}</div></div>
        <div style={{gridColumn:"span 2"}}><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:6}}>Email</div>
          <div style={{padding:"10px 14px",background:C.bg,borderRadius:8,border:`1px solid ${C.border}`,fontSize:13,color:C.heading}}>{ent.email}</div></div>
      </div>

      <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:6}}>Signup Link</div>
      <div style={{padding:"10px 14px",background:C.bg,borderRadius:8,border:`1px solid ${C.border}`,fontSize:11,color:C.subtle,wordBreak:"break-all",marginBottom:16}}>{link}</div>

      <div style={{fontSize:12,color:C.subtle,marginBottom:16,padding:"12px 14px",background:C.goldM,borderRadius:8,border:"1px solid rgba(196,164,78,0.15)"}}>
        <strong style={{color:C.gold}}>What they'll see:</strong> Transaction summaries, shared documents, real-time activity feed from your team, and the ability to upload receipts.
      </div>

      {!sent ? <button onClick={sendInvite} style={{width:"100%",padding:"12px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:14,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>
        Send Invitation
      </button> : <div style={{background:C.greenM,borderRadius:8,padding:"14px 16px",display:"flex",alignItems:"center",gap:10}}>
        <div style={{fontSize:18}}>✓</div>
        <div><div style={{fontSize:13,fontWeight:600,color:C.olive}}>Invitation Sent!</div>
          <div style={{fontSize:12,color:C.subtle}}>{ent.contact} will receive an email with their signup link.</div></div>
      </div>}
    </div>
  </div>;
};

// === INVOICING ENGINE ===
const InvoicePage = ({C, ent, addActivity}) => {
  const [tab,setTab]=useState("all");
  const [showNew,setShowNew]=useState(false);
  const INIT_INVOICES = [
    {id:"INV-001",client:ent?.name||"Richardson Farms",contact:ent?.contact||"Jake Richardson",email:"jake@richardson.farm",items:[{desc:"Q3 2025 Bookkeeping Services",qty:1,rate:2500},{desc:"Schedule F Preparation",qty:1,rate:1200},{desc:"AI Transaction Categorization — 847 txns",qty:1,rate:800}],status:"paid",issued:"2025-09-01",due:"2025-09-30",paid:"2025-09-28",notes:"Thank you for your business."},
    {id:"INV-002",client:ent?.name||"Richardson Farms",contact:ent?.contact||"Jake Richardson",email:"jake@richardson.farm",items:[{desc:"Q4 2025 Bookkeeping Services",qty:1,rate:2500},{desc:"Year-End Tax Planning",qty:3,rate:450},{desc:"Compliance Audit Review",qty:1,rate:950}],status:"sent",issued:"2025-12-01",due:"2025-12-31",paid:null,notes:"Net 30 terms."},
    {id:"INV-003",client:ent?.name||"Richardson Farms",contact:ent?.contact||"Jake Richardson",email:"jake@richardson.farm",items:[{desc:"January 2026 Retainer",qty:1,rate:2500},{desc:"Schedule F Filing — 2025 Tax Year",qty:1,rate:1800}],status:"overdue",issued:"2026-01-15",due:"2026-02-14",paid:null,notes:"Payment overdue — please remit."},
    {id:"INV-004",client:ent?.name||"Richardson Farms",contact:ent?.contact||"Jake Richardson",email:"jake@richardson.farm",items:[{desc:"February 2026 Retainer",qty:1,rate:2500},{desc:"Plaid Bank Feed Setup",qty:1,rate:350}],status:"draft",issued:"2026-02-28",due:"2026-03-30",paid:null,notes:""},
  ];
  const [invoices,setInvoices]=useState(INIT_INVOICES);
  const [invoicesLoaded,setInvoicesLoaded]=useState(false);

  // Load persisted invoices for this entity
  useEffect(() => {
    (async () => {
      const saved = await DB.get(`agrovia:invoices:${ent?.id}`);
      if (saved) setInvoices(saved);
      setInvoicesLoaded(true);
    })();
  }, [ent?.id]);

  // Save invoices when they change
  useEffect(() => { if (invoicesLoaded && ent?.id) DB.set(`agrovia:invoices:${ent.id}`, invoices); }, [invoices, invoicesLoaded, ent?.id]);
  const [selected,setSelected]=useState(null);
  const [newInv,setNewInv]=useState({items:[{desc:"",qty:1,rate:0}],notes:"",due:30});

  const fmt=n=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2}).format(n);
  const invTotal=inv=>inv.items.reduce((s,i)=>s+i.qty*i.rate,0);
  const filtered=tab==="all"?invoices:invoices.filter(i=>i.status===tab);
  const totals={all:invoices.reduce((s,i)=>s+invTotal(i),0),paid:invoices.filter(i=>i.status==="paid").reduce((s,i)=>s+invTotal(i),0),outstanding:invoices.filter(i=>["sent","overdue"].includes(i.status)).reduce((s,i)=>s+invTotal(i),0),overdue:invoices.filter(i=>i.status==="overdue").reduce((s,i)=>s+invTotal(i),0)};
  const stColors={paid:C.olive,sent:"#3B82F6",overdue:C.red,draft:C.muted};
  const stLabels={paid:"Paid",sent:"Sent",overdue:"Overdue",draft:"Draft"};

  const createInvoice=()=>{
    const id=`INV-${String(invoices.length+1).padStart(3,"0")}`;
    const today=new Date().toISOString().split("T")[0];
    const dueDate=new Date(Date.now()+newInv.due*86400000).toISOString().split("T")[0];
    const inv={id,client:ent.name,contact:ent.contact,email:`${ent.contact.split(" ")[0].toLowerCase()}@${ent.name.toLowerCase().replace(/\s+/g,"")}.com`,items:newInv.items.filter(i=>i.desc&&i.rate>0),status:"draft",issued:today,due:dueDate,paid:null,notes:newInv.notes};
    setInvoices(prev=>[inv,...prev]);
    addActivity?.({id:`inv_${Date.now()}`,eid:ent.id,staff:"Sarah Chen",action:`Created invoice ${id}`,detail:`${fmt(invTotal(inv))} — ${inv.items.length} line items`,time:"Just now",ts:Date.now(),type:"invoice"});
    setShowNew(false);
    setNewInv({items:[{desc:"",qty:1,rate:0}],notes:"",due:30});
  };

  const sendInvoice=(id)=>{
    setInvoices(prev=>prev.map(i=>i.id===id?{...i,status:"sent"}:i));
    addActivity?.({id:`inv_send_${Date.now()}`,eid:ent.id,staff:"System",action:`Invoice ${id} sent`,detail:`Emailed to ${ent.contact}`,time:"Just now",ts:Date.now(),type:"invoice"});
  };
  const markPaid=(id)=>{
    const today=new Date().toISOString().split("T")[0];
    setInvoices(prev=>prev.map(i=>i.id===id?{...i,status:"paid",paid:today}:i));
  };

  if(selected){
    const inv=invoices.find(i=>i.id===selected);
    if(!inv)return null;
    return <div style={{animation:"fadeIn 0.3s ease"}}>
      <button onClick={()=>setSelected(null)} style={{display:"flex",alignItems:"center",gap:6,background:"none",border:"none",cursor:"pointer",color:C.subtle,fontSize:12,fontWeight:500,fontFamily:"inherit",marginBottom:16,padding:0}}>← Back to Invoices</button>
      <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:32}}>
        {/* Invoice header */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:32,paddingBottom:24,borderBottom:`1px solid ${C.border}`}}>
          <div>
            <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:28,fontWeight:600,color:C.heading}}>{inv.id}</div>
            <div style={{fontSize:13,color:C.subtle,marginTop:4}}>Issued {inv.issued} · Due {inv.due}</div>
          </div>
          <div style={{textAlign:"right"}}>
            <span style={{fontSize:11,fontWeight:700,padding:"4px 14px",borderRadius:100,color:"white",background:stColors[inv.status]}}>{stLabels[inv.status]}</span>
            <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:32,fontWeight:600,color:C.heading,marginTop:8}}>{fmt(invTotal(inv))}</div>
          </div>
        </div>
        {/* Bill To */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:32,marginBottom:28}}>
          <div><div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",color:C.subtle,marginBottom:8}}>Bill To</div>
            <div style={{fontSize:14,fontWeight:600,color:C.heading}}>{inv.contact}</div>
            <div style={{fontSize:13,color:C.subtle}}>{inv.client}</div>
            <div style={{fontSize:13,color:C.subtle}}>{inv.email}</div></div>
          <div><div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",color:C.subtle,marginBottom:8}}>From</div>
            <div style={{fontSize:14,fontWeight:600,color:C.heading}}>Richardson & Associates</div>
            <div style={{fontSize:13,color:C.subtle}}>1200 Farm Bureau Drive, Des Moines, IA</div>
            <div style={{fontSize:13,color:C.subtle}}>alex@richardsonag.com</div></div>
        </div>
        {/* Line items */}
        <table style={{width:"100%",borderCollapse:"collapse",marginBottom:24}}>
          <thead><tr style={{borderBottom:`2px solid ${C.border}`}}>
            {["Description","Qty","Rate","Amount"].map((h,i)=><th key={h} style={{textAlign:i>0?"right":"left",padding:"10px 12px",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",color:C.subtle}}>{h}</th>)}
          </tr></thead>
          <tbody>{inv.items.map((item,i)=><tr key={i} style={{borderBottom:`1px solid ${C.bg}`}}>
            <td style={{padding:"12px",fontSize:14,color:C.heading}}>{item.desc}</td>
            <td style={{padding:"12px",textAlign:"right",fontSize:13,color:C.subtle}}>{item.qty}</td>
            <td style={{padding:"12px",textAlign:"right",fontSize:13,color:C.subtle}}>{fmt(item.rate)}</td>
            <td style={{padding:"12px",textAlign:"right",fontWeight:600,fontSize:14,color:C.heading}}>{fmt(item.qty*item.rate)}</td>
          </tr>)}</tbody>
        </table>
        {/* Total */}
        <div style={{display:"flex",justifyContent:"flex-end",marginBottom:24}}>
          <div style={{width:280}}>
            <div style={{display:"flex",justifyContent:"space-between",padding:"8px 0",fontSize:13,color:C.subtle}}><span>Subtotal</span><span>{fmt(invTotal(inv))}</span></div>
            <div style={{display:"flex",justifyContent:"space-between",padding:"8px 0",fontSize:13,color:C.subtle,borderBottom:`1px solid ${C.border}`}}><span>Tax (0%)</span><span>{fmt(0)}</span></div>
            <div style={{display:"flex",justifyContent:"space-between",padding:"12px 0",fontFamily:"'Cormorant Garamond',serif",fontSize:22,fontWeight:600,color:C.heading}}><span>Total</span><span>{fmt(invTotal(inv))}</span></div>
          </div>
        </div>
        {inv.notes&&<div style={{padding:"14px 16px",background:C.bg,borderRadius:8,fontSize:13,color:C.subtle,fontStyle:"italic"}}>{inv.notes}</div>}
        {/* Actions */}
        <div style={{display:"flex",gap:10,marginTop:24}}>
          {inv.status==="draft"&&<button onClick={()=>{sendInvoice(inv.id);setSelected(null);}} style={{padding:"10px 24px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Send Invoice</button>}
          {["sent","overdue"].includes(inv.status)&&<button onClick={()=>{markPaid(inv.id);setSelected(null);}} style={{padding:"10px 24px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Mark as Paid</button>}
          <button onClick={()=>{
            const html=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${inv.id}</title><style>*{margin:0;padding:0;box-sizing:border-box;font-family:'Segoe UI',system-ui,sans-serif;}body{padding:48px;max-width:800px;margin:0 auto;color:#2E2B25;}h1{font-family:Georgia,serif;font-size:32px;font-weight:600;margin-bottom:4px;}.subtitle{color:#8A8475;font-size:13px;margin-bottom:32px;}.grid{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-bottom:28px;}.label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#8A8475;margin-bottom:8px;}.val{font-size:14px;color:#2E2B25;line-height:1.6;}table{width:100%;border-collapse:collapse;margin-bottom:24px;}th{text-align:left;padding:10px 12px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;color:#8A8475;border-bottom:2px solid #E8E5DD;}td{padding:12px;font-size:14px;border-bottom:1px solid #F5F4EF;}.r{text-align:right;}.total-row{display:flex;justify-content:flex-end;}.total-box{width:280px;}.total-line{display:flex;justify-content:space-between;padding:8px 0;font-size:13px;color:#8A8475;}.total-final{display:flex;justify-content:space-between;padding:12px 0;font-size:22px;font-weight:600;font-family:Georgia,serif;border-top:2px solid #E8E5DD;}.status{display:inline-block;padding:4px 14px;border-radius:100px;color:white;font-size:11px;font-weight:700;background:${{paid:"#6B7C4E",sent:"#3B82F6",overdue:"#B85C5C",draft:"#8A8475"}[inv.status]||"#8A8475"};}.notes{padding:14px 16px;background:#F5F4EF;border-radius:8px;font-size:13px;color:#8A8475;font-style:italic;margin-top:16px;}@media print{body{padding:24px;}}</style></head><body><div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:32px;padding-bottom:24px;border-bottom:1px solid #E8E5DD;"><div><h1>${inv.id}</h1><div class="subtitle">Issued ${inv.issued} · Due ${inv.due}</div></div><div style="text-align:right"><span class="status">${stLabels[inv.status]}</span><div style="font-family:Georgia,serif;font-size:32px;font-weight:600;margin-top:8px;">$${invTotal(inv).toLocaleString("en-US",{minimumFractionDigits:2})}</div></div></div><div class="grid"><div><div class="label">Bill To</div><div class="val"><strong>${inv.contact}</strong><br>${inv.client}<br>${inv.email}</div></div><div><div class="label">From</div><div class="val"><strong>Richardson & Associates</strong><br>1200 Farm Bureau Drive, Des Moines, IA<br>alex@richardsonag.com</div></div></div><table><thead><tr><th>Description</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Amount</th></tr></thead><tbody>${inv.items.map(i=>`<tr><td>${i.desc}</td><td class="r">${i.qty}</td><td class="r">$${i.rate.toLocaleString("en-US",{minimumFractionDigits:2})}</td><td class="r" style="font-weight:600">$${(i.qty*i.rate).toLocaleString("en-US",{minimumFractionDigits:2})}</td></tr>`).join("")}</tbody></table><div class="total-row"><div class="total-box"><div class="total-line"><span>Subtotal</span><span>$${invTotal(inv).toLocaleString("en-US",{minimumFractionDigits:2})}</span></div><div class="total-line"><span>Tax (0%)</span><span>$0.00</span></div><div class="total-final"><span>Total Due</span><span>$${invTotal(inv).toLocaleString("en-US",{minimumFractionDigits:2})}</span></div></div></div>${inv.notes?`<div class="notes">${inv.notes}</div>`:""}<script>window.onload=()=>window.print();<\/script></body></html>`;
            const w=window.open("","_blank","width=800,height=1000");if(w){w.document.write(html);w.document.close();}
          }} style={{padding:"10px 24px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,fontSize:13,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading}}>Print / PDF</button>
          <button onClick={()=>{const dup={...inv,id:`INV-${String(invoices.length+1).padStart(3,"0")}`,status:"draft",issued:new Date().toISOString().split("T")[0],due:new Date(Date.now()+30*86400000).toISOString().split("T")[0],paid:null};setInvoices(prev=>[dup,...prev]);setSelected(dup.id);}} style={{padding:"10px 24px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,fontSize:13,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading}}>Duplicate</button>
        </div>
      </div>
    </div>;
  }

  return <div style={{display:"flex",flexDirection:"column",gap:20,animation:"fadeIn 0.3s ease"}}>
    {/* Stats */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
      {[["Total Invoiced",fmt(totals.all),"📋",C.heading],["Collected",fmt(totals.paid),"✅",C.olive],["Outstanding",fmt(totals.outstanding),"📨","#3B82F6"],["Overdue",fmt(totals.overdue),"⚠️",C.red]].map(([l,v,ic,co])=>
        <div key={l} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"18px 20px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
            <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle}}>{l}</div><span style={{fontSize:16}}>{ic}</span>
          </div>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:24,fontWeight:600,color:co}}>{v}</div>
        </div>)}
    </div>

    {/* Tabs + New */}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
      <div style={{display:"flex",gap:3,background:C.bg2,borderRadius:10,padding:3}}>
        {[["all","All"],["draft","Drafts"],["sent","Sent"],["overdue","Overdue"],["paid","Paid"]].map(([id,l])=>
          <button key={id} onClick={()=>setTab(id)} style={{padding:"7px 16px",borderRadius:7,border:"none",cursor:"pointer",fontSize:12,fontWeight:tab===id?600:400,fontFamily:"inherit",background:tab===id?C.card:"transparent",color:tab===id?C.heading:C.subtle}}>{l} {id!=="all"&&<span style={{fontSize:10,opacity:0.6}}>({invoices.filter(i=>id==="all"||i.status===id).length})</span>}</button>)}
      </div>
      <button onClick={()=>setShowNew(true)} style={{padding:"9px 20px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:12,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>+ New Invoice</button>
    </div>

    {/* Invoice list */}
    <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,overflow:"hidden"}}>
      <table style={{width:"100%",borderCollapse:"collapse"}}>
        <thead><tr style={{background:C.bg}}>
          {["Invoice","Client","Amount","Status","Issued","Due",""].map(h=><th key={h} style={{textAlign:h==="Amount"?"right":h===""?"center":"left",padding:"10px 16px",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,borderBottom:`1px solid ${C.border}`}}>{h}</th>)}
        </tr></thead>
        <tbody>{filtered.map(inv=><tr key={inv.id} onClick={()=>setSelected(inv.id)} style={{borderBottom:`1px solid ${C.bg}`,cursor:"pointer",transition:"background 0.15s"}}
          onMouseEnter={e=>e.currentTarget.style.background=C.bg2} onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
          <td style={{padding:"12px 16px",fontSize:13,fontWeight:600,color:C.heading}}>{inv.id}</td>
          <td style={{padding:"12px 16px"}}><div style={{fontSize:13,color:C.heading}}>{inv.contact}</div><div style={{fontSize:11,color:C.subtle}}>{inv.client}</div></td>
          <td style={{padding:"12px 16px",textAlign:"right",fontFamily:"'Cormorant Garamond',serif",fontSize:16,fontWeight:600,color:C.heading}}>{fmt(invTotal(inv))}</td>
          <td style={{padding:"12px 16px"}}><span style={{fontSize:10,fontWeight:700,padding:"3px 10px",borderRadius:100,color:"white",background:stColors[inv.status]}}>{stLabels[inv.status]}</span></td>
          <td style={{padding:"12px 16px",fontSize:12,color:C.subtle}}>{inv.issued}</td>
          <td style={{padding:"12px 16px",fontSize:12,color:inv.status==="overdue"?C.red:C.subtle,fontWeight:inv.status==="overdue"?600:400}}>{inv.due}</td>
          <td style={{padding:"12px 16px",textAlign:"center"}}>{inv.status==="draft"&&<button onClick={e=>{e.stopPropagation();sendInvoice(inv.id);}} style={{padding:"4px 12px",background:C.olive,color:"#fff",border:"none",borderRadius:6,fontSize:10,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Send</button>}
            {["sent","overdue"].includes(inv.status)&&<button onClick={e=>{e.stopPropagation();markPaid(inv.id);}} style={{padding:"4px 12px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,fontSize:10,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading}}>Mark Paid</button>}
          </td>
        </tr>)}</tbody>
      </table>
    </div>

    {/* New Invoice Modal */}
    {showNew&&<div style={{position:"fixed",inset:0,zIndex:999,background:"rgba(0,0,0,0.5)",backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center"}} onClick={()=>setShowNew(false)}>
      <div onClick={e=>e.stopPropagation()} style={{width:600,maxHeight:"85vh",overflowY:"auto",background:C.card,borderRadius:16,padding:32,boxShadow:"0 24px 80px rgba(0,0,0,0.2)"}}>
        <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:22,fontWeight:600,color:C.heading,marginBottom:20}}>New Invoice</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:20}}>
          <div><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",color:C.subtle,marginBottom:4}}>Client</div>
            <input readOnly value={ent.name} style={{width:"100%",padding:"10px 14px",border:`1px solid ${C.border}`,borderRadius:8,background:C.bg,color:C.heading,fontSize:13,fontFamily:"inherit"}}/></div>
          <div><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",color:C.subtle,marginBottom:4}}>Payment Terms</div>
            <select value={newInv.due} onChange={e=>setNewInv(p=>({...p,due:+e.target.value}))} style={{width:"100%",padding:"10px 14px",border:`1px solid ${C.border}`,borderRadius:8,background:C.bg,color:C.heading,fontSize:13,fontFamily:"inherit"}}>
              <option value={15}>Net 15</option><option value={30}>Net 30</option><option value={45}>Net 45</option><option value={60}>Net 60</option>
            </select></div>
        </div>
        <div style={{fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:8}}>Line Items</div>
        {newInv.items.map((item,idx)=><div key={idx} style={{display:"grid",gridTemplateColumns:"1fr 60px 100px 40px",gap:8,marginBottom:8}}>
          <input placeholder="Description" value={item.desc} onChange={e=>{const items=[...newInv.items];items[idx]={...items[idx],desc:e.target.value};setNewInv(p=>({...p,items}));}} style={{padding:"10px 12px",border:`1px solid ${C.border}`,borderRadius:8,background:C.bg,color:C.heading,fontSize:13,fontFamily:"inherit"}}/>
          <input type="number" placeholder="Qty" value={item.qty} onChange={e=>{const items=[...newInv.items];items[idx]={...items[idx],qty:+e.target.value};setNewInv(p=>({...p,items}));}} style={{padding:"10px 8px",border:`1px solid ${C.border}`,borderRadius:8,background:C.bg,color:C.heading,fontSize:13,fontFamily:"inherit",textAlign:"center"}}/>
          <input type="number" placeholder="Rate" value={item.rate||""} onChange={e=>{const items=[...newInv.items];items[idx]={...items[idx],rate:+e.target.value};setNewInv(p=>({...p,items}));}} style={{padding:"10px 8px",border:`1px solid ${C.border}`,borderRadius:8,background:C.bg,color:C.heading,fontSize:13,fontFamily:"inherit",textAlign:"right"}}/>
          <button onClick={()=>{const items=newInv.items.filter((_,i)=>i!==idx);setNewInv(p=>({...p,items:items.length?items:[{desc:"",qty:1,rate:0}]}));}} style={{background:"none",border:"none",color:C.red,cursor:"pointer",fontSize:16}}>×</button>
        </div>)}
        <button onClick={()=>setNewInv(p=>({...p,items:[...p.items,{desc:"",qty:1,rate:0}]}))} style={{padding:"6px 14px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:6,fontSize:11,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.subtle,marginBottom:16}}>+ Add Line Item</button>
        <div style={{display:"flex",justifyContent:"flex-end",padding:"12px 0",borderTop:`1px solid ${C.border}`,marginBottom:16}}>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:20,fontWeight:600,color:C.heading}}>Total: {fmt(newInv.items.reduce((s,i)=>s+i.qty*i.rate,0))}</div>
        </div>
        <div style={{marginBottom:16}}><div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",color:C.subtle,marginBottom:4}}>Notes / Terms</div>
          <textarea value={newInv.notes} onChange={e=>setNewInv(p=>({...p,notes:e.target.value}))} placeholder="Payment terms, thank you message, etc." style={{width:"100%",minHeight:60,padding:"10px 12px",border:`1px solid ${C.border}`,borderRadius:8,background:C.bg,color:C.heading,fontSize:13,fontFamily:"inherit",resize:"vertical"}}/></div>
        <div style={{display:"flex",gap:10,justifyContent:"flex-end"}}>
          <button onClick={()=>setShowNew(false)} style={{padding:"10px 22px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,fontSize:13,fontFamily:"inherit",cursor:"pointer",color:C.heading}}>Cancel</button>
          <button onClick={createInvoice} style={{padding:"10px 22px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Create Invoice</button>
        </div>
      </div>
    </div>}
  </div>;
};

// === BANK RECONCILIATION ===
const ReconPage = ({C, txns, ent}) => {
  const clientTxns = txns.filter(t=>t.eid===(ent?.id));
  const fmt=n=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:2}).format(n);
  const [bankBal,setBankBal]=useState(142830);
  const [stmtDate]=useState("2026-02-28");
  const [matched,setMatched]=useState(new Set());
  const [tab,setTab]=useState("unmatched");

  // Mock bank statement entries (from bank)
  const bankEntries = [
    {id:"b1",date:"2025-10-28",desc:"FARM BUREAU INS PREMIUM",amt:-8900,ref:"CHK 4421"},
    {id:"b2",date:"2025-10-25",desc:"LOCAL ELEVATOR WHEAT DEP",amt:67500,ref:"DEP"},
    {id:"b3",date:"2025-10-22",desc:"PIONEER SEEDS BOOKING",amt:-52000,ref:"ACH"},
    {id:"b4",date:"2025-10-20",desc:"CENEX HARVEST STATES",amt:-3120,ref:"DEBIT"},
    {id:"b5",date:"2025-10-18",desc:"FSA ARC-CO PROGRAM PMT",amt:34200,ref:"ACH GOV"},
    {id:"b6",date:"2025-10-15",desc:"COUNTY EQUIP PARTS",amt:-4280,ref:"CHK 4422"},
    {id:"b7",date:"2025-10-12",desc:"ADM SOYBEAN SETTLEMENT",amt:89400,ref:"WIRE"},
    {id:"b8",date:"2025-10-10",desc:"GREEN PLAINS FUEL",amt:-8760,ref:"DEBIT"},
    {id:"b9",date:"2025-10-08",desc:"RAIN HAIL INS CROP",amt:-12200,ref:"ACH"},
    {id:"b10",date:"2025-10-05",desc:"JOHN DEERE FINANCIAL",amt:-3850,ref:"ACH"},
    {id:"b11",date:"2025-10-03",desc:"CARGILL GRAIN DELIVERY",amt:142800,ref:"WIRE"},
    {id:"b12",date:"2025-10-02",desc:"NUTRIEN AG FERTILIZER",amt:-28450,ref:"ACH"},
  ];

  // Matching book entries (from ledger)
  const bookEntries = clientTxns.slice(0,12).map((t,i)=>({...t,bankMatch:bankEntries[i]?.id||null}));

  const toggleMatch=(bankId)=>{
    setMatched(prev=>{const n=new Set(prev);n.has(bankId)?n.delete(bankId):n.add(bankId);return n;});
  };
  const matchAll=()=>setMatched(new Set(bankEntries.map(b=>b.id)));
  const unmatchedBank=bankEntries.filter(b=>!matched.has(b.id));
  const matchedBank=bankEntries.filter(b=>matched.has(b.id));
  const bookTotal=bankEntries.reduce((s,b)=>s+b.amt,0);
  const matchedTotal=matchedBank.reduce((s,b)=>s+b.amt,0);
  const difference=bankBal-bookTotal;

  return <div style={{display:"flex",flexDirection:"column",gap:20,animation:"fadeIn 0.3s ease"}}>
    {/* Recon header */}
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
      {[["Bank Balance",fmt(bankBal),"🏦",C.heading],["Book Balance",fmt(bookTotal),"📒",C.olive],["Matched",fmt(matchedTotal)+` (${matched.size}/${bankEntries.length})`,"✅","#3B82F6"],["Difference",fmt(difference),difference===0?"🎯":"⚠️",Math.abs(difference)<1?C.olive:C.red]].map(([l,v,ic,co])=>
        <div key={l} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"18px 20px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
            <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle}}>{l}</div><span style={{fontSize:16}}>{ic}</span>
          </div>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:20,fontWeight:600,color:co}}>{v}</div>
        </div>)}
    </div>

    {/* Account & Statement info */}
    <div style={{display:"flex",gap:14}}>
      <div style={{flex:1,background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"16px 20px",display:"flex",alignItems:"center",gap:14}}>
        <div style={{width:40,height:40,borderRadius:10,background:"#003087",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,color:"white"}}>🏦</div>
        <div><div style={{fontSize:14,fontWeight:600,color:C.heading}}>JPMorgan Chase — Business Checking ••4821</div>
          <div style={{fontSize:11,color:C.subtle}}>Statement ending {stmtDate} · {bankEntries.length} transactions</div></div>
      </div>
      <div style={{display:"flex",gap:8}}>
        <button onClick={matchAll} style={{padding:"10px 20px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:12,fontWeight:600,fontFamily:"inherit",cursor:"pointer",whiteSpace:"nowrap"}}>Auto-Match All</button>
        <button style={{padding:"10px 20px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,fontSize:12,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading,whiteSpace:"nowrap"}}>Import Statement</button>
      </div>
    </div>

    {/* Tabs */}
    <div style={{display:"flex",gap:3,background:C.bg2,borderRadius:10,padding:3,alignSelf:"flex-start"}}>
      {[["unmatched",`Unmatched (${unmatchedBank.length})`],["matched",`Matched (${matchedBank.length})`],["all",`All (${bankEntries.length})`]].map(([id,l])=>
        <button key={id} onClick={()=>setTab(id)} style={{padding:"7px 16px",borderRadius:7,border:"none",cursor:"pointer",fontSize:12,fontWeight:tab===id?600:400,fontFamily:"inherit",background:tab===id?C.card:"transparent",color:tab===id?C.heading:C.subtle}}>{l}</button>)}
    </div>

    {/* Reconciliation table — side by side */}
    <div style={{display:"grid",gridTemplateColumns:"1fr 40px 1fr",gap:0}}>
      {/* Bank Side */}
      <div style={{background:C.card,borderRadius:"14px 0 0 14px",border:`1px solid ${C.border}`,overflow:"hidden"}}>
        <div style={{padding:"12px 16px",background:"#003087",color:"white",fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em"}}>🏦 Bank Statement</div>
        {(tab==="unmatched"?unmatchedBank:tab==="matched"?matchedBank:bankEntries).map(b=><div key={b.id} style={{padding:"10px 16px",borderBottom:`1px solid ${C.bg}`,display:"flex",alignItems:"center",gap:10,background:matched.has(b.id)?C.greenM:"transparent"}}>
          <input type="checkbox" checked={matched.has(b.id)} onChange={()=>toggleMatch(b.id)} style={{accentColor:C.olive}}/>
          <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:12.5,fontWeight:500,color:C.heading,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{b.desc}</div>
            <div style={{fontSize:10,color:C.subtle}}>{b.date} · Ref: {b.ref}</div>
          </div>
          <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:14,fontWeight:600,color:b.amt>=0?C.olive:C.red,textAlign:"right",minWidth:80}}>{fmt(b.amt)}</div>
        </div>)}
      </div>
      {/* Match indicator */}
      <div style={{display:"flex",flexDirection:"column",justifyContent:"center",alignItems:"center",gap:8,background:C.bg}}>
        {bankEntries.slice(0,tab==="unmatched"?unmatchedBank.length:tab==="matched"?matchedBank.length:bankEntries.length).map((_,i)=>
          <div key={i} style={{width:20,height:20,borderRadius:"50%",background:matched.has((tab==="unmatched"?unmatchedBank:tab==="matched"?matchedBank:bankEntries)[i]?.id)?C.greenM:C.bg2,border:`1px solid ${matched.has((tab==="unmatched"?unmatchedBank:tab==="matched"?matchedBank:bankEntries)[i]?.id)?C.olive:C.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,color:C.olive}}>
            {matched.has((tab==="unmatched"?unmatchedBank:tab==="matched"?matchedBank:bankEntries)[i]?.id)?"✓":""}
          </div>)}
      </div>
      {/* Book Side */}
      <div style={{background:C.card,borderRadius:"0 14px 14px 0",border:`1px solid ${C.border}`,overflow:"hidden"}}>
        <div style={{padding:"12px 16px",background:C.olive,color:"white",fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em"}}>📒 Agrovia Ledger</div>
        {(tab==="unmatched"?unmatchedBank:tab==="matched"?matchedBank:bankEntries).map((b,i)=>{
          const match=bookEntries[bankEntries.indexOf(b)];
          return <div key={b.id} style={{padding:"10px 16px",borderBottom:`1px solid ${C.bg}`,display:"flex",alignItems:"center",gap:10,background:matched.has(b.id)?C.greenM:"transparent"}}>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:12.5,fontWeight:500,color:C.heading,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{match?.desc||"—"}</div>
              <div style={{fontSize:10,color:C.subtle}}>{match?.date||"—"} · {match?.cat||"Uncategorized"}</div>
            </div>
            <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:14,fontWeight:600,color:b.amt>=0?C.olive:C.red,textAlign:"right",minWidth:80}}>{match?fmt(b.amt):"—"}</div>
          </div>;
        })}
      </div>
    </div>

    {/* Finalize */}
    {matched.size===bankEntries.length&&<div style={{background:C.greenM,border:`1px solid ${C.olive}`,borderRadius:12,padding:"20px 24px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
      <div><div style={{fontSize:14,fontWeight:600,color:C.olive}}>✓ All transactions matched — ready to finalize</div>
        <div style={{fontSize:12,color:C.subtle,marginTop:2}}>Bank and book balances are reconciled with a $0.00 difference</div></div>
      <button style={{padding:"10px 24px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Finalize Reconciliation</button>
    </div>}
  </div>;
};

// === FINANCIAL REPORTS ===
const ReportsPage = ({C, txns, ent}) => {
  const clientTxns = txns.filter(t=>t.eid===(ent?.id));
  const fmt=n=>new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",minimumFractionDigits:0}).format(n);
  const [activeReport,setActiveReport]=useState("pl");
  const [period]=useState("2025");
  const inc=clientTxns.filter(t=>t.amt>0);
  const exp=clientTxns.filter(t=>t.amt<0);
  const totalInc=inc.reduce((s,t)=>s+t.amt,0);
  const totalExp=exp.reduce((s,t)=>s+Math.abs(t.amt),0);
  const netIncome=totalInc-totalExp;

  // Group expenses by category
  const expByCat={};
  exp.forEach(t=>{const c=t.cat||"Uncategorized";expByCat[c]=(expByCat[c]||0)+Math.abs(t.amt);});
  const expCats=Object.entries(expByCat).sort((a,b)=>b[1]-a[1]);
  // Group income by category
  const incByCat={};
  inc.forEach(t=>{const c=t.cat||"Other Income";incByCat[c]=(incByCat[c]||0)+t.amt;});
  const incCats=Object.entries(incByCat).sort((a,b)=>b[1]-a[1]);

  // Balance Sheet mock
  const assets=[["Cash & Equivalents",142830],["Accounts Receivable",67500],["Prepaid Expenses (Seed)",52000],["Inventory (Grain)",187200],["Equipment & Machinery",485000],["Land & Buildings",1240000],["Less: Accumulated Depreciation",-186500]];
  const liabilities=[["Accounts Payable",28450],["Operating Loan",180000],["Equipment Loans",95000],["Accrued Taxes",34200],["Long-Term Mortgage",420000]];
  const totalAssets=assets.reduce((s,a)=>s+a[1],0);
  const totalLiab=liabilities.reduce((s,l)=>s+l[1],0);
  const equity=totalAssets-totalLiab;

  // Cash Flow
  const cfOps=netIncome+186500-67500+28450; // net + depreciation - AR increase + AP increase
  const cfInv=-48000; // equipment purchase
  const cfFin=-12000-36000; // loan payment + owner draw
  const cfNet=cfOps+cfInv+cfFin;

  const reportList=[
    {id:"pl",name:"Profit & Loss",icon:"📊",desc:"Revenue, expenses, and net income"},
    {id:"bs",name:"Balance Sheet",icon:"⚖️",desc:"Assets, liabilities, and equity"},
    {id:"cf",name:"Cash Flow Statement",icon:"💰",desc:"Operating, investing, and financing"},
    {id:"tb",name:"Trial Balance",icon:"📋",desc:"All account balances at period end"},
    {id:"ar",name:"Accounts Receivable Aging",icon:"📨",desc:"Outstanding invoices by age"},
    {id:"ap",name:"Accounts Payable Aging",icon:"📩",desc:"Bills due by vendor and age"},
    {id:"exp",name:"Expense Detail",icon:"🧾",desc:"All expenses by category and vendor"},
  ];

  const ReportHeader=({title})=><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
    <div>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:22,fontWeight:600,color:C.heading}}>{title}</div>
      <div style={{fontSize:12,color:C.subtle}}>{ent?.name||"All Clients"} · Period: {period} · Generated {new Date().toLocaleDateString()}</div>
    </div>
    <div style={{display:"flex",gap:8}}>
      <button style={{padding:"8px 16px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,fontSize:11,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading}}>Export CSV</button>
      <button style={{padding:"8px 16px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,fontSize:11,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading}}>Print / PDF</button>
    </div>
  </div>;

  const Row=({label,value,bold,indent,border,sub:isSub,neg})=><div style={{display:"flex",justifyContent:"space-between",padding:`${bold?"10px":"7px"} 0`,borderTop:border?`2px solid ${C.heading}`:"none",borderBottom:bold?`1px solid ${C.border}`:"none",marginLeft:indent?24:0}}>
    <span style={{fontSize:bold?14:13,fontWeight:bold?700:isSub?600:400,color:bold?C.heading:isSub?C.heading:C.subtle}}>{label}</span>
    <span style={{fontSize:bold?15:13,fontWeight:bold?700:600,fontFamily:"'Cormorant Garamond',serif",color:neg?C.red:bold?C.heading:C.heading}}>{value}</span>
  </div>;

  return <div style={{display:"flex",gap:20,animation:"fadeIn 0.3s ease"}}>
    {/* Report selector sidebar */}
    <div style={{width:240,flexShrink:0}}>
      <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,overflow:"hidden"}}>
        <div style={{padding:"14px 16px",borderBottom:`1px solid ${C.border}`,fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle}}>Reports</div>
        {reportList.map(r=><div key={r.id} onClick={()=>setActiveReport(r.id)} style={{padding:"12px 16px",cursor:"pointer",transition:"all 0.15s",background:activeReport===r.id?C.bg2:"transparent",borderLeft:activeReport===r.id?`3px solid ${C.olive}`:"3px solid transparent"}}
          onMouseEnter={e=>{if(activeReport!==r.id)e.currentTarget.style.background=C.bg;}} onMouseLeave={e=>{if(activeReport!==r.id)e.currentTarget.style.background="transparent";}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:14}}>{r.icon}</span>
            <div><div style={{fontSize:13,fontWeight:activeReport===r.id?600:500,color:C.heading}}>{r.name}</div>
              <div style={{fontSize:10,color:C.subtle}}>{r.desc}</div></div>
          </div>
        </div>)}
      </div>
    </div>

    {/* Report content */}
    <div style={{flex:1}}>
      <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:28}}>

        {/* P&L */}
        {activeReport==="pl"&&<><ReportHeader title="Profit & Loss Statement"/>
          <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:C.olive,marginBottom:8,marginTop:8}}>Revenue</div>
          {incCats.map(([cat,val])=><Row key={cat} label={cat} value={fmt(val)} indent/>)}
          <Row label="Total Revenue" value={fmt(totalInc)} bold/>
          <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:C.red,marginBottom:8,marginTop:16}}>Expenses</div>
          {expCats.map(([cat,val])=><Row key={cat} label={cat} value={fmt(val)} indent/>)}
          <Row label="Total Expenses" value={fmt(totalExp)} bold/>
          <div style={{marginTop:16}}/>
          <Row label="Net Income" value={fmt(netIncome)} bold border/>
          <div style={{marginTop:16,padding:"14px 16px",background:netIncome>0?C.greenM:`rgba(184,92,92,0.08)`,borderRadius:8,display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:18}}>{netIncome>0?"📈":"📉"}</span>
            <div><div style={{fontSize:13,fontWeight:600,color:netIncome>0?C.olive:C.red}}>Net Margin: {(netIncome/totalInc*100).toFixed(1)}%</div>
              <div style={{fontSize:11,color:C.subtle}}>Revenue {fmt(totalInc)} · Expenses {fmt(totalExp)}</div></div>
          </div>
        </>}

        {/* Balance Sheet */}
        {activeReport==="bs"&&<><ReportHeader title="Balance Sheet"/>
          <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:C.olive,marginBottom:8}}>Assets</div>
          {assets.map(([l,v])=><Row key={l} label={l} value={fmt(Math.abs(v))} indent neg={v<0}/>)}
          <Row label="Total Assets" value={fmt(totalAssets)} bold/>
          <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:C.red,marginBottom:8,marginTop:16}}>Liabilities</div>
          {liabilities.map(([l,v])=><Row key={l} label={l} value={fmt(v)} indent/>)}
          <Row label="Total Liabilities" value={fmt(totalLiab)} bold/>
          <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:"#3B82F6",marginBottom:8,marginTop:16}}>Owner's Equity</div>
          <Row label="Retained Earnings" value={fmt(equity-netIncome)} indent/>
          <Row label="Current Year Net Income" value={fmt(netIncome)} indent/>
          <Row label="Total Equity" value={fmt(equity)} bold/>
          <div style={{marginTop:8}}/>
          <Row label="Total Liabilities & Equity" value={fmt(totalLiab+equity)} bold border/>
        </>}

        {/* Cash Flow */}
        {activeReport==="cf"&&<><ReportHeader title="Cash Flow Statement"/>
          <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:C.olive,marginBottom:8}}>Operating Activities</div>
          <Row label="Net Income" value={fmt(netIncome)} indent/>
          <Row label="Add: Depreciation & Amortization" value={fmt(186500)} indent/>
          <Row label="Less: Increase in Accounts Receivable" value={"("+fmt(67500)+")"} indent neg/>
          <Row label="Add: Increase in Accounts Payable" value={fmt(28450)} indent/>
          <Row label="Net Cash from Operations" value={fmt(cfOps)} bold/>
          <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:"#3B82F6",marginBottom:8,marginTop:16}}>Investing Activities</div>
          <Row label="Equipment Purchase — Combine Header" value={"("+fmt(Math.abs(cfInv))+")"} indent neg/>
          <Row label="Net Cash from Investing" value={"("+fmt(Math.abs(cfInv))+")"} bold neg/>
          <div style={{fontSize:12,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:"#8B5CF6",marginBottom:8,marginTop:16}}>Financing Activities</div>
          <Row label="Operating Loan Payment" value={"("+fmt(12000)+")"} indent neg/>
          <Row label="Owner Draws" value={"("+fmt(36000)+")"} indent neg/>
          <Row label="Net Cash from Financing" value={"("+fmt(Math.abs(cfFin))+")"} bold neg/>
          <div style={{marginTop:16}}/>
          <Row label="Net Change in Cash" value={fmt(cfNet)} bold border/>
          <Row label="Beginning Cash Balance" value={fmt(bankBal||142830-cfNet)} indent sub/>
          <Row label="Ending Cash Balance" value={fmt(142830)} indent sub/>
        </>}

        {/* Trial Balance */}
        {activeReport==="tb"&&<><ReportHeader title="Trial Balance"/>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr style={{borderBottom:`2px solid ${C.border}`}}>
              {["Account","Debit","Credit"].map(h=><th key={h} style={{textAlign:h==="Account"?"left":"right",padding:"10px 12px",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle}}>{h}</th>)}
            </tr></thead>
            <tbody>
              {[["Cash",142830,0],["Accounts Receivable",67500,0],["Inventory",187200,0],["Prepaid Expenses",52000,0],["Equipment",485000,0],["Land & Buildings",1240000,0],["Accumulated Depreciation",0,186500],["Accounts Payable",0,28450],["Operating Loan",0,180000],["Equipment Loan",0,95000],["Accrued Taxes",0,34200],["Long-Term Mortgage",0,420000],["Owner's Equity",0,equity-netIncome],["Revenue",0,totalInc],["Expenses",totalExp,0]].map(([acct,dr,cr])=>
                <tr key={acct} style={{borderBottom:`1px solid ${C.bg}`}}>
                  <td style={{padding:"8px 12px",fontSize:13,color:C.heading}}>{acct}</td>
                  <td style={{padding:"8px 12px",textAlign:"right",fontSize:13,fontFamily:"'Cormorant Garamond',serif",color:dr?C.heading:C.muted}}>{dr?fmt(dr):"—"}</td>
                  <td style={{padding:"8px 12px",textAlign:"right",fontSize:13,fontFamily:"'Cormorant Garamond',serif",color:cr?C.heading:C.muted}}>{cr?fmt(cr):"—"}</td>
                </tr>)}
              <tr style={{borderTop:`2px solid ${C.heading}`}}>
                <td style={{padding:"10px 12px",fontSize:14,fontWeight:700,color:C.heading}}>Totals</td>
                <td style={{padding:"10px 12px",textAlign:"right",fontSize:14,fontWeight:700,fontFamily:"'Cormorant Garamond',serif",color:C.heading}}>{fmt(142830+67500+187200+52000+485000+1240000+totalExp)}</td>
                <td style={{padding:"10px 12px",textAlign:"right",fontSize:14,fontWeight:700,fontFamily:"'Cormorant Garamond',serif",color:C.heading}}>{fmt(186500+28450+180000+95000+34200+420000+(equity-netIncome)+totalInc)}</td>
              </tr>
            </tbody>
          </table>
        </>}

        {/* AR Aging */}
        {activeReport==="ar"&&<><ReportHeader title="Accounts Receivable Aging"/>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr style={{borderBottom:`2px solid ${C.border}`}}>
              {["Client","Current","1–30 Days","31–60 Days","61–90 Days","90+ Days","Total"].map(h=><th key={h} style={{textAlign:h==="Client"?"left":"right",padding:"10px 12px",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle}}>{h}</th>)}
            </tr></thead>
            <tbody>
              {[["Richardson Farms",4300,0,0,0,0],["Prairie Holdings",0,2500,1800,0,0],["Heartland Organics",0,0,3200,1500,850],["Big Sky Ranch",1200,0,0,0,0],["Valley Harvest Co.",0,4800,0,0,0]].map(([name,...ages])=>
                <tr key={name} style={{borderBottom:`1px solid ${C.bg}`}}>
                  <td style={{padding:"10px 12px",fontSize:13,fontWeight:500,color:C.heading}}>{name}</td>
                  {ages.map((v,i)=><td key={i} style={{padding:"10px 12px",textAlign:"right",fontSize:13,color:v>0?(i>=3?C.red:i>=2?"#D97706":C.heading):C.muted}}>{v>0?fmt(v):"—"}</td>)}
                  <td style={{padding:"10px 12px",textAlign:"right",fontSize:13,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",color:C.heading}}>{fmt(ages.reduce((s,v)=>s+v,0))}</td>
                </tr>)}
              <tr style={{borderTop:`2px solid ${C.heading}`}}>
                <td style={{padding:"10px 12px",fontWeight:700,fontSize:13,color:C.heading}}>Totals</td>
                {[5500,7300,5000,1500,850].map((v,i)=><td key={i} style={{padding:"10px 12px",textAlign:"right",fontWeight:600,fontSize:13,color:i>=3?C.red:C.heading}}>{fmt(v)}</td>)}
                <td style={{padding:"10px 12px",textAlign:"right",fontWeight:700,fontSize:14,fontFamily:"'Cormorant Garamond',serif",color:C.heading}}>{fmt(20150)}</td>
              </tr>
            </tbody>
          </table>
        </>}

        {/* AP Aging */}
        {activeReport==="ap"&&<><ReportHeader title="Accounts Payable Aging"/>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr style={{borderBottom:`2px solid ${C.border}`}}>
              {["Vendor","Current","1–30 Days","31–60 Days","61+ Days","Total"].map(h=><th key={h} style={{textAlign:h==="Vendor"?"left":"right",padding:"10px 12px",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle}}>{h}</th>)}
            </tr></thead>
            <tbody>
              {[["Nutrien Ag Solutions",14200,0,0,0],["John Deere Financial",3850,3850,0,0],["Rain & Hail Insurance",6100,0,0,0],["Pioneer Seeds",0,26000,0,0],["County Equipment",2180,0,0,0],["Green Plains Fuel",1560,1560,0,0]].map(([name,...ages])=>
                <tr key={name} style={{borderBottom:`1px solid ${C.bg}`}}>
                  <td style={{padding:"10px 12px",fontSize:13,fontWeight:500,color:C.heading}}>{name}</td>
                  {ages.map((v,i)=><td key={i} style={{padding:"10px 12px",textAlign:"right",fontSize:13,color:v>0?(i>=2?C.red:C.heading):C.muted}}>{v>0?fmt(v):"—"}</td>)}
                  <td style={{padding:"10px 12px",textAlign:"right",fontSize:13,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",color:C.heading}}>{fmt(ages.reduce((s,v)=>s+v,0))}</td>
                </tr>)}
            </tbody>
          </table>
        </>}

        {/* Expense Detail */}
        {activeReport==="exp"&&<><ReportHeader title="Expense Detail by Category"/>
          {expCats.map(([cat,total])=><div key={cat} style={{marginBottom:20}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 0",borderBottom:`1px solid ${C.border}`,marginBottom:6}}>
              <div style={{fontSize:14,fontWeight:600,color:C.heading}}>{cat}</div>
              <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:16,fontWeight:600,color:C.heading}}>{fmt(total)}</div>
            </div>
            {exp.filter(t=>(t.cat||"Uncategorized")===cat).slice(0,5).map(t=>
              <div key={t.id} style={{display:"flex",justifyContent:"space-between",padding:"5px 0 5px 16px",fontSize:12}}>
                <span style={{color:C.subtle}}>{t.date} — {t.desc}</span>
                <span style={{color:C.heading,fontWeight:500}}>{fmt(Math.abs(t.amt))}</span>
              </div>)}
          </div>)}
        </>}
      </div>
    </div>
  </div>;
};

const NAV_CLIENT = [
  {id:"c_overview",label:"Client Overview",icon:"dashboard",section:"Client"},
  {id:"ledger",label:"Ledger",icon:"ledger",section:"Client"},
  {id:"c_import",label:"Import Transactions",icon:"plus",section:"Client"},
  {id:"c_recon",label:"Bank Reconciliation",icon:"layers",section:"Client"},
  {id:"c_invoices",label:"Invoicing",icon:"predict",section:"Billing"},
  {id:"c_reports",label:"Financial Reports",icon:"analytics",section:"Billing"},
  {id:"c_docs",label:"Documents",icon:"compliance",section:"Tools"},
  {id:"copilot",label:"AI Categorize",icon:"copilot",section:"Tools"},
  {id:"schedule_f",label:"Schedule F",icon:"predict",section:"Tools"},
  {id:"analytics",label:"Analytics",icon:"analytics",section:"Tools"},
  {id:"compliance",label:"Tax \& Compliance",icon:"compliance",section:"Tools"},
  {id:"commodity",label:"Commodities",icon:"commodity",section:"Tools"},
  {id:"c_activity",label:"Activity Log",icon:"radar",section:"Collaboration"},
  {id:"c_notes",label:"Notes",icon:"dna",section:"Collaboration"},
  {id:"c_invite",label:"Invite Farmer",icon:"layers",section:"Collaboration"},
];
const TITLES_CLIENT = {c_overview:"Client Overview",ledger:"Client Ledger",c_import:"Import Transactions",c_recon:"Bank Reconciliation",c_invoices:"Invoicing",c_reports:"Financial Reports",c_docs:"Document Portal",copilot:"AI Auto-Categorize",analytics:"Analytics",schedule_f:"Schedule F Generator",compliance:"Tax \& Compliance",commodity:"Commodities",c_activity:"Activity Log",c_notes:"Client Notes",c_invite:"Invite Farmer"};

// === FIRM SETTINGS ===
const FirmSettingsPage = ({C, resetAllData}) => {
  const [tab, setTab] = useState("profile");
  const [confirmReset, setConfirmReset] = useState(false);
  return <div style={{display:"flex",flexDirection:"column",gap:20,animation:"fadeIn 0.3s ease",maxWidth:800}}>
    <div style={{display:"flex",gap:3,background:C.bg2,borderRadius:10,padding:3,border:`1px solid ${C.border}`}}>
      {[["profile","Firm Profile"],["team","Team"],["billing","Billing"],["rules","AI Rules"],["integrations","Integrations"]].map(([id,l])=>
        <button key={id} onClick={()=>setTab(id)} style={{padding:"8px 16px",borderRadius:8,border:"none",cursor:"pointer",fontSize:12,fontWeight:tab===id?600:400,fontFamily:"inherit",background:tab===id?C.card:"transparent",color:tab===id?C.heading:C.subtle,boxShadow:tab===id?C.shadow:"none"}}>{l}</button>
      )}
    </div>
    {tab==="profile" && <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:24}}>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:18,fontWeight:600,color:C.heading,marginBottom:20}}>Firm Profile</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        {[["Firm Name","Richardson & Associates"],["Owner","Alex Richardson"],["Email","alex@richardsonag.com"],["Phone","(515) 555-0100"],["Address","1200 Farm Bureau Drive, Des Moines, IA 50309"],["Website","www.richardsonag.com"]].map(([l,v])=>
          <div key={l} style={l==="Address"?{gridColumn:"span 2"}:{}}>
            <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:6}}>{l}</div>
            <input defaultValue={v} style={{width:"100%",padding:"10px 14px",border:`1px solid ${C.border}`,borderRadius:8,background:C.bg,color:C.heading,fontSize:13,fontFamily:"inherit",outline:"none"}}/>
          </div>)}
      </div>
      <div style={{marginTop:20,display:"flex",justifyContent:"flex-end"}}><button style={{padding:"10px 24px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Save Changes</button></div>
    </div>}
    {tab==="team" && <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,overflow:"hidden"}}>
      <div style={{padding:"16px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:18,fontWeight:600,color:C.heading}}>Team Members</div>
        <button style={{padding:"8px 18px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:12,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>+ Add Member</button>
      </div>
      {STAFF.map(s=><div key={s.id} style={{padding:"14px 20px",borderBottom:`1px solid ${C.bg}`,display:"flex",alignItems:"center",gap:14}}>
        <div style={{width:36,height:36,borderRadius:"50%",background:s.color,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:12,fontWeight:700}}>{s.initials}</div>
        <div style={{flex:1}}><div style={{fontSize:13,fontWeight:600,color:C.heading}}>{s.name}</div><div style={{fontSize:12,color:C.subtle}}>{s.role}</div></div>
        <div style={{fontSize:11,color:C.subtle,padding:"4px 10px",background:C.bg,borderRadius:6,border:`1px solid ${C.border}`}}>Admin</div>
      </div>)}
    </div>}
    {tab==="billing" && <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:24}}>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:18,fontWeight:600,color:C.heading,marginBottom:20}}>Billing & Subscription</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:14,marginBottom:24}}>
        {[["Plan","Pro","$99/mo base + $4/client"],["Active Clients","8","$99 + $32 = $131/mo"],["Next Invoice","Mar 1, 2026","$131.00"]].map(([l,v,sub])=>
          <div key={l} style={{padding:"16px",background:C.bg,borderRadius:10,border:`1px solid ${C.border}`}}>
            <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:C.subtle,marginBottom:4}}>{l}</div>
            <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:22,fontWeight:600,color:C.heading}}>{v}</div>
            <div style={{fontSize:11,color:C.subtle,marginTop:2}}>{sub}</div>
          </div>)}
      </div>
      <div style={{display:"flex",gap:10}}>
        <button style={{padding:"9px 18px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,fontSize:12,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading}}>View Invoices</button>
        <button style={{padding:"9px 18px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:12,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Upgrade Plan</button>
      </div>
    </div>}
    {tab==="rules" && <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,overflow:"hidden"}}>
      <div style={{padding:"16px 20px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <div><div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:18,fontWeight:600,color:C.heading}}>AI Categorization Rules</div>
          <div style={{fontSize:12,color:C.subtle,marginTop:2}}>Vendor patterns that auto-match transactions to categories</div></div>
        <button style={{padding:"8px 18px",background:C.olive,color:"#fff",border:"none",borderRadius:8,fontSize:12,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>+ Add Rule</button>
      </div>
      {[["John Deere","Equipment",95,142],["Syngenta","Pesticides",94,87],["Pioneer","Seed",93,63],["Nutrien","Fertilizer",95,54],["Cargill","Crop Sales",90,112],["ADM","Crop Sales",89,98],["Farm Bureau","Insurance",94,34],["Rain and Hail","Crop Insurance",93,28],["Cenex","Fuel",88,45],["Green Plains","Fuel",87,38]].map(([p,c,conf,used],i)=>
        <div key={i} style={{padding:"10px 20px",borderBottom:`1px solid ${C.bg}`,display:"flex",alignItems:"center",gap:14,fontSize:12}}>
          <div style={{flex:1,fontWeight:600,color:C.heading}}>"{p}"</div>
          <div style={{color:C.subtle,width:70}}>contains</div>
          <div style={{width:100}}><span style={{fontSize:10,fontWeight:600,padding:"2px 8px",borderRadius:10,background:C.greenM,color:C.olive}}>{c}</span></div>
          <div style={{width:50,color:C.subtle,textAlign:"right"}}>{conf}%</div>
          <div style={{width:60,color:C.muted,textAlign:"right"}}>{used}x</div>
        </div>)}
    </div>}
    {tab==="integrations" && <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:14}}>
      {[["Plaid Bank Feeds","Connect client bank accounts for auto-import",true],["QuickBooks","Import/export with QuickBooks Online",false],["Email (Resend)","Send farmer invitations and notifications",true],["Claude AI","Transaction categorization engine",true]].map(([n,d,on])=>
        <div key={n} style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:20}}>
          <div style={{fontSize:14,fontWeight:600,color:C.heading,marginBottom:3}}>{n}</div>
          <div style={{fontSize:11.5,color:C.subtle,lineHeight:1.5,marginBottom:10}}>{d}</div>
          <div style={{display:"flex",alignItems:"center",gap:6}}>
            <div style={{width:8,height:8,borderRadius:"50%",background:on?C.olive:C.muted}}/>
            <span style={{fontSize:11,fontWeight:600,color:on?C.olive:C.muted}}>{on?"Connected":"Not Connected"}</span>
          </div>
        </div>)}
    </div>}

    {/* Data Management / Reset */}
    {tab==="profile" && <div style={{background:C.card,borderRadius:14,border:`1px solid ${C.border}`,padding:24,marginTop:8}}>
      <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:18,fontWeight:600,color:C.red,marginBottom:8}}>Data Management</div>
      <div style={{fontSize:12.5,color:C.subtle,lineHeight:1.6,marginBottom:16}}>Reset all data back to the demo defaults. This will clear all saved transactions, clients, invoices, documents, and activity logs. This action cannot be undone.</div>
      {!confirmReset?
        <button onClick={()=>setConfirmReset(true)} style={{padding:"10px 24px",background:"transparent",border:`2px solid ${C.red}`,borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer",color:C.red,transition:"all 0.2s"}}
          onMouseEnter={e=>{e.currentTarget.style.background=C.redM;}} onMouseLeave={e=>{e.currentTarget.style.background="transparent";}}>
          Reset All Data
        </button>
      : <div style={{padding:16,background:C.redM,borderRadius:10,border:`1px solid rgba(184,92,92,0.2)`}}>
          <div style={{fontSize:13,fontWeight:600,color:C.red,marginBottom:8}}>⚠️ Are you sure? This will erase everything.</div>
          <div style={{display:"flex",gap:10}}>
            <button onClick={async()=>{await resetAllData();setConfirmReset(false);window.location.reload();}} style={{padding:"9px 22px",background:C.red,color:"#fff",border:"none",borderRadius:8,fontSize:13,fontWeight:600,fontFamily:"inherit",cursor:"pointer"}}>Yes, Reset Everything</button>
            <button onClick={()=>setConfirmReset(false)} style={{padding:"9px 22px",background:C.card,border:`1px solid ${C.border}`,borderRadius:8,fontSize:13,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:C.heading}}>Cancel</button>
          </div>
        </div>
      }
    </div>}
  </div>;
};

const NAV_FIRM = [
  {id:"dashboard",label:"Client Roster",icon:"dashboard",section:"Firm"},
  {id:"alerts",label:"Alert Center",icon:"radar",section:"Firm"},
  {id:"commodity",label:"Commodities",icon:"commodity",section:"Market"},
  {id:"firm_settings",label:"Firm Settings",icon:"settings",section:"Settings"},
];
const NAV_GROWER = [
  {id:"g_dash",label:"My Farm",icon:"dashboard",section:"Overview"},
  {id:"g_txns",label:"Transactions",icon:"ledger",section:"Overview"},
  {id:"g_cash",label:"Cash Flow",icon:"predict",section:"Financials"},
  {id:"commodity",label:"Market Prices",icon:"commodity",section:"Financials"},
  {id:"g_fields",label:"Fields & Crops",icon:"analytics",section:"My Operation"},
  {id:"g_docs",label:"Documents",icon:"compliance",section:"My Operation"},
  {id:"alerts",label:"Alerts",icon:"radar",section:"My Operation"},
];
const TITLES_FIRM = {dashboard:"Client Roster",alerts:"Alert Center",commodity:"Commodity Center",firm_settings:"Firm Settings"};
const TITLES_GROWER = {g_dash:"My Farm Overview",g_txns:"My Transactions",g_cash:"Cash Flow Forecast",commodity:"Market Prices",g_fields:"Fields & Crop Performance",g_docs:"My Documents",alerts:"Alerts"};


const DashboardApp = (props) => {
  const [role,setRole]=useState(props.initialRole||"firm"); // "firm" | "grower"
  const [pg,setPg]=useState(props.initialRole==="grower"?"g_dash":"dashboard");
  const [dark,setDark]=useState(false);
  const [sideOpen,setSideOpen]=useState(true);
  const [notifOpen,setNotifOpen]=useState(false);
  const [txns,setTxns]=useState(INIT_TXN);
  const [ents,setEnts]=useState(ENTS);
  const [activity,setActivity]=useState(INIT_ACTIVITY);
  const [activeClient,setActiveClient]=useState(null); // CPA working on specific client
  const [storageLoaded,setStorageLoaded]=useState(false);

  // Load persisted data on mount
  useEffect(() => {
    (async () => {
      const [savedTxns, savedEnts, savedActivity] = await Promise.all([
        DB.get("agrovia:txns"), DB.get("agrovia:ents"), DB.get("agrovia:activity")
      ]);
      if (savedTxns) setTxns(savedTxns);
      if (savedEnts) setEnts(savedEnts);
      if (savedActivity) setActivity(savedActivity);
      setStorageLoaded(true);
    })();
  }, []);

  // Save to storage whenever data changes (after initial load)
  useEffect(() => { if (storageLoaded) DB.set("agrovia:txns", txns); }, [txns, storageLoaded]);
  useEffect(() => { if (storageLoaded) DB.set("agrovia:ents", ents); }, [ents, storageLoaded]);
  useEffect(() => { if (storageLoaded) DB.set("agrovia:activity", activity); }, [activity, storageLoaded]);

  const addTxn = (t) => setTxns(prev => [t,...prev]);
  const editTxn = (id, updates) => setTxns(prev => prev.map(t => t.id===id ? {...t,...updates} : t));
  const deleteTxn = (id) => setTxns(prev => prev.filter(t => t.id!==id));
  const addEnt = (e) => setEnts(prev => [...prev, e]);
  const editEnt = (id, updates) => setEnts(prev => prev.map(e => e.id===id ? {...e,...updates} : e));
  const deleteEnt = (id) => { setEnts(prev => prev.filter(e => e.id!==id)); setTxns(prev => prev.filter(t => t.eid!==id)); if(activeClient===id){setActiveClient(null);setPg("dashboard");} };
  const addActivity = (a) => setActivity(prev => [a,...prev]);
  const resetAllData = async () => { setTxns(INIT_TXN); setEnts(ENTS); setActivity(INIT_ACTIVITY); await Promise.all([DB.set("agrovia:txns",null),DB.set("agrovia:ents",null),DB.set("agrovia:activity",null),DB.set("agrovia:session",null)]); };
  const [gSearch,setGSearch]=useState("");
  const [gSearchOpen,setGSearchOpen]=useState(false);
  const gResults = useMemo(()=>{
    if(!gSearch.trim()||gSearch.length<2) return {clients:[],txns:[],docs:[]};
    const q=gSearch.toLowerCase();
    return {
      clients:ents.filter(e=>e.name.toLowerCase().includes(q)||e.contact.toLowerCase().includes(q)||e.state.toLowerCase().includes(q)||(e.industry||"").includes(q)).slice(0,5),
      txns:txns.filter(t=>t.desc.toLowerCase().includes(q)||t.cat.toLowerCase().includes(q)||(t.ename||"").toLowerCase().includes(q)).slice(0,8),
      docs:reports.filter(r=>r.name.toLowerCase().includes(q)).slice(0,4),
    };
  },[gSearch,ents,txns]);
  const C = dark ? T.dark : T.light;
  const isFirm = role==="firm";
  const NAV = isFirm ? (activeClient ? NAV_CLIENT : NAV_FIRM) : NAV_GROWER;
  const TITLES = isFirm ? (activeClient ? TITLES_CLIENT : TITLES_FIRM) : TITLES_GROWER;

  const enterClient = (eid) => { setActiveClient(eid); setPg("c_overview"); };
  const exitClient = () => { setActiveClient(null); setPg("dashboard"); };
  const switchRole = (r) => { setRole(r); setActiveClient(null); setPg(r==="firm"?"dashboard":"g_dash"); };
  const clientEnt = activeClient ? ents.find(e=>e.id===activeClient) : null;

  const sections = [...new Set(NAV.map(n=>n.section))];

  return <>
    <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap" rel="stylesheet"/>
    <style>{`*{margin:0;padding:0;box-sizing:border-box;}::-webkit-scrollbar{width:5px;}::-webkit-scrollbar-track{background:transparent;}::-webkit-scrollbar-thumb{background:${C.border};border-radius:3px;}button:hover{opacity:0.92;}input:focus,select:focus{border-color:${C.olive}!important;}@keyframes fadeIn{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:translateY(0);}}@keyframes pulse{0%,100%{opacity:1;}50%{opacity:0.4;}}
@media(max-width:900px){.ag-sidebar{display:none!important;}.ag-main{padding:14px!important;}}
@media(max-width:640px){.ag-grid2{grid-template-columns:1fr!important;}.ag-grid3{grid-template-columns:1fr!important;}.ag-grid4{grid-template-columns:1fr 1fr!important;}.ag-grid6{grid-template-columns:1fr 1fr!important;}.ag-hide-sm{display:none!important;}.ag-header-title{font-size:16px!important;}}
`}</style>
    <div style={{display:"flex",height:"100vh",fontFamily:"'DM Sans',-apple-system,sans-serif",background:C.bg,color:C.heading,fontSize:14}}>
      {/* Sidebar */}
      <div className="ag-sidebar" style={{width:sideOpen?250:0,minWidth:sideOpen?250:0,background:C.side,color:"#fff",display:"flex",flexDirection:"column",transition:"all 0.3s ease",overflow:"hidden",zIndex:50}}>
        <div style={{padding:"22px 18px 18px",borderBottom:`1px solid rgba(255,255,255,0.06)`}}>
          <div style={{display:"flex",alignItems:"center",gap:9}}><div style={{width:32,height:32,background:C.olive,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center",color:"white",flexShrink:0}}><I n="layers" s={16}/></div>
            <span style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:17,fontWeight:600,letterSpacing:"-0.02em",whiteSpace:"nowrap"}}>Agrovia</span></div>
        </div>
        <div style={{padding:"10px 8px 6px"}}>
          {/* Role Toggle */}
          <div style={{padding:"4px",margin:"4px 6px 8px",background:"rgba(255,255,255,0.04)",borderRadius:10,border:"1px solid rgba(255,255,255,0.06)",display:"flex",gap:2}}>
            {[["firm","Firm View","M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M8.5 7a4 4 0 100-8 4 4 0 000 8zM20 8v6M23 11h-6"],["grower","Grower View","M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"]].map(([r,label,path])=>
              <button key={r} onClick={()=>switchRole(r)} style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:6,padding:"8px 6px",background:role===r?"rgba(107,124,78,0.35)":"transparent",border:"none",borderRadius:8,color:role===r?"white":"rgba(250,250,247,0.4)",fontSize:11,fontWeight:role===r?600:400,fontFamily:"inherit",cursor:"pointer",transition:"all 0.25s"}}>
                <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
                {label}
              </button>
            )}
          </div>
          {/* Active client workspace indicator */}
          {isFirm && activeClient && clientEnt && <div style={{padding:"10px 14px",margin:"4px 6px",background:"rgba(107,124,78,0.15)",borderRadius:8,border:"1px solid rgba(107,124,78,0.2)"}}>
            <div style={{fontSize:9.5,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.1em",color:C.olive,marginBottom:5}}>Working On</div>
            <div style={{fontSize:12.5,fontWeight:600,color:"white",marginBottom:2}}>{clientEnt.name}</div>
            <div style={{fontSize:11,color:"rgba(250,250,247,0.4)"}}>{clientEnt.state} · {clientEnt.industry==="agriculture"?`${(clientEnt.acres||0).toLocaleString()} ac`:clientEnt.industry==="oil_gas"?`${clientEnt.wells||0} wells`:clientEnt.industry==="retail"?`${clientEnt.locations||0} locations`:clientEnt.industry==="construction"?`${clientEnt.projects||0} projects`:clientEnt.industry==="manufacturing"?`${clientEnt.lines||0} lines`:clientEnt.industry==="professional_services"?`${clientEnt.partners||0} partners`:`${(clientEnt.acres||0).toLocaleString()} ac`}</div>
            <button onClick={exitClient} style={{marginTop:8,width:"100%",padding:"6px",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:6,color:"rgba(250,250,247,0.5)",fontSize:11,fontFamily:"inherit",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:5}}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg> Back to Roster
            </button>
          </div>}
          {isFirm && !activeClient && <div style={{padding:"10px 14px",margin:"4px 6px",background:"rgba(255,255,255,0.04)",borderRadius:8,border:"1px solid rgba(255,255,255,0.06)"}}>
            <div style={{fontSize:9.5,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.1em",color:C.subtle,marginBottom:5}}>Firm</div>
            <div style={{fontSize:12.5,fontWeight:500,color:"white"}}>Richardson & Associates</div>
            <div style={{fontSize:11,color:"rgba(250,250,247,0.4)"}}>{ents.length} active clients</div>
          </div>}
          {!isFirm && <div style={{padding:"10px 14px",margin:"4px 6px",background:"rgba(255,255,255,0.04)",borderRadius:8,border:"1px solid rgba(255,255,255,0.06)"}}>
            <div style={{fontSize:9.5,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.1em",color:C.subtle,marginBottom:5}}>My Farm</div>
            <div style={{fontSize:12.5,fontWeight:500,color:"white"}}>Richardson Family Farms</div>
            <div style={{fontSize:11,color:"rgba(250,250,247,0.4)"}}>Iowa · 12,000 acres</div>
          </div>}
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
          {props.onBack&&<div onClick={props.onBack} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px",marginBottom:10,borderRadius:8,cursor:"pointer",fontSize:12,color:"rgba(250,250,247,0.5)",transition:"all 0.2s",border:"1px solid rgba(255,255,255,0.06)"}}
            onMouseEnter={e=>{e.currentTarget.style.background="rgba(255,255,255,0.06)";e.currentTarget.style.color="white";}} onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color="rgba(250,250,247,0.5)";}}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg> Back to Home
          </div>}
          <div style={{display:"flex",alignItems:"center",gap:9}}>
            <div style={{width:30,height:30,borderRadius:"50%",background:isFirm?C.olive:"#5C8A8A",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:11,fontWeight:600}}>{isFirm?"AR":"JR"}</div>
            <div style={{flex:1,minWidth:0}}><div style={{fontSize:12.5,fontWeight:500,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{isFirm?"Alex Richardson":"Jake Richardson"}</div><div style={{fontSize:11,color:C.subtle}}>{isFirm?"Managing Partner":"Farm Operator"}</div></div>
            <div onClick={()=>setPg("firm_settings")} style={{color:C.subtle,cursor:"pointer"}}><I n="settings" s={15}/></div>
          </div>
        </div>
      </div>

      {/* Main */}
      <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 24px",borderBottom:`1px solid ${C.border}`,background:C.card,flexShrink:0}}>
          <div style={{display:"flex",alignItems:"center",gap:14}}>
            <button onClick={()=>setSideOpen(!sideOpen)} style={{background:"none",border:"none",cursor:"pointer",color:C.heading,display:"flex",padding:3}}><I n={sideOpen?"x":"menu"} s={18}/></button>
            <h1 style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:21,fontWeight:600,letterSpacing:"-0.02em"}}>{TITLES[pg]||pg}{activeClient&&clientEnt&&!["c_overview"].includes(pg)?` — ${clientEnt.name}`:""}</h1>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            {/* Global Search */}
            <div style={{position:"relative"}}>
              <input placeholder="Search clients, transactions..." value={gSearch} onChange={e=>{setGSearch(e.target.value);setGSearchOpen(true);}} onFocus={()=>gSearch.length>=2&&setGSearchOpen(true)} style={{width:260,padding:"7px 12px 7px 32px",border:`1px solid ${gSearchOpen&&gSearch.length>=2?C.olive:C.border}`,borderRadius:8,fontSize:12,fontFamily:"inherit",outline:"none",background:C.bg,color:C.heading,transition:"border 0.2s"}}/>
              <div style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:C.muted}}><I n="search" s={13}/></div>
              {gSearch&&<button onClick={()=>{setGSearch("");setGSearchOpen(false);}} style={{position:"absolute",right:8,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:C.muted,fontSize:14,lineHeight:1}}>×</button>}
              {gSearchOpen&&gSearch.length>=2&&(gResults.clients.length>0||gResults.txns.length>0||gResults.docs.length>0)&&<div style={{position:"absolute",top:"calc(100% + 6px)",left:0,right:0,width:380,background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadowH,zIndex:200,overflow:"hidden",maxHeight:420,overflowY:"auto"}}>
                {gResults.clients.length>0&&<><div style={{padding:"10px 16px 6px",fontSize:9,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",color:C.muted}}>Clients</div>
                  {gResults.clients.map(e=><div key={e.id} onClick={()=>{enterClient(e.id);setGSearchOpen(false);setGSearch("");}} style={{padding:"10px 16px",cursor:"pointer",display:"flex",alignItems:"center",gap:10,transition:"background 0.1s"}} onMouseEnter={ev=>ev.currentTarget.style.background=C.bg2} onMouseLeave={ev=>ev.currentTarget.style.background="transparent"}>
                    <div style={{width:28,height:28,borderRadius:8,background:C.oliveM,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:C.olive}}>{e.name.split(" ").map(w=>w[0]).slice(0,2).join("")}</div>
                    <div><div style={{fontSize:12.5,fontWeight:600,color:C.heading}}>{e.name}</div><div style={{fontSize:10,color:C.subtle}}>{e.state} · {e.type}</div></div>
                  </div>)}</>}
                {gResults.txns.length>0&&<><div style={{padding:"10px 16px 6px",fontSize:9,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",color:C.muted,borderTop:`1px solid ${C.border}`}}>Transactions</div>
                  {gResults.txns.map(t=><div key={t.id} onClick={()=>{if(isFirm){const e=ents.find(e=>e.id===t.eid);if(e){enterClient(e.id);setPg("ledger");}}else{setPg("g_txns");}setGSearchOpen(false);setGSearch("");}} style={{padding:"8px 16px",cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center",transition:"background 0.1s"}} onMouseEnter={ev=>ev.currentTarget.style.background=C.bg2} onMouseLeave={ev=>ev.currentTarget.style.background="transparent"}>
                    <div><div style={{fontSize:12,fontWeight:500,color:C.heading}}>{t.desc.length>40?t.desc.slice(0,40)+"…":t.desc}</div><div style={{fontSize:10,color:C.subtle}}>{t.date} · {t.ename}</div></div>
                    <div style={{fontSize:13,fontWeight:600,fontFamily:"'Cormorant Garamond',serif",color:t.amt>=0?C.olive:C.red}}>{t.amt>=0?"+":""}{fmt(t.amt)}</div>
                  </div>)}</>}
                {gResults.docs.length>0&&<><div style={{padding:"10px 16px 6px",fontSize:9,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",color:C.muted,borderTop:`1px solid ${C.border}`}}>Reports</div>
                  {gResults.docs.map(r=><div key={r.id} style={{padding:"8px 16px",display:"flex",alignItems:"center",gap:8,cursor:"pointer",transition:"background 0.1s"}} onMouseEnter={ev=>ev.currentTarget.style.background=C.bg2} onMouseLeave={ev=>ev.currentTarget.style.background="transparent"}>
                    <span style={{fontSize:12}}>📄</span><div style={{fontSize:12,fontWeight:500,color:C.heading}}>{r.name}</div>
                  </div>)}</>}
              </div>}
              {gSearchOpen&&gSearch.length>=2&&gResults.clients.length===0&&gResults.txns.length===0&&gResults.docs.length===0&&<div style={{position:"absolute",top:"calc(100% + 6px)",left:0,width:380,background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadowH,zIndex:200,padding:"24px 16px",textAlign:"center"}}>
                <div style={{fontSize:13,color:C.subtle}}>No results for "{gSearch}"</div>
              </div>}
            </div>
            <button onClick={()=>setDark(!dark)} style={{background:"none",border:`1px solid ${C.border}`,borderRadius:8,padding:7,cursor:"pointer",color:C.subtle,display:"flex"}}><I n={dark?"sun":"moon"} s={15}/></button>
            <div style={{position:"relative"}}>
              <button onClick={()=>setNotifOpen(!notifOpen)} style={{background:"none",border:`1px solid ${C.border}`,borderRadius:8,padding:7,cursor:"pointer",color:C.subtle,display:"flex",position:"relative"}}><I n="bell" s={15}/><div style={{position:"absolute",top:2,right:2,minWidth:14,height:14,borderRadius:7,background:C.red,color:"#fff",fontSize:8,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",padding:"0 3px"}}>{notifications.filter(n=>!n.read).length}</div></button>
              {notifOpen&&<div style={{position:"absolute",top:"calc(100% + 8px)",right:0,width:340,background:C.card,border:`1px solid ${C.border}`,borderRadius:14,boxShadow:C.shadowH,zIndex:100,overflow:"hidden"}}>
                <div style={{padding:"14px 16px",borderBottom:`1px solid ${C.border}`,fontWeight:600,fontSize:13}}>Notifications</div>
                {notifications.map(n=><div key={n.id} style={{padding:"12px 16px",borderBottom:`1px solid ${C.bg2}`,background:n.read?"transparent":C.bg2,cursor:"pointer",transition:"background 0.15s"}}
                  onMouseEnter={e=>e.currentTarget.style.background=C.bg2} onMouseLeave={e=>e.currentTarget.style.background=n.read?"transparent":C.bg2}>
                  <div style={{display:"flex",gap:10,alignItems:"flex-start"}}>
                    <div style={{fontSize:14,flexShrink:0,marginTop:1}}>{{"health":"🔴","ai":"🤖","doc":"📄","tax":"📊","alert":"⚠️","onboard":"🚀","market":"📈"}[n.type]||"🔔"}</div>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <div style={{fontSize:12.5,fontWeight:600,color:C.heading}}>{n.title}</div>
                        <div style={{fontSize:10,color:C.muted}}>{n.time}</div>
                      </div>
                      <div style={{fontSize:12,color:C.subtle,marginTop:3}}>{n.body}</div>
                    </div>
                  </div>
                </div>)}
              </div>}
            </div>
          </div>
        </div>
        <div style={{flex:1,overflow:"auto",padding:24}} className="ag-main" onClick={()=>{notifOpen&&setNotifOpen(false);gSearchOpen&&setGSearchOpen(false);}}>
          <div style={{animation:"fadeIn 0.3s ease"}} key={pg+String(activeClient)}>
            {/* Firm pages - Roster */}
            {pg==="dashboard"&&isFirm&&!activeClient&&<ClientRoster C={C} txns={txns} ents={ents} activity={activity} enterClient={enterClient} addEnt={addEnt} editEnt={editEnt} deleteEnt={deleteEnt}/>}
            {pg==="alerts"&&<AlertsPage C={C} txns={txns}/>}
            {pg==="firm_settings"&&<FirmSettingsPage C={C} resetAllData={resetAllData}/>}
            {pg==="commodity"&&<ComPage C={C}/>}
            {/* Firm pages - Client workspace */}
            {pg==="c_overview"&&clientEnt&&<ClientOverview C={C} txns={txns} ent={clientEnt} activity={activity} addActivity={addActivity} setPg={setPg}/>}
            {pg==="ledger"&&<LedgerPage C={C} txns={txns} addTxn={addTxn} editTxn={editTxn} deleteTxn={deleteTxn} setTxns={setTxns} ents={ents}/>}
            {pg==="copilot"&&clientEnt&&<AICatPage C={C} txns={txns} ent={clientEnt} setTxns={setTxns} addActivity={addActivity}/>}
            {pg==="analytics"&&<AnalyticsPage C={C}/>}
            {pg==="schedule_f"&&clientEnt&&<ScheduleFPage C={C} txns={txns} ent={clientEnt}/>}
            {pg==="c_docs"&&clientEnt&&<DocPortalPage C={C} ent={clientEnt}/>}
            {pg==="c_import"&&clientEnt&&<ImportPage C={C} ent={clientEnt} addTxn={addTxn} addActivity={addActivity}/>}
            {pg==="c_recon"&&clientEnt&&<ReconPage C={C} txns={txns} ent={clientEnt}/>}
            {pg==="c_invoices"&&clientEnt&&<InvoicePage C={C} ent={clientEnt} addActivity={addActivity}/>}
            {pg==="c_reports"&&clientEnt&&<ReportsPage C={C} txns={txns} ent={clientEnt}/>}
            {pg==="c_notes"&&clientEnt&&<ClientNotesPage C={C} ent={clientEnt} activity={activity} addActivity={addActivity}/>}
            {pg==="c_invite"&&clientEnt&&<InvitePage C={C} ent={clientEnt} addActivity={addActivity}/>}
            {pg==="compliance"&&<CompPage C={C}/>}
            {pg==="c_activity"&&<ActivityPage C={C} activity={activity.filter(a=>a.eid===activeClient)} ents={ents}/>}
            {/* Grower pages */}
            {pg==="g_dash"&&<GrowerDash C={C} txns={txns} activity={activity}/>}
            {pg==="g_txns"&&<GrowerTxns C={C} txns={txns} addTxn={addTxn} ents={ents}/>}
            {pg==="g_cash"&&<PredictPage C={C} txns={txns}/>}
            {pg==="g_fields"&&<GrowerFields C={C} txns={txns}/>}
            {pg==="g_docs"&&<GrowerDocs C={C}/>}
          </div>
        </div>
      </div>
    </div>
  </>;
}

const notifications = [
  {id:1,title:"Client Health: Critical",body:"Ironworks Manufacturing — no activity in 9 days, raw materials audit overdue",time:"5m ago",read:false,type:"health"},
  {id:2,title:"JIB Reconciliation Complete",body:"Permian Basin Energy — 14 wells reconciled, $2.4M revenue verified",time:"12m ago",read:false,type:"ai"},
  {id:3,title:"Progress Billing Due",body:"Apex Contractors — Project #312 milestone reached, AIA Application ready",time:"45m ago",read:false,type:"doc"},
  {id:4,title:"Schedule F Ready",body:"2025 draft generated for Prairie Holdings — $210K net profit",time:"1h ago",read:false,type:"tax"},
  {id:5,title:"Trust Account Alert",body:"Harrington Law — IOLTA reconciliation due. $847K across 14 matters.",time:"2h ago",read:true,type:"alert"},
  {id:6,title:"Multi-Store Consolidated",body:"Summit Retail — 12 locations P&L complete. Store #7 top performer (+18%)",time:"3h ago",read:true,type:"onboard"},
  {id:7,title:"Commodity Alert",body:"WTI Crude up 1.6% — Permian Basin has unhedged production exposure",time:"4h ago",read:true,type:"market"},
];

// === INTERACTIVE DASHBOARD MOCKUP FOR LANDING PAGE ===
const DashMockup = ({S,bg,bg2,bdr,hd,txt,sub,muted,ol,gold}) => {
  const [active, setActive] = useState("Dashboard");
  const sideItems = [
    ["📊","Dashboard"],["👥","Client Roster"],["📒","Smart Ledger"],["🤖","AI Copilot"],
    ["📄","Documents"],["📋","Schedule F"],["🏦","Bank Feeds"],["📈","Analytics"]
  ];

  const MockDashboard = () => <div>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
      <div><div style={{fontFamily:S.f,fontSize:20,fontWeight:600,color:hd}}>Dashboard</div><div style={{fontSize:11,color:muted}}>8 clients across 6 industries · Last synced 2m ago</div></div>
      <div style={{display:"flex",gap:8}}><div style={{padding:"6px 14px",background:bg2,border:`1px solid ${bdr}`,borderRadius:6,fontSize:11,color:sub}}>Oct 2025</div><div style={{padding:"6px 14px",background:ol,color:"#fff",borderRadius:6,fontSize:11,fontWeight:600}}>+ Import</div></div>
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:16}}>
      {[["Total Revenue","$2.4M","↑ 12.3%",ol],["Expenses","$1.6M","↓ 4.7%","#B85C5C"],["Net Income","$847K","↑ 23.1%",ol],["Clients","8","6 industries",ol]].map(([l,v,c,co])=>
        <div key={l} style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:8,padding:"14px 16px"}}>
          <div style={{fontSize:9,textTransform:"uppercase",letterSpacing:"0.1em",color:muted,marginBottom:4}}>{l}</div>
          <div style={{fontFamily:S.f,fontSize:20,fontWeight:600,color:hd}}>{v}</div>
          <div style={{fontSize:11,fontWeight:600,color:co,marginTop:2}}>{c}</div>
        </div>)}
    </div>
    <div style={{display:"grid",gridTemplateColumns:"1.6fr 1fr",gap:12}}>
      <div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:8,padding:"16px 18px"}}>
        <div style={{fontSize:10,textTransform:"uppercase",letterSpacing:"0.1em",color:muted,fontWeight:600,marginBottom:12}}>Revenue vs Expenses — 6 Months</div>
        <svg style={{width:"100%",height:100}} viewBox="0 0 600 100" preserveAspectRatio="none">
          <defs><linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={`${ol}25`}/><stop offset="100%" stopColor={`${ol}00`}/></linearGradient></defs>
          <path d="M0,85 C60,72 120,65 180,58 C240,50 300,42 360,35 C420,30 480,22 540,18 L600,15 L600,100 L0,100Z" fill="url(#rg)"/>
          <path d="M0,85 C60,72 120,65 180,58 C240,50 300,42 360,35 C420,30 480,22 540,18 L600,15" fill="none" stroke={ol} strokeWidth="2"/>
          <path d="M0,60 C60,58 120,55 180,52 C240,55 300,50 360,48 C420,52 480,46 540,44 L600,42" fill="none" stroke="#B85C5C" strokeWidth="2" strokeDasharray="4,3"/>
        </svg>
      </div>
      <div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:8,padding:"16px 18px"}}>
        <div style={{fontSize:10,textTransform:"uppercase",letterSpacing:"0.1em",color:muted,fontWeight:600,marginBottom:10}}>Recent Activity</div>
        {[["🤖","AI categorized 23 txns","2m"],["📊","Schedule F generated","1h"],["🏦","Bank feed synced","3h"],["📄","Receipt uploaded","5h"]].map(([ic,t,d],i)=>
          <div key={i} style={{display:"flex",gap:8,padding:"6px 0",borderBottom:i<3?`1px solid ${bdr}`:"none",fontSize:11}}>
            <span>{ic}</span><span style={{flex:1,color:txt}}>{t}</span><span style={{color:muted,fontSize:10}}>{d}</span>
          </div>)}
      </div>
    </div>
  </div>;

  const MockClientRoster = () => <div>
    <div style={{fontFamily:S.f,fontSize:20,fontWeight:600,color:hd,marginBottom:4}}>Client Roster</div>
    <div style={{fontSize:11,color:muted,marginBottom:18}}>8 clients across 6 industries</div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
      {[["Richardson Family Farms","🌾","Iowa · 12,000 ac","$847K rev",ol],["Permian Basin Energy","⛽","Texas · 14 wells","$1.2M rev","#C4A44E"],["Apex Contractors","🏗️","Colorado · 3 projects","$640K rev","#5C8A8A"],["Summit Retail","🏪","Illinois · 12 locations","$520K rev","#8A8475"],["Ironworks Mfg","🏭","Ohio · 4 lines","$380K rev","#B85C5C"],["Harrington Law","⚖️","New York · 6 partners","$290K rev","#8A5C8A"]].map(([n,ic,d,r,co])=>
        <div key={n} style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:8,padding:"12px 14px",display:"flex",gap:10,alignItems:"center"}}>
          <div style={{fontSize:20}}>{ic}</div>
          <div style={{flex:1}}><div style={{fontSize:12,fontWeight:600,color:hd}}>{n}</div><div style={{fontSize:10,color:muted,marginTop:1}}>{d}</div></div>
          <div style={{fontSize:11,fontWeight:600,color:co}}>{r}</div>
        </div>)}
    </div>
  </div>;

  const MockLedger = () => <div>
    <div style={{fontFamily:S.f,fontSize:20,fontWeight:600,color:hd,marginBottom:4}}>Smart Ledger</div>
    <div style={{fontSize:11,color:muted,marginBottom:18}}>180+ transactions · AI-categorized</div>
    <div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:8,overflow:"hidden"}}>
      <div style={{display:"grid",gridTemplateColumns:"90px 1fr 120px 100px 90px",padding:"8px 14px",borderBottom:`1px solid ${bdr}`,fontSize:9,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:muted}}>
        <span>Date</span><span>Description</span><span>Category</span><span>Amount</span><span>AI</span>
      </div>
      {[["2025-10-28","Corn Sale — Forward Contract","Crop Sales","+$84,200",97,ol],["2025-10-26","Drilling Services — Halliburton","Drilling","−$42,800",94,"#B85C5C"],["2025-10-25","Progress Billing — Project #312","Billing","+$128,000",91,ol],["2025-10-24","Inventory/COGS — Store #7","COGS","−$18,400",89,"#B85C5C"],["2025-10-22","Client Retainer — Meridian Corp","Retainer","+$15,000",96,ol],["2025-10-20","Raw Materials — Grainger","Materials","−$24,600",92,"#B85C5C"]].map(([dt,desc,cat,amt,ai,co],i)=>
        <div key={i} style={{display:"grid",gridTemplateColumns:"90px 1fr 120px 100px 90px",padding:"9px 14px",borderBottom:`1px solid ${bdr}`,fontSize:11,alignItems:"center"}}>
          <span style={{color:muted,fontSize:10}}>{dt}</span>
          <span style={{color:hd,fontWeight:500}}>{desc}</span>
          <span><span style={{fontSize:9,padding:"2px 7px",borderRadius:4,background:`${co}12`,color:co,fontWeight:600}}>{cat}</span></span>
          <span style={{fontFamily:S.f,fontWeight:600,color:co,fontSize:13}}>{amt}</span>
          <span><span style={{fontSize:9,padding:"2px 6px",borderRadius:4,background:ai>=90?`${ol}15`:`${gold}15`,color:ai>=90?ol:gold,fontWeight:600}}>{ai}%</span></span>
        </div>)}
    </div>
  </div>;

  const MockAICopilot = () => <div>
    <div style={{fontFamily:S.f,fontSize:20,fontWeight:600,color:hd,marginBottom:4}}>AI Copilot</div>
    <div style={{fontSize:11,color:muted,marginBottom:18}}>Intelligent financial assistant</div>
    <div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:10,padding:18}}>
      <div style={{display:"flex",gap:10,marginBottom:14}}><div style={{width:28,height:28,borderRadius:7,background:ol,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,color:"#fff"}}>🤖</div><div style={{flex:1,background:bg,borderRadius:8,padding:"10px 14px",fontSize:12,color:txt,lineHeight:1.6}}>I analyzed Richardson Farms Q3. Corn revenue up 18% YoY but fertilizer costs spiked 34%. Recommend prepaying 2026 seed before Dec 31 to reduce taxable income by $180K. Want me to draft the Schedule F?</div></div>
      <div style={{display:"flex",gap:10,marginBottom:14,justifyContent:"flex-end"}}><div style={{background:`${ol}12`,borderRadius:8,padding:"10px 14px",fontSize:12,color:ol,fontWeight:500,maxWidth:"70%"}}>Yes, generate Schedule F and flag the fertilizer variance.</div><div style={{width:28,height:28,borderRadius:7,background:bdr,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:sub}}>👤</div></div>
      <div style={{display:"flex",gap:10}}><div style={{width:28,height:28,borderRadius:7,background:ol,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,color:"#fff"}}>🤖</div><div style={{flex:1,background:bg,borderRadius:8,padding:"10px 14px",fontSize:12,color:txt,lineHeight:1.6}}>Done! Schedule F drafted — estimated liability: $47,200. Fertilizer variance flagged: Field B-7 is 34% above 3-year average ($28K). Also spotted an optimal corn sale window worth ~$48K.</div></div>
    </div>
  </div>;

  const MockDocuments = () => <div>
    <div style={{fontFamily:S.f,fontSize:20,fontWeight:600,color:hd,marginBottom:4}}>Document Portal</div>
    <div style={{fontSize:11,color:muted,marginBottom:18}}>Secure sharing between CPA and clients</div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
      {[["📋","FSA Loan Compliance","Ready","2.4 MB",ol],["📊","JIB Reconciliation Q3","Ready","3.8 MB",ol],["📄","Schedule F — Draft","Generating","—","#C4A44E"],["🏦","AIA Progress Billing","Ready","1.4 MB",ol],["📑","COGS & Inventory","Ready","1.7 MB",ol],["⚖️","Trust Reconciliation","Ready","540 KB",ol]].map(([ic,n,st,sz,co])=>
        <div key={n} style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:8,padding:14}}>
          <div style={{fontSize:20,marginBottom:6}}>{ic}</div>
          <div style={{fontSize:11.5,fontWeight:600,color:hd,marginBottom:3,lineHeight:1.3}}>{n}</div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><span style={{fontSize:9,padding:"2px 7px",borderRadius:4,background:st==="Ready"?`${ol}15`:`${gold}15`,color:st==="Ready"?ol:gold,fontWeight:600}}>{st}</span><span style={{fontSize:10,color:muted}}>{sz}</span></div>
        </div>)}
    </div>
  </div>;

  const MockScheduleF = () => <div>
    <div style={{fontFamily:S.f,fontSize:20,fontWeight:600,color:hd,marginBottom:4}}>Schedule F Generator</div>
    <div style={{fontSize:11,color:muted,marginBottom:18}}>Auto-populate from categorized transactions</div>
    <div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:8,overflow:"hidden"}}>
      {[["Part I — Income","","",""],["1a","Crop sales","$1,240,000",ol],["1b","Livestock sales","$380,000",ol],["3a","Government payments","$42,000",ol],["4a","Custom hire income","$18,600",ol],["","Total Income","$1,680,600",ol],["Part II — Expenses","","",""],["10","Car & truck","$12,400","#B85C5C"],["12","Feed","$86,200","#B85C5C"],["14","Fertilizer & lime","$145,800","#B85C5C"],["15","Insurance","$38,400","#B85C5C"],["22","Seeds & plants","$124,600","#B85C5C"],["","Total Expenses","$892,400","#B85C5C"],["","Net Farm Profit","$788,200",ol]].map(([ln,desc,amt,co],i)=>
        desc===""&&ln.startsWith("Part")?<div key={i} style={{padding:"10px 14px",background:`${ol}08`,fontWeight:700,fontSize:10,textTransform:"uppercase",letterSpacing:"0.08em",color:ol,borderBottom:`1px solid ${bdr}`}}>{ln}</div>:
        <div key={i} style={{display:"grid",gridTemplateColumns:"50px 1fr 120px",padding:"7px 14px",borderBottom:`1px solid ${bdr}`,fontSize:11,fontWeight:ln===""?700:400}}>
          <span style={{color:muted,fontSize:10}}>{ln}</span>
          <span style={{color:ln===""?hd:txt}}>{desc}</span>
          <span style={{textAlign:"right",fontFamily:S.f,fontWeight:600,color:co,fontSize:ln===""?13:12}}>{amt}</span>
        </div>)}
    </div>
  </div>;

  const MockBankFeeds = () => <div>
    <div style={{fontFamily:S.f,fontSize:20,fontWeight:600,color:hd,marginBottom:4}}>Bank Feeds</div>
    <div style={{fontSize:11,color:muted,marginBottom:18}}>Auto-import and reconcile transactions</div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:16}}>
      {[["🏦","First National","Connected","Synced 2m ago",ol],["🏦","Farm Credit","Connected","Synced 1h ago",ol],["💳","Chase Business","Pending","Awaiting auth","#C4A44E"]].map(([ic,n,st,d,co])=>
        <div key={n} style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:8,padding:14,display:"flex",gap:10,alignItems:"center"}}>
          <div style={{fontSize:20}}>{ic}</div>
          <div><div style={{fontSize:12,fontWeight:600,color:hd}}>{n}</div><div style={{fontSize:10,color:muted,marginTop:1}}>{d}</div></div>
          <div style={{marginLeft:"auto"}}><span style={{fontSize:9,padding:"3px 8px",borderRadius:4,background:`${co}15`,color:co,fontWeight:600}}>{st}</span></div>
        </div>)}
    </div>
    <div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:8,padding:16}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}><span style={{fontSize:10,textTransform:"uppercase",letterSpacing:"0.08em",color:muted,fontWeight:600}}>Pending Reconciliation</span><span style={{fontSize:10,color:ol,fontWeight:600}}>34 matched · 3 unmatched</span></div>
      <div style={{height:8,background:bdr,borderRadius:4,overflow:"hidden"}}><div style={{height:"100%",width:"92%",background:ol,borderRadius:4}}/></div>
      <div style={{fontSize:11,color:sub,marginTop:8}}>92% auto-matched — 3 transactions need manual review</div>
    </div>
  </div>;

  const MockAnalytics = () => <div>
    <div style={{fontFamily:S.f,fontSize:20,fontWeight:600,color:hd,marginBottom:4}}>Analytics</div>
    <div style={{fontSize:11,color:muted,marginBottom:18}}>Practice-wide financial intelligence</div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
      {[["🌾 Agriculture","3 clients","$2.1M revenue","↑ 14%",ol],["⛽ Oil & Gas","1 client","$1.2M revenue","↑ 8%","#C4A44E"],["🏗️ Construction","1 client","$640K revenue","↑ 22%","#5C8A8A"],["🏪 Retail","1 client","$520K revenue","↓ 3%","#B85C5C"]].map(([ind,cl,rev,ch,co])=>
        <div key={ind} style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:8,padding:"12px 14px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div><div style={{fontSize:12,fontWeight:600,color:hd}}>{ind}</div><div style={{fontSize:10,color:muted,marginTop:1}}>{cl} · {rev}</div></div>
          <div style={{fontSize:12,fontWeight:700,color:co}}>{ch}</div>
        </div>)}
    </div>
    <div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:8,padding:16}}>
      <div style={{fontSize:10,textTransform:"uppercase",letterSpacing:"0.1em",color:muted,fontWeight:600,marginBottom:10}}>AI Insights</div>
      {[["💡","Prepay fertilizer before Dec 31 → save $42K in taxes","$42K"],["⚠️","Well #TX-4421 production down 18% MoM","$92K"],["📊","Summit Retail: $124K aging inventory needs markdown","$124K"]].map(([ic,t,v],i)=>
        <div key={i} style={{display:"flex",gap:8,padding:"8px 0",borderBottom:i<2?`1px solid ${bdr}`:"none",alignItems:"center"}}>
          <span style={{fontSize:14}}>{ic}</span><span style={{flex:1,fontSize:11,color:txt}}>{t}</span><span style={{fontSize:11,fontWeight:700,color:ol}}>{v}</span>
        </div>)}
    </div>
  </div>;

  const pages = {Dashboard:MockDashboard,"Client Roster":MockClientRoster,"Smart Ledger":MockLedger,"AI Copilot":MockAICopilot,Documents:MockDocuments,"Schedule F":MockScheduleF,"Bank Feeds":MockBankFeeds,Analytics:MockAnalytics};
  const ActivePage = pages[active] || MockDashboard;

  return <div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:16,position:"relative",marginTop:64,overflow:"hidden",boxShadow:"0 20px 60px rgba(0,0,0,0.06)"}}>
    <div style={{padding:"12px 18px",background:bg,borderBottom:`1px solid ${bdr}`,display:"flex",alignItems:"center",gap:8}}>
      <span style={{width:10,height:10,borderRadius:"50%",background:"#E8A0A0"}}/><span style={{width:10,height:10,borderRadius:"50%",background:"#E8D4A0"}}/><span style={{width:10,height:10,borderRadius:"50%",background:"#A0C8A0"}}/>
      <div style={{flex:1,display:"flex",justifyContent:"center"}}><div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:6,padding:"4px 20px",fontSize:11,color:muted}}>app.agrovia.io</div></div>
    </div>
    <div style={{display:"flex"}}>
      <div style={{width:200,background:"#1A1815",padding:"20px 14px",display:"flex",flexDirection:"column",gap:4,minHeight:420}}>
        <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",marginBottom:12}}>
          <div style={{width:26,height:26,borderRadius:6,background:ol,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,color:"#fff"}}>A</div>
          <span style={{fontSize:13,fontWeight:600,color:"#F0EDE6",fontFamily:S.f}}>Agrovia</span>
        </div>
        {sideItems.map(([ic,l])=>
          <div key={l} onClick={()=>setActive(l)} style={{display:"flex",alignItems:"center",gap:8,padding:"7px 10px",borderRadius:6,background:active===l?"rgba(107,124,78,0.15)":"transparent",color:active===l?"#C4D4A0":"rgba(240,237,230,0.35)",fontSize:12,fontWeight:active===l?600:400,cursor:"pointer",transition:"all 0.15s"}}
            onMouseEnter={e=>{if(active!==l){e.currentTarget.style.color="rgba(240,237,230,0.6)";e.currentTarget.style.background="rgba(255,255,255,0.04)";}}}
            onMouseLeave={e=>{if(active!==l){e.currentTarget.style.color="rgba(240,237,230,0.35)";e.currentTarget.style.background="transparent";}}}>
            <span style={{fontSize:13}}>{ic}</span>{l}
          </div>)}
      </div>
      <div style={{flex:1,padding:"24px 28px",background:bg,minHeight:420}}>
        <ActivePage/>
      </div>
    </div>
  </div>;
};

// === LANDING PAGE ===
const LP = ({go}) => {
  const bg="#FAFAF7",hd="#1A1815",txt="#5C5647",sub="#8A8475",ol="#6B7C4E",bdr="#E8E5DD",bg2="#F5F4EF",muted="#C4BFB3",gold="#C4A44E";
  const S={f:"'Cormorant Garamond',Georgia,serif",s:"'DM Sans',-apple-system,sans-serif"};
  const btn1={display:"inline-flex",alignItems:"center",gap:8,padding:"14px 32px",background:hd,color:bg,border:"none",borderRadius:100,fontSize:15,fontWeight:500,fontFamily:S.s,cursor:"pointer",transition:"all 0.35s"};
  const btn2={display:"inline-flex",alignItems:"center",gap:8,padding:"14px 28px",background:"transparent",color:hd,border:`1px solid ${bdr}`,borderRadius:100,fontSize:15,fontWeight:500,fontFamily:S.s,cursor:"pointer",transition:"all 0.3s"};
  const sec={textAlign:"center",maxWidth:600,margin:"0 auto 4.5rem"};
  const eye={display:"inline-flex",alignItems:"center",gap:8,fontSize:12,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.12em",color:ol,marginBottom:16};
  const secT={fontFamily:S.f,fontSize:"clamp(2rem,3.5vw,2.8rem)",fontWeight:500,lineHeight:1.15,letterSpacing:"-0.025em",color:hd,marginBottom:16};
  const secSub={fontSize:17,color:sub,lineHeight:1.65};
  const feats=[
    {t:"AI Categorization",d:"Rules engine learns your patterns. Auto-match John Deere to Equipment, Syngenta to Chemicals. 85%+ confidence auto-applies — you review the rest.",ic:"M13 2L3 14h9l-1 8 10-12h-9l1-8z"},
    {t:"Schedule F Generator",d:"One-click IRS Schedule F. Every categorized transaction rolls into the right line item. Export PDF-ready for filing.",ic:"M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"},
    {t:"Farmer Portal",d:"Your clients see their financials, shared documents, and your activity in real-time. Pulsing green dot — they know you're working.",ic:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"},
    {t:"Document Portal",d:"Upload tax returns, compliance reports, receipts. Share with farmer in one click. They download from their portal.",ic:"M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"},
    {t:"CSV/QBO Import",d:"Drag-drop bank statements. Auto-map columns. Preview before importing. Batch process hundreds of transactions in seconds.",ic:"M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"},
    {t:"Client Health Scores",d:"Auto-detect which clients need attention. 14+ days inactive? 50+ uncategorized? The roster tells you before it's a problem.",ic:"M22 12h-4l-3 9L9 3l-3 9H2"},
  ];
  const [annual,setAnnual]=useState(true);
  const plans=[
    {n:"Free",px:"$0",save:"",pd:"forever",d:"Try Agrovia with real data. No credit card, no time limit.",fs:["2 clients, any industry","Smart Ledger with AI categorization","Basic reports & Schedule F","Client portal (read-only)","CSV import"],limit:"2 clients",ic:"🌱",tier:0},
    {n:"Starter",px:annual?"$29":"$39",save:annual?"Save $120/yr":"",pd:"base + $5/client/mo",d:"For independent CPAs building their multi-industry practice.",fs:["Up to 10 clients","Everything in Free","Document sharing portal","AI auto-categorization rules","Plaid bank feed integration","Email + chat support"],limit:"10 clients",ic:"🚀",tier:1},
    {n:"Pro",px:annual?"$79":"$99",save:annual?"Save $240/yr":"",pd:"base + $4/client/mo",d:"Volume pricing for growing firms. The sweet spot for most practices.",fs:["Up to 50 clients","Everything in Starter","Multi-industry analytics","Custom firm branding","Priority support","API access & webhooks","Team collaboration (3 seats)"],feat:true,limit:"50 clients",ic:"⚡",badge:"Most Popular",tier:2},
    {n:"Enterprise",px:"Custom",save:"",pd:"tailored to your firm",d:"For large firms with complex multi-state, multi-entity operations.",fs:["Unlimited clients & industries","Everything in Pro","Unlimited team seats","Dedicated success manager","SOC 2 Type II compliance","White-label options","Custom integrations","SLA & uptime guarantee"],limit:"Unlimited",ic:"🏢",badge:"White Glove",tier:3},
  ];
  const tests=[
    {q:"I used to spend 3 hours per client categorizing transactions in QuickBooks. Now it's 15 minutes. The AI rules learn as I go — across all my farm and ranch clients.",n:"Sarah Mitchell",r:"CPA, Mitchell & Associates",a:"SM"},
    {q:"Our oil and gas clients love the portal. They see JIB processing, royalty statements, and our work in real-time. Client retention is up 40% since Agrovia.",n:"James Harrington",r:"Managing Partner, Harrington Energy Advisors",a:"JH"},
    {q:"Schedule F generation alone saves me a full week during tax season. Across 30 agricultural clients, that's transformative for our practice.",n:"David Whitfield",r:"Tax Specialist, Whitfield CPA Group",a:"DW"},
    {q:"We manage 12 retail locations for one client. Agrovia consolidates everything — inventory, payroll, sales tax — into one view. Nothing else does this.",n:"Linda Park",r:"Senior Accountant, Horizon Financial",a:"LP"},
  ];
  const Arrow=()=><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg>;
  const Check=()=><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{color:ol,flexShrink:0,marginTop:2}}><polyline points="20 6 9 17 4 12"/></svg>;

  return <div style={{background:bg,color:hd,lineHeight:1.6,fontFamily:S.s,overflow:"auto",height:"100vh"}}>
    {/* Nav */}
    <nav style={{position:"sticky",top:0,zIndex:100,padding:"16px 0",background:"rgba(250,250,247,0.9)",backdropFilter:"blur(20px)",borderBottom:`1px solid ${bdr}`}}>
      <div style={{maxWidth:1200,margin:"0 auto",padding:"0 32px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div style={{width:36,height:36,background:ol,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center"}}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
          </div>
          <span style={{fontFamily:S.f,fontSize:22,fontWeight:600,letterSpacing:"-0.02em"}}>Agrovia</span>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:32}}>
          {[["Features","features"],["Industries","industries"],["Pricing","pricing"],["Testimonials","testimonials"]].map(([l,id])=><span key={l} onClick={()=>document.getElementById(id)?.scrollIntoView({behavior:"smooth"})} style={{fontSize:14,fontWeight:500,color:txt,cursor:"pointer",transition:"color 0.2s"}} onMouseEnter={e=>e.currentTarget.style.color=ol} onMouseLeave={e=>e.currentTarget.style.color=txt}>{l}</span>)}
          <button onClick={go} style={{...btn1,padding:"10px 24px",fontSize:14,background:hd}}>Open Dashboard</button>
        </div>
      </div>
    </nav>

    {/* Hero */}
    <section style={{padding:"100px 0 80px",maxWidth:1200,margin:"0 auto",padding:"100px 32px 80px"}}>
      <div style={{maxWidth:720}}>
        <div style={{...eye,marginBottom:20}}><span style={{width:28,height:1,background:ol,display:"inline-block"}}/> Enterprise Financial Intelligence</div>
        <h1 style={{fontFamily:S.f,fontSize:"clamp(3rem,5.5vw,4.5rem)",fontWeight:500,lineHeight:1.1,letterSpacing:"-0.03em",color:hd,marginBottom:24}}>Financial clarity for <em style={{fontStyle:"italic",color:ol}}>complex operations</em></h1>
        <p style={{fontSize:18,lineHeight:1.7,color:txt,maxWidth:560,marginBottom:36}}>The premier accounting intelligence platform for CPAs managing high-value clients across agriculture, energy, retail, and beyond. AI-powered categorization, real-time portals, and enterprise reporting.</p>
        <div style={{display:"flex",gap:16,flexWrap:"wrap"}}>
          <button onClick={go} style={btn1}>Start Free Trial <Arrow/></button>
          <button onClick={()=>document.getElementById("showcase")?.scrollIntoView({behavior:"smooth"})} style={btn2}>See How It Works</button>
        </div>
      </div>
      {/* Dashboard Mockup — INTERACTIVE */}
      <DashMockup S={S} bg={bg} bg2={bg2} bdr={bdr} hd={hd} txt={txt} sub={sub} muted={muted} ol={ol} gold={gold}/>
    </section>

    {/* Product Feature Showcase */}
    <section id="showcase" style={{padding:"80px 0 20px",maxWidth:1200,margin:"0 auto",padding:"80px 32px 20px"}}>
      <div style={{textAlign:"center",marginBottom:56}}>
        <div style={eye}><span style={{width:20,height:1,background:ol,opacity:0.4,display:"inline-block"}}/>See it in action<span style={{width:20,height:1,background:ol,opacity:0.4,display:"inline-block"}}/></div>
        <h2 style={{...secT,marginBottom:12}}>Real features, not mockups</h2>
        <p style={{fontSize:17,color:sub,lineHeight:1.65}}>Every screen below is a live feature you can use today.</p>
      </div>

      {/* Feature 1: AI Auto-Categorize */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:48,alignItems:"center",marginBottom:80}}>
        <div>
          <div style={{display:"inline-flex",alignItems:"center",gap:6,padding:"6px 14px",borderRadius:100,background:`${ol}15`,color:ol,fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:16}}>🤖 AI Engine</div>
          <h3 style={{fontFamily:S.f,fontSize:28,fontWeight:600,lineHeight:1.2,marginBottom:14}}>AI that knows agriculture</h3>
          <p style={{fontSize:15,color:sub,lineHeight:1.7,marginBottom:20}}>Our rules engine auto-matches 85% of transactions. John Deere → Equipment. Syngenta → Chemicals. Cargill → Crop Sales. You review the flagged 15% — not all of them.</p>
          <div style={{display:"flex",gap:24}}>
            {[["94%","Auto-accuracy"],["15min","vs 3 hours"],["180+","Vendor rules"]].map(([v,l])=><div key={l}><div style={{fontFamily:S.f,fontSize:24,fontWeight:600,color:ol}}>{v}</div><div style={{fontSize:11,color:muted}}>{l}</div></div>)}
          </div>
        </div>
        <div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:14,padding:20,overflow:"hidden"}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14,padding:"0 4px"}}><div style={{width:28,height:28,borderRadius:8,background:`linear-gradient(135deg,${ol},${gold})`,display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontSize:12,fontWeight:700}}>AI</div><span style={{fontSize:13,fontWeight:600}}>AI Auto-Categorize — 23 Transactions</span><span style={{marginLeft:"auto",fontSize:10,fontWeight:600,padding:"3px 10px",borderRadius:100,background:`${ol}15`,color:ol}}>94% avg</span></div>
          {[["John Deere Financial","$8,750","Equipment","98%",ol],["Syngenta Crop Protection","$4,200","Pesticides","96%",ol],["Pioneer Hi-Bred","$12,400","Seed","95%",ol],["Green Plains Fuel","$2,340","Fuel","93%",ol],["Unknown Vendor — Review","$1,850","❓ Needs Review","72%","#B85C5C"]].map(([d,a,c,conf,co],i)=>
            <div key={i} style={{display:"flex",alignItems:"center",padding:"10px 12px",borderRadius:8,background:bg,border:`1px solid ${i===4?"rgba(184,92,92,0.15)":bdr}`,marginBottom:6,fontSize:12}}>
              <div style={{flex:1,fontWeight:500,color:hd}}>{d}</div>
              <div style={{width:80,fontFamily:S.f,fontWeight:600,textAlign:"right",color:hd}}>{a}</div>
              <div style={{width:110,textAlign:"center"}}><span style={{padding:"2px 8px",borderRadius:10,fontSize:10,fontWeight:600,background:i===4?"rgba(184,92,92,0.1)":`${ol}12`,color:co}}>{c}</span></div>
              <div style={{width:36,textAlign:"right",fontSize:10,color:co,fontWeight:600}}>{conf}</div>
            </div>)}
        </div>
      </div>

      {/* Feature 2: Schedule F */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:48,alignItems:"center",marginBottom:80}}>
        <div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:14,padding:20,overflow:"hidden"}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14,padding:"0 4px"}}><span style={{fontSize:16}}>📊</span><span style={{fontSize:13,fontWeight:600}}>Schedule F — IRS Form 1040</span><span style={{marginLeft:"auto",fontSize:10,fontWeight:600,padding:"3px 10px",borderRadius:100,background:`${ol}15`,color:ol}}>Auto-Generated</span></div>
          <div style={{background:bg,border:`1px solid ${bdr}`,borderRadius:10,padding:16,marginBottom:8}}>
            <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:muted,marginBottom:10}}>Part I — Farm Income</div>
            {[["Line 1a — Sales of livestock","$245,000"],["Line 2 — Cooperative distributions","$18,400"],["Line 4 — Crop insurance proceeds","$32,000"],["Line 8 — Other farm income","$12,600"]].map(([l,v])=>
              <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",fontSize:12,borderBottom:`1px solid ${bdr}`}}><span style={{color:txt}}>{l}</span><span style={{fontFamily:S.f,fontWeight:600,color:hd}}>{v}</span></div>)}
            <div style={{display:"flex",justifyContent:"space-between",padding:"8px 0 0",fontSize:13,fontWeight:600}}><span>Gross Farm Income</span><span style={{fontFamily:S.f,color:ol}}>$308,000</span></div>
          </div>
          <div style={{background:bg,border:`1px solid ${bdr}`,borderRadius:10,padding:16}}>
            <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:muted,marginBottom:10}}>Part II — Farm Expenses</div>
            {[["Line 12 — Feed purchased","$34,200"],["Line 14 — Fertilizers & lime","$28,900"],["Line 22 — Seeds & plants","$41,300"]].map(([l,v])=>
              <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",fontSize:12,borderBottom:`1px solid ${bdr}`}}><span style={{color:txt}}>{l}</span><span style={{fontFamily:S.f,fontWeight:600,color:"#B85C5C"}}>{v}</span></div>)}
            <div style={{display:"flex",justifyContent:"space-between",padding:"8px 0 0",fontSize:13,fontWeight:600}}><span>Net Farm Profit (Line 34)</span><span style={{fontFamily:S.f,color:ol}}>$127,400</span></div>
          </div>
        </div>
        <div>
          <div style={{display:"inline-flex",alignItems:"center",gap:6,padding:"6px 14px",borderRadius:100,background:`${gold}20`,color:gold,fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:16}}>📊 Tax Season</div>
          <h3 style={{fontFamily:S.f,fontSize:28,fontWeight:600,lineHeight:1.2,marginBottom:14}}>Schedule F in one click</h3>
          <p style={{fontSize:15,color:sub,lineHeight:1.7,marginBottom:20}}>Every categorized transaction automatically rolls into the correct IRS line item. Lines 1a through 36 — mapped, calculated, and ready to file. Export PDF or send straight to your tax software.</p>
          <div style={{display:"flex",gap:24}}>
            {[["1-click","Generation"],["100%","Line mapping"],["PDF","Export ready"]].map(([v,l])=><div key={l}><div style={{fontFamily:S.f,fontSize:24,fontWeight:600,color:gold}}>{v}</div><div style={{fontSize:11,color:muted}}>{l}</div></div>)}
          </div>
        </div>
      </div>

      {/* Feature 3: Client Roster + Health */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:48,alignItems:"center",marginBottom:80}}>
        <div>
          <div style={{display:"inline-flex",alignItems:"center",gap:6,padding:"6px 14px",borderRadius:100,background:"rgba(92,138,138,0.1)",color:"#5C8A8A",fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:16}}>👥 Practice Management</div>
          <h3 style={{fontFamily:S.f,fontSize:28,fontWeight:600,lineHeight:1.2,marginBottom:14}}>Know every client at a glance</h3>
          <p style={{fontSize:15,color:sub,lineHeight:1.7,marginBottom:20}}>Health scoring tells you who needs attention before they call you. Margin tracking, pending items, activity timeline — your entire book of business in one view.</p>
          <div style={{display:"flex",gap:24}}>
            {[["Real-time","Health scores"],["Per-client","Workspaces"],["1-click","Navigation"]].map(([v,l])=><div key={l}><div style={{fontFamily:S.f,fontSize:24,fontWeight:600,color:"#5C8A8A"}}>{v}</div><div style={{fontSize:11,color:muted}}>{l}</div></div>)}
          </div>
        </div>
        <div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:14,padding:20,overflow:"hidden"}}>
          <div style={{fontSize:13,fontWeight:600,marginBottom:12,padding:"0 4px"}}>Client Roster — 5 Active Clients</div>
          {[["Richardson Family Farms","Iowa · 12,000 ac","$847K rev","54.2%","🟢 Healthy"],["Prairie Holdings LLC","Kansas · 5,100 ac","$1.2M rev","29.8%","🟡 Attention"],["Heartland Organics","Missouri · 800 ac","$392K rev","24.1%","🔴 Critical"],["Big Sky Ranch","Montana · 12,000 ac","$2.1M rev","20.4%","🟢 Healthy"],["Valley Harvest Co.","Nebraska · 3,200 ac","$1.6M rev","35.0%","🟢 Healthy"]].map(([n,s,r,m,h],i)=>
            <div key={i} style={{display:"flex",alignItems:"center",padding:"10px 12px",borderRadius:8,background:bg,border:`1px solid ${i===2?"rgba(184,92,92,0.2)":bdr}`,marginBottom:6,fontSize:12}}>
              <div style={{flex:1}}><div style={{fontWeight:600,fontSize:12.5,color:hd}}>{n}</div><div style={{fontSize:10,color:muted,marginTop:1}}>{s}</div></div>
              <div style={{width:65,fontFamily:S.f,fontWeight:600,fontSize:12,textAlign:"right",color:hd}}>{r}</div>
              <div style={{width:45,textAlign:"right",fontSize:11,fontWeight:600,color:Number(m)>30?ol:Number(m)>20?gold:"#B85C5C"}}>{m}</div>
              <div style={{width:75,textAlign:"right",fontSize:10,fontWeight:500,color:h.includes("Critical")?"#B85C5C":h.includes("Attention")?gold:ol}}>{h}</div>
            </div>)}
        </div>
      </div>

      {/* Feature 4: Farmer Portal */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:48,alignItems:"center",marginBottom:20}}>
        <div style={{background:"#1A1815",border:"1px solid #2A2720",borderRadius:14,padding:20,overflow:"hidden",color:"#F0EDE6"}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:14,padding:"0 4px"}}><div style={{width:8,height:8,borderRadius:"50%",background:ol,boxShadow:`0 0 8px ${ol}`,animation:"pulse 2s infinite"}}/><span style={{fontSize:13,fontWeight:600,color:"#E8E5DD"}}>Farmer Portal — Jake Richardson</span><span style={{marginLeft:"auto",fontSize:10,color:"rgba(250,250,247,0.35)"}}>Updated 2m ago</span></div>
          <div style={{background:"#222018",borderRadius:10,padding:16,marginBottom:8,border:"1px solid #2A2720"}}>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>
              {[["My Revenue","$847,200","↑ 12.3%",ol],["Expenses","$523,100","↓ 4.7%","#B85C5C"],["Net Income","$324,100","↑ 23.1%",ol]].map(([l,v,c,co])=>
                <div key={l}><div style={{fontSize:10,textTransform:"uppercase",letterSpacing:"0.08em",color:"#6A6458",marginBottom:4}}>{l}</div><div style={{fontFamily:S.f,fontSize:18,fontWeight:600}}>{v}</div><div style={{fontSize:11,color:co,marginTop:2,fontWeight:500}}>{c}</div></div>)}
            </div>
          </div>
          <div style={{background:"#222018",borderRadius:10,padding:12,border:"1px solid #2A2720"}}>
            <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:"#6A6458",marginBottom:10}}>Live Activity Feed</div>
            {[["Sarah Chen categorized 23 transactions","12m ago","🤖"],["Schedule F draft generated","1h ago","📊"],["Q3 fuel receipts uploaded by you","2h ago","📄"],["Alex reviewed variance on Field B-7","3h ago","⚠️"]].map(([t,d,ic],i)=>
              <div key={i} style={{display:"flex",gap:8,padding:"7px 0",fontSize:11.5,borderBottom:i<3?"1px solid #2A2720":"none"}}><span>{ic}</span><span style={{flex:1,color:"#9A9488"}}>{t}</span><span style={{color:"#4A463C",fontSize:10}}>{d}</span></div>)}
          </div>
        </div>
        <div>
          <div style={{display:"inline-flex",alignItems:"center",gap:6,padding:"6px 14px",borderRadius:100,background:"rgba(184,92,92,0.08)",color:"#B85C5C",fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:16}}>🌾 Farmer Portal</div>
          <h3 style={{fontFamily:S.f,fontSize:28,fontWeight:600,lineHeight:1.2,marginBottom:14}}>Your farmers see everything</h3>
          <p style={{fontSize:15,color:sub,lineHeight:1.7,marginBottom:20}}>Real-time financials, shared documents, live activity feed. The pulsing green dot tells them you're working right now. It's the transparency that makes clients stay forever.</p>
          <div style={{display:"flex",gap:24}}>
            {[["Live","Activity feed"],["40%","Higher retention"],["Real-time","Transparency"]].map(([v,l])=><div key={l}><div style={{fontFamily:S.f,fontSize:24,fontWeight:600,color:"#B85C5C"}}>{v}</div><div style={{fontSize:11,color:muted}}>{l}</div></div>)}
          </div>
        </div>
      </div>
    </section>

    {/* Trusted */}
    <section style={{padding:"48px 0",borderTop:`1px solid ${bdr}`,borderBottom:`1px solid ${bdr}`}}>
      <div style={{maxWidth:1200,margin:"0 auto",padding:"0 32px"}}>
        <div style={{textAlign:"center",fontSize:12,textTransform:"uppercase",letterSpacing:"0.15em",fontWeight:600,color:muted,marginBottom:24}}>Trusted by leading enterprises and advisory firms</div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:56,flexWrap:"wrap"}}>
          {["Greenfield Farms","Apex Energy Group","Valley Harvest Co.","Sterling Retail Partners","AgriTrust Capital"].map(n=><span key={n} style={{fontFamily:S.f,fontSize:19,fontWeight:600,color:muted}}>{n}</span>)}
        </div>
      </div>
    </section>

    {/* Features */}
    <section id="features" style={{padding:"100px 0",maxWidth:1200,margin:"0 auto",padding:"100px 32px"}}>
      <div style={sec}><div style={eye}><span style={{width:20,height:1,background:ol,opacity:0.4,display:"inline-block"}}/>Capabilities<span style={{width:20,height:1,background:ol,opacity:0.4,display:"inline-block"}}/></div><h2 style={secT}>Built for complex financial operations</h2><p style={secSub}>Every feature designed for CPAs managing high-value, multi-entity clients.</p></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:24}}>
        {feats.map(f=><div key={f.t} style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:14,padding:36,transition:"all 0.4s",cursor:"pointer",position:"relative",overflow:"hidden"}}
          onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-4px)";e.currentTarget.style.boxShadow="0 12px 40px rgba(0,0,0,0.06)";}}
          onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="";}}>
          <div style={{width:48,height:48,background:bg,border:`1px solid ${bdr}`,borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:24,color:ol}}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={f.ic}/></svg>
          </div>
          <h3 style={{fontFamily:S.f,fontSize:20,fontWeight:600,marginBottom:10}}>{f.t}</h3>
          <p style={{fontSize:14.5,color:sub,lineHeight:1.65}}>{f.d}</p>
        </div>)}
      </div>
    </section>

    {/* Pricing */}
    <section id="pricing" style={{padding:"100px 0",maxWidth:1200,margin:"0 auto",padding:"100px 32px"}}>
      <div style={{textAlign:"center",maxWidth:640,margin:"0 auto 20px"}}>
        <div style={eye}><span style={{width:20,height:1,background:ol,opacity:0.4,display:"inline-block"}}/>Pricing<span style={{width:20,height:1,background:ol,opacity:0.4,display:"inline-block"}}/></div>
        <h2 style={secT}>Start free. Scale as you grow.</h2>
        <p style={secSub}>Flat base + per-client pricing means you only pay for what you use. Every plan includes all 6 industry verticals.</p>
      </div>

      {/* Annual / Monthly Toggle */}
      <div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:14,marginBottom:48}}>
        <span style={{fontSize:14,fontWeight:annual?400:600,color:annual?sub:hd}}>Monthly</span>
        <div onClick={()=>setAnnual(!annual)} style={{width:52,height:28,borderRadius:14,background:annual?ol:bdr,cursor:"pointer",position:"relative",transition:"all 0.3s",padding:3}}>
          <div style={{width:22,height:22,borderRadius:11,background:"#fff",boxShadow:"0 1px 4px rgba(0,0,0,0.15)",transition:"all 0.3s",transform:annual?"translateX(24px)":"translateX(0)"}}/>
        </div>
        <span style={{fontSize:14,fontWeight:annual?600:400,color:annual?hd:sub}}>Annual</span>
        {annual&&<span style={{fontSize:11,fontWeight:700,padding:"4px 12px",borderRadius:100,background:`${ol}15`,color:ol,marginLeft:4}}>Save 20%</span>}
      </div>

      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:0,alignItems:"stretch"}}>
        {plans.map((p,idx)=><div key={p.n} style={{
          background:p.feat?"linear-gradient(165deg, #1A1815 0%, #2A2720 100%)":bg2,
          border:p.feat?"none":`1px solid ${bdr}`,
          borderRadius:idx===0?"20px 0 0 20px":idx===3?"0 20px 20px 0":"0",
          padding:p.feat?"48px 32px":"40px 28px",
          color:p.feat?bg:hd,
          position:"relative",
          transition:"all 0.4s",
          zIndex:p.feat?2:1,
          transform:p.feat?"scale(1.03)":"scale(1)",
          boxShadow:p.feat?"0 20px 60px rgba(0,0,0,0.15)":"none",
        }}
          onMouseEnter={e=>{if(!p.feat){e.currentTarget.style.transform="scale(1.01)";e.currentTarget.style.boxShadow="0 12px 40px rgba(0,0,0,0.06)";}}}
          onMouseLeave={e=>{if(!p.feat){e.currentTarget.style.transform="scale(1)";e.currentTarget.style.boxShadow="none";}}}>
          
          {/* Badge */}
          {p.badge&&<div style={{position:"absolute",top:p.feat?-14:-12,left:"50%",transform:"translateX(-50%)",background:p.feat?ol:gold,color:"white",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.12em",padding:"6px 18px",borderRadius:100,whiteSpace:"nowrap",boxShadow:p.feat?`0 4px 12px rgba(107,124,78,0.3)`:"none"}}>{p.badge}</div>}

          {/* Plan icon + name */}
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20}}>
            <span style={{fontSize:24}}>{p.ic}</span>
            <div style={{fontSize:14,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",color:p.feat?"rgba(250,250,247,0.5)":sub}}>{p.n}</div>
          </div>

          {/* Price */}
          <div style={{marginBottom:4}}>
            <span style={{fontFamily:S.f,fontSize:p.px==="Custom"?40:52,fontWeight:600,lineHeight:1,letterSpacing:"-0.03em"}}>{p.px}</span>
            {p.px!=="Custom"&&p.px!=="$0"&&<span style={{fontSize:15,fontWeight:400,opacity:0.5,marginLeft:2}}>/mo</span>}
          </div>
          <div style={{fontSize:13,color:p.feat?"rgba(250,250,247,0.45)":sub,marginBottom:4}}>{p.pd}</div>
          {p.save&&<div style={{fontSize:11,fontWeight:600,color:p.feat?"#C4D4A0":ol,marginBottom:16}}>{p.save}</div>}
          {!p.save&&<div style={{height:16,marginBottom:16}}/>}

          {/* Description */}
          <p style={{fontSize:13.5,color:p.feat?"rgba(250,250,247,0.6)":sub,lineHeight:1.6,marginBottom:24,paddingBottom:24,borderBottom:`1px solid ${p.feat?"rgba(255,255,255,0.08)":bdr}`}}>{p.d}</p>

          {/* Features */}
          <div style={{marginBottom:32}}>
            {p.fs.map(f=><div key={f} style={{display:"flex",alignItems:"flex-start",gap:10,padding:"8px 0"}}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={p.feat?"#8FA862":ol} strokeWidth="2.5" strokeLinecap="round" style={{flexShrink:0,marginTop:2}}><polyline points="20 6 9 17 4 12"/></svg>
              <span style={{fontSize:14,color:p.feat?"rgba(250,250,247,0.8)":txt,lineHeight:1.5}}>{f}</span>
            </div>)}
          </div>

          {/* Per-client example */}
          {p.tier===1&&<div style={{fontSize:11,color:p.feat?"rgba(250,250,247,0.45)":sub,marginBottom:16,padding:"8px 12px",background:p.feat?"rgba(255,255,255,0.04)":`${ol}06`,borderRadius:8,textAlign:"center"}}>Example: 8 clients = {annual?"$29":"$39"} + {annual?"$40":"$40"} = <strong style={{color:p.feat?bg:ol}}>{annual?"$69":"$79"}/mo</strong></div>}
          {p.tier===2&&<div style={{fontSize:11,color:p.feat?"rgba(250,250,247,0.45)":sub,marginBottom:16,padding:"8px 12px",background:p.feat?"rgba(255,255,255,0.06)":`${ol}06`,borderRadius:8,textAlign:"center"}}>Example: 20 clients = {annual?"$79":"$99"} + {annual?"$80":"$80"} = <strong style={{color:p.feat?"#C4D4A0":ol}}>{annual?"$159":"$179"}/mo</strong></div>}
          {(p.tier===0||p.tier===3)&&<div style={{height:16,marginBottom:16}}/>}

          {/* CTA Button */}
          <button onClick={go} style={{
            display:"block",width:"100%",textAlign:"center",padding:"15px 32px",borderRadius:100,fontSize:15,fontWeight:600,fontFamily:S.s,cursor:"pointer",transition:"all 0.3s",
            border:p.feat?"none":p.tier===3?`1.5px solid ${hd}`:`1.5px solid ${bdr}`,
            background:p.feat?`linear-gradient(135deg, ${ol}, #8FA862)`:p.tier===0?"transparent":p.tier===3?hd:bg,
            color:p.feat||p.tier===3?"white":p.tier===0?ol:hd,
            boxShadow:p.feat?`0 4px 16px rgba(107,124,78,0.35)`:"none",
          }}>{p.tier===0?"Start Free":p.feat?"Start Free Trial":p.tier===3?"Contact Sales":"Get Started"}</button>
        </div>)}
      </div>

      {/* Trust row under pricing */}
      <div style={{display:"flex",justifyContent:"center",alignItems:"center",gap:32,marginTop:40,flexWrap:"wrap"}}>
        {[["🌱","Free forever for 2 clients"],["💳","No credit card to start"],["📞","Cancel anytime"],["🔄","Upgrade or downgrade instantly"]].map(([ic,l])=>
          <div key={l} style={{display:"flex",alignItems:"center",gap:8,fontSize:13,color:sub}}><span style={{fontSize:16}}>{ic}</span>{l}</div>)}
      </div>

      {/* Feature Comparison Table */}
      <div style={{marginTop:64}}>
        <div style={{textAlign:"center",marginBottom:28}}>
          <div style={{fontFamily:S.f,fontSize:22,fontWeight:600,color:hd}}>Compare all features</div>
          <div style={{fontSize:14,color:sub,marginTop:4}}>Everything included at every tier</div>
        </div>
        <div style={{background:bg2,border:`1px solid ${bdr}`,borderRadius:16,overflow:"hidden"}}>
          {/* Header row */}
          <div style={{display:"grid",gridTemplateColumns:"1.8fr 1fr 1fr 1fr 1fr",padding:"16px 28px",borderBottom:`1px solid ${bdr}`,background:bg}}>
            <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",color:sub}}>Feature</div>
            {["Free","Starter","Pro","Enterprise"].map(n=><div key={n} style={{textAlign:"center",fontSize:12,fontWeight:700,color:n==="Pro"?ol:hd}}>{n}</div>)}
          </div>
          {/* Feature rows */}
          {[
            ["Client capacity","2","10","50","Unlimited"],
            ["Industry verticals","All 6","All 6","All 6","All 6"],
            ["AI transaction categorization","✓","✓","✓","✓"],
            ["Smart Ledger & reporting","Basic","Full","Full","Full"],
            ["Schedule F auto-generation","✓","✓","✓","✓"],
            ["Client portal","Read-only","Full","Full","Custom branded"],
            ["Document sharing","—","✓","✓","✓"],
            ["CSV & QBO import","✓","✓","✓","✓"],
            ["Plaid bank feed integration","—","✓","✓","✓"],
            ["AI auto-categorization rules","—","Basic","Advanced","Custom"],
            ["Multi-industry analytics","—","—","✓","✓"],
            ["Custom firm branding","—","—","✓","✓"],
            ["Team seats","1","1","3","Unlimited"],
            ["API access & webhooks","—","—","✓","✓"],
            ["SOC 2 Type II compliance","—","—","—","✓"],
            ["White-label options","—","—","—","✓"],
            ["Support","Community","Email + chat","Priority","Dedicated CSM"],
          ].map(([feat,...vals],i)=>
            <div key={feat} style={{display:"grid",gridTemplateColumns:"1.8fr 1fr 1fr 1fr 1fr",padding:"13px 28px",borderBottom:i<16?`1px solid ${bdr}`:"none",background:i%2===0?"transparent":bg}}>
              <div style={{fontSize:13.5,color:txt,fontWeight:500}}>{feat}</div>
              {vals.map((v,j)=><div key={j} style={{textAlign:"center",fontSize:13,color:v==="✓"?ol:v==="—"?muted:hd,fontWeight:v==="✓"||v==="—"?400:600}}>
                {v==="✓"?<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={ol} strokeWidth="2.5" strokeLinecap="round" style={{margin:"0 auto"}}><polyline points="20 6 9 17 4 12"/></svg>:v==="—"?<span style={{fontSize:16,lineHeight:1}}>—</span>:v}
              </div>)}
            </div>)}
        </div>
      </div>
    </section>

    {/* Testimonials */}
    <section id="testimonials" style={{padding:"100px 0",background:bg2,borderTop:`1px solid ${bdr}`,borderBottom:`1px solid ${bdr}`}}>
      <div style={{maxWidth:1200,margin:"0 auto",padding:"0 32px"}}>
        <div style={sec}><div style={eye}><span style={{width:20,height:1,background:ol,opacity:0.4,display:"inline-block"}}/>Testimonials<span style={{width:20,height:1,background:ol,opacity:0.4,display:"inline-block"}}/></div><h2 style={secT}>What leading firms are saying</h2></div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:24}}>
          {tests.map(t=><div key={t.a} style={{background:bg,border:`1px solid ${bdr}`,borderRadius:14,padding:40,transition:"all 0.3s"}}
            onMouseEnter={e=>e.currentTarget.style.boxShadow="0 8px 30px rgba(0,0,0,0.04)"} onMouseLeave={e=>e.currentTarget.style.boxShadow=""}>
            <div style={{display:"flex",gap:3,marginBottom:20,color:gold}}>{"★★★★★".split("").map((_,i)=><span key={i} style={{fontSize:16}}>★</span>)}</div>
            <p style={{fontFamily:S.f,fontSize:18,fontStyle:"italic",lineHeight:1.65,marginBottom:24}}>"{t.q}"</p>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <div style={{width:42,height:42,background:bdr,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:S.f,fontWeight:600,color:txt}}>{t.a}</div>
              <div><div style={{fontSize:14,fontWeight:600}}>{t.n}</div><div style={{fontSize:13,color:sub}}>{t.r}</div></div>
            </div>
          </div>)}
        </div>
      </div>
    </section>

    {/* Industries */}
    <section id="industries" style={{padding:"100px 0",maxWidth:1200,margin:"0 auto",padding:"100px 32px"}}>
      <div style={{textAlign:"center",maxWidth:640,margin:"0 auto 56px"}}>
        <div style={eye}><span style={{width:20,height:1,background:ol,opacity:0.4,display:"inline-block"}}/>Industries<span style={{width:20,height:1,background:ol,opacity:0.4,display:"inline-block"}}/></div>
        <h2 style={secT}>Purpose-built for high-value sectors</h2>
        <p style={secSub}>Agrovia adapts to the financial complexity of every industry your firm serves. One platform, every vertical.</p>
      </div>

      {/* Industry Grid */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:0,marginBottom:40}}>
        {[
          {name:"Agriculture & Farming",ic:"🌾",color:"#6B7C4E",desc:"Row crops, livestock, dairy, organic. Schedule F, FSA compliance, crop insurance tracking, seasonal cash flow forecasting.",clients:"12,000+ acre operations",stat:"$2.4B",statLabel:"Assets managed",features:["Schedule F auto-generation","Crop-by-crop P&L","FSA loan compliance","Seasonal cash flow modeling"]},
          {name:"Oil, Gas & Energy",ic:"⛽",color:"#8A6E3E",desc:"Upstream, midstream, downstream. JIB processing, depletion schedules, royalty accounting, multi-entity consolidation.",clients:"Multi-basin operators",stat:"$850M",statLabel:"Revenue tracked",features:["Joint interest billing","Depletion & amortization","Royalty owner portals","Well-level cost tracking"],feat:true},
          {name:"Retail & E-Commerce",ic:"🏪",color:"#5C6E8A",desc:"Multi-location, franchise, DTC. Inventory costing, sales tax nexus, vendor analysis, margin optimization by SKU.",clients:"50+ location chains",stat:"340K",statLabel:"SKUs tracked",features:["Multi-location consolidation","Inventory costing (FIFO/LIFO)","Sales tax nexus tracking","Vendor spend analysis"]},
        ].map((ind,idx)=><div key={ind.name} style={{
          background:ind.feat?"linear-gradient(165deg, #1A1815 0%, #2A2720 100%)":bg2,
          border:ind.feat?"none":`1px solid ${bdr}`,
          borderRadius:idx===0?"20px 0 0 20px":idx===2?"0 20px 20px 0":"0",
          padding:"40px 36px",
          color:ind.feat?"#F0EDE6":hd,
          position:"relative",
          transition:"all 0.4s",
          overflow:"hidden",
        }}
          onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-4px)";e.currentTarget.style.boxShadow="0 16px 50px rgba(0,0,0,0.08)";}}
          onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="";}}>
          {/* Subtle glow */}
          {ind.feat&&<div style={{position:"absolute",top:-60,right:-60,width:200,height:200,background:`radial-gradient(circle, ${ind.color}22, transparent)`,borderRadius:"50%"}}/>}
          
          <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20,position:"relative"}}>
            <div style={{width:48,height:48,borderRadius:12,background:ind.feat?`${ind.color}30`:`${ind.color}12`,border:`1px solid ${ind.feat?`${ind.color}40`:`${ind.color}20`}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22}}>{ind.ic}</div>
            <div>
              <div style={{fontFamily:S.f,fontSize:19,fontWeight:600}}>{ind.name}</div>
              <div style={{fontSize:11,color:ind.feat?"rgba(240,237,230,0.4)":muted}}>{ind.clients}</div>
            </div>
          </div>

          <p style={{fontSize:14,color:ind.feat?"rgba(240,237,230,0.6)":sub,lineHeight:1.65,marginBottom:20}}>{ind.desc}</p>

          {/* Stat callout */}
          <div style={{background:ind.feat?"rgba(255,255,255,0.04)":bg,border:`1px solid ${ind.feat?"rgba(255,255,255,0.08)":bdr}`,borderRadius:10,padding:"14px 16px",marginBottom:20,display:"flex",alignItems:"center",gap:12}}>
            <div style={{fontFamily:S.f,fontSize:28,fontWeight:600,color:ind.color}}>{ind.stat}</div>
            <div style={{fontSize:11,color:ind.feat?"rgba(240,237,230,0.4)":muted,lineHeight:1.3}}>{ind.statLabel}</div>
          </div>

          {/* Feature list */}
          <div style={{marginBottom:20}}>
            {ind.features.map(f=><div key={f} style={{display:"flex",alignItems:"center",gap:8,padding:"6px 0"}}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={ind.color} strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span style={{fontSize:13,color:ind.feat?"rgba(240,237,230,0.75)":txt}}>{f}</span>
            </div>)}
          </div>

          <button onClick={go} style={{width:"100%",padding:"12px 24px",borderRadius:100,fontSize:13,fontWeight:600,fontFamily:S.s,cursor:"pointer",transition:"all 0.3s",border:ind.feat?"none":`1.5px solid ${bdr}`,background:ind.feat?ind.color:"transparent",color:ind.feat?"white":hd,textAlign:"center"}}>
            Explore {ind.name.split(" ")[0]} →
          </button>
        </div>)}
      </div>

      {/* Second row — 3 more industries */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:0}}>
        {[
          {name:"Construction & Real Estate",ic:"🏗️",color:"#7A5C3E",desc:"Job costing, AIA billing, retainage tracking, multi-project consolidation. Built for GCs, developers, and property managers.",clients:"$50M+ project portfolios",features:["Job cost tracking","AIA progress billing","Retainage management","Project-level P&L"]},
          {name:"Manufacturing & Distribution",ic:"🏭",color:"#4E6B5C",desc:"BOM costing, WIP tracking, landed cost analysis, multi-warehouse inventory. Full visibility from raw materials to delivery.",clients:"Mid-market manufacturers",features:["Bill of materials costing","Work-in-process tracking","Landed cost analysis","Multi-warehouse inventory"]},
          {name:"Professional Services",ic:"⚖️",color:"#5C5C8A",desc:"Law firms, medical practices, consulting groups. Trust accounting, partner draws, utilization tracking, matter-level billing.",clients:"AM Law 200 & top practices",features:["Trust & IOLTA accounting","Partner draw management","Utilization & realization rates","Matter-level profitability"]},
        ].map((ind,idx)=><div key={ind.name} style={{
          background:bg2,
          border:`1px solid ${bdr}`,
          borderTop:"none",
          borderRadius:idx===0?"0 0 0 20px":idx===2?"0 0 20px 0":"0",
          padding:"36px 36px",
          transition:"all 0.4s",
        }}
          onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-4px)";e.currentTarget.style.boxShadow="0 16px 50px rgba(0,0,0,0.08)";}}
          onMouseLeave={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="";}}>
          <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:16}}>
            <div style={{width:44,height:44,borderRadius:10,background:`${ind.color}12`,border:`1px solid ${ind.color}20`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>{ind.ic}</div>
            <div>
              <div style={{fontFamily:S.f,fontSize:17,fontWeight:600,color:hd}}>{ind.name}</div>
              <div style={{fontSize:10,color:muted}}>{ind.clients}</div>
            </div>
          </div>
          <p style={{fontSize:13,color:sub,lineHeight:1.6,marginBottom:16}}>{ind.desc}</p>
          <div>
            {ind.features.map(f=><div key={f} style={{display:"flex",alignItems:"center",gap:7,padding:"5px 0"}}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={ind.color} strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
              <span style={{fontSize:12.5,color:txt}}>{f}</span>
            </div>)}
          </div>
        </div>)}
      </div>

      {/* Bottom CTA for industries */}
      <div style={{textAlign:"center",marginTop:48}}>
        <div style={{fontSize:14,color:sub,marginBottom:8}}>Don't see your industry?</div>
        <div style={{fontFamily:S.f,fontSize:20,fontWeight:600,color:hd,marginBottom:16}}>Agrovia adapts to any high-complexity vertical</div>
        <button onClick={go} style={{...btn2,fontSize:14}}>Talk to Our Industry Team</button>
      </div>
    </section>

    {/* CTA */}
    <section style={{padding:"120px 0",textAlign:"center"}}>
      <div style={{maxWidth:600,margin:"0 auto",padding:"0 32px"}}>
        <h2 style={secT}>Ready to elevate your <em style={{fontStyle:"italic",color:ol}}>practice?</em></h2>
        <p style={{...secSub,marginBottom:40}}>Join leading CPA firms and advisory practices. 14-day free trial — no credit card required.</p>
        <div style={{display:"flex",justifyContent:"center",gap:16,flexWrap:"wrap"}}>
          <button onClick={go} style={btn1}>Start Your Free Trial <Arrow/></button>
          <button style={btn2}>Schedule a Demo</button>
        </div>
      </div>
    </section>

    {/* Footer */}
    <footer style={{padding:"64px 0 40px",borderTop:`1px solid ${bdr}`}}>
      <div style={{maxWidth:1200,margin:"0 auto",padding:"0 32px"}}>
        <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr 1fr",gap:48,marginBottom:48}}>
          <div>
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:12}}>
              <div style={{width:36,height:36,background:ol,borderRadius:8,display:"flex",alignItems:"center",justifyContent:"center"}}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
              </div>
              <span style={{fontFamily:S.f,fontSize:22,fontWeight:600}}>Agrovia</span>
            </div>
            <p style={{fontSize:14,color:sub,lineHeight:1.65,maxWidth:280}}>Enterprise-grade financial intelligence for CPAs managing complex, high-value operations.</p>
          </div>
          {[{h:"Product",ls:["Features","Pricing","Integrations","API Docs"]},{h:"Company",ls:["About","Blog","Careers","Contact"]},{h:"Resources",ls:["Help Center","Webinars","Case Studies","Guide"]}].map(col=>
            <div key={col.h}><h4 style={{fontSize:12,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.1em",color:txt,marginBottom:16}}>{col.h}</h4>
              {col.ls.map(l=><div key={l} style={{fontSize:14,color:sub,padding:"5px 0",cursor:"pointer"}}>{l}</div>)}</div>)}
        </div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",paddingTop:32,borderTop:`1px solid ${bdr}`}}>
          <div style={{fontSize:13,color:muted}}>© 2026 Agrovia. All rights reserved.</div>
          <div style={{display:"flex",gap:24}}>{["Privacy","Terms","Security"].map(l=><span key={l} style={{fontSize:13,color:muted,cursor:"pointer"}}>{l}</span>)}</div>
        </div>
      </div>
    </footer>
  </div>;
};

// === LOGIN SCREENS ===
const LoginScreen = ({onLogin}) => {
  const [tab,setTab]=useState("cpa");
  const [email,setEmail]=useState("");
  const [pass,setPass]=useState("");
  const [isSignUp,setIsSignUp]=useState(false);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const bg="#FAFAF7",hd="#1A1815",txt="#5C5647",sub="#8A8475",ol="#6B7C4E",bdr="#E8E5DD";

  const handleAuth = async () => {
    if (!email || !pass) { setError("Please enter email and password"); return; }
    if (pass.length < 6) { setError("Password must be at least 6 characters"); return; }
    setLoading(true); setError("");
    try {
      if (isSignUp) {
        const { error: err } = await supabase.auth.signUp({ email, password: pass, options: { data: { role: tab } } });
        if (err) throw err;
        onLogin(tab);
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password: pass });
        if (err) throw err;
        onLogin(tab);
      }
    } catch (e: any) {
      setError(e.message || "Authentication failed");
    } finally { setLoading(false); }
  };

  return <div data-testid="login-screen" style={{minHeight:"100vh",background:bg,display:"flex",fontFamily:"'DM Sans',-apple-system,sans-serif"}}>
    <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=DM+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet"/>
    {/* Left branding panel */}
    <div style={{flex:1,background:`linear-gradient(145deg, #2E2B25 0%, #1A1815 100%)`,display:"flex",flexDirection:"column",justifyContent:"center",padding:"60px 80px",color:"white",position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",top:0,right:0,width:400,height:400,background:"radial-gradient(circle, rgba(107,124,78,0.15) 0%, transparent 70%)",borderRadius:"50%"}}/>
      <div style={{position:"absolute",bottom:0,left:0,width:300,height:300,background:"radial-gradient(circle, rgba(196,164,78,0.08) 0%, transparent 70%)",borderRadius:"50%"}}/>
      <div style={{position:"relative",zIndex:1}}>
        <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:48}}>
          <div style={{width:42,height:42,background:ol,borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:700}}>GL</div>
          <span style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:24,fontWeight:600,letterSpacing:"-0.02em"}}>Agrovia</span>
        </div>
        <h1 style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:"clamp(2rem,3.5vw,3rem)",fontWeight:500,lineHeight:1.15,letterSpacing:"-0.025em",marginBottom:20}}>Financial intelligence for high-value operations.</h1>
        <p style={{fontSize:17,color:"rgba(255,255,255,0.55)",lineHeight:1.7,maxWidth:440}}>The only platform where CPAs manage complex clients and operators see their financial health — all in real time.</p>
        <div style={{display:"flex",gap:32,marginTop:40}}>
          {[["150+","Enterprise clients"],["$2.8B","Assets under management"],["99.7%","Report accuracy"]].map(([n,l])=>
            <div key={l}><div style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:28,fontWeight:600,color:ol}}>{n}</div><div style={{fontSize:12,color:"rgba(255,255,255,0.4)",marginTop:2}}>{l}</div></div>)}
        </div>
      </div>
    </div>

    {/* Right login panel */}
    <div style={{width:520,display:"flex",flexDirection:"column",justifyContent:"center",padding:"60px 60px"}}>
      <div style={{marginBottom:32}}>
        <h2 style={{fontFamily:"'Cormorant Garamond',Georgia,serif",fontSize:28,fontWeight:600,color:hd,marginBottom:6}}>{isSignUp ? "Create your account" : "Welcome back"}</h2>
        <p style={{fontSize:14,color:sub}}>{isSignUp ? "Get started with Agrovia" : "Sign in to your account"}</p>
      </div>

      {/* Role tabs */}
      <div style={{display:"flex",gap:4,padding:4,background:"#F0EDE6",borderRadius:12,marginBottom:28}}>
        {[["cpa","CPA / Accountant","M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M8.5 7a4 4 0 100-8 4 4 0 000 8zM20 8v6M23 11h-6"],["grower","Farmer / Grower","M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"]].map(([r,label,path])=>
          <button data-testid={`tab-${r}`} key={r} onClick={()=>setTab(r)} style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:8,padding:"12px 8px",background:tab===r?"white":"transparent",border:"none",borderRadius:9,color:tab===r?hd:sub,fontSize:13,fontWeight:tab===r?600:400,fontFamily:"inherit",cursor:"pointer",transition:"all 0.25s",boxShadow:tab===r?"0 1px 3px rgba(0,0,0,0.06)":"none"}}>
            <svg viewBox="0 0 24 24" width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
            {label}
          </button>
        )}
      </div>

      {error && <div data-testid="auth-error" style={{padding:"10px 14px",background:"rgba(184,92,92,0.08)",border:"1px solid rgba(184,92,92,0.2)",borderRadius:10,marginBottom:16,fontSize:13,color:"#B85C5C"}}>{error}</div>}

      {/* Form */}
      <div style={{display:"flex",flexDirection:"column",gap:16}}>
        <div>
          <label style={{fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:sub,marginBottom:6,display:"block"}}>Email Address</label>
          <input data-testid="input-email" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder={tab==="cpa"?"alex@accounting-firm.com":"jake@richardsonfarms.com"} style={{width:"100%",padding:"12px 16px",border:`1px solid ${bdr}`,borderRadius:10,fontSize:14,fontFamily:"inherit",background:"white",color:hd,outline:"none"}} onKeyDown={e=>e.key==="Enter"&&handleAuth()}/>
        </div>
        <div>
          <label style={{fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.08em",color:sub,marginBottom:6,display:"block"}}>Password</label>
          <input data-testid="input-password" type="password" value={pass} onChange={e=>setPass(e.target.value)} placeholder="••••••••••" style={{width:"100%",padding:"12px 16px",border:`1px solid ${bdr}`,borderRadius:10,fontSize:14,fontFamily:"inherit",background:"white",color:hd,outline:"none"}} onKeyDown={e=>e.key==="Enter"&&handleAuth()}/>
        </div>
        {!isSignUp && <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <label style={{display:"flex",alignItems:"center",gap:6,fontSize:13,color:txt,cursor:"pointer"}}><input type="checkbox" style={{accentColor:ol}}/> Remember me</label>
          <span style={{fontSize:13,color:ol,cursor:"pointer",fontWeight:500}}>Forgot password?</span>
        </div>}
        <button data-testid="button-submit-auth" onClick={handleAuth} disabled={loading} style={{width:"100%",padding:"14px",background:loading?"#8A8475":hd,color:bg,border:"none",borderRadius:100,fontSize:15,fontWeight:600,fontFamily:"inherit",cursor:loading?"not-allowed":"pointer",marginTop:8,transition:"all 0.3s",opacity:loading?0.7:1}}>
          {loading ? "Please wait..." : isSignUp ? (tab==="cpa"?"Create Firm Account":"Create Farm Account") : (tab==="cpa"?"Sign in to Firm Portal":"Sign in to Farm Portal")}
        </button>
      </div>

      <div style={{textAlign:"center",marginTop:24}}>
        <span style={{fontSize:13,color:sub}}>{isSignUp ? "Already have an account? " : "Don't have an account? "}</span>
        <span data-testid="toggle-auth-mode" onClick={()=>{setIsSignUp(!isSignUp);setError("");}} style={{fontSize:13,color:ol,fontWeight:600,cursor:"pointer"}}>{isSignUp ? "Sign In" : "Get Started"}</span>
      </div>

      {/* Demo quick access */}
      <div style={{marginTop:32,padding:16,background:"#F5F4EF",borderRadius:12,border:`1px solid ${bdr}`}}>
        <div style={{fontSize:10,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.1em",color:sub,marginBottom:10}}>Quick Demo Access</div>
        <div style={{display:"flex",gap:8}}>
          <button data-testid="button-demo-cpa" onClick={()=>onLogin("cpa")} style={{flex:1,padding:"10px",background:"white",border:`1px solid ${bdr}`,borderRadius:8,fontSize:12,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:hd}}>Enter as CPA →</button>
          <button data-testid="button-demo-grower" onClick={()=>onLogin("grower")} style={{flex:1,padding:"10px",background:"white",border:`1px solid ${bdr}`,borderRadius:8,fontSize:12,fontWeight:500,fontFamily:"inherit",cursor:"pointer",color:hd}}>Enter as Farmer →</button>
        </div>
      </div>
    </div>
  </div>;
};

// === WRAPPER ===
export default function HarvestLedger() {
  const [view,setView]=useState("loading");
  const [loginRole,setLoginRole]=useState(null);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const role = session.user?.user_metadata?.role || (await DB.get("agrovia:session"))?.role || "cpa";
        setLoginRole(role);
        setView("app");
      } else {
        const localSession = await DB.get("agrovia:session");
        if (localSession) {
          setLoginRole(localSession.role);
          setView("app");
        } else {
          setView("landing");
        }
      }
    })();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session && view === "app") {
        setView("landing");
        setLoginRole(null);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleLogin = async (role) => {
    await DB.set("agrovia:session", { role, loggedIn: true });
    setLoginRole(role);
    setView("app");
  };

  const handleBack = async () => {
    await supabase.auth.signOut();
    await DB.set("agrovia:session", null);
    setView("landing");
    setLoginRole(null);
  };

  if(view==="loading") return <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#FAFAF7"}}><style>{`@keyframes agSpin{to{transform:rotate(360deg);}}`}</style><div style={{width:28,height:28,border:"3px solid #E8E5DD",borderTopColor:"#6B7C4E",borderRadius:"50%",animation:"agSpin 0.8s linear infinite"}}/></div>;
  if(view==="landing") return <LP go={()=>setView("login")}/>;
  if(view==="login") return <LoginScreen onLogin={handleLogin}/>;
  return <DashboardApp onBack={handleBack} initialRole={loginRole}/>;
}
