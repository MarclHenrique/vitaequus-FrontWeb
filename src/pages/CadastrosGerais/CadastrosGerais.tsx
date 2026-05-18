import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Database, Edit, Link2, MapPin, Plus, Power, Save, Search, Truck, Users } from "lucide-react";
import PaginationControls from "../../components/Pagination/PaginationControls";
import {
  alterarStatusVinculoCuidador,
  atualizarCuidador,
  cadastrarCuidador,
  listarCuidadores,
  listarCuidadoresPaginado,
  listarPropriedadesDoCuidador,
  vincularCuidadorPropriedade,
  type CuidadorRequest,
} from "../../services/cuidadorService";
import {
  alterarStatusRaca,
  atualizarRaca,
  cadastrarRaca,
  listarRacasPaginado,
} from "../../services/racaService";
import {
  combinarComProprietariosRecentes,
  excluirProprietario,
  listarProprietariosPaginado,
  removerProprietarioRecente,
  type Proprietario,
} from "../../services/proprietarios";
import {
  excluirPropriedade,
  listarPropriedadesPaginado,
  listarProprietariosDaPropriedade,
  type Propriedade,
  type ProprietarioResumo,
} from "../../services/propriedades";
import { excluirFornecedor, listarFornecedoresPaginado, type Fornecedor } from "../../services/fornecedores";
import type { Cuidador, CuidadorPropriedade, PageResponse, Raca, StatusNumerico } from "../../types/api";

type TabKey = "proprietarios" | "propriedades" | "racas" | "cuidadores" | "fornecedores";

interface ProprietarioSummary {
  id: number;
  nome: string;
  cpfCnpj: string;
  telefone: string;
  email: string;
}

interface PropriedadeSummary {
  id: number;
  nome: string;
  proprietario: string;
  cidadeUf: string;
}

const TABS: { key: TabKey; label: string; icon: React.ReactNode; btnLabel?: string }[] = [
  { key: "proprietarios", label: "Proprietarios", icon: <Users className="h-4 w-4" />, btnLabel: "Novo Proprietario" },
  { key: "propriedades", label: "Propriedades", icon: <MapPin className="h-4 w-4" />, btnLabel: "Nova Propriedade" },
  { key: "racas", label: "Racas", icon: <Database className="h-4 w-4" /> },
  { key: "cuidadores", label: "Cuidadores", icon: <Users className="h-4 w-4" /> },
  { key: "fornecedores", label: "Fornecedores", icon: <Truck className="h-4 w-4" />, btnLabel: "Novo Fornecedor" },
];

const EMPTY_CUIDADOR: CuidadorRequest = {
  nome: "",
  tipoDocumento: "CPF",
  nrDocumento: "",
  telefone: "",
  email: "",
};

