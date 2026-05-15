import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import {
  combinarComProprietariosRecentes,
  listarProprietarios,
  removerProprietarioRecente,
  type Proprietario,
  type TipoVinculoProprietario,
} from "../../services/proprietarios";
import { cadastrarPropriedade, type TipoPropriedade } from "../../services/propriedades";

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

const TIPOS_PROPRIEDADE: Array<{ value: TipoPropriedade; label: string }> = [
  { value: "HARAS", label: "Haras" },
  { value: "CENTRO_DE_REPRODUCAO", label: "Centro de Reproducao" },
  { value: "FAZENDA", label: "Fazenda" },
];

const TIPOS_VINCULO: TipoVinculoProprietario[] = ["DONO", "RESPONSAVEL", "ARRENDATARIO", "SOCIO"];

export default function NovaPropriedade() {
  const navigate = useNavigate();
  const [form, setForm] = useState<PropriedadeForm>(INITIAL);
  const [proprietarios, setProprietarios] = useState<Proprietario[]>([]);
  const [isLoadingProprietarios, setIsLoadingProprietarios] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function carregarProprietarios() {
      try {
        const data = await listarProprietarios();

        if (isMounted) {
          const proprietariosDisponiveis = combinarComProprietariosRecentes(data);
          setProprietarios(proprietariosDisponiveis);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar os proprietarios.");
        }
      } finally {
        if (isMounted) {
          setIsLoadingProprietarios(false);
        }
      }
    }

    void carregarProprietarios();

    return () => {
      isMounted = false;
    };
  }, []);

  const update = (field: keyof PropriedadeForm, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setIsSaving(true);

    try {
      const proprietarioId = Number(form.proprietarioId);

      await cadastrarPropriedade({
        nome: form.nome,
        tipoPropriedade: form.tipoPropriedade as TipoPropriedade,
        endereco: form.endereco,
        cidade: form.cidade,
        estado: form.estado,
        celular: form.celular,
        email: form.email,
        proprietarioId,
        tipoVinculo: form.tipoVinculo,
      });
      removerProprietarioRecente(proprietarioId);
      setSuccessMsg("Propriedade cadastrada com sucesso.");
      window.setTimeout(() => navigate("/cadastros"), 1200);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel cadastrar a propriedade.");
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
        <h1 className="text-2xl font-bold text-brand-blue">Cadastrar Propriedade</h1>
        <p className="mt-1 text-sm text-neutral-500">Registre a propriedade e vincule ao proprietario.</p>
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
                required
                disabled={isLoadingProprietarios}
              >
                <option value="">{isLoadingProprietarios ? "Carregando..." : "Selecione..."}</option>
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
                required
              >
                {TIPOS_VINCULO.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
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
              placeholder="Ex: Estrada do Rancho, km 10"
              className={inputClass}
              required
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
                placeholder="98999999999"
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
                placeholder="haras@email.com"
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
            disabled={isSaving || isLoadingProprietarios}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
          >
            <Save className="h-4 w-4" />
            {isSaving ? "Salvando..." : "Salvar Propriedade"}
          </button>
        </div>
      </form>
    </div>
  );
}
