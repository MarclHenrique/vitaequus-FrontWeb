import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, MapPin, Truck, Edit, Trash2, Plus, List } from "lucide-react";
import { excluirProprietario, listarProprietarios, type Proprietario } from "../../services/proprietarios";
import { excluirPropriedade, listarPropriedades, type Propriedade } from "../../services/propriedades";

type TabKey = "proprietarios" | "propriedades" | "fornecedores";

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

interface FornecedorSummary {
  id: number;
  nomeFantasia: string;
  cnpj: string;
  categoria: string;
  telefone: string;
}

const FORNECEDORES: FornecedorSummary[] = [
  {
    id: 1,
    nomeFantasia: "VetPharma S/A",
    cnpj: "98.765.432/0001-10",
    categoria: "Medicamentos",
    telefone: "(11) 4002-8922",
  },
  {
    id: 2,
    nomeFantasia: "Agropecuaria Central",
    cnpj: "11.222.333/0001-44",
    categoria: "Racao e Suplementos",
    telefone: "(31) 3456-7890",
  },
];

const TABS: { key: TabKey; label: string; icon: React.ReactNode; btnLabel: string }[] = [
  {
    key: "proprietarios",
    label: "Proprietarios",
    icon: <Users className="h-4 w-4" />,
    btnLabel: "Novo Proprietario",
  },
  {
    key: "propriedades",
    label: "Propriedades",
    icon: <MapPin className="h-4 w-4" />,
    btnLabel: "Nova Propriedade",
  },
  {
    key: "fornecedores",
    label: "Fornecedores",
    icon: <Truck className="h-4 w-4" />,
    btnLabel: "Novo Fornecedor",
  },
];

