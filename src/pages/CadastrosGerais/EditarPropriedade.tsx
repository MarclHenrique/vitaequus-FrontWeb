import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, Trash2 } from "lucide-react";
import {
  atualizarTipoVinculoPropriedade,
  combinarComProprietariosRecentes,
  listarProprietarios,
  type Proprietario,
  type TipoVinculoProprietario,
} from "../../services/proprietarios";
import {
  atualizarPropriedade,
  excluirPropriedade,
  listarPropriedades,
  listarProprietariosDaPropriedade,
  type ProprietarioResumo,
  type TipoPropriedade,
} from "../../services/propriedades";

interface PropriedadeForm {
  nome: string;
  tipoPropriedade: TipoPropriedade | "";
  endereco: string;
  cidade: string;
  estado: string;
  celular: string;
  email: string;
  proprietarioId: string;
  tipoVinculo: TipoVinculoProprietario;
}

const INITIAL: PropriedadeForm = {
  nome: "",
  tipoPropriedade: "",
  endereco: "",
  cidade: "",
  estado: "",
  celular: "",
  email: "",
  proprietarioId: "",
  tipoVinculo: "DONO",
};

const TIPOS_VINCULO: TipoVinculoProprietario[] = ["DONO", "ARRENDATARIO", "RESPONSAVEL", "SOCIO"];
const TIPOS_PROPRIEDADE: Array<{ value: TipoPropriedade; label: string }> = [
  { value: "HARAS", label: "Haras" },
  { value: "CENTRO_DE_REPRODUCAO", label: "Centro de Reprodução" },
  { value: "FAZENDA", label: "Fazenda" },
];

