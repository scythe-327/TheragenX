import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

type Status = 'extracted' | 'unknown' | 'conflict';
type Confidence = 'high' | 'medium' | 'low';
type Field = { id:string; label:string; section:string; type:string; options?:{code:string;label:string}[]; validation?:Record<string,unknown> };
type Catalog = { sections:{id:string;label:string}[]; fields:Field[] };
type Provenance = { quote:string; start:number; end:number };
type FieldResult = { status:Status; value?:unknown; confidence?:Confidence; provenance?:Provenance[]; note?:string };
type Case = { case_index:number; label?:string; fields:Record<string,FieldResult> };
type Document = { id:string; title:string; numberOfCases:number; flags:string[]; text?:string; extraction?:{ cases:Case[]; flags:string[] } };
const get = async <T,>(url:string):Promise<T> => { const response=await fetch(url); if(!response.ok) throw new Error(`${response.status} ${response.statusText}`); return response.json(); };

function Source({text, selected}:{text:string; selected?:Provenance[]}) {
  const ranges=(selected??[]).filter(p=>p.start>=0&&p.end<=text.length).sort((a,b)=>a.start-b.start); let cursor=0;
  const parts:React.ReactNode[]=[]; ranges.forEach((p,i)=>{ if(p.start<cursor)return; parts.push(<span key={`pre-${i}`}>{text.slice(cursor,p.start)}</span>); parts.push(<mark key={`hit-${i}`}>{text.slice(p.start,p.end)}</mark>); cursor=p.end; }); parts.push(<span key="tail">{text.slice(cursor)}</span>);
  return <pre className="source">{parts}</pre>;
}
function ValueControl({field,result,onChange}:{field:Field;result:FieldResult;onChange:(value:unknown)=>void}) {
  if(result.status!=='extracted') return <div className="empty-value">{result.status==='conflict'?'Conflicting values':'Not stated'}</div>;
  const value=result.value;
  if(field.type==='coded') return <select value={String(value??'')} onChange={e=>onChange(e.target.value)}>{field.options?.map(o=><option key={o.code} value={o.code}>{o.label}</option>)}</select>;
  if(field.type==='coded_multi') return <div className="chips">{field.options?.map(o=><label key={o.code}><input type="checkbox" checked={Array.isArray(value)&&value.includes(o.code)} onChange={e=>{const current=Array.isArray(value)?value as string[]:[];onChange(e.target.checked?[...current,o.code]:current.filter(x=>x!==o.code));}}/> {o.label}</label>)}</div>;
  if(field.type==='date') return <input type="date" value={String(value??'')} onChange={e=>onChange(e.target.value)}/>;
  if(field.type==='integer'||field.type==='number') return <input type="number" value={String(value??'')} onChange={e=>onChange(field.type==='integer'?Number.parseInt(e.target.value,10):Number.parseFloat(e.target.value))}/>;
  return <input value={Array.isArray(value)?value.join(', '):String(value??'')} onChange={e=>onChange(field.type==='string_list'?e.target.value.split(',').map(x=>x.trim()).filter(Boolean):e.target.value)}/>;
}
function App(){
  const [catalog,setCatalog]=useState<Catalog>(); const [docs,setDocs]=useState<Document[]>([]); const [doc,setDoc]=useState<Document>(); const [caseIndex,setCaseIndex]=useState(0); const [selected,setSelected]=useState(''); const [error,setError]=useState(''); const [loading,setLoading]=useState(true);
  useEffect(()=>{Promise.all([get<Catalog>('/api/catalog'),get<Document[]>('/api/documents')]).then(([c,d])=>{setCatalog(c);setDocs(d);if(d[0])open(d[0].id);}).catch(e=>setError(e.message)).finally(()=>setLoading(false));},[]);
  const open=async(id:string)=>{try{setDoc(await get<Document>(`/api/documents/${id}`));setCaseIndex(0);setSelected('');}catch(e){setError(String(e));}};
  const activeCase=doc?.extraction?.cases?.[caseIndex]; const activeResult=selected&&activeCase?activeCase.fields[selected]:undefined; const selectedProvenance=activeResult?.provenance;
  const sections=useMemo(()=>catalog?.sections??[],[catalog]);
  const fieldOrder=useMemo(()=>catalog?.fields.map(f=>f.id)??[],[catalog]);
  useEffect(()=>{const onKey=(event:KeyboardEvent)=>{if(!activeCase||!['ArrowDown','ArrowUp','a','r'].includes(event.key))return;const index=fieldOrder.indexOf(selected);if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();const next=(index+(event.key==='ArrowDown'?1:-1)+fieldOrder.length)%fieldOrder.length;setSelected(fieldOrder[next]);}else if(event.key==='a'){const result=activeCase.fields[selected];if(result?.status==='extracted'&&result.value!==undefined)edit(selected,result.value);}else if(event.key==='r'){setSelected('');}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[activeCase,fieldOrder,selected]);
  const edit=async(fieldId:string,value:unknown)=>{if(!doc||!activeCase)return;const response=await fetch(`/api/documents/${doc.id}/cases/${caseIndex}/fields/${fieldId}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status:'extracted',value,note:'Edited by reviewer'})});if(response.ok){const fresh=await get<Document>(`/api/documents/${doc.id}`);setDoc(fresh);}};
  if(loading)return <div className="center">Loading review workspace…</div>; if(error)return <div className="center error">{error}</div>; return <div className="app"><header><div><div className="eyebrow">THERAGENX · CASE INTAKE</div><h1>Review workspace</h1></div><div className="header-meta">{docs.length} documents · provenance-first review</div></header><main><aside><div className="aside-title">Documents</div>{docs.map(d=><button className={`doc-row ${d.id===doc?.id?'active':''}`} key={d.id} onClick={()=>open(d.id)}><span><b>{d.id}</b><small>{d.title}</small></span><em>{d.numberOfCases}</em></button>)}</aside><section className="workspace">{doc&&<><div className="toolbar"><div><div className="eyebrow">{doc.id}</div><h2>{doc.title}</h2></div>{(doc.extraction?.cases?.length??0)>1&&<div className="case-tabs">{doc.extraction?.cases.map((c,i)=><button className={i===caseIndex?'chosen':''} key={i} onClick={()=>setCaseIndex(i)}>{c.label??`Case ${i+1}`}</button>)}</div>}</div><div className="panes"><section className="panel document-panel"><div className="panel-head"><span>Source document</span><span className="muted">Select a field to locate evidence</span></div><Source text={doc.text??''} selected={selectedProvenance}/></section><section className="panel fields-panel"><div className="panel-head"><span>Extracted fields</span><span className="muted">{activeCase?Object.values(activeCase.fields).filter(f=>f.status!=='extracted').length+' require attention':'No case'}</span></div>{!activeCase?<div className="empty">This document has no eligible cases.</div>:sections.map(section=><div key={section.id} className="section"><h3>{section.label}</h3>{catalog?.fields.filter(f=>f.section===section.id).map(field=>{const result=activeCase.fields[field.id]??{status:'unknown'};return <article className={`field-card ${selected===field.id?'selected':''}`} key={field.id} onClick={()=>setSelected(field.id)}><div className="field-top"><strong>{field.label}</strong><span className={`badge status-${result.status}`}>{result.status}</span>{result.confidence&&<span className={`badge confidence-${result.confidence}`}>{result.confidence}</span>}</div><ValueControl field={field} result={result} onChange={v=>edit(field.id,v)}/>{result.note&&<div className="note">{result.note}</div>}{result.provenance?.[0]&&<div className="quote">“{result.provenance[0].quote}”</div>}</article>})}</div>)}</section></div></>}</section></main></div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
