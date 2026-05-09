import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, Trash2 } from "lucide-react";
import { atualizarFornecedor, excluirFornecedor, obterFornecedor, type FornecedorPayload } from "../../services/fornecedores";

const INITIAL: FornecedorPayload = {
  nome: "",
  contato: "",
  telefone: "",
  email: "",
};

const inputClass =
  "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function EditarFornecedor() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [form, setForm] = useState<FornecedorPayload>(INITIAL);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function carregarFornecedor() {
      if (!id) {
        setErrorMsg("Fornecedor nao informado.");
        setIsLoading(false);
        return;
      }

      try {
        const fornecedor = await obterFornecedor(id);
        if (isMounted) {
          setForm({
            nome: fornecedor.nome ?? "",
            contato: fornecedor.contato ?? "",
            telefone: fornecedor.telefone ?? "",
            email: fornecedor.email ?? "",
          });
        }
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar o fornecedor.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void carregarFornecedor();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const update = (field: keyof FornecedorPayload, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id) return;
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      await atualizarFornecedor(id, form);
      setSuccessMsg("Fornecedor atualizado com sucesso.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel atualizar o fornecedor.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm("Deseja realmente excluir este fornecedor?")) return;
    setIsDeleting(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      await excluirFornecedor(id);
      navigate("/cadastros", { replace: true });
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel excluir o fornecedor.");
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
        <h1 className="text-2xl font-bold text-brand-blue">Editar Fornecedor</h1>
        <p className="mt-1 text-sm text-neutral-500">Edite os dados do fornecedor parceiro do haras.</p>
      </div>

      {(successMsg || errorMsg || isLoading) && (
        <div className="mx-auto max-w-3xl space-y-2">
          {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando fornecedor...</div>}
          {successMsg && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{successMsg}</div>}
          {errorMsg && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl rounded-xl border border-neutral-200 bg-white shadow-sm">
        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Dados da Empresa</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input id="nome" label="Nome" value={form.nome} onChange={(value) => update("nome", value)} required />
            <Input id="contato" label="Contato" value={form.contato} onChange={(value) => update("contato", value)} />
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Comunicacao</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Input id="telefone" label="Telefone / WhatsApp" value={form.telefone} onChange={(value) => update("telefone", value)} required />
            <Input id="email" label="E-mail Comercial" type="email" value={form.email} onChange={(value) => update("email", value)} required />
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-b-xl bg-neutral-50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <button type="button" onClick={handleDelete} disabled={isDeleting || isLoading} className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 disabled:opacity-70">
            <Trash2 className="h-4 w-4" />
            {isDeleting ? "Excluindo..." : "Excluir"}
          </button>

          <div className="flex items-center justify-end gap-4">
            <button type="button" onClick={() => navigate(-1)} className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100">
              Cancelar
            </button>
            <button type="submit" disabled={isSaving || isLoading} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 disabled:opacity-70">
              <Save className="h-4 w-4" />
              {isSaving ? "Salvando..." : "Salvar Alteracoes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function Input({ id, label, value, onChange, type = "text", required = false }: { id: string; label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
      <input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} className={inputClass} />
    </div>
  );
}
