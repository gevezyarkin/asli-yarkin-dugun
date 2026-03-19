'use client';
import { useState, useEffect, useRef, useCallback } from "react";

// ─── Wedding Info ─────────────────────────────────────────────────────────────
const ADMIN_PASSWORD = "dugun2025";
const COUPLE = "Aslı & Yarkın";
const WEDDING_DATE_SHORT = "5 Eylül 2026, Cumartesi";
const WEDDING_DATE_FULL = "05.09.2026, Cumartesi";
const WEDDING_VENUE = "Pera Palace Hotel";
const WEDDING_ADDRESS = "Meşrutiyet Caddesi, Evliya Çelebi, Tepebaşı Cd. No:52, 34430 Beyoğlu/İstanbul";
const CAPACITY = 200;

const GOLD = "#c9a84c", CREAM = "#fdf6e3", DARK = "#1a1207", MUTED = "#7a6a4a";
const GREEN = "#4a7c59", RED = "#8b2e2e", BORDER = "#e8d9b0", BG = "#f8f0dc";

function injectFonts() {
  if (document.getElementById("wf-fonts")) return;
  const link = document.createElement("link");
  link.id = "wf-fonts";
  link.href = "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Jost:wght@300;400;500&display=swap";
  link.rel = "stylesheet";
  document.head.appendChild(link);
}

// ─── API Storage (JSONBin üzerinden) ─────────────────────────────────────────
let _cache = null;

async function fetchAll() {
  if (_cache) return _cache;
  const res = await fetch('/api/data');
  _cache = await res.json();
  return _cache;
}

async function patchAll(patch) {
  _cache = null;
  await fetch('/api/data', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
}

async function loadGuests() {
  const d = await fetchAll(); return d.guests || [];
}
async function saveGuests(guests) {
  _cache = null; await patchAll({ guests });
}
async function loadFloor() {
  const d = await fetchAll(); return d.floor || null;
}
async function saveFloor(floor) {
  _cache = null; await patchAll({ floor });
}
async function loadTemplate() {
  const d = await fetchAll(); return d.template || null;
}
async function saveTemplate(template) {
  _cache = null; await patchAll({ template });
}

// ─── Default Template ─────────────────────────────────────────────────────────
const DEFAULT_TEMPLATE = {
  intro: `Aslı ve Yarkın, hayatlarının en özel gününü sizinle paylaşmak istiyor. ✨\n\nBu mutlu günde yanlarında olmanız, onlar için çok anlamlı olacak.`,
  capacity_single: `Davetiniz şahsınıza özel olup yalnızca size ayrılmıştır.`,
  capacity_count: `Davetiniz {N} kişiye kadar geçerli olup eşliğinizle birlikte beklenmektesiniz.`,
  capacity_open: `Kendinizi ve ailenizi de aramızda görmekten büyük mutluluk duyarız.`,
  cta: `⬇️ Lütfen aşağıdaki bağlantıya tıklayarak katılım durumunuzu bildirin — bu organizasyonun en önemli adımı:`,
  footer: `Pera Palace Organizasyon & Davet Ekibi`,
};

// ─── Utilities ────────────────────────────────────────────────────────────────
const genId = () => Math.random().toString(36).substr(2, 9);
const genToken = id => btoa(id).replace(/=/g, "");
const idFromToken = t => { try { return atob(t + "=="); } catch { return null; } };
const rsvpColor = g => g.rsvp === "yes" ? GREEN : g.rsvp === "no" ? RED : "#b8a070";
const rsvpLabel = g => g.rsvp === "yes" ? `✓ Geliyor${g.comingCount ? ` (${g.comingCount} kişi)` : ""}` : g.rsvp === "no" ? "✗ Gelemiyor" : "◌ Bekliyor";

function buildWAMessage(guest, tpl = DEFAULT_TEMPLATE) {
  const url = `${window.location.origin}/?davet=${genToken(guest.id)}`;
  const { name, maxCount, msgType, tableNo } = guest;
  let cap = msgType === "open" ? tpl.capacity_open : maxCount === 1 ? tpl.capacity_single : tpl.capacity_count.replace("{N}", maxCount);
  return `Sayın ${name},\n\n${tpl.intro}\n\n📅 Tarih: ${WEDDING_DATE_FULL}\n📍 Mekan: ${WEDDING_VENUE}\n🗺 Adres: ${WEDDING_ADDRESS}\n\n🥂 Program:\n  19:00 – Kokteyl\n  20:00 – Nikah Töreni & Yemek${tableNo ? `\n\n🍽 Masa Numaranız: ${tableNo}` : ""}\n\n${cap}\n\n${tpl.cta}\n\n${url}\n\n━━━━━━━━━━━━━━━\n${tpl.footer}`;
}

function exportExcel(guests) {
  const header = ["Ad Soyad","Telefon","Masa No","Davet Tipi","Maks. Kişi","RSVP","Gelecek Kişi","Cevap Tarihi"];
  const rows = guests.map(g => [g.name,g.phone,g.tableNo,g.msgType==="open"?"Açık":g.maxCount===1?"Tekil":`${g.maxCount} Kişilik`,g.maxCount,g.rsvp==="yes"?"Geliyor":g.rsvp==="no"?"Gelemiyor":"Bekliyor",g.rsvp==="yes"?(g.comingCount||g.maxCount):"",g.rsvpAt?new Date(g.rsvpAt).toLocaleString("tr-TR"):""]);
  const csv = [header,...rows].map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8;"});
  const a = document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=`davetliler-${new Date().toISOString().slice(0,10)}.csv`; a.click();
}

function copyText(text) {
  try { const el=document.createElement("textarea"); el.value=text; el.style.cssText="position:fixed;top:-9999px;opacity:0;"; document.body.appendChild(el); el.focus(); el.select(); document.execCommand("copy"); document.body.removeChild(el); } catch { try { navigator.clipboard.writeText(text); } catch {} }
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [view, setView] = useState("loading");
  const [token, setToken] = useState(null);
  const [guests, setGuests] = useState([]);
  const [template, setTemplate] = useState(DEFAULT_TEMPLATE);

  useEffect(() => {
    injectFonts();
    const t = new URLSearchParams(window.location.search).get("davet");
    if (t) { setToken(t); setView("guest"); } else setView("admin-login");
  }, []);

  useEffect(() => {
    if (view !== "loading") {
      loadGuests().then(setGuests);
      loadTemplate().then(t => { if (t) setTemplate(t); });
    }
  }, [view]);

  const refresh = async () => { _cache=null; setGuests(await loadGuests()); };
  const refreshTemplate = async () => { _cache=null; const t = await loadTemplate(); if (t) setTemplate(t); };

  if (view === "loading") return <Loader />;
  if (view === "guest") return <GuestView token={token} guests={guests} onUpdate={refresh} />;
  if (view === "admin-login") return <AdminLogin onSuccess={() => setView("admin")} />;
  return <AdminPanel guests={guests} template={template} onUpdate={refresh} onTemplateUpdate={refreshTemplate} onLogout={() => setView("admin-login")} />;
}

function Loader() {
  return <div style={{minHeight:"100vh",background:CREAM,display:"flex",alignItems:"center",justifyContent:"center"}}>
    <span style={{fontFamily:"Cormorant Garamond, serif",fontSize:20,color:MUTED,letterSpacing:4}}>yükleniyor…</span>
  </div>;
}

// ─── Login ────────────────────────────────────────────────────────────────────
function AdminLogin({ onSuccess }) {
  const [pw,setPw]=useState(""); const [err,setErr]=useState(false);
  const go=()=>{ if(pw===ADMIN_PASSWORD) onSuccess(); else { setErr(true); setTimeout(()=>setErr(false),1400); }};
  return (
    <div style={{minHeight:"100vh",background:DARK,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:24}}>
      <div style={{textAlign:"center"}}>
        <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:26,color:GOLD,letterSpacing:3}}>{COUPLE}</div>
        <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:11,letterSpacing:4,color:MUTED,marginTop:6}}>{WEDDING_DATE_SHORT}</div>
        <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:11,letterSpacing:3,color:MUTED,marginTop:2}}>{WEDDING_VENUE}</div>
        <div style={{width:40,height:1,background:GOLD,margin:"14px auto 0"}}/>
      </div>
      <div style={{background:"#221a0a",border:"1px solid #3d2e10",borderRadius:4,padding:"30px 38px",display:"flex",flexDirection:"column",gap:14,width:300}}>
        <label style={{fontFamily:"Jost, sans-serif",fontSize:10,letterSpacing:3,color:MUTED,textTransform:"uppercase"}}>Yönetici Şifresi</label>
        <input type="password" value={pw} onChange={e=>setPw(e.target.value)} onKeyDown={e=>e.key==="Enter"&&go()}
          style={{background:"transparent",border:`1px solid ${err?RED:"#3d2e10"}`,borderRadius:2,padding:"10px 13px",color:CREAM,fontFamily:"Jost, sans-serif",fontSize:14,outline:"none"}} placeholder="••••••••"/>
        {err&&<div style={{color:RED,fontSize:11,textAlign:"center",fontFamily:"Jost, sans-serif"}}>Hatalı şifre</div>}
        <button onClick={go} style={{background:GOLD,color:DARK,border:"none",borderRadius:2,padding:"11px 0",fontFamily:"Jost, sans-serif",fontSize:11,letterSpacing:3,textTransform:"uppercase",cursor:"pointer"}}>Giriş Yap</button>
      </div>
      <div style={{fontFamily:"Jost, sans-serif",fontSize:10,color:"#4a3a1a"}}>Varsayılan şifre: dugun2025</div>
    </div>
  );
}

