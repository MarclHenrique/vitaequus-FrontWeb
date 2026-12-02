import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, Trash2 } from "lucide-react";
import { atualizarProprietario, excluirProprietario, listarProprietarios } from "../../services/proprietarios";

interface ProprietarioForm {
  nome: string;
  tipoDocumento: string;
  nrDocumento: string;
  telefone: string;
  email: string;
}

const INITIAL: ProprietarioForm = {
  nome: "",
  tipoDocumento: "",
  nrDocumento: "",
  telefone: "",
  email: "",
};

export default function EditarProprietario() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<ProprietarioForm>(INITIAL);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function carregarProprietario() {
      if (!id) {
        setErrorMsg("Proprietário não informado.");
        setIsLoading(false);
        return;
      }

      setErrorMsg("");

      try {
        const proprietarios = await listarProprietarios();
        const proprietario = proprietarios.find((item) => String(item.id) === id);

        if (!proprietario) {
          throw new Error("Proprietário não encontrado.");
        }

        if (isMounted) {
          setForm({
            nome: proprietario.nome ?? "",
            tipoDocumento: proprietario.tipoDocumento ?? "",
            nrDocumento: proprietario.nrDocumento ?? "",
            telefone: proprietario.telefone ?? "",
            email: proprietario.email ?? "",
          });
        }
      } catch (error) {
        if (isMounted) {
          setErrorMsg(error instanceof Error ? error.message : "Não foi possível carregar o proprietário.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void carregarProprietario();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const update = (field: keyof ProprietarioForm, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!id) {
      setErrorMsg("Proprietário não informado.");
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setIsSaving(true);

    try {
      await atualizarProprietario(id, form);
      setSuccessMsg("Proprietário atualizado com sucesso.");
      window.setTimeout(() => navigate("/cadastros"), 1200);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Não foi possível atualizar o proprietário.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id) {
      setErrorMsg("Proprietário não informado.");
      return;
    }

    if (!window.confirm("Deseja realmente excluir este proprietário?")) {
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setIsSaving(true);

    try {
      await excluirProprietario(id);
      setSuccessMsg("Proprietário excluido com sucesso.");
      window.setTimeout(() => navigate("/cadastros"), 1200);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Não foi possível excluir o proprietário.");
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
        <h1 className="text-2xl font-bold text-brand-blue">Editar Proprietário</h1>
        <p className="mt-1 text-sm text-neutral-500">Edite os dados do proprietário ou responsável legal.</p>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl rounded-xl border border-neutral-200 bg-white shadow-sm">
        {(isLoading || errorMsg || successMsg) && (
          <div className="border-b border-neutral-100 p-6">
            {isLoading && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
                Carregando dados do proprietario...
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
          <h2 className="text-lg font-semibold text-brand-blue">Dados Principais</h2>
          <div className="space-y-1.5">
            <label htmlFor="nome" className="block text-sm font-semibold text-neutral-700">
              Nome Completo / Razao Social
            </label>
            <input
              id="nome"
              type="text"
              value={form.nome}
              onChange={(event) => update("nome", event.target.value)}
              placeholder="Ex: João da Silva"
              className={inputClass}
              required
              disabled={isLoading}
            />
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="tipoDocumento" className="block text-sm font-semibold text-neutral-700">
                Tipo de Documento
              </label>
              <select
                id="tipoDocumento"
                value={form.tipoDocumento}
                onChange={(event) => update("tipoDocumento", event.target.value)}
                className={inputClass}
                required
                disabled={isLoading}
              >
                <option value="">Selecione...</option>
                <option value="CPF">CPF</option>
                <option value="CNPJ">CNPJ</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="nrDocumento" className="block text-sm font-semibold text-neutral-700">
                Numero do Documento
              </label>
              <input
                id="nrDocumento"
                type="text"
                value={form.nrDocumento}
                onChange={(event) => update("nrDocumento", event.target.value)}
                placeholder="Ex: 12345678900"
                className={inputClass}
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
              <label htmlFor="telefone" className="block text-sm font-semibold text-neutral-700">
                Telefone / WhatsApp
              </label>
              <input
                id="telefone"
                type="text"
                value={form.telefone}
                onChange={(event) => update("telefone", event.target.value)}
                placeholder="98977776666"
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
                placeholder="contato@email.com"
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
