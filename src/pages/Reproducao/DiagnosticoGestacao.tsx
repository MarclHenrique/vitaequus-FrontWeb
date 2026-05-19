import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { getLoggedUser } from "../../lib/auth";
import { listarCoberturas, type Cobertura } from "../../services/coberturas";
import {
  atualizarResultadoGestacao,
  buscarGestacao,
  criarGestacao,
  type ResultadoGestacao,
} from "../../services/gestacoes";
import { formatResultadoGestacao } from "../../utils/formatters";

interface DiagnosticoForm {
  coberturaId: string;
  dataDiagnosticoInicial: string;
  resultado: "" | ResultadoGestacao;
  dataPrevisaoParto: string;
  observacoes: string;
}

const INITIAL_FORM: DiagnosticoForm = {
  coberturaId: "",
  dataDiagnosticoInicial: "",
  resultado: "",
  dataPrevisaoParto: "",
  observacoes: "",
};

const RESULTADO_OPTIONS: { value: ResultadoGestacao; label: string }[] = [
  { value: "PRENHE", label: formatResultadoGestacao("PRENHE") },
  { value: "VAZIA", label: formatResultadoGestacao("VAZIA") },
  { value: "REABSORCAO", label: formatResultadoGestacao("REABSORCAO") },
  { value: "ABORTO", label: formatResultadoGestacao("ABORTO") },
];

const inputClass =
  "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function DiagnosticoGestacao() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isUpdatingResult = Boolean(id);
  const usuarioLogado = getLoggedUser();
  const [form, setForm] = useState<DiagnosticoForm>(INITIAL_FORM);
  const [coberturas, setCoberturas] = useState<Cobertura[]>([]);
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
        const [coberturasData, gestacaoData] = await Promise.all([
          listarCoberturas(),
          id ? buscarGestacao(id) : Promise.resolve(null),
        ]);

        if (!isMounted) return;
        setCoberturas(coberturasData);

        if (gestacaoData) {
          setForm({
            coberturaId: String(gestacaoData.coberturaId ?? getNestedId(gestacaoData.cobertura) ?? ""),
            dataDiagnosticoInicial: gestacaoData.dataDiagnosticoInicial ?? "",
            resultado: gestacaoData.resultado ?? "",
            dataPrevisaoParto: gestacaoData.dataPrevisaoParto ?? "",
            observacoes: gestacaoData.observacoes ?? "",
          });
        }
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar os dados do diagnostico.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void carregarDados();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const coberturaSelecionada = useMemo(() => coberturas.find((item) => String(item.id) === form.coberturaId), [coberturas, form.coberturaId]);
  const isPrenhe = form.resultado === "PRENHE";

  const updateForm = (field: keyof DiagnosticoForm, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
      ...(field === "resultado" && value !== "PRENHE" ? { dataPrevisaoParto: "" } : {}),
    }));
  };

  const handleCoberturaChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      coberturaId: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const resultado = requireResultado(form.resultado);

      if (isUpdatingResult && id) {
        await atualizarResultadoGestacao(id, {
          resultado,
          observacoes: form.observacoes,
        });
        setSuccessMsg("Resultado da gestacao atualizado com sucesso.");
        window.setTimeout(() => navigate("/reproducao/gestacoes"), 900);
        return;
      }

      await criarGestacao({
        coberturaId: requireNumber(form.coberturaId, "Selecione a cobertura de referencia."),
        dataDiagnosticoInicial: requireDate(form.dataDiagnosticoInicial, "Informe a data do diagnostico inicial."),
        resultado,
        dataPrevisaoParto: resultado === "PRENHE" ? form.dataPrevisaoParto || null : null,
        observacoes: form.observacoes,
      });
      setSuccessMsg("Diagnostico de gestacao cadastrado com sucesso.");
      window.setTimeout(() => navigate("/reproducao/gestacoes"), 900);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel salvar o diagnostico de gestacao.");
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
        <h1 className="text-2xl font-bold text-brand-blue">{isUpdatingResult ? "Atualizar Resultado da Gestacao" : "Diagnostico de Gestacao"}</h1>
        <p className="mt-1 text-sm text-neutral-500">Confirmacao de prenhez e acompanhamento do desenvolvimento embrionario.</p>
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
          <h2 className="text-lg font-semibold text-brand-blue">Historico Base</h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Select id="cobertura" label="Cobertura de Referencia" value={form.coberturaId} onChange={handleCoberturaChange} required disabled={isLoading || isUpdatingResult}>
              <option value="">{isLoading ? "Carregando..." : "Selecione a cobertura..."}</option>
              {coberturas.map((cobertura) => <option key={cobertura.id} value={cobertura.id}>{formatCoberturaLabel(cobertura)}</option>)}
            </Select>

            <ReadonlyInput id="doadora" label="Egua (Receptora / Doadora)" value={getCoberturaDoadoraNome(coberturaSelecionada)} />
            <ReadonlyInput id="propriedade" label="Propriedade" value={getCoberturaPropriedadeNome(coberturaSelecionada)} />
            <ReadonlyInput id="dataCobertura" label="Data/Hora da Cobertura" value={formatDateTime(coberturaSelecionada?.dataHora)} />

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="veterinario" className="block text-sm font-semibold text-neutral-700">Veterinario Responsavel</label>
              <input id="veterinario" type="text" value={usuarioLogado?.nome ?? usuarioLogado?.email ?? "Usuario logado"} disabled className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-4 py-2.5 text-sm text-gray-500 outline-none" />
            </div>
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Resultado do Diagnostico</h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input id="dataDiagnosticoInicial" label="Data do Diagnostico Inicial" type="date" value={form.dataDiagnosticoInicial} onChange={(value) => updateForm("dataDiagnosticoInicial", value)} required disabled={isUpdatingResult} />

            <Select id="resultado" label="Resultado (Status)" value={form.resultado} onChange={(value) => updateForm("resultado", value)} required>
              <option value="">Selecione...</option>
              {RESULTADO_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>
          </div>

          {isPrenhe && !isUpdatingResult && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4">
              <Input id="dataPrevisaoParto" label="Data Previsao de Parto" type="date" value={form.dataPrevisaoParto} onChange={(value) => updateForm("dataPrevisaoParto", value)} />
            </div>
          )}
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Conduta e Observacoes</h2>
          <Textarea id="observacoes" label="Observacoes Ultrassonograficas" value={form.observacoes} onChange={(value) => updateForm("observacoes", value)} rows={4} />
        </div>

        <div className="flex items-center justify-end gap-4 rounded-b-xl bg-neutral-50 px-6 py-4">
          <button type="button" onClick={() => navigate(-1)} className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100">
            Cancelar
          </button>
          <button type="submit" disabled={isSaving || isLoading} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 disabled:opacity-70">
            <Save className="h-4 w-4" />
            {isSaving ? "Salvando..." : "Salvar Diagnostico"}
          </button>
        </div>
      </form>
    </div>
  );
}

