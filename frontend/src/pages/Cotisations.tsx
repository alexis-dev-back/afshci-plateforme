import { useMemo, useState } from "react";
import { CheckCircle2, Clock3, Coins, History, Plus, SearchX, UsersRound } from "lucide-react";
import type { CotisationPaymentMethod, CotisationStatus, MemberCotisation } from "@/types";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/Form";
import { Modal } from "@/components/ui/Modal";
import { SearchInput } from "@/components/ui/SearchInput";
import { useApp } from "@/context/DataContext";
import { useToast } from "@/context/ToastContext";
import { ApiError, api } from "@/services/api";
import { formatCurrency, formatDateShort } from "@/lib/format";

const currentYear = new Date().getFullYear();
const paymentMethods: Array<{ value: CotisationPaymentMethod; label: string }> = [
  { value: "cash", label: "Espèces" },
  { value: "mobile", label: "Mobile money" },
  { value: "bank", label: "Virement bancaire" },
  { value: "check", label: "Chèque" },
  { value: "other", label: "Autre" },
];
const statusLabels: Record<CotisationStatus, string> = {
  unpaid: "À régler",
  partial: "Partielle",
  paid: "Réglée",
  waived: "Exonérée",
};
const statusTones: Record<CotisationStatus, "amber" | "sky" | "emerald" | "slate"> = {
  unpaid: "amber",
  partial: "sky",
  paid: "emerald",
  waived: "slate",
};

interface NewCotisationForm {
  memberId: string;
  year: string;
  amountDue: string;
  waived: boolean;
  note: string;
}
interface PaymentForm {
  amount: string;
  paidAt: string;
  method: CotisationPaymentMethod;
  reference: string;
  note: string;
}

const emptyCotisationForm = (): NewCotisationForm => ({
  memberId: "",
  year: String(currentYear),
  amountDue: "",
  waived: false,
  note: "",
});
const emptyPaymentForm = (): PaymentForm => ({
  amount: "",
  paidAt: new Date().toISOString().slice(0, 10),
  method: "cash",
  reference: "",
  note: "",
});

