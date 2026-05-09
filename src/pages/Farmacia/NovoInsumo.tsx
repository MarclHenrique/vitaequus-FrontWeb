import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, Trash2 } from "lucide-react";
import { listarFornecedores, type Fornecedor } from "../../services/fornecedores";
import {
  atualizarInsumo,
  cadastrarInsumo,
  excluirInsumo,
  obterInsumo,
  type InsumoPayload,
  type TipoInsumo,
  type UnidadeMedidaInsumo,
} from "../../services/insumos";

interface InsumoForm {
  nomeComercial: string;
  principioAtivo: string;
  tipo: "" | TipoInsumo;
  unidadeMedida: "" | UnidadeMedidaInsumo;
  estoqueAtual: string;
  estoqueMinimo: string;
  dataValidade: string;
  fornecedorId: string;
  observacoes: string;
}

const INITIAL_STATE: InsumoForm = {
  nomeComercial: "",
  principioAtivo: "",
  tipo: "",
  unidadeMedida: "",
  estoqueAtual: "",
  estoqueMinimo: "",
  dataValidade: "",
  fornecedorId: "",
  observacoes: "",
};

const TIPOS: { value: TipoInsumo; label: string }[] = [
  { value: "MEDICAMENTO", label: "Medicamento" },
  { value: "HORMONIO", label: "Hormonio" },
  { value: "VACINA", label: "Vacina" },
  { value: "VERMIFUGO", label: "Vermifugo" },
];

const UNIDADES: UnidadeMedidaInsumo[] = ["FRASCO", "ML", "CAIXA", "UNIDADE", "DOSE"];

