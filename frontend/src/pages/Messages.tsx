import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { PageIntro, Shell } from "../components/Layout";
import { Empty, ErrorBox, Loading } from "../components/Ui";
import { useAsync } from "../hooks/useAsync";
import { useAuth } from "../hooks/useAuth";
import { messagingApi } from "../services/endpoints";
import type { Conversation } from "../types";

const title = (c: Conversation, meId: number) => c.participants.filter((p) => p.id !== meId).map((p) => p.full_name).join(", ") || "Conversation";

export default function Messages() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const activeId = Number(params.get("c")) || null;
  const [text, setText] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  const list = useAsync(() => messagingApi.conversations(), [], { pollMs: 12000 });
  const active = list.data?.find((c) => c.id === activeId) ?? null;
  const thread = useAsync(() => (activeId ? messagingApi.messages(activeId) : Promise.resolve([])), [activeId], { pollMs: 6000 });

  useEffect(() => { bottom.current?.scrollIntoView({ block: "end" }); }, [thread.data?.length]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeId || !text.trim()) return;
    setSendError(null);
    try { await messagingApi.send(activeId, text.trim()); setText(""); await thread.reload(); list.reload(); }
    catch (err) { setSendError((err as Error).message); }
  };

  return (
    <Shell>
      <main className="container-page py-9">
        <PageIntro title="Messagerie" description="Vos échanges au même endroit. Gardez vos paiements sur AgriLink." />
        {list.loading && !list.data && <Loading />}
        {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
        {list.data && list.data.length === 0 && <Empty title="Aucune conversation" hint="Contactez un vendeur depuis la fiche d’un produit, ou ouvrez la discussion d’une commande." />}
        {list.data && list.data.length > 0 && (
          <div className="card grid min-h-[520px] overflow-hidden md:grid-cols-[300px_1fr]">
            <aside className="border-b border-agri-line p-4 md:border-b-0 md:border-r">
              {list.data.map((c) => (
                <button key={c.id} onClick={() => setParams({ c: String(c.id) })} className={`mt-2 w-full rounded-xl p-3 text-left ${c.id === activeId ? "bg-agri-light" : "hover:bg-agri-paper"}`}>
                  <div className="flex items-center justify-between"><p className="text-sm font-bold">{title(c, user!.id)}</p>{c.unread_count > 0 && <span className="rounded-full bg-agri-green px-2 text-[10px] font-bold text-white">{c.unread_count}</span>}</div>
                  <p className="mt-1 truncate text-xs text-agri-muted">{c.last_message?.content ?? "Nouvelle conversation"}</p>
                </button>
              ))}
            </aside>
            <section className="flex min-h-[450px] flex-col p-4">
              {!active ? <p className="m-auto text-sm text-agri-muted">Sélectionnez une conversation.</p> : (
                <>
                  <div className="border-b border-agri-line pb-3">
                    <p className="font-bold">{title(active, user!.id)}</p>
                    <p className="text-xs text-agri-muted">{active.order_reference ? `Commande ${active.order_reference}` : active.product_name ?? ""}</p>
                  </div>
                  <div className="max-h-[380px] flex-1 space-y-3 overflow-y-auto py-5" aria-live="polite">
                    {thread.data?.map((m) => {
                      const mine = m.sender.id === user!.id;
                      return <div key={m.id} className={`max-w-[85%] rounded-2xl p-3 text-sm ${mine ? "ml-auto rounded-tr-sm bg-agri-light" : "rounded-tl-sm bg-agri-paper"}`}>{!mine && <p className="mb-1 text-[11px] font-semibold text-agri-muted">{m.sender.full_name}</p>}{m.content}</div>;
                    })}
                    <div ref={bottom} />
                  </div>
                  <form onSubmit={send} className="flex gap-2">
                    <input className="field mt-0" aria-label="Votre message" placeholder="Votre message…" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
                    <button className="btn-primary" disabled={!text.trim()}>Envoyer</button>
                  </form>
                  {sendError && <p className="mt-2 text-xs text-red-700" role="alert">{sendError}</p>}
                  <p className="mt-2 text-[11px] text-agri-muted">Ne partagez jamais de code Mobile Money dans la conversation.</p>
                </>
              )}
            </section>
          </div>
        )}
      </main>
    </Shell>
  );
}
