import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TripForm } from "@/src/features/trips/trip-form";
import { requireCurrentMember } from "@/src/lib/auth/current-member";

import { createServerSupabaseClient } from "@/src/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function NewTripPage({ searchParams }: { searchParams: Promise<{ destinationId?: string }> }) {
  const member = await requireCurrentMember();
  const { destinationId } = await searchParams;
  let defaults: React.ComponentProps<typeof TripForm>["defaults"];
  if (typeof destinationId === "string" && /^[0-9a-f-]{36}$/i.test(destinationId)) {
    const db = await createServerSupabaseClient();
    const { data, error } = await db.from("destination_wishlist").select("name,country,target_date,occasion,budget_brl,notes").eq("id",destinationId).eq("workspace_id",member.workspaceId).maybeSingle();
    if (error) throw new Error("Não foi possível carregar o destino.");
    if (data) defaults = {name:data.name.slice(0,120),destination:[data.name,data.country].join(", ").slice(0,160),description:[data.occasion,data.notes].filter(Boolean).join("\n").slice(0,2000),startDate:data.target_date??"",endDate:"",timezone:data.country==="Itália"||data.country==="Suíça"?"Europe/Paris":"America/Sao_Paulo",baseCurrency:"BRL",budget:Number(data.budget_brl??0).toFixed(2),status:"draft"};
  }
  return (
    <main className="app-page">
      <div className="page-heading compact">
        <Link href="/trips" className="back-link"><ArrowLeft aria-hidden="true" size={18} /> Viagens</Link>
        <p className="page-eyebrow">Novo planejamento</p>
        <h1>Criar viagem</h1>
        <p>Comece pelas informações essenciais. O roteiro, os gastos e o checklist entram depois.</p>
      </div>
      <section className="form-surface"><TripForm defaults={defaults} /></section>
    </main>
  );
}
