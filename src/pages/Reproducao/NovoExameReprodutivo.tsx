import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { getLoggedUser } from "../../lib/auth";
import { listarAnimais } from "../../services/animalService";
import {
  atualizarExameReprodutivo,
  buscarExameReprodutivo,
  criarExameReprodutivo,
  type CorpoLuteo,
  type EdemaUterino,
} from "../../services/examesReprodutivos";
import { listarInsumos, type Insumo } from "../../services/insumos";
import { listarPropriedades, type Propriedade } from "../../services/propriedades";
import type { Animal } from "../../types/api";
import { formatCorpoLuteo, formatEdemaUterino } from "../../utils/formatters";

interface ExameForm {
  animalId: string;
  propriedadeId: string;
  dataHora: string;
  diametroFolicular: string;
  edemaUterino: "" | EdemaUterino;
  corpoLuteo: "" | CorpoLuteo;
  insumoId: string;
  observações: string;
}

const INITIAL_FORM: ExameForm = {
  animalId: "",
  propriedadeId: "",
  dataHora: "",
  diametroFolicular: "",
  edemaUterino: "",
  corpoLuteo: "",
  insumoId: "",
  observacoes: "",
};

const EDEMA_OPTIONS: { value: EdemaUterino; label: string }[] = [
  { value: "AUSENTE", label: formatEdemaUterino("AUSENTE") },
  { value: "GRAU_1", label: formatEdemaUterino("GRAU_1") },
  { value: "GRAU_2", label: formatEdemaUterino("GRAU_2") },
  { value: "GRAU_3", label: formatEdemaUterino("GRAU_3") },
  { value: "GRAU_4", label: formatEdemaUterino("GRAU_4") },
  { value: "GRAU_5", label: formatEdemaUterino("GRAU_5") },
];

const CORPO_LUTEO_OPTIONS: { value: CorpoLuteo; label: string }[] = [
  { value: "AUSENTE", label: formatCorpoLuteo("AUSENTE") },
  { value: "OVARIO_ESQUERDO", label: formatCorpoLuteo("OVARIO_ESQUERDO") },
  { value: "OVARIO_DIREITO", label: formatCorpoLuteo("OVARIO_DIREITO") },
  { value: "AMBOS", label: formatCorpoLuteo("AMBOS") },
];

