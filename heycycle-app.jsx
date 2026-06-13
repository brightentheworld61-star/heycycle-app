import { useState, useEffect, useRef } from "react";

const PALETTE = {
  plum: "#2D1B3D", rose: "#C97B9F", blush: "#F2C4D0",
  sage: "#A8C5A0", cream: "#FDF6F0", teal: "#1A4A47",
  amber: "#E8A87C", text: "#2D1B3D", muted: "#7A6B80",
};

// ── Cycle Prediction Engine ───────────────────────────────
function predictCycle(cycleHistory) {
  if (cycleHistory.length < 2) return null;
  const lengths = [];
  for (let i = 1; i < cycleHistory.length; i++) {
    const a = new Date(cycleHistory[i - 1].startDate);
    const b = new Date(cycleHistory[i].startDate);
    lengths.push(Math.round((b - a) / 86400000));
  }
  const avg = Math.round(lengths.reduce((s, v) => s + v, 0) / lengths.length);
  const last = new Date(cycleHistory[cycleHistory.length - 1].startDate);
  const nextPeriod = new Date(last.getTime() + avg * 86400000);
  const ovulation = new Date(nextPeriod.getTime() - 14 * 86400000);
  const fertileStart = new Date(ovulation.getTime() - 5 * 86400000);
  const fertileEnd = new Date(ovulation.getTime() + 1 * 86400000);
  return { avgCycle: avg, nextPeriod, ovulation, fertileStart, fertileEnd };
}

function daysBetween(a, b) { return Math.round((new Date(b) - new Date(a)) / 86400000); }
function fmt(date) { if (!date) return ""; return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
function fmtShort(date) { if (!date) return ""; return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }); }

const MOODS = [
  { label: "Happy", emoji: "😊" }, { label: "Calm", emoji: "😌" },
  { label: "Tired", emoji: "😴" }, { label: "Anxious", emoji: "😰" },
  { label: "Irritable", emoji: "😤" }, { label: "Sad", emoji: "😢" },
  { label: "Energized", emoji: "⚡" }, { label: "Emotional", emoji: "🥺" },
];
const SYMPTOMS = ["Cramps","Bloating","Headache","Backache","Nausea","Breast tenderness","Acne","Spotting","Cravings","Insomnia","Brain fog","Heavy flow"];
const FLOW = ["None","Spotting","Light","Medium","Heavy"];

// ── Shared UI ─────────────────────────────────────────────
const inputStyle = {
  width:"100%", padding:"10px 12px", borderRadius:10, fontSize:14,
  border:`1.5px solid ${PALETTE.blush}`, background:"#fff",
  color:PALETTE.text, outline:"none", boxSizing:"border-box",
  fontFamily:"inherit", marginBottom:12, display:"block"
};
const cardStyle = { background:"#fff", borderRadius:16, padding:16, marginBottom:16, boxShadow:"0 2px 8px rgba(45,27,61,0.06)" };
function Label({ children }) { return <div style={{ fontSize:13, fontWeight:600, color:PALETTE.muted, marginBottom:6 }}>{children}</div>; }
function pillBtn(bg, color="#fff") { return { background:bg, color, border:"none", borderRadius:20, padding:"8px 16px", fontSize:13, fontWeight:600, cursor:"pointer" }; }