export default function CadastrosGerais() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>("proprietarios");
  const [proprietarios, setProprietarios] = useState<ProprietarioSummary[]>([]);
  const [propriedades, setPropriedades] = useState<PropriedadeSummary[]>([]);
  const [isLoadingProprietarios, setIsLoadingProprietarios] = useState(false);
  const [isLoadingPropriedades, setIsLoadingPropriedades] = useState(false);
  const [errorProprietarios, setErrorProprietarios] = useState("");
  const [errorPropriedades, setErrorPropriedades] = useState("");
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  const currentTab = TABS.find((tab) => tab.key === activeTab)!;

  useEffect(() => {
    if (activeTab !== "proprietarios") {
      return;
    }

    let isMounted = true;

    async function carregarProprietarios() {
      setIsLoadingProprietarios(true);
      setErrorProprietarios("");

      try {
        const data = await listarProprietarios();

        if (isMounted) {
          setProprietarios(data.map(mapProprietarioToSummary));
        }
      } catch (error) {
        if (isMounted) {
          setErrorProprietarios(
            error instanceof Error ? error.message : "Nao foi possivel carregar os proprietarios.",
          );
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
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== "propriedades") {
      return;
    }

    let isMounted = true;

    async function carregarPropriedades() {
      setIsLoadingPropriedades(true);
      setErrorPropriedades("");

      try {
        const [data, listaProprietarios] = await Promise.all([listarPropriedades(), listarProprietarios()]);

        if (isMounted) {
          setPropriedades(data.map((item) => mapPropriedadeToSummary(item, listaProprietarios)));
        }
      } catch (error) {
        if (isMounted) {
          setErrorPropriedades(error instanceof Error ? error.message : "Nao foi possivel carregar as propriedades.");
        }
      } finally {
        if (isMounted) {
          setIsLoadingPropriedades(false);
        }
      }
    }

    void carregarPropriedades();

    return () => {
      isMounted = false;
    };
  }, [activeTab]);

  const handleNovoCadastro = () => {
    const routes: Record<TabKey, string> = {
      proprietarios: "/cadastros/proprietario/novo",
      propriedades: "/cadastros/propriedade/nova",
      fornecedores: "/cadastros/fornecedor/novo",
    };

    navigate(routes[activeTab]);
  };

  const handleDeleteProprietario = async (id: number) => {
    if (!window.confirm("Deseja realmente excluir este proprietario?")) {
      return;
    }

    setIsDeletingId(`proprietario-${id}`);
    setErrorProprietarios("");

    try {
      await excluirProprietario(id);
      setProprietarios((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      setErrorProprietarios(error instanceof Error ? error.message : "Nao foi possivel excluir o proprietario.");
    } finally {
      setIsDeletingId(null);
    }
  };

  const handleDeletePropriedade = async (id: number) => {
    if (!window.confirm("Deseja realmente excluir esta propriedade?")) {
      return;
    }

    setIsDeletingId(`propriedade-${id}`);
    setErrorPropriedades("");

    try {
      await excluirPropriedade(id);
      setPropriedades((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      setErrorPropriedades(error instanceof Error ? error.message : "Nao foi possivel excluir a propriedade.");
    } finally {
      setIsDeletingId(null);
    }
  };

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-brand-blue sm:text-2xl">Cadastros Gerais</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Gerenciamento de proprietarios, propriedades e fornecedores parceiros.
          </p>
        </div>
        <button
          type="button"
          onClick={handleNovoCadastro}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          {currentTab.btnLabel}
        </button>
      </div>

      <div className="flex border-b border-neutral-200">
        {TABS.map((tab) => {
          const isActive = tab.key === activeTab;

          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold transition-colors ${
                isActive ? "border-b-2 border-brand-blue text-brand-blue" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="overflow-x-auto">
        {activeTab === "proprietarios" &&
          renderProprietariosTable({
            proprietarios,
            isLoading: isLoadingProprietarios,
            errorMessage: errorProprietarios,
            onEdit: (id) => navigate(`/cadastros/proprietario/editar/${id}`),
            onDelete: handleDeleteProprietario,
            deletingId: isDeletingId,
          })}
        {activeTab === "propriedades" &&
          renderPropriedadesTable(
            propriedades,
            isLoadingPropriedades,
            errorPropriedades,
            (nome) =>
              navigate("/plantel", {
                state: { propriedadeNome: nome },
              }),
            (id) => navigate(`/cadastros/propriedade/editar/${id}`),
            handleDeletePropriedade,
            isDeletingId,
          )}
        {activeTab === "fornecedores" &&
          renderFornecedoresTable((id) => navigate(`/cadastros/fornecedor/editar/${id}`))}
      </div>
    </div>
  );
}

function mapProprietarioToSummary(proprietario: Proprietario): ProprietarioSummary {
  return {
    id: proprietario.id,
    nome: proprietario.nome,
    cpfCnpj: proprietario.nrDocumento,
    telefone: proprietario.telefone,
    email: proprietario.email,
  };
}

function mapPropriedadeToSummary(propriedade: Propriedade, proprietarios: Proprietario[]): PropriedadeSummary {
  const proprietario = getProprietarioNome(propriedade, proprietarios);

  return {
    id: propriedade.id,
    nome: propriedade.nome,
    proprietario,
    cidadeUf: [propriedade.cidade, propriedade.estado].filter(Boolean).join(" / "),
  };
}

function getProprietarioNome(propriedade: Propriedade, proprietarios: Proprietario[]) {
  const nomeDireto = [
    propriedade.nomeProprietario,
    propriedade.proprietarioNome,
    propriedade.proprietarioResponsavel,
    propriedade.responsavel,
    typeof propriedade.proprietario === "object" && propriedade.proprietario !== null
      ? propriedade.proprietario.nome
      : undefined,
  ].find((value): value is string => typeof value === "string" && value.trim().length > 0);

  if (nomeDireto) {
    return nomeDireto;
  }

  const proprietarioId =
    typeof propriedade.proprietarioId === "number"
      ? propriedade.proprietarioId
      : typeof propriedade.idProprietario === "number"
        ? propriedade.idProprietario
        : typeof propriedade.proprietarioResponsavelId === "number"
          ? propriedade.proprietarioResponsavelId
          : typeof propriedade.proprietario === "number"
            ? propriedade.proprietario
            : typeof propriedade.proprietario === "string" && /^\d+$/.test(propriedade.proprietario)
              ? Number(propriedade.proprietario)
              : typeof propriedade.proprietario === "object" &&
                  propriedade.proprietario !== null &&
                  typeof propriedade.proprietario.id === "number"
                ? propriedade.proprietario.id
                : undefined;

  if (typeof proprietarioId === "number") {
    return proprietarios.find((item) => item.id === proprietarioId)?.nome ?? `Proprietario #${proprietarioId}`;
  }

  return "Nao informado";
}

function ActionButtons({
  onViewAnimals,
  onEdit,
  onDelete,
  isDeleting,
}: {
  onViewAnimals?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  isDeleting?: boolean;
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      {onViewAnimals && (
        <button
          type="button"
          onClick={onViewAnimals}
          aria-label="Ver animais desta propriedade"
          title="Ver animais desta propriedade"
          className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-brand-blue/10 hover:text-brand-blue"
        >
          <List className="h-4 w-4" />
        </button>
      )}
      <button
        type="button"
        onClick={onEdit}
        disabled={isDeleting}
        aria-label="Editar"
        title="Editar"
        className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Edit className="h-4 w-4" />
      </button>
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          disabled={isDeleting}
          aria-label="Excluir"
          title="Excluir"
          className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function renderProprietariosTable({
  proprietarios,
  isLoading,
  errorMessage,
  onEdit,
  onDelete,
  deletingId,
}: {
  proprietarios: ProprietarioSummary[];
  isLoading: boolean;
  errorMessage: string;
  onEdit: (id: number) => void;
  onDelete: (id: number) => void;
  deletingId: string | null;
}) {
  if (isLoading) {
    return <div className="p-6 text-sm text-neutral-500">Carregando proprietarios...</div>;
  }

  if (errorMessage) {
    return <div className="p-6 text-sm text-red-600">{errorMessage}</div>;
  }

  if (proprietarios.length === 0) {
    return <div className="p-6 text-sm text-neutral-500">Nenhum proprietario encontrado.</div>;
  }

  return (
    <table className="w-full text-left text-sm">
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
          <tr key={proprietario.id} className="transition-colors hover:bg-neutral-50">
            <td className="px-6 py-4 font-semibold text-neutral-800">{proprietario.nome}</td>
            <td className="px-6 py-4 text-neutral-600">{proprietario.cpfCnpj}</td>
            <td className="px-6 py-4 text-neutral-600">{proprietario.telefone}</td>
            <td className="px-6 py-4 text-neutral-600">{proprietario.email}</td>
            <td className="px-6 py-4">
              <ActionButtons
                onEdit={() => onEdit(proprietario.id)}
                onDelete={() => onDelete(proprietario.id)}
                isDeleting={deletingId === `proprietario-${proprietario.id}`}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function renderPropriedadesTable(
  propriedades: PropriedadeSummary[],
  isLoading: boolean,
  errorMessage: string,
  onViewAnimals: (nome: string) => void,
  onEdit: (id: number) => void,
  onDelete: (id: number) => void,
  deletingId: string | null,
) {
  if (isLoading) {
    return <div className="p-6 text-sm text-neutral-500">Carregando propriedades...</div>;
  }

  if (errorMessage) {
    return <div className="p-6 text-sm text-red-600">{errorMessage}</div>;
  }

  if (propriedades.length === 0) {
    return <div className="p-6 text-sm text-neutral-500">Nenhuma propriedade encontrada.</div>;
  }

  return (
    <table className="w-full text-left text-sm">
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
          <tr key={propriedade.id} className="transition-colors hover:bg-neutral-50">
            <td className="px-6 py-4 font-semibold text-neutral-800">{propriedade.nome}</td>
            <td className="px-6 py-4 text-neutral-600">{propriedade.proprietario}</td>
            <td className="px-6 py-4 text-neutral-600">{propriedade.cidadeUf}</td>
            <td className="px-6 py-4">
              <ActionButtons
                onViewAnimals={() => onViewAnimals(propriedade.nome)}
                onEdit={() => onEdit(propriedade.id)}
                onDelete={() => onDelete(propriedade.id)}
                isDeleting={deletingId === `propriedade-${propriedade.id}`}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function renderFornecedoresTable(onEdit: (id: number) => void) {
  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
          <th className="px-6 py-3">Nome Fantasia</th>
          <th className="px-6 py-3">CNPJ</th>
          <th className="px-6 py-3">Categoria</th>
          <th className="px-6 py-3">Telefone</th>
          <th className="px-6 py-3 text-right">Acoes</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-100">
        {FORNECEDORES.map((fornecedor) => (
          <tr key={fornecedor.id} className="transition-colors hover:bg-neutral-50">
            <td className="px-6 py-4 font-semibold text-neutral-800">{fornecedor.nomeFantasia}</td>
            <td className="px-6 py-4 text-neutral-600">{fornecedor.cnpj}</td>
            <td className="px-6 py-4">
              <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                {fornecedor.categoria}
              </span>
            </td>
            <td className="px-6 py-4 text-neutral-600">{fornecedor.telefone}</td>
            <td className="px-6 py-4">
              <ActionButtons onEdit={() => onEdit(fornecedor.id)} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