export function CotisationsPage() {
  const { members, cotisations, refreshData } = useApp();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState(String(currentYear));
  const [statusFilter, setStatusFilter] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [paymentFor, setPaymentFor] = useState<MemberCotisation | null>(null);
  const [historyFor, setHistoryFor] = useState<MemberCotisation | null>(null);
  const [createForm, setCreateForm] = useState<NewCotisationForm>(emptyCotisationForm);
  const [paymentForm, setPaymentForm] = useState<PaymentForm>(emptyPaymentForm);
  const [saving, setSaving] = useState(false);

  const years = useMemo(
    () => [...new Set([currentYear, ...cotisations.items.map((item) => item.year)])].sort((a, b) => b - a),
    [cotisations.items],
  );
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");
    return cotisations.items
      .filter((item) => {
        const matchesQuery = !query || `${item.memberName} ${item.memberId}`.toLocaleLowerCase("fr").includes(query);
        const matchesYear = !yearFilter || String(item.year) === yearFilter;
        const matchesStatus = !statusFilter || item.status === statusFilter;
        return matchesQuery && matchesYear && matchesStatus;
      })
      .sort((a, b) => b.year - a.year || a.memberName.localeCompare(b.memberName, "fr"));
  }, [cotisations.items, search, statusFilter, yearFilter]);

  const selectedYear = cotisations.items.filter((item) => !yearFilter || String(item.year) === yearFilter);
  const settledAmount = selectedYear.reduce((sum, item) => sum + item.amountPaid, 0);
  const remainingAmount = selectedYear.reduce((sum, item) => sum + item.balance, 0);
  const settledCount = selectedYear.filter((item) => item.status === "paid" || item.status === "waived").length;

  function openPayment(cotisation: MemberCotisation) {
    setPaymentFor(cotisation);
    setPaymentForm({ ...emptyPaymentForm(), amount: String(cotisation.balance) });
  }

  async function saveCotisation() {
    if (!createForm.memberId || !createForm.amountDue || Number(createForm.amountDue) <= 0) {
      toast.error("Informations manquantes", "Sélectionnez le membre et indiquez le montant dû.");
      return;
    }
    const member = members.items.find((item) => item.id === createForm.memberId);
    if (!member) {
      toast.error("Membre introuvable", "Actualisez la page puis recommencez.");
      return;
    }
    setSaving(true);
    try {
      cotisations.create({
        memberId: member.id,
        memberName: `${member.firstName} ${member.lastName}`.trim(),
        year: Number(createForm.year),
        amountDue: Number(createForm.amountDue),
        amountPaid: 0,
        balance: Number(createForm.amountDue),
        status: createForm.waived ? "waived" : "unpaid",
        waived: createForm.waived,
        note: createForm.note.trim(),
        payments: [],
        createdAt: new Date().toISOString(),
      });
      setCreateOpen(false);
      setCreateForm(emptyCotisationForm());
      toast.success("Cotisation créée", `Cotisation ${createForm.year} enregistrée pour ${member.firstName} ${member.lastName}.`);
    } catch (error) {
      toast.error("Création impossible", error instanceof Error ? error.message : "Le serveur a refusé la cotisation.");
    } finally {
      setSaving(false);
    }
  }

  async function savePayment() {
    if (!paymentFor) return;
    const amount = Number(paymentForm.amount);
    if (!amount || amount <= 0 || !paymentForm.paidAt) {
      toast.error("Informations manquantes", "Indiquez un montant positif et la date du règlement.");
      return;
    }
    setSaving(true);
    try {
      await api.addCotisationPayment(paymentFor.id, {
        amount,
        paidAt: paymentForm.paidAt,
        method: paymentForm.method,
        reference: paymentForm.reference.trim(),
        note: paymentForm.note.trim(),
      });
      await refreshData();
      setPaymentFor(null);
      toast.success("Règlement enregistré", "Le solde et l'historique de cotisation ont été actualisés.");
    } catch (error) {
      toast.error(
        "Règlement impossible",
        error instanceof ApiError ? error.message : "Le serveur n'a pas pu enregistrer le règlement.",
      );
    } finally {
      setSaving(false);
    }
  }

  const currentHistory = historyFor
    ? cotisations.items.find((item) => item.id === historyFor.id) ?? historyFor
    : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cotisations"
        description="Suivez les cotisations annuelles de chaque membre, les règlements reçus et les soldes restant dus. Aucun paiement n'est débité en ligne."
        actions={
          <Button variant="gold" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Nouvelle cotisation
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Coins className="h-5 w-5" /></span>
          <div><p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Enregistré · {yearFilter || "toutes années"}</p><p className="mt-1 text-lg font-semibold text-ink-900">{formatCurrency(settledAmount)}</p></div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700"><Clock3 className="h-5 w-5" /></span>
          <div><p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Solde à recevoir</p><p className="mt-1 text-lg font-semibold text-ink-900">{formatCurrency(remainingAmount)}</p></div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><CheckCircle2 className="h-5 w-5" /></span>
          <div><p className="text-[10px] font-semibold uppercase tracking-wider text-ink-400">Soldées / exonérées</p><p className="mt-1 text-lg font-semibold text-ink-900">{settledCount} / {selectedYear.length}</p></div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-ink-100 p-4 lg:flex-row lg:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un membre…" className="lg:max-w-sm" />
          <div className="grid flex-1 grid-cols-2 gap-2 sm:flex sm:justify-end">
            <Select aria-label="Filtrer par année" value={yearFilter} onChange={(event) => setYearFilter(event.target.value)} options={[{ value: "", label: "Toutes les années" }, ...years.map((year) => ({ value: String(year), label: String(year) }))]} className="w-full sm:w-[150px]" />
            <Select aria-label="Filtrer par statut" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} options={[{ value: "", label: "Tous les statuts" }, ...Object.entries(statusLabels).map(([value, label]) => ({ value, label }))]} className="w-full sm:w-[170px]" />
            {search || statusFilter ? <Button variant="ghost" onClick={() => { setSearch(""); setStatusFilter(""); }} className="col-span-2 sm:col-auto"><SearchX className="h-4 w-4" />Réinitialiser</Button> : null}
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <UsersRound className="mx-auto h-8 w-8 text-ink-300" />
            <p className="mt-3 text-sm font-medium text-ink-700">Aucune cotisation pour ces filtres</p>
            <p className="mt-1 text-xs text-ink-400">Créez une cotisation annuelle pour commencer le suivi.</p>
          </div>
        ) : (
          <div className="divide-y divide-ink-100">
            {filtered.map((item) => (
              <div key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink-900">{item.memberName}</p>
                  <p className="mt-1 text-[10px] text-ink-400">Cotisation {item.year}{item.waived ? " · exonération enregistrée" : ""}</p>
                </div>
                <div className="grid grid-cols-3 gap-4 text-right sm:min-w-[360px]">
                  <div><p className="text-[9px] uppercase text-ink-400">Dû</p><p className="mt-1 text-[11px] font-medium text-ink-700">{formatCurrency(item.amountDue)}</p></div>
                  <div><p className="text-[9px] uppercase text-ink-400">Réglé</p><p className="mt-1 text-[11px] font-medium text-ink-700">{formatCurrency(item.amountPaid)}</p></div>
                  <div><p className="text-[9px] uppercase text-ink-400">Solde</p><p className="mt-1 text-[11px] font-semibold text-ink-900">{formatCurrency(item.balance)}</p></div>
                </div>
                <div className="flex items-center justify-end gap-2 sm:min-w-[180px]">
                  <Badge tone={statusTones[item.status]} dot>{statusLabels[item.status]}</Badge>
                  <button type="button" onClick={() => setHistoryFor(item)} aria-label={`Historique de ${item.memberName}`} title="Historique" className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-400 transition hover:bg-ink-100 hover:text-ink-700"><History className="h-4 w-4" /></button>
                  {!item.waived && item.balance > 0 ? <Button variant="outline" size="sm" onClick={() => openPayment(item)}>Enregistrer un règlement</Button> : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Créer une cotisation annuelle" description="Le montant est défini pour cette membre et cette année ; aucun tarif n'est présumé." footer={<><Button variant="outline" onClick={() => setCreateOpen(false)}>Annuler</Button><Button variant="gold" onClick={() => void saveCotisation()} loading={saving}>Créer la cotisation</Button></>}>
        <div className="space-y-4">
          <Select label="Membre" required value={createForm.memberId} onChange={(event) => setCreateForm((form) => ({ ...form, memberId: event.target.value }))} placeholder="Sélectionner un membre" options={[...members.items].sort((a,b)=>`${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`,"fr")).map((member) => ({ value: member.id, label: `${member.firstName} ${member.lastName} — ${member.company}` }))} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Année" type="number" min={2000} max={2200} required value={createForm.year} onChange={(event) => setCreateForm((form) => ({ ...form, year: event.target.value }))} />
            <Input label="Montant dû (FCFA)" type="number" min={1} step={1} required disabled={createForm.waived} value={createForm.amountDue} onChange={(event) => setCreateForm((form) => ({ ...form, amountDue: event.target.value }))} />
          </div>
          <label className="flex items-start gap-2 rounded-lg border border-ink-100 bg-ink-50/60 p-3 text-xs text-ink-600"><input type="checkbox" checked={createForm.waived} onChange={(event) => setCreateForm((form) => ({ ...form, waived: event.target.checked }))} className="mt-0.5" />Exonérer cette membre de la cotisation pour l'année sélectionnée.</label>
          <Textarea label="Note (facultatif)" value={createForm.note} onChange={(event) => setCreateForm((form) => ({ ...form, note: event.target.value }))} maxLength={2000} />
        </div>
      </Modal>

      <Modal open={Boolean(paymentFor)} onClose={() => setPaymentFor(null)} title="Enregistrer un règlement" description={paymentFor ? `${paymentFor.memberName} · cotisation ${paymentFor.year} · solde ${formatCurrency(paymentFor.balance)}` : undefined} footer={<><Button variant="outline" onClick={() => setPaymentFor(null)}>Annuler</Button><Button variant="gold" onClick={() => void savePayment()} loading={saving}>Enregistrer le règlement</Button></>}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2"><Input label="Montant reçu (FCFA)" type="number" min={1} max={paymentFor?.balance} step={1} required value={paymentForm.amount} onChange={(event) => setPaymentForm((form) => ({ ...form, amount: event.target.value }))} /><Input label="Date du règlement" type="date" required value={paymentForm.paidAt} onChange={(event) => setPaymentForm((form) => ({ ...form, paidAt: event.target.value }))} /></div>
          <Select label="Mode de règlement" value={paymentForm.method} onChange={(event) => setPaymentForm((form) => ({ ...form, method: event.target.value as CotisationPaymentMethod }))} options={paymentMethods} />
          <Input label="Référence (facultatif)" value={paymentForm.reference} onChange={(event) => setPaymentForm((form) => ({ ...form, reference: event.target.value }))} maxLength={120} />
          <Textarea label="Note (facultatif)" value={paymentForm.note} onChange={(event) => setPaymentForm((form) => ({ ...form, note: event.target.value }))} maxLength={2000} />
        </div>
      </Modal>

      <Modal open={Boolean(currentHistory)} onClose={() => setHistoryFor(null)} title="Historique de cotisation" description={currentHistory ? `${currentHistory.memberName} · ${currentHistory.year}` : undefined}>
        {currentHistory ? <div className="space-y-3"><div className="grid grid-cols-3 gap-3 rounded-lg bg-ink-50 p-3 text-center text-xs"><div><p className="text-ink-400">Dû</p><p className="mt-1 font-semibold">{formatCurrency(currentHistory.amountDue)}</p></div><div><p className="text-ink-400">Réglé</p><p className="mt-1 font-semibold">{formatCurrency(currentHistory.amountPaid)}</p></div><div><p className="text-ink-400">Solde</p><p className="mt-1 font-semibold">{formatCurrency(currentHistory.balance)}</p></div></div>{currentHistory.payments.length ? currentHistory.payments.map((payment) => <div key={payment.id} className="flex items-start justify-between gap-3 border-b border-ink-100 py-3 last:border-0"><div><p className="text-xs font-semibold text-ink-800">{formatCurrency(payment.amount)} · {paymentMethods.find((method) => method.value === payment.method)?.label}</p><p className="mt-1 text-[10px] text-ink-400">{formatDateShort(payment.paidAt)}{payment.reference ? ` · ${payment.reference}` : ""}</p>{payment.note ? <p className="mt-1 text-[10px] text-ink-500">{payment.note}</p> : null}</div><span className="text-[9px] text-ink-400">{payment.recordedByName}</span></div>) : <p className="py-6 text-center text-xs text-ink-400">Aucun règlement enregistré.</p>}</div> : null}
      </Modal>
    </div>
  );
}