// ─── Admin Panel ──────────────────────────────────────────────────────────────
function AdminPanel({ guests, template, onUpdate, onTemplateUpdate, onLogout }) {
  const [tab,setTab]=useState("dashboard");
  const [form,setForm]=useState({name:"",phone:"",tableNo:"",maxCount:10,msgType:"count"});
  const [saving,setSaving]=useState(false);
  const [copiedId,setCopiedId]=useState(null);
  const [editingGuest,setEditingGuest]=useState(null);
  const [deleteConfirm,setDeleteConfirm]=useState(null);
  const [previewGuest,setPreviewGuest]=useState(null);

  const fullPhone = p => "+90 5" + p;
  const stats = {
    total:guests.length,
    confirmed:guests.filter(g=>g.rsvp==="yes").length,
    declined:guests.filter(g=>g.rsvp==="no").length,
    pending:guests.filter(g=>!g.rsvp).length,
    totalComing:guests.filter(g=>g.rsvp==="yes").reduce((s,g)=>s+(g.comingCount||g.maxCount),0),
  };

  const addGuest = async () => {
    if (!form.name.trim()||!form.phone.trim()||!form.tableNo.trim()) return;
    setSaving(true);
    const id=genId();
    await saveGuests([...await loadGuests(),{id,name:form.name.trim(),phone:fullPhone(form.phone.trim()),tableNo:form.tableNo.trim(),maxCount:Number(form.maxCount),msgType:form.msgType,rsvp:null,comingCount:null,rsvpAt:null}]);
    setForm({name:"",phone:"",tableNo:"",maxCount:10,msgType:"count"});
    setSaving(false); await onUpdate(); setTab("guests");
  };
  const deleteGuest = async id => { await saveGuests((await loadGuests()).filter(g=>g.id!==id)); setDeleteConfirm(null); await onUpdate(); };
  const saveEdit = async () => { await saveGuests((await loadGuests()).map(g=>g.id===editingGuest.id?{...g,...editingGuest,maxCount:Number(editingGuest.maxCount)}:g)); setEditingGuest(null); await onUpdate(); };
  const copyWA = g => { copyText(buildWAMessage(g,template)); setCopiedId(g.id); setTimeout(()=>setCopiedId(null),2500); };

  const TAB=(t,l)=><button key={t} onClick={()=>setTab(t)} style={{fontFamily:"Jost, sans-serif",fontSize:10,letterSpacing:3,textTransform:"uppercase",padding:"10px 14px",cursor:"pointer",border:"none",background:"transparent",color:tab===t?GOLD:MUTED,borderBottom:`2px solid ${tab===t?GOLD:"transparent"}`,transition:"all 0.2s",whiteSpace:"nowrap"}}>{l}</button>;

  return (
    <div style={{minHeight:"100vh",background:BG,fontFamily:"Jost, sans-serif"}}>
      <div style={{background:DARK,padding:"14px 22px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div>
          <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:19,color:GOLD,letterSpacing:2}}>{COUPLE}</div>
          <div style={{fontSize:10,color:MUTED,letterSpacing:2,marginTop:2}}>{WEDDING_DATE_SHORT} · {WEDDING_VENUE}</div>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button onClick={()=>exportExcel(guests)} style={{background:"transparent",border:"1px solid #3d2e10",color:GOLD,borderRadius:2,padding:"5px 11px",fontSize:10,letterSpacing:2,textTransform:"uppercase",cursor:"pointer"}}>⬇ Excel</button>
          <button onClick={onLogout} style={{background:"transparent",border:"1px solid #3d2e10",color:MUTED,borderRadius:2,padding:"5px 11px",fontSize:10,letterSpacing:2,textTransform:"uppercase",cursor:"pointer"}}>Çıkış</button>
        </div>
      </div>
      <div style={{background:DARK,borderTop:"1px solid #2a1f08",display:"flex",paddingLeft:14,overflowX:"auto"}}>
        {[["dashboard","Özet"],["guests","Davetliler"],["add","+ Ekle"],["floor","Salon Planı"],["template","Davet Metni"]].map(([t,l])=>TAB(t,l))}
      </div>

      <div style={{maxWidth:980,margin:"0 auto",padding:"22px 16px"}}>
        {tab==="dashboard"&&<Dashboard stats={stats} guests={guests}/>}
        {tab==="guests"&&<GuestList guests={guests} copiedId={copiedId} copyWA={copyWA} onPreview={setPreviewGuest} onEdit={setEditingGuest} onDelete={setDeleteConfirm} onAdd={()=>setTab("add")}/>}
        {tab==="add"&&<AddGuest form={form} setForm={setForm} saving={saving} onSubmit={addGuest}/>}
        {tab==="floor"&&<FloorPlan guests={guests}/>}
        {tab==="template"&&<TemplateEditor template={template} onSave={onTemplateUpdate}/>}
      </div>

      {previewGuest&&(
        <Modal onClose={()=>setPreviewGuest(null)}>
          <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:19,color:DARK,marginBottom:11}}>Mesaj Önizleme — {previewGuest.name}</div>
          <pre style={{fontFamily:"Jost, sans-serif",fontSize:11,color:DARK,lineHeight:1.85,whiteSpace:"pre-wrap",background:"#f5f0e8",padding:13,borderRadius:4,border:`1px solid ${BORDER}`,maxHeight:360,overflow:"auto"}}>{buildWAMessage(previewGuest,template)}</pre>
          <div style={{display:"flex",gap:9,marginTop:13,justifyContent:"flex-end"}}>
            <button onClick={()=>setPreviewGuest(null)} style={{background:"transparent",border:`1px solid ${BORDER}`,borderRadius:2,padding:"7px 14px",fontSize:10,cursor:"pointer",color:MUTED}}>Kapat</button>
            <button onClick={()=>{copyWA(previewGuest);setPreviewGuest(null);}} style={{background:"#25D366",color:"#fff",border:"none",borderRadius:2,padding:"7px 14px",fontSize:10,letterSpacing:1,cursor:"pointer"}}>💬 Kopyala & Kapat</button>
          </div>
        </Modal>
      )}
      {editingGuest&&(
        <Modal onClose={()=>setEditingGuest(null)}>
          <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:19,color:DARK,marginBottom:12}}>Düzenle</div>
          {[["name","Ad Soyad"],["phone","Telefon"],["tableNo","Masa No"]].map(([k,l])=>(
            <div key={k} style={{marginBottom:11}}>
              <label style={{fontSize:10,letterSpacing:2,color:MUTED,textTransform:"uppercase",display:"block",marginBottom:4}}>{l}</label>
              <input value={editingGuest[k]} onChange={e=>setEditingGuest(p=>({...p,[k]:e.target.value}))} style={{width:"100%",boxSizing:"border-box",border:`1px solid ${BORDER}`,borderRadius:2,padding:"8px 10px",fontSize:13,color:DARK,outline:"none"}}/>
            </div>
          ))}
          <div style={{marginBottom:11}}>
            <label style={{fontSize:10,letterSpacing:2,color:MUTED,textTransform:"uppercase",display:"block",marginBottom:4}}>Davet Tipi</label>
            <select value={editingGuest.msgType||"count"} onChange={e=>setEditingGuest(p=>({...p,msgType:e.target.value}))} style={{width:"100%",border:`1px solid ${BORDER}`,borderRadius:2,padding:"8px 10px",fontSize:13,color:DARK,outline:"none"}}>
              <option value="count">Kişi sayısı belirtilsin</option>
              <option value="open">Açık davet</option>
            </select>
          </div>
          {(editingGuest.msgType||"count")==="count"&&(
            <div style={{marginBottom:11}}>
              <label style={{fontSize:10,letterSpacing:2,color:MUTED,textTransform:"uppercase",display:"block",marginBottom:4}}>Maks. Kişi</label>
              <select value={editingGuest.maxCount} onChange={e=>setEditingGuest(p=>({...p,maxCount:Number(e.target.value)}))} style={{width:"100%",border:`1px solid ${BORDER}`,borderRadius:2,padding:"8px 10px",fontSize:13,color:DARK,outline:"none"}}>
                {[1,2,3,4,5,6,8,10,12].map(n=><option key={n} value={n}>{n} kişi</option>)}
              </select>
            </div>
          )}
          <div style={{display:"flex",gap:9,justifyContent:"flex-end",marginTop:4}}>
            <button onClick={()=>setEditingGuest(null)} style={{background:"transparent",border:`1px solid ${BORDER}`,borderRadius:2,padding:"7px 13px",fontSize:10,cursor:"pointer",color:MUTED}}>İptal</button>
            <button onClick={saveEdit} style={{background:GOLD,color:DARK,border:"none",borderRadius:2,padding:"7px 13px",fontSize:10,letterSpacing:2,cursor:"pointer"}}>Kaydet</button>
          </div>
        </Modal>
      )}
      {deleteConfirm&&(
        <Modal onClose={()=>setDeleteConfirm(null)} small>
          <div style={{textAlign:"center"}}>
            <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:19,color:DARK,marginBottom:8}}>Emin misin?</div>
            <div style={{fontSize:12,color:MUTED,marginBottom:18}}>Bu davetli kalıcı olarak silinecek.</div>
            <div style={{display:"flex",gap:9,justifyContent:"center"}}>
              <button onClick={()=>setDeleteConfirm(null)} style={{background:"transparent",border:`1px solid ${BORDER}`,borderRadius:2,padding:"7px 16px",fontSize:10,cursor:"pointer",color:MUTED}}>İptal</button>
              <button onClick={()=>deleteGuest(deleteConfirm)} style={{background:RED,color:"#fff",border:"none",borderRadius:2,padding:"7px 16px",fontSize:10,cursor:"pointer"}}>Sil</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ children, onClose, small }) {
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:200,padding:20}} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{background:"#fff",borderRadius:4,padding:24,width:"100%",maxWidth:small?330:460,maxHeight:"85vh",overflow:"auto"}}>{children}</div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function Dashboard({ stats, guests }) {
  return (
    <div>
      <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:25,color:DARK,marginBottom:16}}>Genel Durum</div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(120px,1fr))",gap:10,marginBottom:18}}>
        {[["Toplam",stats.total,GOLD],["Geliyor",stats.confirmed,GREEN],["Gelemiyor",stats.declined,RED],["Bekliyor",stats.pending,MUTED],["Kişi",stats.totalComing,DARK]].map(([l,v,c])=>(
          <div key={l} style={{background:"#fff",border:`1px solid ${BORDER}`,borderRadius:4,padding:"14px 10px",textAlign:"center"}}>
            <div style={{fontSize:30,fontFamily:"Cormorant Garamond, serif",color:c,fontWeight:600}}>{v}</div>
            <div style={{fontSize:9,letterSpacing:2,color:MUTED,textTransform:"uppercase",marginTop:3}}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{background:"#fff",border:`1px solid ${BORDER}`,borderRadius:4,padding:16,marginBottom:16}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:8,fontSize:10,color:MUTED,letterSpacing:2,textTransform:"uppercase"}}>
          <span>Salon Doluluk</span><span>{stats.totalComing} / {CAPACITY}</span>
        </div>
        <div style={{height:7,background:BORDER,borderRadius:4,overflow:"hidden"}}>
          <div style={{height:"100%",width:`${Math.min(100,stats.totalComing/CAPACITY*100)}%`,background:stats.totalComing>CAPACITY*0.9?RED:GREEN,borderRadius:4,transition:"width 0.5s"}}/>
        </div>
        <div style={{fontSize:10,color:MUTED,marginTop:5}}>%{Math.round(stats.totalComing/CAPACITY*100)} dolu</div>
      </div>
      <div style={{background:"#fff",border:`1px solid ${BORDER}`,borderRadius:4,overflow:"hidden"}}>
        <div style={{padding:"12px 16px",borderBottom:`1px solid ${BORDER}`,fontFamily:"Cormorant Garamond, serif",fontSize:16,color:DARK}}>Cevap Durumu</div>
        {guests.length===0?<div style={{padding:28,textAlign:"center",color:MUTED,fontSize:13}}>Henüz davetli yok.</div>
          :guests.map(g=>(
            <div key={g.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"9px 16px",borderBottom:`1px solid ${BORDER}`}}>
              <div>
                <div style={{fontSize:13,color:DARK}}>{g.name}</div>
                <div style={{fontSize:10,color:MUTED,marginTop:1}}>Masa {g.tableNo} · {g.phone}</div>
              </div>
              <span style={{background:g.rsvp==="yes"?"#e8f5ec":g.rsvp==="no"?"#f5e8e8":"#f5f0e8",color:rsvpColor(g),fontSize:10,padding:"3px 8px",borderRadius:2,whiteSpace:"nowrap"}}>{rsvpLabel(g)}</span>
            </div>
          ))}
      </div>
    </div>
  );
}

