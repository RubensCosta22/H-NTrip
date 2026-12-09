import { revalidatePath } from "next/cache";
import Link from "next/link";
import { requireCurrentMember } from "@/src/lib/auth/current-member";
import { createServerSupabaseClient } from "@/src/lib/supabase/server";

export const dynamic = "force-dynamic";
const statuses = {wish:"Quero conhecer",research:"Pesquisando",saving:"Economizando",planning:"Planejando",visited:"Realizado"};
type Destination = {id:string;name:string;country:string;target_date:string|null;occasion:string|null;priority:string;status:string;budget_brl:number|null;notes:string|null};

async function save(form: FormData) {
  "use server";
  const member = await requireCurrentMember();
  const db = await createServerSupabaseClient();
  const str = (key:string) => String(form.get(key) ?? "").trim();
  const budget = str("budget");
  const values = {name:str("name"),country:str("country"),target_date:str("date")||null,occasion:str("occasion")||null,priority:str("priority"),status:str("status"),budget_brl:budget?Number(budget):null,notes:str("notes")||null};
  if (!values.name || !values.country || (budget && (!Number.isFinite(Number(budget)) || Number(budget)<0))) throw new Error("Dados inválidos.");
  const id = str("id");
  const result = id ? await db.from("destination_wishlist").update(values).eq("id",id).eq("workspace_id",member.workspaceId).select("id").single() : await db.from("destination_wishlist").insert({...values,workspace_id:member.workspaceId}).select("id").single();
  if(result.error) throw new Error("Não foi possível salvar o destino.");
  revalidatePath("/destinations");
}
async function remove(form:FormData) {
  "use server";
  const member=await requireCurrentMember();
  const db=await createServerSupabaseClient();
  if(form.get("confirm")!=="yes") return;
  const {error}=await db.from("destination_wishlist").delete().eq("id",String(form.get("id"))).eq("workspace_id",member.workspaceId).select("id").single();
  if(error) throw new Error("Não foi possível remover o destino.");
  revalidatePath("/destinations");
}
function DestinationCover({country,name}:{country:string;name:string}) {
  const domestic=country.toLowerCase()==="brasil";
  return <div aria-hidden="true" style={{position:"relative",overflow:"hidden",borderRadius:12,background:domestic?"#dcece5":"#e8e5f5",marginBottom:16}}>
    <svg viewBox="0 0 400 120" width="100%" style={{display:"block",height:120}} preserveAspectRatio="xMidYMid slice">
      <circle cx="312" cy="32" r="22" fill="#f7c879"/>
      <path d="M0 104 L90 25 L160 92 L240 38 L345 105 L400 65 V120 H0Z" fill={domestic?"#85b6a4":"#a9a0cf"}/>
      <path d="M0 110 Q90 62 190 100 T400 82 V120 H0Z" fill={domestic?"#397b71":"#645b92"}/>
      <path d="M172 120 Q215 98 225 91 Q234 83 258 80 Q221 98 245 120Z" fill="#f2dfbb"/>
    </svg><span style={{position:"absolute",left:12,bottom:10,color:"#fff",fontWeight:700,textShadow:"0 1px 4px #000"}}>{name}</span>
  </div>;
}
function Fields({item}:{item?:Destination}) {
  return <form action={save} className="trip-form">
    {item && <input type="hidden" name="id" value={item.id}/>}
    <div className="form-grid">
      <label className="app-field"><span>Destino</span><input name="name" required maxLength={160} defaultValue={item?.name}/></label>
      <label className="app-field"><span>País</span><input name="country" required maxLength={100} defaultValue={item?.country??"Brasil"}/></label>
      <label className="app-field"><span>Data pretendida</span><input name="date" type="date" defaultValue={item?.target_date??""}/></label>
      <label className="app-field"><span>Ocasião</span><input name="occasion" maxLength={160} defaultValue={item?.occasion??""}/></label>
      <label className="app-field"><span>Prioridade</span><select name="priority" defaultValue={item?.priority??"normal"}><option value="high">Alta</option><option value="normal">Normal</option><option value="low">Baixa</option></select></label>
      <label className="app-field"><span>Status</span><select name="status" defaultValue={item?.status??"wish"}>{Object.entries(statuses).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      <label className="app-field"><span>Orçamento do casal (R$)</span><input name="budget" type="number" min="0" step="0.01" defaultValue={item?.budget_brl??""}/></label>
      <label className="app-field app-field-wide"><span>Anotações, hotéis, restaurantes e links</span><textarea name="notes" rows={3} maxLength={4000} defaultValue={item?.notes??""}/></label>
    </div><div className="form-actions"><button type="submit">{item?"Salvar alterações":"Adicionar destino"}</button></div>
  </form>;
}
export default async function DestinationsPage() {
  const member=await requireCurrentMember();
  const db=await createServerSupabaseClient();
  const {data,error}=await db.from("destination_wishlist").select("id,name,country,target_date,occasion,priority,status,budget_brl,notes").eq("workspace_id",member.workspaceId).order("name");
  if(error) throw new Error("Não foi possível carregar os destinos.");
  const items=(data??[]) as Destination[];
  items.sort((a,b)=>Number(b.priority==="high")-Number(a.priority==="high")||a.name.localeCompare(b.name,"pt-BR"));
  return <main className="app-page"><div className="page-heading"><p className="page-eyebrow">Nossa lista de desejos</p><h1>Próximos destinos</h1><p>Sonhos para conhecer juntos, sem compromisso de datas.</p></div>
    <section className="form-surface"><details><summary>Adicionar destino</summary><Fields/></details></section>
    {["Brasil","Internacional"].map(group=><section key={group}><h2>{group}</h2>{items.filter(i=>(i.country.toLowerCase()==="brasil")===(group==="Brasil")).map(item=><article key={item.id} className="form-surface"><DestinationCover country={item.country} name={item.name}/><h3>{item.name} · {item.country}</h3><p>{statuses[item.status as keyof typeof statuses]}{item.priority==="high"?" · Prioridade alta":""}{item.occasion?" · "+item.occasion:""}</p><p>{item.target_date?item.target_date.split("-").reverse().join("/"):"Data a definir"}{item.budget_brl!==null?" · "+Number(item.budget_brl).toLocaleString("pt-BR",{style:"currency",currency:"BRL"}):""}</p>{item.notes&&<p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{item.notes}</p>}<Link href={`/trips/new?destinationId=${item.id}`}>Planejar viagem</Link><details><summary>Editar destino</summary><Fields item={item}/></details><details><summary>Remover destino</summary><form action={remove}><input type="hidden" name="id" value={item.id}/><label><input type="checkbox" name="confirm" value="yes" required/> Confirmar remoção</label><button type="submit">Remover</button></form></details></article>)}</section>)}
  </main>;
}