export default function EditarPropriedade() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<PropriedadeForm>(INITIAL);
  const [proprietarios, setProprietarios] = useState<Proprietario[]>([]);
  const [proprietariosVinculados, setProprietariosVinculados] = useState<ProprietarioResumo[]>([]);
  const [tiposVinculo, setTiposVinculo] = useState<Record<number, TipoVinculoProprietario>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savingVinculoId, setSavingVinculoId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function carregarDados() {
      if (!id) {
        setErrorMsg("Propriedade não informada.");
        setIsLoading(false);
        return;
      }

      try {
        const [listaProprietarios, listaPropriedades, proprietariosDaPropriedade] = await Promise.all([
          listarProprietarios(),
          listarPropriedades(),
          listarProprietariosDaPropriedade(id),
        ]);

        const propriedade = listaPropriedades.find((item) => String(item.id) === id);

        if (!propriedade) {
          throw new Error("Propriedade não encontrada.");
        }

        if (isMounted) {
          const proprietarioId =
            typeof proprietariosDaPropriedade[0]?.id === "number"
              ? proprietariosDaPropriedade[0].id
              : typeof propriedade.proprietarioId === "number"
              ? propriedade.proprietarioId
              : typeof propriedade.proprietario === "object" &&
                  propriedade.proprietario !== null &&
                  typeof propriedade.proprietario.id === "number"
                ? propriedade.proprietario.id
                : undefined;
          const tipoVinculo = normalizeTipoVinculo(proprietariosDaPropriedade[0]?.tipoVinculo ?? propriedade.tipoVinculo);

          setProprietarios(combinarComProprietariosRecentes(listaProprietarios));
          setProprietariosVinculados(proprietariosDaPropriedade);
          setTiposVinculo(createTiposVinculoState(proprietariosDaPropriedade, tipoVinculo));
          setForm({
            nome: propriedade.nome ?? "",
            tipoPropriedade: normalizeTipoPropriedade(propriedade.tipoPropriedade),
            endereco: propriedade.endereco ?? "",
            cidade: propriedade.cidade ?? "",
            estado: propriedade.estado ?? "",
            celular: propriedade.celular ?? "",
            email: propriedade.email ?? "",
            proprietarioId: String(proprietarioId ?? ""),
            tipoVinculo,
          });
        }
      } catch (error) {
        if (isMounted) {
          setErrorMsg(error instanceof Error ? error.message : "Não foi possível carregar a propriedade.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void carregarDados();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const update = (field: keyof PropriedadeForm, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const updateTipoVinculo = (proprietarioId: number, value: string) =>
    setTiposVinculo((prev) => ({ ...prev, [proprietarioId]: normalizeTipoVinculo(value) }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!id) {
      setErrorMsg("Propriedade não informada.");
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setIsSaving(true);

    try {
      await atualizarPropriedade(id, {
        nome: form.nome,
        tipoPropriedade: form.tipoPropriedade as TipoPropriedade,
        endereco: form.endereco,
        cidade: form.cidade,
        estado: form.estado,
        celular: form.celular,
        email: form.email,
        proprietarioId: form.proprietarioId ? Number(form.proprietarioId) : undefined,
        tipoVinculo: form.tipoVinculo || undefined,
      });
      setSuccessMsg("Propriedade atualizada com sucesso.");
      window.setTimeout(() => navigate("/cadastros"), 1200);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Não foi possível atualizar a propriedade.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) {
      setErrorMsg("Propriedade não informada.");
      return;
    }

    if (!window.confirm("Deseja realmente excluir esta propriedade?")) {
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setIsSaving(true);

    try {
      await excluirPropriedade(id);
      setSuccessMsg("Propriedade excluída com sucesso.");
      window.setTimeout(() => navigate("/cadastros"), 1200);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Não foi possível excluir a propriedade.");
    } finally {
      setIsSaving(false);
    }
  };

  const recarregarProprietariosVinculados = async (
    proprietarioAtualizadoId: number,
    tipoAtualizado: TipoVinculoProprietario,
  ) => {
    if (!id) return;

    const data = await listarProprietariosDaPropriedade(id);
    setProprietariosVinculados(data);
    setTiposVinculo((prev) =>
      data.reduce<Record<number, TipoVinculoProprietario>>((acc, proprietario) => {
        if (typeof proprietario.id === "number") {
          acc[proprietario.id] =
            proprietario.id === proprietarioAtualizadoId
              ? tipoAtualizado
              : normalizeTipoVinculo(proprietario.tipoVinculo ?? prev[proprietario.id] ?? form.tipoVinculo);
        }

        return acc;
      }, {}),
    );
  };

  const handleSalvarTipoVinculo = async (proprietarioId: number) => {
    if (!id) {
      setErrorMsg("Propriedade não informada.");
      return;
    }

    const tipoVinculo = tiposVinculo[proprietarioId];
    if (!tipoVinculo) {
      setErrorMsg("Selecione o tipo de vínculo.");
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setSavingVinculoId(proprietarioId);

    try {
      await atualizarTipoVinculoPropriedade(proprietarioId, id, tipoVinculo);
      await recarregarProprietariosVinculados(proprietarioId, tipoVinculo);
      if (String(form.proprietarioId) === String(proprietarioId)) {
        setForm((prev) => ({ ...prev, tipoVinculo }));
      }
      setSuccessMsg("Tipo de vínculo atualizado com sucesso.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Não foi possível alterar o tipo de vínculo.");
    } finally {
      setSavingVinculoId(null);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-brand-blue"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      <div>
        <h1 className="text-2xl font-bold text-brand-blue">Editar Propriedade</h1>
        <p className="mt-1 text-sm text-neutral-500">Edite os dados da propriedade rural.</p>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl rounded-xl border border-neutral-200 bg-white shadow-sm">
        {(isLoading || errorMsg || successMsg) && (
          <div className="border-b border-neutral-100 p-6">
            {isLoading && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
                Carregando dados da propriedade...
              </div>
            )}
            {errorMsg && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>
            )}
            {successMsg && (
              <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                {successMsg}
              </div>
            )}
          </div>
        )}

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Identificação</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="nome" className="block text-sm font-semibold text-neutral-700">
                Nome da Propriedade
              </label>
              <input
                id="nome"
                type="text"
                value={form.nome}
                onChange={(event) => update("nome", event.target.value)}
                placeholder="Ex: Haras Boa Esperança"
                className={inputClass}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="tipoPropriedade" className="block text-sm font-semibold text-neutral-700">
                Tipo de Propriedade
              </label>
              <select
                id="tipoPropriedade"
                value={form.tipoPropriedade}
                onChange={(event) => update("tipoPropriedade", event.target.value)}
                className={inputClass}
                required
                disabled={isLoading}
              >
                <option value="">Selecione...</option>
                {TIPOS_PROPRIEDADE.map((tipo) => (
                  <option key={tipo.value} value={tipo.value}>
                    {tipo.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Vínculo</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="proprietarioId" className="block text-sm font-semibold text-neutral-700">
                Proprietário
              </label>
              <select
                id="proprietarioId"
                value={form.proprietarioId}
                onChange={(event) => update("proprietarioId", event.target.value)}
                className={inputClass}
                disabled={isLoading}
              >
                <option value="">Selecione...</option>
                {proprietarios.map((proprietario) => (
                  <option key={proprietario.id} value={proprietario.id}>
                    {proprietario.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="tipoVinculo" className="block text-sm font-semibold text-neutral-700">
                Tipo de Vínculo
              </label>
              <select
                id="tipoVinculo"
                value={form.tipoVinculo}
                onChange={(event) => update("tipoVinculo", event.target.value)}
                className={inputClass}
                disabled={isLoading}
              >
                {TIPOS_VINCULO.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {proprietariosVinculados.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-neutral-700">Proprietários vinculados</h3>
              <div className="space-y-3">
                {proprietariosVinculados.map((proprietario) => {
                  if (typeof proprietario.id !== "number") return null;

                  return (
                    <div key={proprietario.id} className="grid gap-3 rounded-lg border border-neutral-100 bg-neutral-50 p-3 sm:grid-cols-[1fr_180px_auto] sm:items-center">
                      <div>
                        <p className="text-sm font-semibold text-neutral-800">{proprietario.nome ?? `Proprietario #${proprietario.id}`}</p>
                        <p className="text-xs text-neutral-500">{proprietario.nrDocumento ?? proprietario.email ?? "Documento não informado"}</p>
                      </div>
                      <select
                        value={tiposVinculo[proprietario.id] ?? "DONO"}
                        onChange={(event) => updateTipoVinculo(proprietario.id!, event.target.value)}
                        className={inputClass}
                        disabled={isLoading || savingVinculoId === proprietario.id}
                      >
                        {TIPOS_VINCULO.map((tipo) => (
                          <option key={tipo} value={tipo}>
                            {tipo}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleSalvarTipoVinculo(proprietario.id!)}
                        disabled={isLoading || savingVinculoId === proprietario.id}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-blue/90 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        <Save className="h-4 w-4" />
                        {savingVinculoId === proprietario.id ? "Salvando..." : "Salvar"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Localização</h2>
          <div className="space-y-1.5">
            <label htmlFor="endereco" className="block text-sm font-semibold text-neutral-700">
              Endereço
            </label>
            <input
              id="endereco"
              type="text"
              value={form.endereco}
              onChange={(event) => update("endereco", event.target.value)}
              placeholder="Ex: Nova estrada, km 12"
              className={inputClass}
              required
              disabled={isLoading}
            />
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="cidade" className="block text-sm font-semibold text-neutral-700">
                Cidade
              </label>
              <input
                id="cidade"
                type="text"
                value={form.cidade}
                onChange={(event) => update("cidade", event.target.value)}
                placeholder="Ex: São Luis"
                className={inputClass}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="estado" className="block text-sm font-semibold text-neutral-700">
                Estado (UF)
              </label>
              <input
                id="estado"
                type="text"
                value={form.estado}
                onChange={(event) => update("estado", event.target.value.toUpperCase())}
                placeholder="Ex: MA"
                className={inputClass}
                maxLength={2}
                required
                disabled={isLoading}
              />
            </div>
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Contato</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="celular" className="block text-sm font-semibold text-neutral-700">
                Celular / WhatsApp
              </label>
              <input
                id="celular"
                type="text"
                value={form.celular}
                onChange={(event) => update("celular", event.target.value)}
                placeholder="98999990000"
                className={inputClass}
                required
                disabled={isLoading}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-sm font-semibold text-neutral-700">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder="novoemail@email.com"
                className={inputClass}
                required
                disabled={isLoading}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-b-xl bg-neutral-50 px-6 py-4">
          <button
            type="button"
            onClick={handleDelete}
            disabled={isLoading || isSaving}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:border-red-300 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
            Excluir/Inativar
          </button>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isLoading || isSaving}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Save className="h-4 w-4" />
              {isSaving ? "Salvando..." : "Salvar Alterações"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function normalizeTipoVinculo(value: unknown): TipoVinculoProprietario {
  return TIPOS_VINCULO.includes(value as TipoVinculoProprietario) ? (value as TipoVinculoProprietario) : "DONO";
}

function normalizeTipoPropriedade(value: unknown): TipoPropriedade | "" {
  if (TIPOS_PROPRIEDADE.some((tipo) => tipo.value === value)) return value as TipoPropriedade;

  const legacyMap: Record<string, TipoPropriedade> = {
    Haras: "HARAS",
    Centro_de_Reproducao: "CENTRO_DE_REPRODUCAO",
    Fazenda: "FAZENDA",
  };

  return typeof value === "string" ? legacyMap[value] ?? "" : "";
}

function createTiposVinculoState(
  proprietarios: ProprietarioResumo[],
  fallback: TipoVinculoProprietario,
) {
  return proprietarios.reduce<Record<number, TipoVinculoProprietario>>((acc, proprietario) => {
    if (typeof proprietario.id === "number") {
      acc[proprietario.id] = normalizeTipoVinculo(proprietario.tipoVinculo ?? fallback);
    }

    return acc;
  }, {});
}

