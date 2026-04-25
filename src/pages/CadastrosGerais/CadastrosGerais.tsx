import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, MapPin, Truck, Edit, Trash2, Plus, List } from "lucide-react";
import { listarProprietarios, type Proprietario } from "../../services/proprietarios";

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

const PROPRIEDADES: PropriedadeSummary[] = [
  {
    id: 1,
    nome: "Fazenda Esperanca",
    proprietario: "Joao da Silva",
    cidadeUf: "Belo Horizonte / MG",
  },
  {
    id: 2,
    nome: "Centro Reprodutivo Sul",
    proprietario: "Haras Boa Vista LTDA",
    cidadeUf: "Curitiba / PR",
  },
];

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
  const [isLoadingProprietarios, setIsLoadingProprietarios] = useState(false);
  const [errorProprietarios, setErrorProprietarios] = useState("");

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

  const handleNovoCadastro = () => {
    const routes: Record<TabKey, string> = {
      proprietarios: "/cadastros/proprietario/novo",
      propriedades: "/cadastros/propriedade/nova",
      fornecedores: "/cadastros/fornecedor/novo",
    };

    navigate(routes[activeTab]);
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
          })}
        {activeTab === "propriedades" &&
          renderPropriedadesTable(
            (nome) =>
              navigate("/plantel", {
                state: { propriedadeNome: nome },
              }),
            (id) => navigate(`/cadastros/propriedade/editar/${id}`),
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

function ActionButtons({ onViewAnimals, onEdit }: { onViewAnimals?: () => void; onEdit?: () => void }) {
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
        aria-label="Editar"
        title="Editar"
        className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue"
      >
        <Edit className="h-4 w-4" />
      </button>
      <button
        type="button"
        aria-label="Excluir"
        title="Excluir"
        className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

function renderProprietariosTable({
  proprietarios,
  isLoading,
  errorMessage,
  onEdit,
}: {
  proprietarios: ProprietarioSummary[];
  isLoading: boolean;
  errorMessage: string;
  onEdit: (id: number) => void;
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
              <ActionButtons onEdit={() => onEdit(proprietario.id)} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function renderPropriedadesTable(onViewAnimals: (nome: string) => void, onEdit: (id: number) => void) {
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
        {PROPRIEDADES.map((propriedade) => (
          <tr key={propriedade.id} className="transition-colors hover:bg-neutral-50">
            <td className="px-6 py-4 font-semibold text-neutral-800">{propriedade.nome}</td>
            <td className="px-6 py-4 text-neutral-600">{propriedade.proprietario}</td>
            <td className="px-6 py-4 text-neutral-600">{propriedade.cidadeUf}</td>
            <td className="px-6 py-4">
              <ActionButtons
                onViewAnimals={() => onViewAnimals(propriedade.nome)}
                onEdit={() => onEdit(propriedade.id)}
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
