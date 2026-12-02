import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { getLoggedUser } from "../../lib/auth";
import { listarGestacoes, type Gestacao, type ResultadoGestacao } from "../../services/gestacoes";
import {
  atualizarParto,
  buscarParto,
  criarParto,
  type CondicaoNeonato,
  type PotroPayload,
  type ResultadoParto,
  type ResultadoPotro,
  type SexoPotro,
  type TipoParto,
} from "../../services/partos";
import { listarPropriedades, type Propriedade } from "../../services/propriedades";
import {
  formatCondicaoNeonato,
  formatResultadoGestacao,
  formatResultadoParto,
  formatResultadoPotro,
  formatSexo,
  formatTipoParto,
} from "../../utils/formatters";

interface PartoForm {
  gestacaoId: string;
  propriedadeId: string;
  dataHora: string;
  tipoParto: "" | TipoParto;
  resultadoParto: "" | ResultadoParto;
  intercorrências: string;
  observações: string;
}

interface PotroForm {
  nome: string;
  identificação: string;
  sexo: "" | SexoPotro;
  pelagemInicial: string;
  pesoNascimento: string;
  resultado: "" | ResultadoPotro;
  condicaoNeonato: "" | CondicaoNeonato;
  observações: string;
}

const INITIAL_PARTO_FORM: PartoForm = {
  gestacaoId: "",
  propriedadeId: "",
  dataHora: "",
  tipoParto: "",
  resultadoParto: "VIVO",
  intercorrencias: "",
  observacoes: "",
};

const INITIAL_POTRO_FORM: PotroForm = {
  nome: "",
  identificacao: "",
  sexo: "",
  pelagemInicial: "",
  pesoNascimento: "",
  resultado: "VIVO",
  condicaoNeonato: "NORMAL",
  observacoes: "",
};

export const RESULTADO_GESTACAO_LABEL: Record<ResultadoGestacao, string> = {
  PRENHE: "Prenhe",
  VAZIA: "Vazia",
  REABSORCAO: "Reabsorção",
  ABORTO: "Aborto",
};

const TIPO_PARTO_OPTIONS: { value: TipoParto; label: string }[] = [
  { value: "NORMAL", label: formatTipoParto("NORMAL") },
  { value: "DISTOCICO", label: formatTipoParto("DISTOCICO") },
  { value: "CESARIANA", label: formatTipoParto("CESARIANA") },
];

const RESULTADO_PARTO_OPTIONS: { value: ResultadoParto; label: string }[] = [
  { value: "VIVO", label: formatResultadoParto("VIVO") },
  { value: "MORTO", label: formatResultadoParto("MORTO") },
];

const RESULTADO_POTRO_OPTIONS: { value: ResultadoPotro; label: string }[] = [
  { value: "VIVO", label: formatResultadoPotro("VIVO") },
  { value: "MORTO", label: formatResultadoPotro("MORTO") },
  { value: "NATIMORTO", label: formatResultadoPotro("NATIMORTO") },
];

const CONDICAO_NEONATO_OPTIONS: { value: CondicaoNeonato; label: string }[] = [
  { value: "NORMAL", label: formatCondicaoNeonato("NORMAL") },
  { value: "PREMATURO", label: formatCondicaoNeonato("PREMATURO") },
  { value: "FRACO", label: formatCondicaoNeonato("FRACO") },
  { value: "NECESSITA_OBSERVACAO", label: formatCondicaoNeonato("NECESSITA_OBSERVACAO") },
  { value: "INTERNADO", label: formatCondicaoNeonato("INTERNADO") },
];

const SEXO_OPTIONS: { value: SexoPotro; label: string }[] = [
  { value: "M", label: formatSexo("M") },
  { value: "F", label: formatSexo("F") },
];

const inputClass =
  "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500";

