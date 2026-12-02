import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { cadastrarFornecedor, type FornecedorPayload } from "../../services/fornecedores";

const INITIAL: FornecedorPayload = {
  nome: "",
  contato: "",
  telefone: "",
  email: "",
};

const inputClass =
  "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function NovoFornecedor() {
  const navigate = useNavigate();
  const [form, setForm] = useState<FornecedorPayload>(INITIAL);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const update = (field: keyof FornecedorPayload, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      await cadastrarFornecedor(form);
      setSuccessMsg("Fornecedor cadastrado com sucesso.");
      window.setTimeout(() => navigate("/cadastros", { state: { activeTab: "fornecedores" } }), 900);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Não foi possível cadastrar o fornecedor.");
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
        <h1 className="text-2xl font-bold text-brand-blue">Cadastrar Fornecedor</h1>
        <p className="mt-1 text-sm text-neutral-500">Registre os dados do fornecedor parceiro do haras.</p>
      </div>

      {(successMsg || errorMsg) && (
        <div className="mx-auto max-w-3xl space-y-2">
          {successMsg && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{successMsg}</div>}
          {errorMsg && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl rounded-xl border border-neutral-200 bg-white shadow-sm">
        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Dados da Empresa</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input id="nome" label="Nome" value={form.nome} onChange={(value) => update("nome", value)} required placeholder="Ex: AgroVet Distribuidora" />
            <Input id="contato" label="Contato" value={form.contato} onChange={(value) => update("contato", value)} placeholder="Ex: Carlos Almeida" />
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Comunicação</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input id="telefone" label="Telefone / WhatsApp" value={form.telefone} onChange={(value) => update("telefone", value)} required placeholder="98999999999" />
            <Input id="email" label="E-mail Comercial" type="email" value={form.email} onChange={(value) => update("email", value)} required placeholder="contato@agrovet.com" />
          </div>
        </div>

        <div className="flex items-center justify-end gap-4 rounded-b-xl bg-neutral-50 px-6 py-4">
          <button type="button" onClick={() => navigate(-1)} className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100">
            Cancelar
          </button>
          <button type="submit" disabled={isSaving} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 disabled:opacity-70">
            <Save className="h-4 w-4" />
            {isSaving ? "Salvando..." : "Salvar Fornecedor"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Input({ id, label, value, onChange, type = "text", required = false, placeholder }: { id: string; label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; placeholder?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
      <input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} placeholder={placeholder} className={inputClass} />
    </div>
  );
}
