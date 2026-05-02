import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, Trash2 } from "lucide-react";
import { combinarComProprietariosRecentes, listarProprietarios, type Proprietario } from "../../services/proprietarios";
import {
  atualizarPropriedade,
  excluirPropriedade,
  listarPropriedades,
  listarProprietariosDaPropriedade,
} from "../../services/propriedades";

interface PropriedadeForm {
  nome: string;
  tipoPropriedade: string;
  endereco: string;
  cidade: string;
  estado: string;
  celular: string;
  email: string;
  proprietarioId: string;
  tipoVinculo: string;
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

export default function EditarPropriedade() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<PropriedadeForm>(INITIAL);
  const [proprietarios, setProprietarios] = useState<Proprietario[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function carregarDados() {
      if (!id) {
        setErrorMsg("Propriedade nao informada.");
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
          throw new Error("Propriedade nao encontrada.");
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

          setProprietarios(combinarComProprietariosRecentes(listaProprietarios));
          setForm({
            nome: propriedade.nome ?? "",
            tipoPropriedade: propriedade.tipoPropriedade ?? "",
            endereco: propriedade.endereco ?? "",
            cidade: propriedade.cidade ?? "",
            estado: propriedade.estado ?? "",
            celular: propriedade.celular ?? "",
            email: propriedade.email ?? "",
            proprietarioId: String(proprietarioId ?? ""),
            tipoVinculo: propriedade.tipoVinculo ?? "DONO",
          });
        }
      } catch (error) {
        if (isMounted) {
          setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar a propriedade.");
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

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!id) {
      setErrorMsg("Propriedade nao informada.");
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setIsSaving(true);

    try {
      await atualizarPropriedade(id, {
        nome: form.nome,
        tipoPropriedade: form.tipoPropriedade,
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
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel atualizar a propriedade.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) {
      setErrorMsg("Propriedade nao informada.");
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
      setSuccessMsg("Propriedade excluida com sucesso.");
      window.setTimeout(() => navigate("/cadastros"), 1200);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel excluir a propriedade.");
    } finally {
      setIsSaving(false);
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
          <h2 className="text-lg font-semibold text-brand-blue">Identificacao</h2>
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
                placeholder="Ex: Haras Boa Esperanca"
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
                <option value="Haras">Haras</option>
                <option value="Centro_de_Reproducao">Centro de Reproducao</option>
                <option value="Fazenda">Fazenda</option>
              </select>
            </div>
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Vinculo</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="proprietarioId" className="block text-sm font-semibold text-neutral-700">
                Proprietario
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
                Tipo de Vinculo
              </label>
              <select
                id="tipoVinculo"
                value={form.tipoVinculo}
                onChange={(event) => update("tipoVinculo", event.target.value)}
                className={inputClass}
                disabled={isLoading}
              >
                <option value="DONO">DONO</option>
                <option value="RESPONSAVEL">RESPONSAVEL</option>
                <option value="ARRENDATARIO">ARRENDATARIO</option>
              </select>
            </div>
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Localizacao</h2>
          <div className="space-y-1.5">
            <label htmlFor="endereco" className="block text-sm font-semibold text-neutral-700">
              Endereco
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
                placeholder="Ex: Sao Luis"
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
              {isSaving ? "Salvando..." : "Salvar Alteracoes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