const inputClass =
  "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function NovoInsumo() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const [form, setForm] = useState<InsumoForm>(INITIAL_STATE);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function carregarDados() {
      setIsLoading(true);
      setErrorMsg("");

      try {
        const [fornecedoresData, insumo] = await Promise.all([
          listarFornecedores(),
          id ? obterInsumo(id) : Promise.resolve(null),
        ]);

        if (!isMounted) return;
        setFornecedores(fornecedoresData);

        if (insumo) {
          setForm({
            nomeComercial: insumo.nomeComercial ?? "",
            principioAtivo: insumo.principioAtivo ?? "",
            tipo: insumo.tipo ?? "",
            unidadeMedida: insumo.unidadeMedida ?? "",
            estoqueAtual: String(insumo.estoqueAtual ?? ""),
            estoqueMinimo: String(insumo.estoqueMinimo ?? ""),
            dataValidade: formatDateToDisplay(insumo.dataValidade),
            fornecedorId: String(insumo.fornecedorId ?? insumo.fornecedor?.id ?? ""),
            observacoes: insumo.observacoes ?? "",
          });
        }
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar os dados do insumo.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void carregarDados();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const update = (field: keyof InsumoForm, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const payload = buildPayload(form);
      if (id) {
        await atualizarInsumo(id, payload);
        setSuccessMsg("Insumo atualizado com sucesso.");
      } else {
        await cadastrarInsumo(payload);
        setSuccessMsg("Insumo cadastrado com sucesso.");
        window.setTimeout(() => navigate("/farmacia"), 900);
      }
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel salvar o insumo.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm("Deseja realmente excluir este insumo?")) return;
    setIsDeleting(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      await excluirInsumo(id);
      navigate("/farmacia", { replace: true });
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel excluir o insumo.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-brand-blue">
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      <div>
        <h1 className="text-2xl font-bold text-brand-blue">{isEditing ? "Editar Insumo" : "Cadastrar Novo Insumo"}</h1>
        <p className="mt-1 text-sm text-neutral-500">Registre medicamentos, hormonios, vacinas e vermifugos.</p>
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
          <h2 className="text-lg font-semibold text-brand-blue">Identificacao</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input id="nomeComercial" label="Nome Comercial" value={form.nomeComercial} onChange={(value) => update("nomeComercial", value)} required placeholder="Ex: GnRH Forte" />
            <Input id="principioAtivo" label="Principio Ativo" value={form.principioAtivo} onChange={(value) => update("principioAtivo", value)} required placeholder="Ex: Gonadorelina" />
            <Select id="tipo" label="Tipo" value={form.tipo} onChange={(value) => update("tipo", value)} required>
              <option value="">Selecione...</option>
              {TIPOS.map((tipo) => <option key={tipo.value} value={tipo.value}>{tipo.label}</option>)}
            </Select>
            <Select id="unidadeMedida" label="Unidade de Medida" value={form.unidadeMedida} onChange={(value) => update("unidadeMedida", value)} required>
              <option value="">Selecione...</option>
              {UNIDADES.map((unidade) => <option key={unidade} value={unidade}>{unidade}</option>)}
            </Select>
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Controle de Estoque</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Input id="estoqueAtual" label="Estoque Atual" type="number" min="0" value={form.estoqueAtual} onChange={(value) => update("estoqueAtual", value)} required placeholder="25" />
            <Input id="estoqueMinimo" label="Estoque Minimo" type="number" min="0" value={form.estoqueMinimo} onChange={(value) => update("estoqueMinimo", value)} required placeholder="10" />
            <Input id="dataValidade" label="Data de Validade" value={form.dataValidade} onChange={(value) => update("dataValidade", value)} required placeholder="dd/mm/aaaa" />
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Fornecedor</h2>
          <Select id="fornecedorId" label="Fornecedor" value={form.fornecedorId} onChange={(value) => update("fornecedorId", value)} required disabled={isLoading}>
            <option value="">{isLoading ? "Carregando..." : "Selecione..."}</option>
            {fornecedores.map((fornecedor) => <option key={fornecedor.id} value={fornecedor.id}>{fornecedor.nome}</option>)}
          </Select>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Observacoes</h2>
          <div className="space-y-1.5">
            <label htmlFor="observacoes" className="block text-sm font-semibold text-neutral-700">Modo de Uso / Restricoes de Armazenamento</label>
            <textarea id="observacoes" rows={4} value={form.observacoes} onChange={(event) => update("observacoes", event.target.value)} placeholder="Ex: Manter refrigerado entre 2C e 8C" className="w-full resize-none rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-b-xl bg-neutral-50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          {isEditing ? (
            <button type="button" onClick={handleDelete} disabled={isDeleting || isLoading} className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 disabled:opacity-70">
              <Trash2 className="h-4 w-4" />
              {isDeleting ? "Excluindo..." : "Excluir"}
            </button>
          ) : <span />}

          <div className="flex items-center justify-end gap-4">
            <button type="button" onClick={() => navigate(-1)} className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100">
              Cancelar
            </button>
            <button type="submit" disabled={isSaving || isLoading} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 disabled:opacity-70">
              <Save className="h-4 w-4" />
              {isSaving ? "Salvando..." : "Salvar Insumo"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function buildPayload(form: InsumoForm): InsumoPayload {
  if (!form.fornecedorId) {
    throw new Error("Selecione um fornecedor para o insumo.");
  }

  if (!form.tipo || !form.unidadeMedida) {
    throw new Error("Preencha tipo e unidade de medida.");
  }

  return {
    nomeComercial: form.nomeComercial,
    principioAtivo: form.principioAtivo,
    tipo: form.tipo,
    unidadeMedida: form.unidadeMedida,
    estoqueAtual: Number(form.estoqueAtual),
    estoqueMinimo: Number(form.estoqueMinimo),
    dataValidade: parseDateToApi(form.dataValidade),
    fornecedorId: Number(form.fornecedorId),
    observacoes: form.observacoes,
  };
}

function parseDateToApi(value: string) {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;

  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (!match) {
    throw new Error("Informe a data de validade no formato dd/mm/aaaa.");
  }

  return `${match[3]}-${match[2]}-${match[1]}`;
}

function formatDateToDisplay(value?: string) {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

function Input({ id, label, value, onChange, type = "text", required = false, placeholder, min }: { id: string; label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; placeholder?: string; min?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
      <input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} placeholder={placeholder} min={min} className={inputClass} />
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