const inputClass =
  "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function CadastrosGerais() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialTab = getInitialTab(location.state);
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [proprietarios, setProprietarios] = useState<ProprietarioSummary[]>([]);
  const [propriedades, setPropriedades] = useState<PropriedadeSummary[]>([]);
  const [propriedadesRaw, setPropriedadesRaw] = useState<Propriedade[]>([]);
  const [racas, setRacas] = useState<Raca[]>([]);
  const [cuidadores, setCuidadores] = useState<Cuidador[]>([]);
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [vinculos, setVinculos] = useState<Record<number, CuidadorPropriedade[]>>({});
  const [pageInfo, setPageInfo] = useState<PageResponse<unknown> | null>(null);
  const [busca, setBusca] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(8);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  const [racaForm, setRacaForm] = useState({ id: "", nome: "" });
  const [cuidadorForm, setCuidadorForm] = useState<CuidadorRequest & { id: string }>({ ...EMPTY_CUIDADOR, id: "" });
  const [vinculoForm, setVinculoForm] = useState({ cuidadorId: "", propriedadeId: "" });

  const currentTab = useMemo(() => TABS.find((tab) => tab.key === activeTab)!, [activeTab]);

  useEffect(() => {
    const nextTab = getInitialTab(location.state);
    if (nextTab !== activeTab) {
      setBusca("");
      setPage(0);
      setActiveTab(nextTab);
    }
  }, [location.state]);

  useEffect(() => {
    setMessage("");
    setErrorMsg("");
    void carregarAba(activeTab);
  }, [activeTab, page, pageSize, busca]);

  async function carregarAba(tab: TabKey) {
    setIsLoading(true);
    setErrorMsg("");

    try {
      if (tab === "proprietarios") {
        const data = await listarProprietariosPaginado({ busca: busca.trim() || undefined, page, size: pageSize, sort: "nome,asc" });
        setProprietarios(combinarComProprietariosRecentes(data.content).map(mapProprietarioToSummary));
        setPageInfo(data);
      }

      if (tab === "propriedades" || tab === "cuidadores") {
        const dataPage = await listarPropriedadesPaginado({
          busca: tab === "propriedades" ? busca.trim() || undefined : undefined,
          page: tab === "propriedades" ? page : 0,
          size: tab === "propriedades" ? pageSize : 1000,
          sort: "nome,asc",
        });
        const data = dataPage.content;
        const proprietariosPorPropriedade = await carregarProprietariosDasPropriedades(data);
        setPropriedadesRaw(data);
        setPropriedades(data.map((item) => mapPropriedadeToSummary(item, proprietariosPorPropriedade.get(item.id) ?? [])));
        if (tab === "propriedades") setPageInfo(dataPage);
      }

      if (tab === "racas") {
        const data = await listarRacasPaginado({ busca: busca.trim() || undefined, page, size: pageSize, sort: "nome,asc" });
        setRacas(data.content);
        setPageInfo(data);
      }

      if (tab === "cuidadores") {
        const dataPage = await listarCuidadoresPaginado({ busca: busca.trim() || undefined, page, size: pageSize, sort: "nome,asc" });
        const data = dataPage.content;
        setCuidadores(data);
        await carregarVinculosCuidadores(data);
        setPageInfo(dataPage);
      }

      if (tab === "fornecedores") {
        const data = await listarFornecedoresPaginado({ busca: busca.trim() || undefined, page, size: pageSize, sort: "nome,asc" });
        setFornecedores(data.content);
        setPageInfo(data);
      }
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar os dados.");
    } finally {
      setIsLoading(false);
    }
  }

  async function carregarVinculosCuidadores(data: Cuidador[]) {
    const pairs = await Promise.all(
      data
        .filter((cuidador) => typeof cuidador.id === "number" && cuidador.id > 0)
        .map(async (cuidador) => {
        try {
          return [cuidador.id, await listarPropriedadesDoCuidador(cuidador.id)] as const;
        } catch {
          return [cuidador.id, [] as CuidadorPropriedade[]] as const;
        }
      }),
    );
    setVinculos(Object.fromEntries(pairs));
  }

  const handleNovoCadastro = () => {
    const routes: Partial<Record<TabKey, string>> = {
      proprietarios: "/cadastros/proprietario/novo",
      propriedades: "/cadastros/propriedade/nova",
      fornecedores: "/cadastros/fornecedor/novo",
    };

    if (routes[activeTab]) navigate(routes[activeTab]);
  };

  const handleDeleteProprietario = async (id: number) => {
    if (!window.confirm("Deseja realmente excluir este proprietario?")) return;
    setIsDeletingId(`proprietario-${id}`);
    setErrorMsg("");

    try {
      await excluirProprietario(id);
      removerProprietarioRecente(id);
      await carregarAba("proprietarios");
      setMessage("Proprietario removido com sucesso.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel excluir o proprietario.");
    } finally {
      setIsDeletingId(null);
    }
  };

  const handleDeletePropriedade = async (id: number) => {
    if (!window.confirm("Deseja realmente excluir esta propriedade?")) return;
    setIsDeletingId(`propriedade-${id}`);
    setErrorMsg("");

    try {
      await excluirPropriedade(id);
      await carregarAba("propriedades");
      setMessage("Propriedade removida com sucesso.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel excluir a propriedade.");
    } finally {
      setIsDeletingId(null);
    }
  };

  const handleDeleteFornecedor = async (id: number) => {
    if (!window.confirm("Deseja realmente excluir este fornecedor?")) return;
    setIsDeletingId(`fornecedor-${id}`);
    setErrorMsg("");
    setMessage("");

    try {
      await excluirFornecedor(id);
      await carregarAba("fornecedores");
      setMessage("Fornecedor removido com sucesso.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel excluir o fornecedor.");
    } finally {
      setIsDeletingId(null);
    }
  };

  const handleSalvarRaca = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setErrorMsg("");
    setMessage("");

    try {
      if (racaForm.id) {
        await atualizarRaca(racaForm.id, { nome: racaForm.nome });
        setMessage("Raca atualizada com sucesso.");
      } else {
        await cadastrarRaca({ nome: racaForm.nome });
        setMessage("Raca cadastrada com sucesso.");
      }
      setRacaForm({ id: "", nome: "" });
      await carregarAba("racas");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel salvar a raca.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusRaca = async (raca: Raca) => {
    const nextStatus: StatusNumerico = raca.status === 0 ? 1 : 0;
    setErrorMsg("");
    try {
      await alterarStatusRaca(raca.id, nextStatus);
      await carregarAba("racas");
      setMessage(nextStatus === 0 ? "Raca ativada." : "Raca inativada.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel alterar o status da raca.");
    }
  };

  const handleSalvarCuidador = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setErrorMsg("");
    setMessage("");

    try {
      const payload: CuidadorRequest = {
        nome: cuidadorForm.nome,
        tipoDocumento: cuidadorForm.tipoDocumento,
        nrDocumento: cuidadorForm.nrDocumento,
        telefone: cuidadorForm.telefone,
        email: cuidadorForm.email,
      };

      if (cuidadorForm.id) {
        await atualizarCuidador(cuidadorForm.id, payload);
        setMessage("Cuidador atualizado com sucesso.");
      } else {
        await cadastrarCuidador(payload);
        setMessage("Cuidador cadastrado com sucesso.");
      }

      setCuidadorForm({ ...EMPTY_CUIDADOR, id: "" });
      const data = await listarCuidadores({ busca: busca.trim() || undefined, page, size: pageSize, sort: "nome,asc" });
      setCuidadores(data);
      await carregarVinculosCuidadores(data);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel salvar o cuidador.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleVincularCuidador = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!vinculoForm.cuidadorId || !vinculoForm.propriedadeId) {
      setErrorMsg("Selecione o cuidador e a propriedade.");
      return;
    }

    setIsSaving(true);
    setErrorMsg("");
    setMessage("");

    try {
      await vincularCuidadorPropriedade(vinculoForm.cuidadorId, Number(vinculoForm.propriedadeId));
      setVinculoForm({ cuidadorId: "", propriedadeId: "" });
      const data = await listarCuidadores({ busca: busca.trim() || undefined, page, size: pageSize, sort: "nome,asc" });
      setCuidadores(data);
      await carregarVinculosCuidadores(data);
      setMessage("Cuidador vinculado a propriedade.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel vincular o cuidador.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusVinculo = async (cuidadorId: number, vinculo: CuidadorPropriedade) => {
    const propriedadeId = getVinculoPropriedadeId(vinculo);
    if (!propriedadeId) {
      setErrorMsg("Nao foi possivel identificar a propriedade do vinculo.");
      return;
    }

    const nextStatus: StatusNumerico = vinculo.status === 0 ? 1 : 0;
    setErrorMsg("");

    try {
      await alterarStatusVinculoCuidador(cuidadorId, propriedadeId, nextStatus);
      await carregarVinculosCuidadores(cuidadores);
      setMessage(nextStatus === 0 ? "Vinculo ativado." : "Vinculo inativado.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel alterar o vinculo.");
    }
  };

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-brand-blue sm:text-2xl">Cadastros Gerais</h1>
          <p className="mt-1 text-sm text-neutral-500">Gerenciamento de proprietarios, propriedades, racas, cuidadores e fornecedores.</p>
        </div>
        {currentTab.btnLabel && (
          <button type="button" onClick={handleNovoCadastro} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90">
            <Plus className="h-4 w-4" />
            {currentTab.btnLabel}
          </button>
        )}
      </div>

      <div className="flex overflow-x-auto border-b border-neutral-200">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setBusca("");
              setPage(0);
              setActiveTab(tab.key);
            }}
            className={`inline-flex items-center gap-2 whitespace-nowrap px-6 py-3.5 text-sm font-semibold transition-colors ${
              tab.key === activeTab ? "border-b-2 border-brand-blue text-brand-blue" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 border-b border-neutral-100 p-6 md:grid-cols-[1fr_auto] md:items-center">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input type="text" value={busca} onChange={(event) => { setBusca(event.target.value); setPage(0); }} placeholder={`Buscar em ${currentTab.label.toLowerCase()}...`} className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-sm text-neutral-700 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
        </div>
      </div>

      {(message || errorMsg || isLoading) && (
        <div className="space-y-2 border-b border-neutral-100 p-6">
          {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando dados...</div>}
          {message && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{message}</div>}
          {errorMsg && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>}
        </div>
      )}

      {activeTab === "racas" && renderRacas({ racas, racaForm, setRacaForm, onSubmit: handleSalvarRaca, onStatus: handleStatusRaca, isSaving })}
      {activeTab === "cuidadores" &&
        renderCuidadores({
          cuidadores,
          vinculos,
          propriedadesRaw,
          cuidadorForm,
          setCuidadorForm,
          vinculoForm,
          setVinculoForm,
          onSubmit: handleSalvarCuidador,
          onVincular: handleVincularCuidador,
          onStatusVinculo: handleStatusVinculo,
          isSaving,
        })}
      {activeTab === "proprietarios" && renderProprietariosTable(proprietarios, (id) => navigate(`/cadastros/proprietario/editar/${id}`), handleDeleteProprietario, isDeletingId)}
      {activeTab === "propriedades" &&
        renderPropriedadesTable(
          propriedades,
          (nome) => navigate("/plantel", { state: { propriedadeNome: nome } }),
          (id) => navigate(`/cadastros/propriedade/editar/${id}`),
          handleDeletePropriedade,
          isDeletingId,
        )}
      {activeTab === "fornecedores" && renderFornecedoresTable(fornecedores, (id) => navigate(`/cadastros/fornecedor/editar/${id}`), handleDeleteFornecedor, isDeletingId)}
      {pageInfo && (
        <PaginationControls page={pageInfo} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(0); }} />
      )}
    </div>
  );
}

function getInitialTab(state: unknown): TabKey {
  if (state && typeof state === "object") {
    const activeTab = (state as { activeTab?: unknown }).activeTab;
    if (TABS.some((tab) => tab.key === activeTab)) return activeTab as TabKey;
  }

  return "proprietarios";
}

function renderRacas({
  racas,
  racaForm,
  setRacaForm,
  onSubmit,
  onStatus,
  isSaving,
}: {
  racas: Raca[];
  racaForm: { id: string; nome: string };
  setRacaForm: React.Dispatch<React.SetStateAction<{ id: string; nome: string }>>;
  onSubmit: (event: React.FormEvent) => void;
  onStatus: (raca: Raca) => void;
  isSaving: boolean;
}) {
  return (
    <div>
      <form onSubmit={onSubmit} className="grid gap-4 border-b border-neutral-100 p-6 md:grid-cols-[1fr_auto_auto] md:items-end">
        <div className="space-y-1.5">
          <label htmlFor="nomeRaca" className="block text-sm font-semibold text-neutral-700">Nome da raca</label>
          <input id="nomeRaca" value={racaForm.nome} onChange={(event) => setRacaForm((prev) => ({ ...prev, nome: event.target.value }))} required className={inputClass} placeholder="Ex: Mangalarga Marchador" />
        </div>
        <button type="submit" disabled={isSaving} className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-70">
          <Save className="h-4 w-4" />
          {racaForm.id ? "Salvar Raca" : "Cadastrar Raca"}
        </button>
        {racaForm.id && (
          <button type="button" onClick={() => setRacaForm({ id: "", nome: "" })} className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100">
            Cancelar
          </button>
        )}
      </form>
      <TableShell empty={racas.length === 0} emptyText="Nenhuma raca encontrada.">
        <thead>
          <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
            <th className="px-6 py-3">Nome</th>
            <th className="px-6 py-3">Status</th>
            <th className="px-6 py-3 text-right">Acoes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {racas.map((raca) => (
            <tr key={raca.id} className="hover:bg-neutral-50">
              <td className="px-6 py-4 font-semibold text-neutral-800">{raca.nome}</td>
              <td className="px-6 py-4"><StatusBadge status={raca.status} /></td>
              <td className="px-6 py-4">
                <div className="flex justify-end gap-1">
                  <IconButton title="Editar" onClick={() => setRacaForm({ id: String(raca.id), nome: raca.nome })}><Edit className="h-4 w-4" /></IconButton>
                  <IconButton title={raca.status === 0 ? "Inativar" : "Ativar"} onClick={() => onStatus(raca)}><Power className="h-4 w-4" /></IconButton>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </TableShell>
    </div>
  );
}

function renderCuidadores(props: {
  cuidadores: Cuidador[];
  vinculos: Record<number, CuidadorPropriedade[]>;
  propriedadesRaw: Propriedade[];
  cuidadorForm: CuidadorRequest & { id: string };
  setCuidadorForm: React.Dispatch<React.SetStateAction<CuidadorRequest & { id: string }>>;
  vinculoForm: { cuidadorId: string; propriedadeId: string };
  setVinculoForm: React.Dispatch<React.SetStateAction<{ cuidadorId: string; propriedadeId: string }>>;
  onSubmit: (event: React.FormEvent) => void;
  onVincular: (event: React.FormEvent) => void;
  onStatusVinculo: (cuidadorId: number, vinculo: CuidadorPropriedade) => void;
  isSaving: boolean;
}) {
  const { cuidadores, propriedadesRaw, cuidadorForm, setCuidadorForm, vinculoForm, setVinculoForm, vinculos, onSubmit, onVincular, onStatusVinculo, isSaving } = props;

  return (
    <div>
      <form onSubmit={onSubmit} className="grid gap-4 border-b border-neutral-100 p-6 md:grid-cols-2 xl:grid-cols-6 xl:items-end">
        <Input label="Nome" value={cuidadorForm.nome} onChange={(value) => setCuidadorForm((prev) => ({ ...prev, nome: value }))} required />
        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-neutral-700" htmlFor="tipoDocumentoCuidador">Documento</label>
          <select id="tipoDocumentoCuidador" value={cuidadorForm.tipoDocumento} onChange={(event) => setCuidadorForm((prev) => ({ ...prev, tipoDocumento: event.target.value as CuidadorRequest["tipoDocumento"] }))} className={inputClass}>
            <option value="CPF">CPF</option>
            <option value="CNPJ">CNPJ</option>
          </select>
        </div>
        <Input label="Numero" value={cuidadorForm.nrDocumento} onChange={(value) => setCuidadorForm((prev) => ({ ...prev, nrDocumento: value }))} required />
        <Input label="Telefone" value={cuidadorForm.telefone} onChange={(value) => setCuidadorForm((prev) => ({ ...prev, telefone: value }))} required />
        <Input label="Email" type="email" value={cuidadorForm.email} onChange={(value) => setCuidadorForm((prev) => ({ ...prev, email: value }))} required />
        <button type="submit" disabled={isSaving} className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-70">
          <Save className="h-4 w-4" />
          {cuidadorForm.id ? "Salvar" : "Cadastrar"}
        </button>
      </form>

      <form onSubmit={onVincular} className="grid gap-4 border-b border-neutral-100 bg-neutral-50 p-6 md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div className="space-y-1.5">
          <label htmlFor="cuidadorVinculo" className="block text-sm font-semibold text-neutral-700">Cuidador</label>
          <select id="cuidadorVinculo" value={vinculoForm.cuidadorId} onChange={(event) => setVinculoForm((prev) => ({ ...prev, cuidadorId: event.target.value }))} className={inputClass}>
            <option value="">Selecione...</option>
            {cuidadores.map((cuidador) => <option key={cuidador.id} value={cuidador.id}>{cuidador.nome || `Cuidador #${cuidador.id}`}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="propriedadeVinculo" className="block text-sm font-semibold text-neutral-700">Propriedade</label>
          <select id="propriedadeVinculo" value={vinculoForm.propriedadeId} onChange={(event) => setVinculoForm((prev) => ({ ...prev, propriedadeId: event.target.value }))} className={inputClass}>
            <option value="">Selecione...</option>
            {propriedadesRaw.map((propriedade) => <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>)}
          </select>
        </div>
        <button type="submit" disabled={isSaving} className="inline-flex items-center justify-center gap-2 rounded-lg border border-brand-blue bg-white px-5 py-2.5 text-sm font-semibold text-brand-blue">
          <Link2 className="h-4 w-4" />
          Vincular
        </button>
      </form>

      <TableShell empty={cuidadores.length === 0} emptyText="Nenhum cuidador encontrado.">
        <thead>
          <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
            <th className="px-6 py-3">Cuidador</th>
            <th className="px-6 py-3">Documento</th>
            <th className="px-6 py-3">Contato</th>
            <th className="px-6 py-3">Vinculos</th>
            <th className="px-6 py-3 text-right">Acoes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {cuidadores.map((cuidador) => (
            <tr key={cuidador.id} className="hover:bg-neutral-50">
              <td className="px-6 py-4 font-semibold text-neutral-800">{cuidador.nome || `Cuidador #${cuidador.id}`}</td>
              <td className="px-6 py-4 text-neutral-600">{cuidador.tipoDocumento} {cuidador.nrDocumento}</td>
              <td className="px-6 py-4 text-neutral-600">{cuidador.telefone}<br /><span className="text-xs text-neutral-400">{cuidador.email}</span></td>
              <td className="px-6 py-4">
                <div className="flex flex-wrap gap-2">
                  {(vinculos[cuidador.id] ?? []).map((vinculo) => (
                    <button key={`${cuidador.id}-${getVinculoPropriedadeId(vinculo) ?? vinculo.id}`} type="button" onClick={() => onStatusVinculo(cuidador.id, vinculo)} className="rounded-full border border-neutral-200 px-3 py-1 text-xs font-semibold text-neutral-600 hover:border-brand-blue hover:text-brand-blue">
                      {getVinculoNome(vinculo)} - {vinculo.status === 1 ? "inativo" : "ativo"}
                    </button>
                  ))}
                  {(vinculos[cuidador.id] ?? []).length === 0 && <span className="text-sm text-neutral-400">Sem vinculos</span>}
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="flex justify-end">
                  <IconButton title="Editar" onClick={() => setCuidadorForm({ ...cuidador, id: String(cuidador.id) })}><Edit className="h-4 w-4" /></IconButton>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </TableShell>
    </div>
  );
}

function renderProprietariosTable(proprietarios: ProprietarioSummary[], onEdit: (id: number) => void, onDelete: (id: number) => void, deletingId: string | null) {
  return (
    <TableShell empty={proprietarios.length === 0} emptyText="Nenhum proprietario encontrado.">
      <thead>
        <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
          <th className="px-6 py-3">Nome / Razao Social</th>
          <th className="px-6 py-3">CPF / CNPJ</th>
          <th className="px-6 py-3">Telefone</th>
          <th className="px-6 py-3">Email</th>
          <th className="px-6 py-3 text-right">Acoes</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-100">
        {proprietarios.map((proprietario) => (
          <tr key={proprietario.id} className="hover:bg-neutral-50">
            <td className="px-6 py-4 font-semibold text-neutral-800">{proprietario.nome}</td>
            <td className="px-6 py-4 text-neutral-600">{proprietario.cpfCnpj}</td>
            <td className="px-6 py-4 text-neutral-600">{proprietario.telefone}</td>
            <td className="px-6 py-4 text-neutral-600">{proprietario.email}</td>
            <td className="px-6 py-4"><ActionButtons onEdit={() => onEdit(proprietario.id)} onDelete={() => onDelete(proprietario.id)} isDeleting={deletingId === `proprietario-${proprietario.id}`} /></td>
          </tr>
        ))}
      </tbody>
    </TableShell>
  );
}

function renderPropriedadesTable(propriedades: PropriedadeSummary[], onViewAnimals: (nome: string) => void, onEdit: (id: number) => void, onDelete: (id: number) => void, deletingId: string | null) {
  return (
    <TableShell empty={propriedades.length === 0} emptyText="Nenhuma propriedade encontrada.">
      <thead>
        <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
          <th className="px-6 py-3">Nome da Propriedade</th>
          <th className="px-6 py-3">Proprietario Responsavel</th>
          <th className="px-6 py-3">Cidade / UF</th>
          <th className="px-6 py-3 text-right">Acoes</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-100">
        {propriedades.map((propriedade) => (
          <tr key={propriedade.id} className="hover:bg-neutral-50">
            <td className="px-6 py-4 font-semibold text-neutral-800">{propriedade.nome}</td>
            <td className="px-6 py-4 text-neutral-600">{propriedade.proprietario}</td>
            <td className="px-6 py-4 text-neutral-600">{propriedade.cidadeUf}</td>
            <td className="px-6 py-4"><ActionButtons onViewAnimals={() => onViewAnimals(propriedade.nome)} onEdit={() => onEdit(propriedade.id)} onDelete={() => onDelete(propriedade.id)} isDeleting={deletingId === `propriedade-${propriedade.id}`} /></td>
          </tr>
        ))}
      </tbody>
    </TableShell>
  );
}

function renderFornecedoresTable(fornecedores: Fornecedor[], onEdit: (id: number) => void, onDelete: (id: number) => void, deletingId: string | null) {
  return (
    <TableShell empty={fornecedores.length === 0} emptyText="Nenhum fornecedor encontrado.">
      <thead>
        <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
          <th className="px-6 py-3">Nome</th>
          <th className="px-6 py-3">Contato</th>
          <th className="px-6 py-3">Telefone</th>
          <th className="px-6 py-3">Email</th>
          <th className="px-6 py-3 text-right">Acoes</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-100">
        {fornecedores.map((fornecedor) => (
          <tr key={fornecedor.id} className="hover:bg-neutral-50">
            <td className="px-6 py-4 font-semibold text-neutral-800">{fornecedor.nome}</td>
            <td className="px-6 py-4 text-neutral-600">{fornecedor.contato || "Nao informado"}</td>
            <td className="px-6 py-4 text-neutral-600">{fornecedor.telefone}</td>
            <td className="px-6 py-4 text-neutral-600">{fornecedor.email}</td>
            <td className="px-6 py-4"><ActionButtons onEdit={() => onEdit(fornecedor.id)} onDelete={() => onDelete(fornecedor.id)} isDeleting={deletingId === `fornecedor-${fornecedor.id}`} /></td>
          </tr>
        ))}
      </tbody>
    </TableShell>
  );
}

function TableShell({ children, empty, emptyText }: { children: React.ReactNode; empty: boolean; emptyText: string }) {
  if (empty) return <div className="p-6 text-sm text-neutral-500">{emptyText}</div>;
  return <div className="overflow-x-auto"><table className="w-full text-left text-sm">{children}</table></div>;
}

function Input({ label, value, onChange, type = "text", required = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-neutral-700">{label}</label>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} required={required} className={inputClass} />
    </div>
  );
}

function StatusBadge({ status }: { status?: StatusNumerico }) {
  const isActive = status !== 1;
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${isActive ? "bg-green-100 text-green-700" : "bg-neutral-200 text-neutral-600"}`}>{isActive ? "Ativo" : "Inativo"}</span>;
}

function IconButton({ title, onClick, children }: { title: string; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={title} title={title} className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
      {children}
    </button>
  );
}

function ActionButtons({ onViewAnimals, onEdit, onDelete, isDeleting }: { onViewAnimals?: () => void; onEdit?: () => void; onDelete?: () => void; isDeleting?: boolean }) {
  return (
    <div className="flex items-center justify-end gap-1">
      {onViewAnimals && <IconButton title="Ver animais" onClick={onViewAnimals}><Database className="h-4 w-4" /></IconButton>}
      <IconButton title="Editar" onClick={onEdit}><Edit className="h-4 w-4" /></IconButton>
      {onDelete && (
        <button type="button" onClick={onDelete} disabled={isDeleting} aria-label="Excluir" title="Excluir" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-60">
          <Power className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function mapProprietarioToSummary(proprietario: Proprietario): ProprietarioSummary {
  return { id: proprietario.id, nome: proprietario.nome, cpfCnpj: proprietario.nrDocumento, telefone: proprietario.telefone, email: proprietario.email };
}

function mapPropriedadeToSummary(propriedade: Propriedade, proprietariosDaPropriedade: ProprietarioResumo[]): PropriedadeSummary {
  return {
    id: propriedade.id,
    nome: propriedade.nome,
    proprietario: getProprietarioNome(propriedade, proprietariosDaPropriedade),
    cidadeUf: [propriedade.cidade, propriedade.estado].filter(Boolean).join(" / "),
  };
}

async function carregarProprietariosDasPropriedades(propriedades: Propriedade[]) {
  const resultados = await Promise.all(
    propriedades.map(async (propriedade) => {
      try {
        return [propriedade.id, await listarProprietariosDaPropriedade(propriedade.id)] as const;
      } catch {
        return [propriedade.id, [] as ProprietarioResumo[]] as const;
      }
    }),
  );
  return new Map<number, ProprietarioResumo[]>(resultados);
}

function getProprietarioNome(propriedade: Propriedade, proprietariosDaPropriedade: ProprietarioResumo[]) {
  const nomeDoResumo = proprietariosDaPropriedade.find((proprietario) => typeof proprietario.nome === "string" && proprietario.nome.trim())?.nome;
  if (nomeDoResumo) return nomeDoResumo;

  const nomeDireto = [
    propriedade.nomeProprietario,
    propriedade.proprietarioNome,
    propriedade.proprietarioResponsavel,
    propriedade.responsavel,
    typeof propriedade.proprietario === "object" && propriedade.proprietario !== null ? propriedade.proprietario.nome : undefined,
  ].find((value): value is string => typeof value === "string" && value.trim().length > 0);

  return nomeDireto ?? "Nao informado";
}

function getVinculoPropriedadeId(vinculo: CuidadorPropriedade) {
  if (typeof vinculo.propriedadeId === "number") return vinculo.propriedadeId;
  if (typeof vinculo.propriedade === "number") return vinculo.propriedade;
  if (typeof vinculo.propriedade === "object" && vinculo.propriedade !== null && typeof vinculo.propriedade.id === "number") return vinculo.propriedade.id;
  return undefined;
}

function getVinculoNome(vinculo: CuidadorPropriedade) {
  if (vinculo.nomePropriedade) return vinculo.nomePropriedade;
  if (typeof vinculo.propriedade === "string") return vinculo.propriedade;
  if (typeof vinculo.propriedade === "object" && vinculo.propriedade !== null && vinculo.propriedade.nome) return vinculo.propriedade.nome;
  const propriedadeId = getVinculoPropriedadeId(vinculo);
  return propriedadeId ? `Propriedade #${propriedadeId}` : `Vinculo #${vinculo.id}`;
}
