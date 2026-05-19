import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { getLoggedUser } from "../../lib/auth";
import { listarAnimais } from "../../services/animalService";
import {
  atualizarCobertura,
  buscarCobertura,
  criarCobertura,
  type TipoProcedimentoCobertura,
  type TipoSemen,
} from "../../services/coberturas";
import { listarPropriedades, type Propriedade } from "../../services/propriedades";
import type { Animal } from "../../types/api";
import { formatTipoProcedimento, formatTipoSemen } from "../../utils/formatters";

interface CoberturaForm {
  doadoraAnimalId: string;
  produtorAnimalId: string;
  propriedadeId: string;
  tipoProcedimento: "" | TipoProcedimentoCobertura;
  tipoSemen: "" | TipoSemen;
  dataHora: string;
  observacoes: string;
}

const INITIAL_FORM: CoberturaForm = {
  doadoraAnimalId: "",
  produtorAnimalId: "",
  propriedadeId: "",
  tipoProcedimento: "",
  tipoSemen: "",
  dataHora: "",
  observacoes: "",
};

const TIPO_PROCEDIMENTO_OPTIONS: { value: TipoProcedimentoCobertura; label: string }[] = [
  { value: "MONTA_NATURAL", label: formatTipoProcedimento("MONTA_NATURAL") },
  { value: "IA", label: formatTipoProcedimento("IA") },
  { value: "TE", label: formatTipoProcedimento("TE") },
  { value: "ICSI", label: formatTipoProcedimento("ICSI") },
];

const TIPO_SEMEN_OPTIONS: { value: TipoSemen; label: string }[] = [
  { value: "FRESCO", label: formatTipoSemen("FRESCO") },
  { value: "RESFRIADO", label: formatTipoSemen("RESFRIADO") },
  { value: "CONGELADO", label: formatTipoSemen("CONGELADO") },
];