// ── Mini Calendar ─────────────────────────────────────────
function MiniCalendar({ cycles, prediction }) {
  const today = new Date();
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const year = viewDate.getFullYear(), month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  function getDayClass(day) {
    const d = new Date(year, month, day);
    const dStr = d.toISOString().split("T")[0];
    for (const cycle of cycles) {
      const start = new Date(cycle.startDate);
      const end = new Date(start.getTime() + (cycle.duration || 5) * 86400000);
      if (d >= start && d < end) return "period";
    }
    if (prediction) {
      const np = new Date(prediction.nextPeriod);
      const npEnd = new Date(np.getTime() + 5 * 86400000);
      if (d >= np && d < npEnd) return "predicted";
      const ov = new Date(prediction.ovulation);
      if (Math.abs(d - ov) < 86400000) return "ovulation";
      if (d >= new Date(prediction.fertileStart) && d <= new Date(prediction.fertileEnd)) return "fertile";
    }
    if (dStr === today.toISOString().split("T")[0]) return "today";
    return "normal";
  }

  const dayColors = {
    period: { bg: PALETTE.rose, color: "#fff" },
    predicted: { bg: PALETTE.blush, color: PALETTE.plum, border: `2px dashed ${PALETTE.rose}` },
    ovulation: { bg: PALETTE.teal, color: "#fff" },
    fertile: { bg: PALETTE.sage, color: PALETTE.teal },
    today: { bg: PALETTE.amber, color: "#fff" },
    normal: {},
  };

  return (
    <div style={{ background:"#fff", borderRadius:16, padding:16, boxShadow:"0 2px 12px rgba(45,27,61,0.08)" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
        <button onClick={() => setViewDate(new Date(year, month-1, 1))} style={{ background:"none", border:"none", cursor:"pointer", fontSize:18, color:PALETTE.plum }}>‹</button>
        <span style={{ fontWeight:700, color:PALETTE.plum, fontSize:15 }}>{viewDate.toLocaleDateString("en-US",{month:"long",year:"numeric"})}</span>
        <button onClick={() => setViewDate(new Date(year, month+1, 1))} style={{ background:"none", border:"none", cursor:"pointer", fontSize:18, color:PALETTE.plum }}>›</button>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:3, textAlign:"center" }}>
        {["S","M","T","W","T","F","S"].map((d,i) => <div key={i} style={{ fontSize:11, color:PALETTE.muted, fontWeight:600, paddingBottom:4 }}>{d}</div>)}
        {Array.from({length:firstDay}).map((_,i) => <div key={"e"+i}/>)}
        {Array.from({length:daysInMonth}).map((_,i) => {
          const day = i+1, cls = getDayClass(day), s = dayColors[cls]||{};
          return (
            <div key={day} style={{ width:28, height:28, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, margin:"auto", fontWeight:cls==="today"?700:400, background:s.bg||"transparent", color:s.color||PALETTE.text, border:s.border||"none" }}>{day}</div>
          );
        })}
      </div>
      <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginTop:12 }}>
        {[{label:"Period",bg:PALETTE.rose},{label:"Predicted",bg:PALETTE.blush,border:`2px dashed ${PALETTE.rose}`},{label:"Ovulation",bg:PALETTE.teal},{label:"Fertile",bg:PALETTE.sage},{label:"Today",bg:PALETTE.amber}].map(item => (
          <div key={item.label} style={{ display:"flex", alignItems:"center", gap:4 }}>
            <div style={{ width:10, height:10, borderRadius:"50%", background:item.bg, border:item.border||"none", flexShrink:0 }}/>
            <span style={{ fontSize:10, color:PALETTE.muted }}>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Phase Banner ──────────────────────────────────────────
function PhaseBanner({ cycles, prediction }) {
  const today = new Date();
  if (!cycles.length) {
    return (
      <div style={{ background:`linear-gradient(135deg,${PALETTE.plum},${PALETTE.rose})`, borderRadius:20, padding:"20px 24px", color:"#fff" }}>
        <div style={{ fontSize:13, opacity:0.8, marginBottom:4 }}>Welcome to HeyCycle ✨</div>
        <div style={{ fontSize:20, fontWeight:700 }}>Log your first period to begin</div>
        <div style={{ fontSize:13, opacity:0.75, marginTop:6 }}>The more you log, the smarter predictions get.</div>
      </div>
    );
  }
  const lastCycle = cycles[cycles.length-1];
  const lastStart = new Date(lastCycle.startDate);
  const periodEnd = new Date(lastStart.getTime() + (lastCycle.duration||5)*86400000);
  const dayOfCycle = daysBetween(lastStart, today)+1;
  let phase="", desc="", gradient="", emoji="";
  if (today < periodEnd) {
    phase="Menstrual Phase"; desc=`Day ${dayOfCycle} of your period`;
    gradient=`linear-gradient(135deg,${PALETTE.rose},#a0537a)`; emoji="🌸";
  } else if (prediction) {
    const ov=new Date(prediction.ovulation), fs=new Date(prediction.fertileStart), fe=new Date(prediction.fertileEnd);
    if (today>=fs && today<=fe) { phase="Fertile Window"; desc=`Ovulation around ${fmtShort(prediction.ovulation)}`; gradient=`linear-gradient(135deg,${PALETTE.sage},${PALETTE.teal})`; emoji="🌿"; }
    else if (Math.abs(today-ov)<86400000*1.5) { phase="Ovulation"; desc="Your most fertile day"; gradient=`linear-gradient(135deg,${PALETTE.teal},#0d2e2b)`; emoji="🌕"; }
    else {
      const daysUntil = daysBetween(today, prediction.nextPeriod);
      if (daysUntil>=0 && daysUntil<=5) { phase="Luteal Phase (Late)"; desc=`Period expected in ${daysUntil} day${daysUntil!==1?"s":""}`; gradient=`linear-gradient(135deg,${PALETTE.amber},#c4764a)`; emoji="🍂"; }
      else if (daysUntil<0) { phase="Period may be late"; desc=`Expected ${Math.abs(daysUntil)} days ago`; gradient=`linear-gradient(135deg,#8b4a6b,${PALETTE.plum})`; emoji="⏳"; }
      else { phase="Follicular Phase"; desc=`Cycle day ${dayOfCycle} · Next period ${fmtShort(prediction.nextPeriod)}`; gradient=`linear-gradient(135deg,#7ab8e8,#4a7fa8)`; emoji="🌱"; }
    }
  } else { phase="Tracking"; desc=`Cycle day ${dayOfCycle}`; gradient=`linear-gradient(135deg,${PALETTE.plum},${PALETTE.rose})`; emoji="🌀"; }
  return (
    <div style={{ background:gradient, borderRadius:20, padding:"20px 24px", color:"#fff" }}>
      <div style={{ fontSize:24, marginBottom:4 }}>{emoji}</div>
      <div style={{ fontSize:18, fontWeight:700 }}>{phase}</div>
      <div style={{ fontSize:13, opacity:0.85, marginTop:4 }}>{desc}</div>
    </div>
  );
}

// ── Log Period Modal ──────────────────────────────────────
function LogPeriodModal({ onSave, onClose }) {
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [duration, setDuration] = useState(5);
  const [flow, setFlow] = useState("Medium");
  const [symptoms, setSymptoms] = useState([]);
  const [moods, setMoodsState] = useState([]);
  const [notes, setNotes] = useState("");
  const toggle = (arr, set, v) => set(p => p.includes(v)?p.filter(x=>x!==v):[...p,v]);
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(45,27,61,0.6)", zIndex:1000, display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
      <div style={{ background:PALETTE.cream, borderRadius:"24px 24px 0 0", width:"100%", maxWidth:480, maxHeight:"90vh", overflowY:"auto", padding:"24px 20px 40px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
          <h2 style={{ margin:0, color:PALETTE.plum, fontSize:20 }}>Log Period</h2>
          <button onClick={onClose} style={{ background:"none", border:"none", fontSize:22, cursor:"pointer", color:PALETTE.muted }}>✕</button>
        </div>
        <Label>Start Date</Label>
        <input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} style={inputStyle}/>
        <Label>Duration: {duration} days</Label>
        <input type="range" min={1} max={10} value={duration} onChange={e=>setDuration(+e.target.value)} style={{ width:"100%", accentColor:PALETTE.rose, marginBottom:16 }}/>
        <Label>Flow</Label>
        <div style={{ display:"flex", gap:8, marginBottom:16, flexWrap:"wrap" }}>
          {FLOW.map(f => <button key={f} onClick={()=>setFlow(f)} style={{ padding:"6px 14px", borderRadius:20, border:"none", cursor:"pointer", fontSize:13, background:flow===f?PALETTE.rose:"#fff", color:flow===f?"#fff":PALETTE.plum, boxShadow:"0 1px 4px rgba(0,0,0,0.1)" }}>{f}</button>)}
        </div>
        <Label>Symptoms</Label>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:16 }}>
          {SYMPTOMS.map(s => <button key={s} onClick={()=>toggle(symptoms,setSymptoms,s)} style={{ padding:"5px 12px", borderRadius:16, border:"none", cursor:"pointer", fontSize:12, background:symptoms.includes(s)?PALETTE.plum:"#fff", color:symptoms.includes(s)?"#fff":PALETTE.text, boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>{s}</button>)}
        </div>
        <Label>How are you feeling?</Label>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:16 }}>
          {MOODS.map(m => <button key={m.label} onClick={()=>toggle(moods,setMoodsState,m.label)} style={{ padding:"5px 12px", borderRadius:16, border:"none", cursor:"pointer", fontSize:12, background:moods.includes(m.label)?PALETTE.rose:"#fff", color:moods.includes(m.label)?"#fff":PALETTE.text, boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>{m.emoji} {m.label}</button>)}
        </div>
        <Label>Notes (optional)</Label>
        <textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Anything else on your mind..." style={{ ...inputStyle, height:72, resize:"vertical" }}/>
        <button onClick={()=>onSave({startDate,duration,flow,symptoms,moods,notes})} style={{ width:"100%", padding:"14px", borderRadius:14, border:"none", background:`linear-gradient(135deg,${PALETTE.rose},#a0537a)`, color:"#fff", fontSize:16, fontWeight:700, cursor:"pointer", marginTop:8 }}>Save Period Log</button>
      </div>
    </div>
  );
}

// ── Daily Check-in Modal ──────────────────────────────────
function DailyCheckInModal({ onSave, onClose }) {
  const [moods, setMoodsState] = useState([]);
  const [symptoms, setSymptoms] = useState([]);
  const [energy, setEnergy] = useState(5);
  const [notes, setNotes] = useState("");
  const toggle = (arr, set, v) => set(p => p.includes(v)?p.filter(x=>x!==v):[...p,v]);
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(45,27,61,0.6)", zIndex:1000, display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
      <div style={{ background:PALETTE.cream, borderRadius:"24px 24px 0 0", width:"100%", maxWidth:480, maxHeight:"90vh", overflowY:"auto", padding:"24px 20px 40px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
          <h2 style={{ margin:0, color:PALETTE.plum, fontSize:20 }}>Daily Check-in</h2>
          <button onClick={onClose} style={{ background:"none", border:"none", fontSize:22, cursor:"pointer", color:PALETTE.muted }}>✕</button>
        </div>
        <Label>Energy Level: {energy}/10</Label>
        <input type="range" min={1} max={10} value={energy} onChange={e=>setEnergy(+e.target.value)} style={{ width:"100%", accentColor:PALETTE.amber, marginBottom:16 }}/>
        <Label>Mood today</Label>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:16 }}>
          {MOODS.map(m => <button key={m.label} onClick={()=>toggle(moods,setMoodsState,m.label)} style={{ padding:"6px 14px", borderRadius:16, border:"none", cursor:"pointer", fontSize:13, background:moods.includes(m.label)?PALETTE.rose:"#fff", color:moods.includes(m.label)?"#fff":PALETTE.text, boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>{m.emoji} {m.label}</button>)}
        </div>
        <Label>Symptoms</Label>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:16 }}>
          {SYMPTOMS.map(s => <button key={s} onClick={()=>toggle(symptoms,setSymptoms,s)} style={{ padding:"5px 12px", borderRadius:16, border:"none", cursor:"pointer", fontSize:12, background:symptoms.includes(s)?PALETTE.plum:"#fff", color:symptoms.includes(s)?"#fff":PALETTE.text, boxShadow:"0 1px 4px rgba(0,0,0,0.08)" }}>{s}</button>)}
        </div>
        <Label>How's your day?</Label>
        <textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="What's on your mind today..." style={{ ...inputStyle, height:80, resize:"vertical" }}/>
        <button onClick={()=>onSave({date:new Date().toISOString().split("T")[0],moods,symptoms,energy,notes})} style={{ width:"100%", padding:"14px", borderRadius:14, border:"none", background:`linear-gradient(135deg,${PALETTE.amber},#c4764a)`, color:"#fff", fontSize:16, fontWeight:700, cursor:"pointer", marginTop:8 }}>Save Check-in</button>
      </div>
    </div>
  );
}

// ── Journal Screen ────────────────────────────────────────
function JournalScreen({ entries, onAddEntry }) {
  const [writing, setWriting] = useState(false);
  const [title, setTitle] = useState(""); const [body, setBody] = useState(""); const [mood, setMood] = useState("");
  function save() {
    if (!body.trim()) return;
    onAddEntry({ id:Date.now(), date:new Date().toISOString(), title:title||"Journal Entry", body, mood });
    setTitle(""); setBody(""); setMood(""); setWriting(false);
  }
  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
        <h2 style={{ margin:0, color:PALETTE.plum }}>Journal</h2>
        <button onClick={()=>setWriting(true)} style={pillBtn(PALETTE.plum)}>+ New Entry</button>
      </div>
      {writing && (
        <div style={{ ...cardStyle, marginBottom:16 }}>
          <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Entry title..." style={{ ...inputStyle, marginBottom:10, fontWeight:600 }}/>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:10 }}>
            {MOODS.map(m => <button key={m.label} onClick={()=>setMood(m.label)} style={{ padding:"4px 10px", borderRadius:14, border:"none", cursor:"pointer", fontSize:12, background:mood===m.label?PALETTE.rose:"#f5f0f8", color:mood===m.label?"#fff":PALETTE.text }}>{m.emoji}</button>)}
          </div>
          <textarea value={body} onChange={e=>setBody(e.target.value)} placeholder="Write freely — this is your private space..." style={{ ...inputStyle, height:120, resize:"vertical", marginBottom:10 }}/>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={save} style={pillBtn(PALETTE.rose)}>Save</button>
            <button onClick={()=>setWriting(false)} style={pillBtn("#ccc", PALETTE.text)}>Cancel</button>
          </div>
        </div>
      )}
      {entries.length===0 && !writing && (
        <div style={{ textAlign:"center", padding:"40px 20px", color:PALETTE.muted }}>
          <div style={{ fontSize:40, marginBottom:8 }}>📓</div>
          <div>Your journal is empty.</div>
          <div style={{ fontSize:13 }}>Write your first entry above.</div>
        </div>
      )}
      {[...entries].reverse().map(entry => (
        <div key={entry.id} style={{ ...cardStyle }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
            <div style={{ fontWeight:700, color:PALETTE.plum, fontSize:15 }}>{entry.title}</div>
            {entry.mood && <span style={{ fontSize:18 }}>{MOODS.find(m=>m.label===entry.mood)?.emoji}</span>}
          </div>
          <div style={{ fontSize:12, color:PALETTE.muted, marginBottom:8 }}>{new Date(entry.date).toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"})}</div>
          <div style={{ color:PALETTE.text, fontSize:14, lineHeight:1.6, whiteSpace:"pre-wrap" }}>{entry.body}</div>
        </div>
      ))}
    </div>
  );
}

// ── Insights Screen ───────────────────────────────────────
function InsightsScreen({ cycles, checkIns, prediction }) {
  if (cycles.length < 2) {
    return (
      <div style={{ textAlign:"center", padding:"40px 20px", color:PALETTE.muted }}>
        <div style={{ fontSize:48, marginBottom:12 }}>📊</div>
        <div style={{ fontWeight:600, marginBottom:8 }}>Log at least 2 cycles to see insights</div>
        <div style={{ fontSize:13 }}>Patterns emerge over time.</div>
      </div>
    );
  }
  const avgDuration = Math.round(cycles.reduce((s,c)=>s+(c.duration||5),0)/cycles.length);
  const moodCounts = {}; checkIns.forEach(ci=>(ci.moods||[]).forEach(m=>{moodCounts[m]=(moodCounts[m]||0)+1}));
  const topMoods = Object.entries(moodCounts).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const symptomCounts = {}; [...cycles,...checkIns].forEach(e=>(e.symptoms||[]).forEach(s=>{symptomCounts[s]=(symptomCounts[s]||0)+1}));
  const topSymptoms = Object.entries(symptomCounts).sort((a,b)=>b[1]-a[1]).slice(0,5);
  return (
    <div>
      <h2 style={{ color:PALETTE.plum, marginTop:0 }}>Your Insights</h2>
      {prediction && (
        <div style={{ background:`linear-gradient(135deg,${PALETTE.plum},${PALETTE.rose})`, borderRadius:16, padding:18, color:"#fff", marginBottom:16 }}>
          <div style={{ fontSize:13, opacity:0.8, marginBottom:8 }}>🔮 Predictions</div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
            {[{label:"Avg Cycle",value:`${prediction.avgCycle} days`},{label:"Avg Period",value:`${avgDuration} days`},{label:"Next Period",value:fmtShort(prediction.nextPeriod)},{label:"Ovulation",value:fmtShort(prediction.ovulation)}].map(s => (
              <div key={s.label} style={{ background:"rgba(255,255,255,0.15)", borderRadius:10, padding:"10px 12px" }}>
                <div style={{ fontSize:11, opacity:0.8 }}>{s.label}</div>
                <div style={{ fontWeight:700, fontSize:16, marginTop:2 }}>{s.value}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop:12, fontSize:13, opacity:0.85 }}>Fertile window: {fmtShort(prediction.fertileStart)} – {fmtShort(prediction.fertileEnd)}</div>
        </div>
      )}
      {topMoods.length>0 && (
        <div style={cardStyle}>
          <div style={{ fontWeight:700, color:PALETTE.plum, marginBottom:10 }}>Most Common Moods</div>
          {topMoods.map(([label,count]) => { const m=MOODS.find(x=>x.label===label); return (
            <div key={label} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
              <span style={{ fontSize:14 }}>{m?.emoji} {label}</span>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                <div style={{ background:PALETTE.blush, borderRadius:20, height:8, width:count*20, maxWidth:120 }}/>
                <span style={{ fontSize:12, color:PALETTE.muted }}>{count}x</span>
              </div>
            </div>
          ); })}
        </div>
      )}
      {topSymptoms.length>0 && (
        <div style={cardStyle}>
          <div style={{ fontWeight:700, color:PALETTE.plum, marginBottom:10 }}>Common Symptoms</div>
          {topSymptoms.map(([label,count]) => (
            <div key={label} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:6 }}>
              <span style={{ fontSize:14 }}>{label}</span>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                <div style={{ background:PALETTE.sage, borderRadius:20, height:8, width:count*20, maxWidth:120 }}/>
                <span style={{ fontSize:12, color:PALETTE.muted }}>{count}x</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <div style={cardStyle}>
        <div style={{ fontWeight:700, color:PALETTE.plum, marginBottom:10 }}>Cycle History</div>
        {cycles.map((c,i) => (
          <div key={i} style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:i<cycles.length-1?`1px solid ${PALETTE.blush}`:"none" }}>
            <span style={{ fontSize:14 }}>{fmt(c.startDate)}</span>
            <span style={{ fontSize:13, color:PALETTE.muted }}>{c.duration}d · {c.flow||"?"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Emergency Contact Manager ─────────────────────────────
function ContactManager({ contacts, onSave }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [relation, setRelation] = useState("");
  function add() {
    if (!name||!phone) return;
    onSave([...contacts,{id:Date.now(),name,phone,relation}]);
    setName(""); setPhone(""); setRelation(""); setEditing(false);
  }
  function remove(id) { onSave(contacts.filter(c=>c.id!==id)); }
  return (
    <div style={cardStyle}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
        <div style={{ fontWeight:700, color:PALETTE.plum }}>👥 Emergency Contacts</div>
        <button onClick={()=>setEditing(!editing)} style={pillBtn(PALETTE.plum)}>+ Add</button>
      </div>
      {editing && (
        <div style={{ background:PALETTE.cream, borderRadius:12, padding:12, marginBottom:12 }}>
          <input value={name} onChange={e=>setName(e.target.value)} placeholder="Name" style={{ ...inputStyle, marginBottom:8 }}/>
          <input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Phone number" type="tel" style={{ ...inputStyle, marginBottom:8 }}/>
          <input value={relation} onChange={e=>setRelation(e.target.value)} placeholder="Relationship (e.g. Mom)" style={{ ...inputStyle, marginBottom:8 }}/>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={add} style={pillBtn(PALETTE.rose)}>Save Contact</button>
            <button onClick={()=>setEditing(false)} style={pillBtn("#ddd", PALETTE.text)}>Cancel</button>
          </div>
        </div>
      )}
      {contacts.length===0 && !editing && (
        <div style={{ fontSize:13, color:PALETTE.muted, textAlign:"center", padding:"8px 0" }}>No contacts added yet. Add someone who can help in an emergency.</div>
      )}
      {contacts.map(c => (
        <div key={c.id} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:`1px solid ${PALETTE.blush}` }}>
          <div>
            <div style={{ fontWeight:600, color:PALETTE.plum, fontSize:14 }}>{c.name}</div>
            <div style={{ fontSize:12, color:PALETTE.muted }}>{c.relation} · {c.phone}</div>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <a href={`tel:${c.phone.replace(/\D/g,"")}`} style={{ background:PALETTE.sage+"44", border:"none", borderRadius:10, padding:"6px 10px", fontSize:12, color:PALETTE.teal, fontWeight:600, cursor:"pointer", textDecoration:"none" }}>📞</a>
            <button onClick={()=>remove(c.id)} style={{ background:"#fee2e2", border:"none", borderRadius:10, padding:"6px 10px", fontSize:12, color:"#c0392b", fontWeight:600, cursor:"pointer" }}>✕</button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Location Ping ─────────────────────────────────────────
function LocationPing({ contacts }) {
  const [status, setStatus] = useState("idle"); // idle | locating | ready | sent | error
  const [location, setLocation] = useState(null);
  const [mapsUrl, setMapsUrl] = useState("");

  function getLocation() {
    setStatus("locating");
    if (!navigator.geolocation) { setStatus("error"); return; }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setLocation({ lat, lng });
        const url = `https://maps.google.com/?q=${lat},${lng}`;
        setMapsUrl(url);
        setStatus("ready");
      },
      () => setStatus("error"),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function sendPing() {
    if (!location) return;
    const msg = `🚨 I need help. My current location: https://maps.google.com/?q=${location.lat},${location.lng}`;
    // Open SMS to first contact if available, else generic
    const firstContact = contacts[0];
    if (firstContact) {
      const num = firstContact.phone.replace(/\D/g,"");
      window.open(`sms:${num}?body=${encodeURIComponent(msg)}`, "_blank");
    } else {
      // Copy to clipboard fallback
      navigator.clipboard?.writeText(msg).catch(()=>{});
      alert("Location message copied! Share it with someone you trust.");
    }
    setStatus("sent");
    setTimeout(()=>setStatus("ready"), 4000);
  }

  return (
    <div style={{ background:"linear-gradient(135deg,#2c1654,#5c2a6b)", borderRadius:16, padding:18, marginBottom:14, color:"#fff" }}>
      <div style={{ fontWeight:700, fontSize:15, marginBottom:6 }}>📍 Send My Location</div>
      <div style={{ fontSize:12, opacity:0.8, marginBottom:14 }}>
        {status==="idle" && "Share your exact GPS location with emergency contacts."}
        {status==="locating" && "Getting your location…"}
        {status==="ready" && location && `📍 Got it: ${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`}
        {status==="sent" && "✅ Location message opened! Stay safe 💜"}
        {status==="error" && "⚠️ Couldn't get location. Enable GPS and try again."}
      </div>
      <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
        {status!=="ready" && status!=="sent" && (
          <button onClick={getLocation} disabled={status==="locating"} style={{ background:"rgba(255,255,255,0.2)", border:"1px solid rgba(255,255,255,0.4)", borderRadius:12, padding:"10px 16px", color:"#fff", fontSize:13, fontWeight:600, cursor:status==="locating"?"wait":"pointer" }}>
            {status==="locating" ? "⏳ Locating…" : "📍 Get My Location"}
          </button>
        )}
        {(status==="ready"||status==="sent") && (
          <>
            <button onClick={sendPing} style={{ background:"#fff", border:"none", borderRadius:12, padding:"10px 16px", color:"#5c2a6b", fontSize:13, fontWeight:700, cursor:"pointer" }}>
              {contacts.length>0 ? `📲 Text ${contacts[0]?.name||"Contact"}` : "📋 Copy Location"}
            </button>
            {mapsUrl && (
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" style={{ background:"rgba(255,255,255,0.15)", border:"1px solid rgba(255,255,255,0.4)", borderRadius:12, padding:"10px 16px", color:"#fff", fontSize:13, fontWeight:600, textDecoration:"none" }}>
                🗺 Open Map
              </a>
            )}
            <button onClick={getLocation} style={{ background:"rgba(255,255,255,0.1)", border:"1px solid rgba(255,255,255,0.3)", borderRadius:12, padding:"10px 12px", color:"#fff", fontSize:12, cursor:"pointer" }}>🔄</button>
          </>
        )}
      </div>
      {contacts.length===0 && status==="ready" && (
        <div style={{ marginTop:10, fontSize:12, opacity:0.75, background:"rgba(255,255,255,0.1)", borderRadius:8, padding:"8px 10px" }}>
          💡 Add emergency contacts above to text your location directly.
        </div>
      )}
    </div>
  );
}

// ── Nearby Resources ──────────────────────────────────────
const RESOURCE_TYPES = [
  { id:"shelter", label:"Shelters", emoji:"🏠", color:"#7c3aed", query:"women shelter domestic violence", googleType:"establishment" },
  { id:"products", label:"Free Products", emoji:"🌸", color:PALETTE.rose, query:"free period products pantry community", googleType:"establishment" },
  { id:"clinic", label:"Health Clinics", emoji:"🏥", color:PALETTE.teal, query:"free women health clinic reproductive", googleType:"health" },
];

function NearbyResources() {
  const [activeType, setActiveType] = useState("shelter");
  const [locStatus, setLocStatus] = useState("idle"); // idle | locating | ready | error
  const [coords, setCoords] = useState(null);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const type = RESOURCE_TYPES.find(t=>t.id===activeType);

  function locate() {
    setLocStatus("locating");
    if (!navigator.geolocation) { setLocStatus("error"); return; }
    navigator.geolocation.getCurrentPosition(
      pos => { setCoords({lat:pos.coords.latitude,lng:pos.coords.longitude}); setLocStatus("ready"); },
      () => setLocStatus("error"),
      { enableHighAccuracy:true, timeout:10000 }
    );
  }

  function search() {
    if (!coords) return;
    setLoading(true);
    // Build Google Maps search URL — opens in new tab with query near user
    const q = encodeURIComponent(type.query + " near me");
    const url = `https://www.google.com/maps/search/${q}/@${coords.lat},${coords.lng},13z`;
    setLoading(false);
    // Show mock nearby results (in a real app, you'd call Google Places API)
    setResults([
      {
        name: "Search opens in Google Maps",
        address: "Tap the button below to find real-time results near you",
        phone: null, url,
        note: "Live results need a Google Places API key in production."
      }
    ]);
    window.open(url, "_blank");
  }

  // Also provide static national resources per type
  const NATIONAL = {
    shelter: [
      { name:"National DV Hotline", desc:"Find local shelter 24/7", action:"Call 1-800-799-7233", tel:"18007997233", icon:"📞" },
      { name:"DomesticShelters.org", desc:"Search shelters by zip code", action:"Visit site", url:"https://www.domesticshelters.org", icon:"🔍" },
      { name:"211 Helpline", desc:"Local shelter & crisis referrals", action:"Call 2-1-1", tel:"211", icon:"📞" },
    ],
    products: [
      { name:"PERIOD.org Chapter Finder", desc:"Find free product distribution near you", action:"Visit site", url:"https://period.org/chapters", icon:"🌸" },
      { name:"Local Food Banks", desc:"Many carry period supplies", action:"Call 1-800-984-3663", tel:"18009843663", icon:"🏪" },
      { name:"Planned Parenthood", desc:"Free/low-cost reproductive supplies", action:"Call 1-800-230-PLAN", tel:"18002307526", icon:"💜" },
    ],
    clinic: [
      { name:"Planned Parenthood", desc:"Sliding-scale reproductive care", action:"Call 1-800-230-PLAN", tel:"18002307526", icon:"🏥" },
      { name:"HRSA Health Centers", desc:"Federally funded free/low-cost clinics", action:"Visit site", url:"https://findahealthcenter.hrsa.gov", icon:"🔍" },
      { name:"National Women's Health Line", desc:"Referrals & health info", action:"Call 1-800-994-9662", tel:"18009949662", icon:"📞" },
    ],
  };

  return (
    <div style={cardStyle}>
      <div style={{ fontWeight:700, color:PALETTE.plum, marginBottom:12 }}>🗺 Nearby Resources</div>

      {/* Type tabs */}
      <div style={{ display:"flex", gap:8, marginBottom:14 }}>
        {RESOURCE_TYPES.map(t => (
          <button key={t.id} onClick={()=>setActiveType(t.id)} style={{ flex:1, padding:"8px 4px", borderRadius:12, border:"none", cursor:"pointer", fontSize:12, fontWeight:600, background:activeType===t.id?t.color:"#f3eef8", color:activeType===t.id?"#fff":PALETTE.plum, transition:"all 0.15s" }}>
            {t.emoji} {t.label}
          </button>
        ))}
      </div>

      {/* Location-based search */}
      <div style={{ background:PALETTE.cream, borderRadius:12, padding:12, marginBottom:14 }}>
        <div style={{ fontSize:13, fontWeight:600, color:PALETTE.plum, marginBottom:8 }}>Find near me</div>
        {locStatus==="idle" && <button onClick={locate} style={{ ...pillBtn(type.color), fontSize:13 }}>📍 Use My Location</button>}
        {locStatus==="locating" && <div style={{ fontSize:13, color:PALETTE.muted }}>⏳ Getting your location…</div>}
        {locStatus==="error" && <div style={{ fontSize:13, color:"#c0392b" }}>⚠️ Location unavailable. Use national resources below.</div>}
        {locStatus==="ready" && coords && (
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            <span style={{ fontSize:12, color:PALETTE.muted }}>📍 Location ready</span>
            <button onClick={search} style={{ ...pillBtn(type.color), fontSize:12 }}>
              {loading?"Searching…":`Search ${type.label} →`}
            </button>
          </div>
        )}
        {results.length>0 && (
          <div style={{ marginTop:10, fontSize:12, color:PALETTE.muted, background:"#fff", borderRadius:8, padding:"8px 10px" }}>
            Google Maps opened with results near you. In a production app, live listings display here with a Places API key.
          </div>
        )}
      </div>

      {/* National resources */}
      <div style={{ fontSize:12, fontWeight:600, color:PALETTE.muted, marginBottom:8, textTransform:"uppercase", letterSpacing:"0.5px" }}>National Resources</div>
      {NATIONAL[activeType].map((r,i) => (
        <div key={i} style={{ display:"flex", gap:12, alignItems:"center", padding:"10px 0", borderBottom:i<NATIONAL[activeType].length-1?`1px solid ${PALETTE.blush}`:"none" }}>
          <div style={{ width:36, height:36, borderRadius:10, background:type.color+"22", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>{r.icon}</div>
          <div style={{ flex:1 }}>
            <div style={{ fontWeight:600, fontSize:13, color:PALETTE.plum }}>{r.name}</div>
            <div style={{ fontSize:12, color:PALETTE.muted }}>{r.desc}</div>
          </div>
          {r.tel && <a href={`tel:${r.tel}`} style={{ fontSize:12, color:type.color, fontWeight:600, textDecoration:"none", whiteSpace:"nowrap" }}>{r.action}</a>}
          {r.url && !r.tel && <a href={r.url} target="_blank" rel="noopener noreferrer" style={{ fontSize:12, color:type.color, fontWeight:600, textDecoration:"none", whiteSpace:"nowrap" }}>{r.action}</a>}
        </div>
      ))}
    </div>
  );
}

// ── Safety Screen ─────────────────────────────────────────
function SafetyScreen({ contacts, onUpdateContacts }) {
  const [confirmed911, setConfirmed911] = useState(false);

  function call911() {
    if (confirmed911) { window.location.href="tel:911"; }
    else { setConfirmed911(true); setTimeout(()=>setConfirmed911(false),5000); }
  }

  return (
    <div>
      <h2 style={{ color:PALETTE.plum, marginTop:0 }}>Safety & Support</h2>

      {/* 911 */}
      <div style={{ background:"linear-gradient(135deg,#8b1a2e,#c0392b)", borderRadius:20, padding:20, color:"#fff", marginBottom:14, textAlign:"center" }}>
        <div style={{ fontSize:32, marginBottom:8 }}>🚨</div>
        <div style={{ fontWeight:700, fontSize:18, marginBottom:6 }}>Emergency Services</div>
        <div style={{ fontSize:13, opacity:0.85, marginBottom:16 }}>
          {confirmed911?"Are you sure? Tap again to call 911.":"If you are in immediate danger, call 911."}
        </div>
        <button onClick={call911} style={{ background:confirmed911?"#fff":"rgba(255,255,255,0.2)", color:confirmed911?"#c0392b":"#fff", border:"2px solid rgba(255,255,255,0.6)", borderRadius:14, padding:"12px 32px", fontSize:16, fontWeight:700, cursor:"pointer" }}>
          {confirmed911?"⚠️ Confirm: Call 911":"📞 Call 911"}
        </button>
      </div>

      {/* Location Ping */}
      <LocationPing contacts={contacts}/>

      {/* Contact Manager */}
      <ContactManager contacts={contacts} onSave={onUpdateContacts}/>

      {/* Nearby Resources */}
      <NearbyResources/>

      {/* Hotlines */}
      <div style={cardStyle}>
        <div style={{ fontWeight:700, color:PALETTE.plum, marginBottom:12 }}>📞 Crisis Hotlines</div>
        {[
          { title:"National Domestic Violence Hotline", desc:"24/7 confidential support", num:"1-800-799-7233", tel:"18007997233", color:PALETTE.rose, icon:"🏠" },
          { title:"Crisis Text Line", desc:"Text HOME to 741741", num:"Text HOME → 741741", tel:"sms:741741?body=HOME", color:PALETTE.teal, icon:"💬", sms:true },
          { title:"RAINN Sexual Assault Hotline", desc:"Confidential support 24/7", num:"1-800-656-4673", tel:"18006564673", color:PALETTE.amber, icon:"💜" },
          { title:"988 Suicide & Crisis Lifeline", desc:"Call or text 988", num:"988", tel:"988", color:"#7ab8e8", icon:"🧠" },
          { title:"Planned Parenthood", desc:"Reproductive health & counseling", num:"1-800-230-PLAN", tel:"18002307526", color:PALETTE.sage, icon:"🌸" },
        ].map((item,i) => (
          <div key={i} style={{ display:"flex", gap:12, alignItems:"center", padding:"10px 0", borderBottom:i<4?`1px solid ${PALETTE.blush}`:"none" }}>
            <div style={{ width:40, height:40, borderRadius:12, background:item.color+"22", display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, flexShrink:0 }}>{item.icon}</div>
            <div style={{ flex:1 }}>
              <div style={{ fontWeight:600, fontSize:13, color:PALETTE.plum }}>{item.title}</div>
              <div style={{ fontSize:12, color:PALETTE.muted }}>{item.desc}</div>
            </div>
            <a href={item.sms?item.tel:`tel:${item.tel}`} style={{ fontSize:12, color:item.color, fontWeight:600, textDecoration:"none", whiteSpace:"nowrap" }}>{item.num} →</a>
          </div>
        ))}
      </div>

      <div style={{ background:PALETTE.blush, borderRadius:16, padding:16, textAlign:"center" }}>
        <div style={{ fontSize:14, color:PALETTE.plum, fontWeight:600, marginBottom:4 }}>You are not alone 💜</div>
        <div style={{ fontSize:13, color:PALETTE.muted }}>Help is always available. Your safety matters.</div>
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────
const TABS = [
  { id:"home", label:"Home", icon:"🌀" },
  { id:"insights", label:"Insights", icon:"📊" },
  { id:"journal", label:"Journal", icon:"📓" },
  { id:"safety", label:"Safety", icon:"🛡️" },
];

export default function HeyCycleApp() {
  const [tab, setTab] = useState("home");
  const [cycles, setCycles] = useState([
    { startDate:"2025-03-12", duration:5, flow:"Medium", symptoms:["Cramps","Bloating"], moods:["Tired"] },
    { startDate:"2025-04-10", duration:4, flow:"Light", symptoms:["Headache"], moods:["Irritable"] },
    { startDate:"2025-05-08", duration:6, flow:"Heavy", symptoms:["Cramps","Backache"], moods:["Tired","Emotional"] },
    { startDate:"2025-06-05", duration:5, flow:"Medium", symptoms:["Bloating"], moods:["Calm"] },
  ]);
  const [checkIns, setCheckIns] = useState([]);
  const [journalEntries, setJournalEntries] = useState([]);
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [showLogPeriod, setShowLogPeriod] = useState(false);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const prediction = predictCycle(cycles);

  return (
    <div style={{ minHeight:"100vh", background:PALETTE.cream, fontFamily:"'Segoe UI',system-ui,-apple-system,sans-serif", maxWidth:480, margin:"0 auto", position:"relative", paddingBottom:80 }}>
      {/* Header */}
      <div style={{ background:`linear-gradient(135deg,${PALETTE.plum} 0%,#4a2060 100%)`, padding:"20px 20px 16px", color:"#fff" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ fontSize:22, fontWeight:800, letterSpacing:"-0.5px" }}>🌀 HeyCycle</div>
            <div style={{ fontSize:12, opacity:0.7 }}>{new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})}</div>
          </div>
          <button onClick={()=>setShowCheckIn(true)} style={{ background:"rgba(255,255,255,0.15)", border:"1px solid rgba(255,255,255,0.3)", borderRadius:20, padding:"8px 14px", color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer" }}>Check-in ✨</button>
        </div>
      </div>

      <div style={{ padding:"16px 16px 0" }}>
        {tab==="home" && (
          <div>
            <PhaseBanner cycles={cycles} prediction={prediction}/>
            <div style={{ height:12 }}/>
            <MiniCalendar cycles={cycles} prediction={prediction}/>
            <div style={{ height:12 }}/>
            {prediction && (
              <div style={cardStyle}>
                <div style={{ fontWeight:700, color:PALETTE.plum, marginBottom:12 }}>Coming Up</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                  {[{label:"Next Period",val:fmtShort(prediction.nextPeriod),emoji:"🌸",bg:PALETTE.blush},{label:"Ovulation",val:fmtShort(prediction.ovulation),emoji:"🌕",bg:"#d4ede4"},{label:"Fertile Starts",val:fmtShort(prediction.fertileStart),emoji:"🌿",bg:"#d4ede4"},{label:"Avg Cycle",val:`${prediction.avgCycle} days`,emoji:"🔄",bg:"#fde8d8"}].map(item => (
                    <div key={item.label} style={{ background:item.bg, borderRadius:12, padding:"10px 12px" }}>
                      <div style={{ fontSize:16 }}>{item.emoji}</div>
                      <div style={{ fontSize:12, color:PALETTE.muted, marginTop:4 }}>{item.label}</div>
                      <div style={{ fontSize:14, fontWeight:700, color:PALETTE.plum }}>{item.val}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {checkIns.length>0 && (
              <div style={cardStyle}>
                <div style={{ fontWeight:700, color:PALETTE.plum, marginBottom:10 }}>Recent Check-ins</div>
                {[...checkIns].reverse().slice(0,3).map((ci,i) => (
                  <div key={i} style={{ display:"flex", justifyContent:"space-between", padding:"6px 0", borderBottom:i<2?`1px solid ${PALETTE.blush}`:"none" }}>
                    <span style={{ fontSize:13 }}>{ci.date} · {ci.moods?.slice(0,2).map(m=>MOODS.find(x=>x.label===m)?.emoji).join(" ")}</span>
                    <span style={{ fontSize:12, color:PALETTE.muted }}>⚡ {ci.energy}/10</span>
                  </div>
                ))}
              </div>
            )}
            <button onClick={()=>setShowLogPeriod(true)} style={{ width:"100%", padding:14, borderRadius:14, border:"none", background:`linear-gradient(135deg,${PALETTE.rose},#a0537a)`, color:"#fff", fontSize:16, fontWeight:700, cursor:"pointer", marginBottom:8 }}>🌸 Log Period</button>
          </div>
        )}
        {tab==="insights" && <InsightsScreen cycles={cycles} checkIns={checkIns} prediction={prediction}/>}
        {tab==="journal" && <JournalScreen entries={journalEntries} onAddEntry={e=>setJournalEntries(p=>[...p,e])}/>}
        {tab==="safety" && <SafetyScreen contacts={emergencyContacts} onUpdateContacts={setEmergencyContacts}/>}
      </div>

      {/* Bottom Nav */}
      <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:480, background:"#fff", borderTop:`1px solid ${PALETTE.blush}`, display:"flex", justifyContent:"space-around", padding:"8px 0 12px", boxShadow:"0 -4px 20px rgba(45,27,61,0.08)" }}>
        {TABS.map(t => (
          <button key={t.id} onClick={()=>setTab(t.id)} style={{ background:"none", border:"none", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:2, color:tab===t.id?PALETTE.rose:PALETTE.muted, fontSize:10, fontWeight:tab===t.id?700:400 }}>
            <span style={{ fontSize:20 }}>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {showLogPeriod && <LogPeriodModal onSave={d=>{setCycles(p=>[...p,d]);setShowLogPeriod(false);}} onClose={()=>setShowLogPeriod(false)}/>}
      {showCheckIn && <DailyCheckInModal onSave={d=>{setCheckIns(p=>[...p,d]);setShowCheckIn(false);}} onClose={()=>setShowCheckIn(false)}/>}
    </div>
  );
}