export default function RegistroParto() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const usuarioLogado = getLoggedUser();
  const [form, setForm] = useState<PartoForm>(INITIAL_PARTO_FORM);
  const [potro, setPotro] = useState<PotroForm>(INITIAL_POTRO_FORM);
  const [gestacoes, setGestacoes] = useState<Gestacao[]>([]);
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
        const [gestacoesData, propriedadesData, partoData] = await Promise.all([
          id ? listarGestacoes() : listarGestacoes({ resultado: "PRENHE", status: "EM_ANDAMENTO" }),
          listarPropriedades(),
          id ? buscarParto(id) : Promise.resolve(null),
        ]);

        if (!isMounted) return;
        setGestacoes(gestacoesData);
        setPropriedades(propriedadesData);

        if (partoData) {
          setForm({
            gestacaoId: String(partoData.gestacaoId ?? getNestedId(partoData.gestacao) ?? ""),
            propriedadeId: String(partoData.propriedadeId ?? getNestedId(partoData.propriedade) ?? ""),
            dataHora: toDatetimeLocal(partoData.dataHora),
            tipoParto: partoData.tipoParto ?? "",
            resultadoParto: partoData.resultadoParto ?? "",
            intercorrencias: partoData.intercorrencias ?? "",
            observacoes: partoData.observacoes ?? "",
          });
        }
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Não foi possível carregar os dados do parto.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void carregarDados();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const updateForm = (field: keyof PartoForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === "resultadoParto" && value === "MORTO") {
      setPotro((prev) => ({ ...prev, resultado: "NATIMORTO" }));
    }
  };

  const updatePotro = (field: keyof PotroForm, value: string) => {
    setPotro((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const tipoParto = requireEnum(form.tipoParto, "Selecione o tipo de parto.");
      const resultadoParto = requireEnum(form.resultadoParto, "Selecione o resultado do parto.");
      const updatePayload = {
        tipoParto,
        resultadoParto,
        intercorrencias: form.intercorrencias,
        observacoes: form.observacoes,
      };

      if (isEditing && id) {
        await atualizarParto(id, updatePayload);
        setSuccessMsg("Parto atualizado com sucesso.");
        window.setTimeout(() => navigate("/reproducao/partos"), 900);
        return;
      }

      const gestacaoId = requireNumber(form.gestacaoId, "Selecione a gestação.");
      await criarParto({
        gestacaoId,
        propriedadeId: requireNumber(form.propriedadeId, "Selecione a propriedade."),
        dataHora: parseLocalDateTime(form.dataHora),
        ...updatePayload,
        potros: buildPotrosPayload(potro),
      });
      setGestacoes((prev) => prev.filter((gestacao) => gestacao.id !== gestacaoId));
      setSuccessMsg("Parto cadastrado com sucesso.");
      window.setTimeout(() => navigate("/reproducao/partos"), 900);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Não foi possível salvar o parto.");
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
        <h1 className="text-2xl font-bold text-brand-blue">{isEditing ? "Editar Parto" : "Novo Parto / Potro Nascido"}</h1>
        <p className="mt-1 text-sm text-neutral-500">Registro de nascimento e dados do neonato.</p>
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
          <h2 className="text-lg font-semibold text-brand-blue">Dados do Parto</h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Select id="gestacao" label="Gestação" value={form.gestacaoId} onChange={(value) => updateForm("gestacaoId", value)} required disabled={isLoading || isEditing}>
              <option value="">{isLoading ? "Carregando..." : "Selecione a gestação..."}</option>
              {gestacoes.map((gestacao) => <option key={gestacao.id} value={gestacao.id}>{formatGestacaoLabel(gestacao)}</option>)}
            </Select>

            <Select id="propriedade" label="Propriedade" value={form.propriedadeId} onChange={(value) => updateForm("propriedadeId", value)} required disabled={isLoading || isEditing}>
              <option value="">{isLoading ? "Carregando..." : "Selecione a propriedade..."}</option>
              {propriedades.map((propriedade) => <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>)}
            </Select>

            <div className="space-y-1.5">
              <label htmlFor="veterinario" className="block text-sm font-semibold text-neutral-700">Veterinário Responsável</label>
              <input id="veterinario" type="text" value={usuarioLogado?.nome ?? usuarioLogado?.email ?? "Usuário logado"} disabled className={inputClass} />
            </div>

            <Input id="dataHora" label="Data/Hora" type="datetime-local" value={form.dataHora} onChange={(value) => updateForm("dataHora", value)} required disabled={isEditing} />

            <Select id="tipoParto" label="Tipo de Parto" value={form.tipoParto} onChange={(value) => updateForm("tipoParto", value)} required>
              <option value="">Selecione...</option>
              {TIPO_PARTO_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>

            <Select id="resultadoParto" label="Resultado do Parto" value={form.resultadoParto} onChange={(value) => updateForm("resultadoParto", value)} required>
              <option value="">Selecione...</option>
              {RESULTADO_PARTO_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </Select>
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Intercorrências e Observações</h2>
          <Textarea id="intercorrencias" label="Intercorrências" value={form.intercorrencias} onChange={(value) => updateForm("intercorrencias", value)} rows={3} />
          <Textarea id="observacoes" label="Observações" value={form.observacoes} onChange={(value) => updateForm("observacoes", value)} rows={3} />
        </div>

        {!isEditing && (
          <div className="space-y-5 border-b border-neutral-100 p-6">
            <h2 className="text-lg font-semibold text-brand-blue">Dados do Potro</h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input id="nomePotro" label="Nome" value={potro.nome} onChange={(value) => updatePotro("nome", value)} />
              <Input id="identificacaoPotro" label="Identificação" value={potro.identificacao} onChange={(value) => updatePotro("identificacao", value)} />

              <Select id="sexoPotro" label="Sexo" value={potro.sexo} onChange={(value) => updatePotro("sexo", value)}>
                <option value="">Selecione...</option>
                {SEXO_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </Select>

              <Input id="pelagemInicial" label="Pelagem Inicial" value={potro.pelagemInicial} onChange={(value) => updatePotro("pelagemInicial", value)} />
              <Input id="pesoNascimento" label="Peso Nascimento" type="number" value={potro.pesoNascimento} onChange={(value) => updatePotro("pesoNascimento", value)} />

              <Select id="resultadoPotro" label="Resultado" value={potro.resultado} onChange={(value) => updatePotro("resultado", value)}>
                <option value="">Selecione...</option>
                {RESULTADO_POTRO_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </Select>

              <Select id="condicaoNeonato" label="Condição do Neonato" value={potro.condicaoNeonato} onChange={(value) => updatePotro("condicaoNeonato", value)}>
                <option value="">Selecione...</option>
                {CONDICAO_NEONATO_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </Select>

              <div className="sm:col-span-2">
                <Textarea id="observacoesPotro" label="Observações" value={potro.observacoes} onChange={(value) => updatePotro("observacoes", value)} rows={3} />
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-4 rounded-b-xl bg-neutral-50 px-6 py-4">
          <button type="button" onClick={() => navigate(-1)} className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100">
            Cancelar
          </button>
          <button type="submit" disabled={isSaving || isLoading} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 disabled:opacity-70">
            <Save className="h-4 w-4" />
            {isSaving ? "Salvando..." : "Salvar Parto"}
          </button>
        </div>
      </form>
    </div>
  );
}

function buildPotrosPayload(potro: PotroForm): PotroPayload[] {
  const hasPotroData = [
    potro.nome,
    potro.identificacao,
    potro.sexo,
    potro.pelagemInicial,
    potro.pesoNascimento,
    potro.observacoes,
  ].some((value) => value.trim() !== "");

  if (!hasPotroData) {
    return [];
  }

  return [cleanPotroPayload({
    nome: potro.nome,
    identificacao: potro.identificacao,
    sexo: potro.sexo || undefined,
    pelagemInicial: potro.pelagemInicial,
    pesoNascimento: potro.pesoNascimento ? Number(potro.pesoNascimento) : undefined,
    resultado: requireEnum(potro.resultado, "Informe o resultado do potro."),
    condicaoNeonato: potro.condicaoNeonato || undefined,
    observacoes: potro.observacoes,
  })];
}

function cleanPotroPayload(payload: PotroPayload) {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as PotroPayload;
}

function requireNumber(value: string, message: string) {
  if (!value) throw new Error(message);
  return Number(value);
}

function requireEnum<T extends string>(value: "" | T, message: string): T {
  if (!value) throw new Error(message);
  return value;
}

function parseLocalDateTime(value: string) {
  if (!value) throw new Error("Informe data e hora do parto.");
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