// ─── Guest List ───────────────────────────────────────────────────────────────
function GuestList({ guests, copiedId, copyWA, onPreview, onEdit, onDelete, onAdd }) {
  return (
    <div>
      <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:25,color:DARK,marginBottom:16}}>Davetliler ({guests.length})</div>
      {guests.length===0?(
        <div style={{background:"#fff",border:`1px solid ${BORDER}`,borderRadius:4,padding:40,textAlign:"center",color:MUTED}}>
          <div style={{fontSize:28,marginBottom:10}}>✦</div>
          <div style={{marginBottom:14}}>Henüz davetli eklenmedi.</div>
          <button onClick={onAdd} style={{background:GOLD,color:DARK,border:"none",borderRadius:2,padding:"7px 16px",fontSize:10,letterSpacing:3,textTransform:"uppercase",cursor:"pointer"}}>Ekle</button>
        </div>
      ):guests.map(g=>(
        <div key={g.id} style={{background:"#fff",border:`1px solid ${BORDER}`,borderLeft:`4px solid ${rsvpColor(g)}`,borderRadius:4,padding:"12px 14px",marginBottom:6,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
          <div style={{flex:1}}>
            <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap"}}>
              <span style={{fontSize:14,color:DARK,fontWeight:500}}>{g.name}</span>
              <span style={{fontSize:10,color:rsvpColor(g),background:g.rsvp==="yes"?"#e8f5ec":g.rsvp==="no"?"#f5e8e8":"#f5f0e8",padding:"2px 7px",borderRadius:2}}>{rsvpLabel(g)}</span>
            </div>
            <div style={{fontSize:11,color:MUTED,marginTop:2}}>📱 {g.phone} · 🍽 Masa {g.tableNo} · {g.msgType==="open"?"Açık davet":`${g.maxCount} kişilik`}</div>
          </div>
          <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
            <button onClick={()=>onPreview(g)} style={{background:"transparent",color:MUTED,border:`1px solid ${BORDER}`,borderRadius:2,padding:"6px 9px",fontSize:10,cursor:"pointer"}}>Metni Gör</button>
            <button onClick={()=>copyWA(g)} style={{background:copiedId===g.id?"#25D366":"#1a5c2e",color:"#fff",border:"none",borderRadius:2,padding:"6px 9px",fontSize:10,cursor:"pointer",transition:"background 0.2s"}}>
              {copiedId===g.id?"✓ Kopyalandı":"💬 WA Kopyala"}
            </button>
            <button onClick={()=>onEdit({...g})} style={{background:"transparent",color:MUTED,border:`1px solid ${BORDER}`,borderRadius:2,padding:"6px 9px",fontSize:10,cursor:"pointer"}}>Düzenle</button>
            <button onClick={()=>onDelete(g.id)} style={{background:"transparent",color:RED,border:"1px solid #e8c4c4",borderRadius:2,padding:"6px 7px",fontSize:10,cursor:"pointer"}}>Sil</button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Add Guest ────────────────────────────────────────────────────────────────
function AddGuest({ form, setForm, saving, onSubmit }) {
  return (
    <div style={{maxWidth:480}}>
      <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:25,color:DARK,marginBottom:16}}>Yeni Davetli</div>
      <div style={{background:"#fff",border:`1px solid ${BORDER}`,borderRadius:4,padding:22,display:"flex",flexDirection:"column",gap:13}}>
        {[["name","Ad Soyad","Ahmet Yılmaz"],["tableNo","Masa No","1"]].map(([k,l,ph])=>(
          <div key={k}>
            <label style={{fontSize:10,letterSpacing:3,color:MUTED,textTransform:"uppercase",display:"block",marginBottom:4}}>{l}</label>
            <input value={form[k]} onChange={e=>setForm(p=>({...p,[k]:e.target.value}))} placeholder={ph}
              style={{width:"100%",boxSizing:"border-box",border:`1px solid ${BORDER}`,borderRadius:2,padding:"9px 10px",fontFamily:"Jost, sans-serif",fontSize:13,color:DARK,outline:"none",background:CREAM}}/>
          </div>
        ))}
        <div>
          <label style={{fontSize:10,letterSpacing:3,color:MUTED,textTransform:"uppercase",display:"block",marginBottom:4}}>Telefon</label>
          <div style={{display:"flex",alignItems:"center",border:`1px solid ${BORDER}`,borderRadius:2,background:CREAM,overflow:"hidden"}}>
            <span style={{padding:"9px 10px",fontSize:13,color:MUTED,background:"#f0e8d0",borderRight:`1px solid ${BORDER}`,whiteSpace:"nowrap",userSelect:"none"}}>+90 5</span>
            <input value={form.phone} onChange={e=>setForm(p=>({...p,phone:e.target.value.replace(/\D/g,"").slice(0,9)}))} placeholder="xx xxx xx xx"
              style={{flex:1,border:"none",padding:"9px 10px",fontFamily:"Jost, sans-serif",fontSize:13,color:DARK,outline:"none",background:"transparent"}}/>
          </div>
        </div>
        <div>
          <label style={{fontSize:10,letterSpacing:3,color:MUTED,textTransform:"uppercase",display:"block",marginBottom:4}}>Davet Tipi</label>
          <select value={form.msgType} onChange={e=>setForm(p=>({...p,msgType:e.target.value}))}
            style={{width:"100%",border:`1px solid ${BORDER}`,borderRadius:2,padding:"9px 10px",fontFamily:"Jost, sans-serif",fontSize:13,color:DARK,background:CREAM,outline:"none"}}>
            <option value="count">Kişi sayısı belirtilsin</option>
            <option value="open">Açık davet (siz ve aileniz)</option>
          </select>
        </div>
        {form.msgType==="count"&&(
          <div>
            <label style={{fontSize:10,letterSpacing:3,color:MUTED,textTransform:"uppercase",display:"block",marginBottom:4}}>Maksimum Kişi</label>
            <select value={form.maxCount} onChange={e=>setForm(p=>({...p,maxCount:Number(e.target.value)}))}
              style={{width:"100%",border:`1px solid ${BORDER}`,borderRadius:2,padding:"9px 10px",fontFamily:"Jost, sans-serif",fontSize:13,color:DARK,background:CREAM,outline:"none"}}>
              {[1,2,3,4,5,6,8,10,12].map(n=><option key={n} value={n}>{n} kişi</option>)}
            </select>
          </div>
        )}
        <button onClick={onSubmit} disabled={saving||!form.name.trim()||!form.phone.trim()||!form.tableNo.trim()}
          style={{background:GOLD,color:DARK,border:"none",borderRadius:2,padding:"11px 0",fontSize:11,letterSpacing:3,textTransform:"uppercase",cursor:"pointer",fontWeight:500,opacity:saving?0.7:1}}>
          {saving?"Kaydediliyor…":"Davetli Ekle"}
        </button>
      </div>
    </div>
  );
}

// ─── Template Editor ──────────────────────────────────────────────────────────
function TemplateEditor({ template, onSave }) {
  const [draft,setDraft]=useState({...template});
  const [saved,setSaved]=useState(false);
  const [preview,setPreview]=useState(false);
  useEffect(()=>setDraft({...template}),[template]);

  const handleSave = async () => { await saveTemplate(draft); await onSave(); setSaved(true); setTimeout(()=>setSaved(false),2000); };
  const handleReset = async () => { setDraft({...DEFAULT_TEMPLATE}); await saveTemplate(DEFAULT_TEMPLATE); await onSave(); };
  const sample = { id:"ornek", name:"Mehmet Yılmaz", maxCount:2, msgType:"count", tableNo:"5" };

  const fields=[
    {key:"intro",label:"Giriş Paragrafı",hint:"Çiftin daveti — duygusal giriş",rows:4},
    {key:"capacity_single",label:"Tekil Davet (1 kişi)",hint:"Sadece 1 kişilik davetlerde",rows:2},
    {key:"capacity_count",label:"Sayılı Davet (2+ kişi)",hint:"{N} yazdığın yere kişi sayısı gelir",rows:2},
    {key:"capacity_open",label:"Açık Davet (aile)",hint:"Kişi sayısı belirtilmeyenler",rows:2},
    {key:"cta",label:"Katılım Çağrısı",hint:"Linkin hemen üstü — en kritik satır",rows:3},
    {key:"footer",label:"İmza / Gönderen",hint:"Mesajın altı",rows:1},
  ];

  return (
    <div style={{maxWidth:780}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18,flexWrap:"wrap",gap:10}}>
        <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:25,color:DARK}}>Davet Metni Düzenle</div>
        <div style={{display:"flex",gap:8}}>
          <button onClick={()=>setPreview(!preview)} style={{background:"transparent",border:`1px solid ${BORDER}`,borderRadius:2,padding:"6px 13px",fontSize:10,letterSpacing:2,textTransform:"uppercase",cursor:"pointer",color:preview?GOLD:MUTED}}>{preview?"◀ Düzenle":"Önizle ▶"}</button>
          <button onClick={handleReset} style={{background:"transparent",border:"1px solid #e8c4c4",borderRadius:2,padding:"6px 13px",fontSize:10,letterSpacing:2,textTransform:"uppercase",cursor:"pointer",color:RED}}>Sıfırla</button>
          <button onClick={handleSave} style={{background:saved?GREEN:GOLD,color:"#fff",border:"none",borderRadius:2,padding:"6px 16px",fontSize:10,letterSpacing:2,textTransform:"uppercase",cursor:"pointer",transition:"background 0.2s"}}>{saved?"✓ Kaydedildi":"Kaydet"}</button>
        </div>
      </div>
      <div style={{display:"grid",gridTemplateColumns:preview?"1fr 1fr":"1fr",gap:16}}>
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          {fields.map(f=>(
            <div key={f.key} style={{background:"#fff",border:`1px solid ${BORDER}`,borderRadius:4,padding:16}}>
              <label style={{fontSize:10,letterSpacing:3,color:MUTED,textTransform:"uppercase",display:"block",marginBottom:4}}>{f.label}</label>
              <div style={{fontSize:10,color:"#b8a070",marginBottom:7}}>{f.hint}</div>
              <textarea value={draft[f.key]} onChange={e=>setDraft(p=>({...p,[f.key]:e.target.value}))} rows={f.rows}
                style={{width:"100%",boxSizing:"border-box",border:`1px solid ${BORDER}`,borderRadius:2,padding:"8px 10px",fontFamily:"Jost, sans-serif",fontSize:12,color:DARK,outline:"none",background:CREAM,resize:"vertical",lineHeight:1.7}}/>
            </div>
          ))}
        </div>
        {preview&&(
          <div>
            <div style={{fontSize:10,letterSpacing:3,color:MUTED,textTransform:"uppercase",marginBottom:8}}>Önizleme (Mehmet Yılmaz, 2 kişi, Masa 5)</div>
            <pre style={{fontFamily:"Jost, sans-serif",fontSize:11,color:DARK,lineHeight:1.85,whiteSpace:"pre-wrap",background:"#fff",padding:16,borderRadius:4,border:`1px solid ${BORDER}`,position:"sticky",top:16,maxHeight:"70vh",overflow:"auto"}}>{buildWAMessage(sample,draft)}</pre>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Floor Plan ───────────────────────────────────────────────────────────────
const CW=860, CH=520;
const RA={x:20,y:40,w:380,h:440}, RB={x:460,y:40,w:380,h:440};
const DOORS=[0,1,2,3,4].map(i=>({y:RA.y+60+i*((RA.h-120)/4),h:30}));

function FloorPlan({ guests }) {
  const [tables,setTables]=useState([]);
  const [dragging,setDragging]=useState(null);
  const [assignModal,setAssignModal]=useState(null);
  const [zoom,setZoom]=useState(1);
  const canvasRef=useRef(null);
  const dragRef=useRef(null);

  useEffect(()=>{ loadFloor().then(d=>{ if(d&&d.tables) setTables(d.tables); }); },[]);
  const persist=async t=>{ setTables(t); await saveFloor({tables:t}); };
  const addTable=shape=>{ persist([...tables,{id:genId(),shape,label:`M${tables.length+1}`,x:RA.x+60+Math.random()*240,y:RA.y+60+Math.random()*300,guestIds:[],seats:10}]); };

  const getPos=(cx,cy)=>{ const r=canvasRef.current.getBoundingClientRect(); return{x:(cx-r.left)/zoom,y:(cy-r.top)/zoom}; };
  const onMouseDown=(e,id)=>{ e.preventDefault(); e.stopPropagation(); const t=tables.find(t=>t.id===id); const p=getPos(e.clientX,e.clientY); dragRef.current={id,ox:p.x-t.x,oy:p.y-t.y}; setDragging(id); };
  const onMouseMove=useCallback(e=>{ if(!dragRef.current||!canvasRef.current) return; const p=getPos(e.clientX,e.clientY); const x=Math.max(22,Math.min(CW-22,p.x-dragRef.current.ox)); const y=Math.max(42,Math.min(CH-22,p.y-dragRef.current.oy)); setTables(prev=>prev.map(t=>t.id===dragRef.current.id?{...t,x,y}:t)); },[zoom]);
  const onMouseUp=useCallback(()=>{ if(dragRef.current){ saveFloor({tables}); dragRef.current=null; setDragging(null); } },[tables]);

  const toggleGuest=async(tid,gid)=>{ const t=tables.find(t=>t.id===tid); const has=(t.guestIds||[]).includes(gid); const cleaned=tables.map(tb=>({...tb,guestIds:(tb.guestIds||[]).filter(g=>g!==gid)})); const final=has?cleaned:cleaned.map(tb=>tb.id===tid?{...tb,guestIds:[...(tb.guestIds||[]),gid]}:tb); await persist(final); };
  const removeTable=async id=>{ await persist(tables.filter(t=>t.id!==id)); };

  const allAssigned=new Set(tables.flatMap(t=>t.guestIds||[]));
  const unassigned=guests.filter(g=>!allAssigned.has(g.id));
  const aTable=tables.find(t=>t.id===assignModal);

  return (
    <div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12,flexWrap:"wrap",gap:8}}>
        <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:25,color:DARK}}>Salon Planı</div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
          <span style={{fontSize:10,color:MUTED}}>Yakınlaştır:</span>
          {[0.7,0.85,1,1.2].map(z=><button key={z} onClick={()=>setZoom(z)} style={{background:zoom===z?DARK:"transparent",color:zoom===z?GOLD:MUTED,border:`1px solid ${zoom===z?DARK:BORDER}`,borderRadius:2,padding:"4px 9px",fontSize:10,cursor:"pointer"}}>{Math.round(z*100)}%</button>)}
          <button onClick={()=>addTable("round")} style={{background:DARK,color:GOLD,border:"none",borderRadius:2,padding:"7px 12px",fontSize:10,letterSpacing:2,textTransform:"uppercase",cursor:"pointer"}}>+ Yuvarlak</button>
          <button onClick={()=>addTable("rect")} style={{background:DARK,color:GOLD,border:"none",borderRadius:2,padding:"7px 12px",fontSize:10,letterSpacing:2,textTransform:"uppercase",cursor:"pointer"}}>+ Uzun</button>
        </div>
      </div>
      <div style={{display:"flex",gap:14,marginBottom:9,flexWrap:"wrap",alignItems:"center"}}>
        {[[GREEN,"Geliyor"],[RED,"Gelemiyor"],["#b8a070","Bekliyor"]].map(([c,l])=>(
          <div key={l} style={{display:"flex",alignItems:"center",gap:5,fontSize:10,color:MUTED}}><div style={{width:8,height:8,borderRadius:"50%",background:c}}/>{l}</div>
        ))}
        <div style={{marginLeft:"auto",fontSize:10,color:MUTED}}>Çift tık: düzenle & davetli ata</div>
      </div>
      <div style={{width:"100%",overflowX:"auto",border:`1px solid ${BORDER}`,borderRadius:4}}>
        <div ref={canvasRef} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
          style={{position:"relative",width:CW*zoom,height:CH*zoom,background:"#f9f3e4",cursor:dragging?"grabbing":"default",flexShrink:0}}>
          <svg style={{position:"absolute",left:0,top:0,pointerEvents:"none"}} width={CW*zoom} height={CH*zoom} viewBox={`0 0 ${CW} ${CH}`}>
            <rect x={RA.x} y={RA.y} width={RA.w} height={RA.h} fill="none" stroke={MUTED} strokeWidth="2" rx="3"/>
            <text x={RA.x+RA.w/2} y={RA.y+18} textAnchor="middle" fill={MUTED} fontSize="10" fontFamily="Jost, sans-serif" letterSpacing="3">SALON A</text>
            <rect x={RB.x} y={RB.y} width={RB.w} height={RB.h} fill="none" stroke={MUTED} strokeWidth="2" rx="3"/>
            <text x={RB.x+RB.w/2} y={RB.y+18} textAnchor="middle" fill={MUTED} fontSize="10" fontFamily="Jost, sans-serif" letterSpacing="3">SALON B</text>
            <line x1={RA.x+RA.w} y1={RA.y} x2={RB.x} y2={RA.y} stroke={MUTED} strokeWidth="2"/>
            {(()=>{
              const x1=RA.x+RA.w,x2=RB.x,segs=[];let cy=RA.y;
              DOORS.forEach((d,i)=>{
                if(d.y>cy) segs.push(<line key={`s${i}`} x1={x1} y1={cy} x2={x1} y2={d.y} stroke={MUTED} strokeWidth="3"/>);
                segs.push(<rect key={`d${i}`} x={x1} y={d.y} width={x2-x1} height={d.h} fill="#f0e6cc" stroke={GOLD} strokeWidth="1" opacity="0.7"/>,<text key={`t${i}`} x={(x1+x2)/2} y={d.y+d.h/2+4} textAnchor="middle" fill={GOLD} fontSize="8" fontFamily="Jost, sans-serif">KAPI</text>);
                cy=d.y+d.h;
              });
              if(cy<RA.y+RA.h) segs.push(<line key="sl" x1={x1} y1={cy} x2={x1} y2={RA.y+RA.h} stroke={MUTED} strokeWidth="3"/>);
              return segs;
            })()}
            <line x1={RA.x+RA.w} y1={RA.y+RA.h} x2={RB.x} y2={RB.y+RB.h} stroke={MUTED} strokeWidth="2"/>
            <rect x={RA.x+2} y={RA.y+RA.h/2-50} width={22} height={100} rx="3" fill={DARK}/>
            <text x={RA.x+13} y={RA.y+RA.h/2} textAnchor="middle" fill={GOLD} fontSize="8" fontFamily="Jost, sans-serif" letterSpacing="2" transform={`rotate(-90,${RA.x+13},${RA.y+RA.h/2})`}>SAHNE</text>
            <rect x={RB.x+RB.w-90} y={RB.y+RB.h-22} width={88} height={20} rx="2" fill="#e8d9b0"/>
            <text x={RB.x+RB.w-46} y={RB.y+RB.h-8} textAnchor="middle" fill={MUTED} fontSize="8" fontFamily="Jost, sans-serif" letterSpacing="2">GİRİŞ</text>
          </svg>
          {tables.map(table=>{
            const tG=(table.guestIds||[]).map(id=>guests.find(g=>g.id===id)).filter(Boolean);
            const isR=table.shape==="round"; const W=isR?68:100; const H=isR?68:46;
            return (
              <div key={table.id}
                onMouseDown={e=>onMouseDown(e,table.id)}
                onDoubleClick={e=>{e.stopPropagation();setAssignModal(table.id);}}
                style={{position:"absolute",left:table.x*zoom-W*zoom/2,top:table.y*zoom-H*zoom/2,width:W*zoom,height:H*zoom,borderRadius:isR?"50%":5*zoom,background:"#fff",border:`${zoom*1.5}px solid ${BORDER}`,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",cursor:dragging===table.id?"grabbing":"grab",userSelect:"none",boxShadow:"0 1px 5px rgba(0,0,0,0.09)",zIndex:2}}>
                <div style={{fontSize:9*zoom,color:DARK,fontWeight:600,textAlign:"center",maxWidth:(W-10)*zoom,lineHeight:1.2,overflow:"hidden"}}>{table.label}</div>
                <div style={{display:"flex",gap:2*zoom,flexWrap:"wrap",justifyContent:"center",marginTop:2*zoom,maxWidth:(W-8)*zoom}}>
                  {tG.map(g=><div key={g.id} title={g.name} style={{width:6*zoom,height:6*zoom,borderRadius:"50%",background:rsvpColor(g),flexShrink:0}}/>)}
                </div>
                {tG.length>0&&<div style={{fontSize:8*zoom,color:MUTED,marginTop:zoom}}>{tG.length}/{table.seats||10}</div>}
              </div>
            );
          })}
        </div>
      </div>
      {unassigned.length>0&&(
        <div style={{marginTop:12,background:"#fff",border:`1px solid ${BORDER}`,borderRadius:4,padding:13}}>
          <div style={{fontSize:10,letterSpacing:2,color:MUTED,textTransform:"uppercase",marginBottom:7}}>Atanmamış ({unassigned.length})</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
            {unassigned.map(g=><div key={g.id} style={{background:"#f5f0e8",border:`1px solid ${BORDER}`,borderLeft:`3px solid ${rsvpColor(g)}`,borderRadius:3,padding:"3px 8px",fontSize:11,color:DARK}}>{g.name}</div>)}
          </div>
        </div>
      )}
      {assignModal&&aTable&&(
        <Modal onClose={()=>setAssignModal(null)}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14,flexWrap:"wrap"}}>
            <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:20,color:DARK,flex:1}}>
              {aTable.label} <span style={{fontSize:12,color:MUTED,fontFamily:"Jost, sans-serif"}}>({(aTable.guestIds||[]).length}/{aTable.seats||10})</span>
            </div>
            <button onClick={async()=>{const l=prompt("Yeni masa adı:",aTable.label);if(l)await persist(tables.map(t=>t.id===assignModal?{...t,label:l}:t));}} style={{background:"transparent",border:`1px solid ${BORDER}`,borderRadius:2,padding:"5px 11px",fontSize:10,cursor:"pointer",color:MUTED}}>✎ Adlandır</button>
            <button onClick={async()=>{if(window.confirm(`"${aTable.label}" kaldırılsın mı?`)){await removeTable(assignModal);setAssignModal(null);}}} style={{background:"transparent",border:"1px solid #e8c4c4",borderRadius:2,padding:"5px 11px",fontSize:10,cursor:"pointer",color:RED}}>Kaldır</button>
          </div>
          <div style={{height:1,background:BORDER,marginBottom:12}}/>
          <div style={{fontSize:10,letterSpacing:3,color:MUTED,textTransform:"uppercase",marginBottom:10}}>Davetli Ata / Çıkar</div>
          {guests.length===0?<div style={{color:MUTED,fontSize:13,padding:"12px 0"}}>Henüz davetli yok.</div>
            :guests.map(g=>{
              const assigned=(aTable.guestIds||[]).includes(g.id);
              const other=!assigned&&tables.find(t=>t.id!==assignModal&&(t.guestIds||[]).includes(g.id));
              return(
                <div key={g.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"7px 0",borderBottom:`1px solid ${BORDER}`}}>
                  <div style={{display:"flex",alignItems:"center",gap:7}}>
                    <div style={{width:7,height:7,borderRadius:"50%",background:rsvpColor(g),flexShrink:0}}/>
                    <span style={{fontSize:13,color:DARK}}>{g.name}</span>
                    {other&&<span style={{fontSize:10,color:MUTED,fontStyle:"italic"}}>→ {other.label}</span>}
                    <span style={{fontSize:10,color:MUTED}}>{rsvpLabel(g)}</span>
                  </div>
                  <button onClick={()=>toggleGuest(assignModal,g.id)} style={{background:assigned?RED:GREEN,color:"#fff",border:"none",borderRadius:2,padding:"4px 11px",fontSize:10,cursor:"pointer",flexShrink:0}}>{assigned?"Çıkar":"Ekle"}</button>
                </div>
              );
            })}
          <button onClick={()=>setAssignModal(null)} style={{marginTop:14,background:GOLD,color:DARK,border:"none",borderRadius:2,padding:"9px 0",fontSize:10,letterSpacing:2,cursor:"pointer",width:"100%"}}>Tamam</button>
        </Modal>
      )}
    </div>
  );
}