const inputClass =
  "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function NovaCobertura() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const usuarioLogado = getLoggedUser();
  const [form, setForm] = useState<CoberturaForm>(INITIAL_FORM);
  const [animais, setAnimais] = useState<Animal[]>([]);
  const [propriedades, setPropriedades] = useState<Propriedade[]>([]);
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
        const [animaisData, propriedadesData, coberturaData] = await Promise.all([
          listarAnimais(),
          listarPropriedades(),
          id ? buscarCobertura(id) : Promise.resolve(null),
        ]);

        if (!isMounted) return;
        setAnimais(animaisData);
        setPropriedades(propriedadesData);

        if (coberturaData) {
          setForm({
            doadoraAnimalId: String(coberturaData.doadoraAnimalId ?? getNestedId(coberturaData.doadoraAnimal) ?? ""),
            produtorAnimalId: String(coberturaData.produtorAnimalId ?? getNestedId(coberturaData.produtorAnimal) ?? ""),
            propriedadeId: String(coberturaData.propriedadeId ?? getNestedId(coberturaData.propriedade) ?? ""),
            tipoProcedimento: coberturaData.tipoProcedimento ?? "",
            tipoSemen: coberturaData.tipoSemen ?? "",
            dataHora: toDatetimeLocal(coberturaData.dataHora),
            observacoes: coberturaData.observacoes ?? "",
          });
        }
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar os dados da cobertura.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void carregarDados();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const doadoras = useMemo(() => animais.filter((animal) => animal.categoria === "EGUA" || animal.categoria === "RECEPTORA"), [animais]);
  const produtores = useMemo(() => animais.filter((animal) => animal.categoria === "GARANHAO"), [animais]);
  const semenDisabled = form.tipoProcedimento === "MONTA_NATURAL";

  const updateForm = (field: keyof CoberturaForm, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
      ...(field === "tipoProcedimento" && value === "MONTA_NATURAL" ? { tipoSemen: "" } : {}),
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const tipoProcedimento = requireTipoProcedimento(form.tipoProcedimento);
      const tipoSemen = buildTipoSemen(tipoProcedimento, form.tipoSemen);
      const commonPayload = {
        tipoProcedimento,
        tipoSemen,
        dataHora: parseLocalDateTime(form.dataHora),
        observacoes: form.observacoes,
      };

      if (isEditing && id) {
        await atualizarCobertura(id, commonPayload);
        setSuccessMsg("Cobertura atualizada com sucesso.");
        window.setTimeout(() => navigate("/reproducao/coberturas"), 900);
        return;
      }

      await criarCobertura({
        doadoraAnimalId: requireNumber(form.doadoraAnimalId, "Selecione a doadora."),
        produtorAnimalId: requireNumber(form.produtorAnimalId, "Selecione o produtor."),
        propriedadeId: requireNumber(form.propriedadeId, "Selecione a propriedade."),
        ...commonPayload,
      });
      setSuccessMsg("Cobertura cadastrada com sucesso.");
      window.setTimeout(() => navigate("/reproducao/coberturas"), 900);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel salvar a cobertura.");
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
        <h1 className="text-2xl font-bold text-brand-blue">{isEditing ? "Editar Cobertura / Inseminacao" : "Nova Cobertura / Inseminacao"}</h1>
        <p className="mt-1 text-sm text-neutral-500">Registro de IA, TE, ICSI ou monta natural.</p>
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
          <h2 className="text-lg font-semibold text-brand-blue">Animais e Propriedade</h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Select id="doadora" label="Doadora" value={form.doadoraAnimalId} onChange={(value) => updateForm("doadoraAnimalId", value)} required disabled={isLoading || isEditing}>
              <option value="">{isLoading ? "Carregando..." : "Selecione a doadora..."}</option>
              {doadoras.map((animal) => <option key={animal.id} value={animal.id}>{animal.nome || animal.identificacao}</option>)}
            </Select>

            <Select id="produtor" label="Produtor" value={form.produtorAnimalId} onChange={(value) => updateForm("produtorAnimalId", value)} required disabled={isLoading || isEditing}>
              <option value="">{isLoading ? "Carregando..." : "Selecione o produtor..."}</option>
              {produtores.map((animal) => <option key={animal.id} value={animal.id}>{animal.nome || animal.identificacao}</option>)}
            </Select>

            <Select id="propriedade" label="Propriedade" value={form.propriedadeId} onChange={(value) => updateForm("propriedadeId", value)} required disabled={isLoading || isEditing}>
              <option value="">{isLoading ? "Carregando..." : "Selecione a propriedade..."}</option>
              {propriedades.map((propriedade) => <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>)}
            </Select>

            <div className="space-y-1.5">
              <label htmlFor="veterinario" className="block text-sm font-semibold text-neutral-700">Veterinario Responsavel</label>
              <input id="veterinario" type="text" value={usuarioLogado?.nome ?? usuarioLogado?.email ?? "Usuario logado"} disabled className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-4 py-2.5 text-sm text-gray-500 outline-none" />
            </div>
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Procedimento</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Input id="dataHora" label="Data e Hora" type="datetime-local" value={form.dataHora} onChange={(value) => updateForm("dataHora", value)} required />

            <Select id="tipoProcedimento" label="Tipo Procedimento" value={form.tipoProcedimento} onChange={(value) => updateForm("tipoProcedimento", value)} required>
              <option value="">Selecione...</option>
              {TIPO_PROCEDIMENTO_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>

            <Select id="tipoSemen" label="Tipo Semen" value={semenDisabled ? "" : form.tipoSemen} onChange={(value) => updateForm("tipoSemen", value)} required={!semenDisabled} disabled={semenDisabled}>
              <option value="">{semenDisabled ? "Nao se aplica" : "Selecione..."}</option>
              {TIPO_SEMEN_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Observacoes</h2>
          <Textarea id="observacoes" label="Observacoes" value={form.observacoes} onChange={(value) => updateForm("observacoes", value)} rows={4} />
        </div>

        <div className="flex items-center justify-end gap-4 rounded-b-xl bg-neutral-50 px-6 py-4">
          <button type="button" onClick={() => navigate(-1)} className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100">
            Cancelar
          </button>
          <button type="submit" disabled={isSaving || isLoading} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 disabled:opacity-70">
            <Save className="h-4 w-4" />
            {isSaving ? "Salvando..." : "Salvar Cobertura"}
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

function requireTipoProcedimento(value: "" | TipoProcedimentoCobertura): TipoProcedimentoCobertura {
  if (!value) throw new Error("Selecione o tipo de procedimento.");
  return value;
}

function buildTipoSemen(tipoProcedimento: TipoProcedimentoCobertura, tipoSemen: "" | TipoSemen) {
  if (tipoProcedimento === "MONTA_NATURAL") return null;
  if (!tipoSemen) throw new Error("Selecione o tipo de semen para IA, TE ou ICSI.");
  return tipoSemen;
}

function parseLocalDateTime(value: string) {
  if (!value) throw new Error("Informe data e hora da cobertura.");
  return value.length === 16 ? `${value}:00` : value;
}

function toDatetimeLocal(value?: string) {
  if (!value) return "";
  return value.slice(0, 16);
}

function getNestedId(value: unknown) {
  if (value && typeof value === "object") {
    const id = (value as { id?: unknown }).id;
    return typeof id === "number" ? id : undefined;
  }

  return undefined;
}

function Input({ id, label, value, onChange, type = "text", required = false }: { id: string; label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
      <input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} className={inputClass} />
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
