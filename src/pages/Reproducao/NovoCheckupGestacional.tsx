import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Save } from "lucide-react";
import { getLoggedUser } from "../../lib/auth";
import {
  atualizarCheckupGestacional,
  atualizarCheckupGestacao,
  criarCheckupGestacao,
  listarCheckupsGestacao,
  listarGestacoes,
  type CheckupGestacional,
  type Gestacao,
  type ResultadoGestacao,
} from "../../services/gestacoes";
import { formatResultadoGestacao } from "../../utils/formatters";

interface CheckupForm {
  gestacaoId: string;
  dataHora: string;
  resultado: string;
  observacoes: string;
}

const INITIAL_FORM: CheckupForm = {
  gestacaoId: "",
  dataHora: "",
  resultado: "",
  observacoes: "",
};

export const RESULTADO_LABEL: Record<ResultadoGestacao, string> = {
  PRENHE: "Prenhe",
  VAZIA: "Vazia",
  REABSORCAO: "Reabsorção",
  ABORTO: "Aborto",
};

const inputClass =
  "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function NovoCheckupGestacional() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { gestacaoId: gestacaoIdParam, checkupId } = useParams<{ gestacaoId: string; checkupId: string }>();
  const isEditing = Boolean(checkupId);
  const usuarioLogado = getLoggedUser();
  const stateGestacaoId = getStateGestacaoId(location.state);
  const stateCheckup = getStateCheckup(location.state);
  const [form, setForm] = useState<CheckupForm>({ ...INITIAL_FORM, gestacaoId: gestacaoIdParam ?? stateGestacaoId ?? "" });
  const [gestacoes, setGestacoes] = useState<Gestacao[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function carregarDados() {
      setIsLoading(true);
      setErrorMsg("");

      try {
        const gestacoesData = isEditing
          ? await listarGestacoes()
          : await listarGestacoes({ resultado: "PRENHE", status: "EM_ANDAMENTO" });
        let checkupData: CheckupGestacional | null = null;

        if (gestacaoIdParam && checkupId) {
          const checkups = await listarCheckupsGestacao(gestacaoIdParam);
          checkupData = checkups.find((item) => String(item.id) === checkupId) ?? null;
        } else if (checkupId && stateCheckup && String(stateCheckup.id) === checkupId) {
          checkupData = stateCheckup;
        }

        if (!isMounted) return;
        setGestacoes(gestacoesData);

        if (checkupData) {
          setForm({
            gestacaoId: gestacaoIdParam ?? String(checkupData.gestacaoId ?? ""),
            dataHora: toDatetimeLocal(checkupData.dataHora),
            resultado: checkupData.resultado ?? "",
            observacoes: checkupData.observacoes ?? "",
          });
        }
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Não foi possível carregar os dados do check-up.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void carregarDados();
    return () => {
      isMounted = false;
    };
  }, [gestacaoIdParam, checkupId, isEditing, stateCheckup]);

  const updateForm = (field: keyof CheckupForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      if (isEditing && checkupId) {
        const payload = {
          resultado: requireText(form.resultado, "Informe o resultado do check-up."),
          observacoes: form.observacoes,
        };

        try {
          await atualizarCheckupGestacional(checkupId, payload);
        } catch (error) {
          if (!gestacaoIdParam) throw error;
          await atualizarCheckupGestacao(gestacaoIdParam, checkupId, payload);
        }

        await queryClient.invalidateQueries({ queryKey: ["checkups-gestacionais"] });
        if (gestacaoIdParam) await queryClient.invalidateQueries({ queryKey: ["gestacoes", gestacaoIdParam, "checkups"] });
        setSuccessMsg("Check-up atualizado com sucesso.");
        window.setTimeout(() => navigate(gestacaoIdParam ? `/reproducao/gestacoes/${gestacaoIdParam}` : "/reproducao/checkups"), 900);
        return;
      }

      const gestacaoId = requireText(form.gestacaoId, "Selecione a gestação.");
      await criarCheckupGestacao(gestacaoId, {
        dataHora: parseLocalDateTime(form.dataHora),
        resultado: requireText(form.resultado, "Informe o resultado do check-up."),
        observacoes: form.observacoes,
      });
      setSuccessMsg("Check-up gestacional cadastrado com sucesso.");
      window.setTimeout(() => navigate(`/reproducao/gestacoes/${gestacaoId}`), 900);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Não foi possível salvar o check-up gestacional.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-brand-blue">
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      <div>
        <h1 className="text-2xl font-bold text-brand-blue">{isEditing ? "Editar Check-up Gestacional" : "Novo Check-up Gestacional"}</h1>
        <p className="mt-1 text-sm text-neutral-500">Registre os ultrassons de acompanhamento (ex: 30, 45, 60 dias).</p>
      </div>

      {(successMsg || errorMsg || isLoading) && (
        <div className="mx-auto max-w-4xl space-y-2">
          {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando dados...</div>}
          {successMsg && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{successMsg}</div>}
          {errorMsg && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mx-auto max-w-4xl rounded-xl border border-neutral-200 bg-white shadow-sm">
        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Identificação</h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Select id="gestacao" label="Gestação em Andamento" value={form.gestacaoId} onChange={(value) => updateForm("gestacaoId", value)} required disabled={isLoading || isEditing}>
              <option value="">{isLoading ? "Carregando..." : "Selecione a gestação..."}</option>
              {gestacoes.map((gestacao) => <option key={gestacao.id} value={gestacao.id}>{formatGestacaoLabel(gestacao)}</option>)}
            </Select>

            <Input id="dataHora" label="Data e Hora" type="datetime-local" value={form.dataHora} onChange={(value) => updateForm("dataHora", value)} required disabled={isEditing} />

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="veterinario" className="block text-sm font-semibold text-neutral-700">Veterinário Responsável</label>
              <input id="veterinario" type="text" value={usuarioLogado?.nome ?? usuarioLogado?.email ?? "Usuário logado"} disabled className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-4 py-2.5 text-sm text-gray-500 outline-none" />
            </div>
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Avaliação do Check-up</h2>
          <Input id="resultado" label="Resultado / Evolução" value={form.resultado} onChange={(value) => updateForm("resultado", value)} required />
          <Textarea id="observacoes" label="Observações Ultrassonográficas" value={form.observacoes} onChange={(value) => updateForm("observacoes", value)} rows={4} />
        </div>

        <div className="flex items-center justify-end gap-4 rounded-b-xl bg-neutral-50 px-6 py-4">
          <button type="button" onClick={() => navigate(-1)} className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100">
            Cancelar
          </button>
          <button type="submit" disabled={isSaving || isLoading} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 disabled:opacity-70">
            <Save className="h-4 w-4" />
            {isSaving ? "Salvando..." : "Salvar Check-up"}
          </button>
        </div>
      </form>
    </div>
  );
}

function getStateCheckup(state: unknown) {
  if (state && typeof state === "object") {
    const checkup = (state as { checkup?: unknown }).checkup;
    if (checkup && typeof checkup === "object" && typeof (checkup as { id?: unknown }).id === "number") {
      return checkup as CheckupGestacional;
    }
  }

  return null;
}

function getStateGestacaoId(state: unknown) {
  if (state && typeof state === "object") {
    const gestacaoId = (state as { gestacaoId?: unknown }).gestacaoId;
    return typeof gestacaoId === "number" || typeof gestacaoId === "string" ? String(gestacaoId) : "";
  }

  return "";
}

function requireText(value: string, message: string) {
  if (!value.trim()) throw new Error(message);
  return value;
}

function parseLocalDateTime(value: string) {
  if (!value) throw new Error("Informe data e hora do check-up.");
  return value.length === 16 ? `${value}:00` : value;
}

function toDatetimeLocal(value?: string) {
  if (!value) return "";
  return value.slice(0, 16);
}

function formatGestacaoLabel(gestacao: Gestacao) {
  const doadora = gestacao.doadoraNome || (typeof gestacao.doadora === "object" ? gestacao.doadora?.nome : gestacao.doadora) || `Gestacao #${gestacao.id}`;
  const resultado = formatResultadoGestacao(gestacao.resultado);
  return `${doadora} - ${resultado} - ${formatDate(gestacao.dataDiagnosticoInicial)}`;
}

function formatDate(value?: string | null) {
  if (!value) return "Data não informada";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(date);
}

function Input({ id, label, value, onChange, type = "text", required = false, disabled = false }: { id: string; label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; disabled?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
      <input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} disabled={disabled} className={inputClass} />
    </div>
  );
}

function Select({ id, label, value, onChange, children, required = false, disabled = false }: { id: string; label: string; value: string; onChange: (value: string) => void; children: React.ReactNode; required?: boolean; disabled?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} required={required} disabled={disabled} className={inputClass}>
        {children}
      </select>
    </div>
  );
}

function Textarea({ id, label, value, onChange, rows }: { id: string; label: string; value: string; onChange: (value: string) => void; rows: number }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
      <textarea id={id} rows={rows} value={value} onChange={(event) => onChange(event.target.value)} className="w-full resize-none rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
    </div>
  );
}