// ─── Guest View ───────────────────────────────────────────────────────────────
function GuestView({ token, guests, onUpdate }) {
  const [guest,setGuest]=useState(null);
  const [status,setStatus]=useState("idle");
  const [comingCount,setComingCount]=useState(null);

  useEffect(()=>{
    const id=idFromToken(token);
    const found=guests.find(g=>g.id===id);
    if(found){setGuest(found);setComingCount(found.comingCount||(found.msgType==="open"?null:found.maxCount));}
    else if(guests.length>0) setStatus("invalid");
  },[guests,token]);

  const submit=async answer=>{
    setStatus("submitting");
    const updated=(await loadGuests()).map(g=>g.id===guest.id?{...g,rsvp:answer,comingCount:answer==="yes"?comingCount:null,rsvpAt:new Date().toISOString()}:g);
    await saveGuests(updated); await onUpdate(); setStatus("done");
    setGuest(prev=>({...prev,rsvp:answer,comingCount:answer==="yes"?comingCount:null}));
  };

  if(status==="invalid") return <GuestShell><div style={{textAlign:"center",padding:40}}><div style={{fontSize:36,marginBottom:12}}>✦</div><div style={{fontFamily:"Cormorant Garamond, serif",fontSize:22,color:DARK}}>Geçersiz Davet Linki</div><div style={{fontSize:13,color:MUTED,marginTop:8}}>Bu link geçerli değil.</div></div></GuestShell>;
  if(!guest) return <GuestShell><div style={{textAlign:"center",color:MUTED,fontFamily:"Cormorant Garamond, serif",fontSize:18,padding:40}}>yükleniyor…</div></GuestShell>;

  if(status==="done"||(guest.rsvp&&status==="idle")) return <GuestShell>
    <div style={{textAlign:"center"}}>
      <div style={{fontSize:44,marginBottom:14}}>{guest.rsvp==="yes"?"✦":"◌"}</div>
      <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:30,color:DARK,marginBottom:10}}>{guest.rsvp==="yes"?"Görüşürüz!":"Üzüldük"}</div>
      <div style={{fontSize:13,color:MUTED,lineHeight:1.9}}>
        {guest.rsvp==="yes"?<><strong style={{color:DARK}}>{COUPLE}</strong> düğününde sizi aramızda görmekten büyük mutluluk duyacağız.{guest.tableNo&&<><br/><strong style={{color:DARK}}>Masa {guest.tableNo}</strong> sizin için hazırlanacaktır.</>}</>:"Cevabınız alındı. Katılamayacağınız için üzgünüz; iyi dileklerimiz sizinle olacak."}
      </div>
      <div style={{marginTop:18,padding:"14px 18px",background:"#fff",border:`1px solid ${BORDER}`,borderRadius:4,textAlign:"left",fontSize:12,color:MUTED,lineHeight:1.8}}>
        <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:14,color:DARK,marginBottom:6}}>Etkinlik Bilgileri</div>
        <div>📅 {WEDDING_DATE_FULL}</div><div>📍 {WEDDING_VENUE}</div><div>🗺 {WEDDING_ADDRESS}</div>
        <div style={{marginTop:6}}>🥂 19:00 Kokteyl · 20:00 Nikah & Yemek</div>
      </div>
    </div>
  </GuestShell>;

  const isOpen=guest.msgType==="open";
  const options=isOpen?[1,2,3,4,5,6,7,8,9,10]:Array.from({length:guest.maxCount},(_,i)=>i+1);

  return <GuestShell>
    <div style={{textAlign:"center",marginBottom:22}}>
      <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:11,letterSpacing:6,color:GOLD,textTransform:"uppercase",marginBottom:5}}>Düğün Daveti</div>
      <div style={{width:26,height:1,background:GOLD,margin:"0 auto 14px"}}/>
      <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:30,color:DARK,letterSpacing:1,marginBottom:4}}>{COUPLE}</div>
      <div style={{fontSize:11,color:MUTED,letterSpacing:1}}>{WEDDING_DATE_SHORT}</div>
      <div style={{fontSize:11,color:MUTED}}>{WEDDING_VENUE}</div>
      <div style={{width:26,height:1,background:BORDER,margin:"12px auto"}}/>
      <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:22,color:DARK}}>Sayın {guest.name}</div>
      <div style={{fontSize:13,color:MUTED,marginTop:5,lineHeight:1.75}}>
        {isOpen?"Sizi ve ailenizi aramızda görmekten onur duyarız.":guest.maxCount===1?"Varlığınız bu özel günü anlamlı kılacaktır.":`Eşliğinizle birlikte ${guest.maxCount} kişiye kadar bekleniyorsunuz.`}
      </div>
    </div>
    <div style={{background:"#fff",border:`1px solid ${BORDER}`,borderRadius:4,padding:"12px 16px",marginBottom:12,fontSize:12,color:MUTED,lineHeight:1.9}}>
      <div style={{fontFamily:"Cormorant Garamond, serif",fontSize:14,color:DARK,marginBottom:5}}>Program</div>
      <div>🗺 {WEDDING_ADDRESS}</div>
      <div style={{marginTop:4}}>🥂 <strong style={{color:DARK}}>19:00</strong> Kokteyl · <strong style={{color:DARK}}>20:00</strong> Nikah & Yemek</div>
      {guest.tableNo&&<div style={{marginTop:4}}>🍽 Masa: <strong style={{color:DARK}}>{guest.tableNo}</strong></div>}
    </div>
    <div style={{background:"#fff",border:`1px solid ${BORDER}`,borderRadius:4,padding:16,marginBottom:12}}>
      <div style={{fontSize:10,letterSpacing:3,color:MUTED,textTransform:"uppercase",marginBottom:10}}>Kaç Kişi Teşrif Edeceksiniz?</div>
      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
        {options.map(n=><button key={n} onClick={()=>setComingCount(n)} style={{width:42,height:42,borderRadius:2,border:`1px solid ${comingCount===n?GOLD:BORDER}`,background:comingCount===n?GOLD:"transparent",color:comingCount===n?DARK:MUTED,fontFamily:"Cormorant Garamond, serif",fontSize:17,cursor:"pointer",transition:"all 0.15s"}}>{n}</button>)}
      </div>
      {!isOpen&&<div style={{fontSize:11,color:MUTED,marginTop:7}}>Davetiniz {guest.maxCount} kişiye kadar geçerlidir.</div>}
    </div>
    <div style={{display:"flex",gap:9}}>
      <button onClick={()=>submit("yes")} disabled={!comingCount||status==="submitting"} style={{flex:1,background:GREEN,color:"#fff",border:"none",borderRadius:2,padding:"12px 0",fontFamily:"Jost, sans-serif",fontSize:11,letterSpacing:3,textTransform:"uppercase",cursor:"pointer",opacity:!comingCount?0.55:1}}>✓ Geleceğim</button>
      <button onClick={()=>submit("no")} disabled={status==="submitting"} style={{flex:1,background:"transparent",color:RED,border:"1px solid #e8c4c4",borderRadius:2,padding:"12px 0",fontFamily:"Jost, sans-serif",fontSize:11,letterSpacing:3,textTransform:"uppercase",cursor:"pointer"}}>✗ Gelemeyeceğim</button>
    </div>
  </GuestShell>;
}

function GuestShell({ children }) {
  return <div style={{minHeight:"100vh",background:CREAM,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
    <div style={{width:"100%",maxWidth:440}}>{children}</div>
  </div>;
}
