import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { cadastrarProprietario, salvarProprietarioRecente } from "../../services/proprietarios";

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

export default function NovoProprietario() {
  const navigate = useNavigate();
  const [form, setForm] = useState<ProprietarioForm>(INITIAL);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const update = (field: keyof ProprietarioForm, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setIsSaving(true);

    try {
      const proprietario = await cadastrarProprietario(form);
      salvarProprietarioRecente(proprietario);
      setSuccessMsg("Proprietario cadastrado com sucesso.");
      window.setTimeout(() => navigate("/cadastros"), 1200);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel cadastrar o proprietario.");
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
        <h1 className="text-2xl font-bold text-brand-blue">Cadastrar Proprietario</h1>
        <p className="mt-1 text-sm text-neutral-500">Registre os dados do proprietario ou responsavel legal.</p>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl rounded-xl border border-neutral-200 bg-white shadow-sm">
        {(errorMsg || successMsg) && (
          <div className="border-b border-neutral-100 p-6">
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
              placeholder="Ex: Joao da Silva"
              className={inputClass}
              required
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
                placeholder="98988887777"
                className={inputClass}
                required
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
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-4 rounded-b-xl bg-neutral-50 px-6 py-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
          >
            <Save className="h-4 w-4" />
            {isSaving ? "Salvando..." : "Salvar Proprietario"}
          </button>
        </div>
      </form>
    </div>
  );
}