function requireNumber(value: string, message: string) {
  if (!value) throw new Error(message);
  return Number(value);
}

function requireResultado(value: "" | ResultadoGestacao): ResultadoGestacao {
  if (!value) throw new Error("Selecione o resultado da gestacao.");
  return value;
}

function requireDate(value: string, message: string) {
  if (!value) throw new Error(message);
  return value;
}

function getNestedId(value: unknown) {
  if (value && typeof value === "object") {
    const id = (value as { id?: unknown }).id;
    return typeof id === "number" ? id : undefined;
  }

  return undefined;
}

function formatCoberturaLabel(cobertura: Cobertura) {
  const doadora = getCoberturaDoadoraNome(cobertura) || `Cobertura #${cobertura.id}`;
  return `${doadora} - ${formatDateTime(cobertura.dataHora)}`;
}

function getCoberturaDoadoraNome(cobertura?: Cobertura) {
  if (!cobertura) return "";
  if (cobertura.doadoraNome) return cobertura.doadoraNome;
  if (typeof cobertura.doadoraAnimal === "string") return cobertura.doadoraAnimal;
  if (typeof cobertura.doadoraAnimal === "object" && cobertura.doadoraAnimal?.nome) return cobertura.doadoraAnimal.nome;
  if (typeof cobertura.doadoraAnimal === "object" && cobertura.doadoraAnimal?.identificacao) return cobertura.doadoraAnimal.identificacao;
  return cobertura.doadoraAnimalId ? `Animal #${cobertura.doadoraAnimalId}` : "";
}

function getCoberturaPropriedadeNome(cobertura?: Cobertura) {
  if (!cobertura) return "";
  if (cobertura.propriedadeNome) return cobertura.propriedadeNome;
  if (typeof cobertura.propriedade === "string") return cobertura.propriedade;
  if (typeof cobertura.propriedade === "object" && cobertura.propriedade?.nome) return cobertura.propriedade.nome;
  return "";
}

function formatDateTime(value?: string) {
  if (!value) return "Data nao informada";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.replace("T", " ");
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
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

function ReadonlyInput({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
      <input id={id} type="text" value={value || "Selecione uma cobertura"} disabled className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-4 py-2.5 text-sm text-gray-500 outline-none" />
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