const inputClass =
  "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function NovoExameReprodutivo() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const usuarioLogado = getLoggedUser();
  const [form, setForm] = useState<ExameForm>(INITIAL_FORM);
  const [animais, setAnimais] = useState<Animal[]>([]);
  const [propriedades, setPropriedades] = useState<Propriedade[]>([]);
  const [insumos, setInsumos] = useState<Insumo[]>([]);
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
        const [animaisData, propriedadesData, insumosData, exameData] = await Promise.all([
          listarAnimais(),
          listarPropriedades(),
          listarInsumos(),
          id ? buscarExameReprodutivo(id) : Promise.resolve(null),
        ]);

        if (!isMounted) return;
        setAnimais(animaisData);
        setPropriedades(propriedadesData);
        setInsumos(insumosData);

        if (exameData) {
          setForm({
            animalId: String(exameData.animalId ?? getNestedId(exameData.animal) ?? ""),
            propriedadeId: String(exameData.propriedadeId ?? getNestedId(exameData.propriedade) ?? ""),
            dataHora: toDatetimeLocal(exameData.dataHora),
            diametroFolicular: exameData.diametroFolicular != null ? String(exameData.diametroFolicular) : "",
            edemaUterino: exameData.edemaUterino ?? "",
            corpoLuteo: exameData.corpoLuteo ?? "",
            insumoId: exameData.insumoId != null ? String(exameData.insumoId) : "",
            observacoes: exameData.observacoes ?? "",
          });
        }
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Não foi possível carregar os dados do exame.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void carregarDados();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const updateForm = (field: keyof ExameForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const diametroFolicular = parseOptionalPositiveNumber(form.diametroFolicular);
      const commonPayload = {
        diametroFolicular,
        edemaUterino: form.edemaUterino || undefined,
        corpoLuteo: form.corpoLuteo || undefined,
        insumoId: form.insumoId ? Number(form.insumoId) : null,
        observacoes: form.observacoes,
      };

      if (isEditing && id) {
        await atualizarExameReprodutivo(id, commonPayload);
        setSuccessMsg("Exame reprodutivo atualizado com sucesso.");
        window.setTimeout(() => navigate("/reproducao/exames"), 900);
        return;
      }

      await criarExameReprodutivo({
        animalId: requireNumber(form.animalId, "Selecione o animal."),
        propriedadeId: requireNumber(form.propriedadeId, "Selecione a propriedade."),
        dataHora: parseLocalDateTime(form.dataHora),
        ...commonPayload,
      });
      setSuccessMsg("Exame reprodutivo cadastrado com sucesso.");
      window.setTimeout(() => navigate("/reproducao/exames"), 900);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Não foi possível salvar o exame reprodutivo.");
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
        <h1 className="text-2xl font-bold text-brand-blue">{isEditing ? "Editar Exame Reprodutivo" : "Novo Exame Reprodutivo"}</h1>
        <p className="mt-1 text-sm text-neutral-500">Monitoramento folicular e acompanhamento de ciclo.</p>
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
          <h2 className="text-lg font-semibold text-brand-blue">Dados Gerais</h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Select id="animal" label="Animal" value={form.animalId} onChange={(value) => updateForm("animalId", value)} required disabled={isLoading || isEditing}>
              <option value="">{isLoading ? "Carregando..." : "Selecione o animal..."}</option>
              {animais.map((animal) => <option key={animal.id} value={animal.id}>{animal.nome || animal.identificacao}</option>)}
            </Select>

            <Select id="propriedade" label="Propriedade" value={form.propriedadeId} onChange={(value) => updateForm("propriedadeId", value)} required disabled={isLoading || isEditing}>
              <option value="">{isLoading ? "Carregando..." : "Selecione a propriedade..."}</option>
              {propriedades.map((propriedade) => <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>)}
            </Select>

            <div className="space-y-1.5">
              <label htmlFor="veterinario" className="block text-sm font-semibold text-neutral-700">Veterinário Responsável</label>
              <input id="veterinario" type="text" value={usuarioLogado?.nome ?? usuarioLogado?.email ?? "Usuário logado"} disabled className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-4 py-2.5 text-sm text-gray-500 outline-none" />
            </div>

            <Input id="dataHora" label="Data e Hora" type="datetime-local" value={form.dataHora} onChange={(value) => updateForm("dataHora", value)} required disabled={isEditing} />
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Monitoramento Folicular</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Input id="diametroFolicular" label="Diâmetro Folicular" type="number" value={form.diametroFolicular} onChange={(value) => updateForm("diametroFolicular", value)} min="0" step="0.1" placeholder="Ex: 35" />

            <Select id="edemaUterino" label="Edema Uterino" value={form.edemaUterino} onChange={(value) => updateForm("edemaUterino", value)}>
              <option value="">Selecione...</option>
              {EDEMA_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>

            <Select id="corpoLuteo" label="Corpo Lúteo" value={form.corpoLuteo} onChange={(value) => updateForm("corpoLuteo", value)}>
              <option value="">Selecione...</option>
              {CORPO_LUTEO_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Insumos e Observações</h2>
          <Select id="insumo" label="Insumo opcional" value={form.insumoId} onChange={(value) => updateForm("insumoId", value)} disabled={isLoading}>
            <option value="">{isLoading ? "Carregando..." : "Nenhum"}</option>
            {insumos.map((insumo) => <option key={insumo.id} value={insumo.id}>{insumo.nomeComercial}</option>)}
          </Select>
          <Textarea id="observacoes" label="Observações" value={form.observacoes} onChange={(value) => updateForm("observacoes", value)} rows={4} />
        </div>

        <div className="flex items-center justify-end gap-4 rounded-b-xl bg-neutral-50 px-6 py-4">
          <button type="button" onClick={() => navigate(-1)} className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100">
            Cancelar
          </button>
          <button type="submit" disabled={isSaving || isLoading} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 disabled:opacity-70">
            <Save className="h-4 w-4" />
            {isSaving ? "Salvando..." : "Salvar Exame"}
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

function parseOptionalPositiveNumber(value: string) {
  if (!value) return undefined;
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) {
    throw new Error("Diâmetro folicular deve ser um número positivo.");
  }
  return number;
}

function parseLocalDateTime(value: string) {
  if (!value) throw new Error("Informe data e hora do exame.");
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

function Input({ id, label, value, onChange, type = "text", required = false, disabled = false, placeholder, min, step }: { id: string; label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; disabled?: boolean; placeholder?: string; min?: string; step?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
      <input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} disabled={disabled} placeholder={placeholder} min={min} step={step} className={inputClass} />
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
