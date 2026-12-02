import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Edit, Plus, Search, Trash2 } from "lucide-react";
import PaginationControls from "../../components/Pagination/PaginationControls";
import { listarFornecedores, type Fornecedor } from "../../services/fornecedores";
import { excluirInsumo, listarInsumosPaginado, type Insumo, type TipoInsumo } from "../../services/insumos";

const TIPO_LABEL: Record<TipoInsumo, string> = {
  MEDICAMENTO: "Medicamento",
  HORMONIO: "Hormônio",
  VACINA: "Vacina",
  VERMIFUGO: "Vermífugo",
};

const TIPO_BADGE: Record<TipoInsumo, string> = {
  MEDICAMENTO: "bg-blue-100 text-blue-700",
  HORMONIO: "bg-violet-100 text-violet-700",
  VACINA: "bg-emerald-100 text-emerald-700",
  VERMIFUGO: "bg-amber-100 text-amber-700",
};

const inputClass =
  "rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function EstoqueFarmacia() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");
  const [fornecedorId, setFornecedorId] = useState("");
  const [estoqueBaixo, setEstoqueBaixo] = useState(false);
  const [vencendoAte, setVencendoAte] = useState("");
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([]);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isDeletingId, setIsDeletingId] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(8);

  useEffect(() => {
    async function carregarFornecedores() {
      try {
        setFornecedores(await listarFornecedores());
      } catch (error) {
        setErrorMsg(error instanceof Error ? error.message : "Não foi possível carregar os fornecedores.");
      }
    }

    void carregarFornecedores();
  }, []);

  const filtros = useMemo(() => ({
    tipo: tipo ? (tipo as TipoInsumo) : undefined,
    fornecedorId: fornecedorId ? Number(fornecedorId) : undefined,
    estoqueBaixo,
    vencendoAte: vencendoAte || undefined,
    page,
    size: pageSize,
    sort: "nomeComercial,asc",
  }), [tipo, fornecedorId, estoqueBaixo, vencendoAte, page, pageSize]);

  const insumosQuery = useQuery({
    queryKey: ["insumos", filtros],
    queryFn: () => listarInsumosPaginado(filtros),
  });

  const deleteMutation = useMutation({
    mutationFn: excluirInsumo,
    onSuccess: async () => {
      setMessage("Insumo removido com sucesso.");
      await queryClient.invalidateQueries({ queryKey: ["insumos"] });
    },
    onError: (error) => setErrorMsg(error instanceof Error ? error.message : "Não foi possível excluir o insumo."),
    onSettled: () => setIsDeletingId(null),
  });

  const insumos = insumosQuery.data?.content ?? [];
  const isLoading = insumosQuery.isLoading;

  const insumosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return insumos;

    return insumos.filter((item) =>
      [item.nomeComercial, item.principioAtivo, getFornecedorNome(item)]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(termo)),
    );
  }, [busca, insumos]);

  const handleDelete = async (id: number) => {
    if (!window.confirm("Deseja realmente excluir este insumo?")) return;
    setIsDeletingId(id);
    setMessage("");
    setErrorMsg("");

    deleteMutation.mutate(id);
  };

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-brand-blue sm:text-2xl">Farmácia e Estoque</h1>
          <p className="mt-1 text-sm text-neutral-500">Controle de medicamentos, hormônios, vacinas e vermífugos.</p>
        </div>
        <button type="button" onClick={() => navigate("/farmacia/novo")} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98]">
          <Plus className="h-4 w-4" />
          Novo Insumo
        </button>
      </div>

      <div className="grid gap-3 border-b border-neutral-100 p-6 md:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto_auto] xl:items-center">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input type="text" value={busca} onChange={(event) => { setBusca(event.target.value); setPage(0); }} placeholder="Buscar insumo..." className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-sm text-neutral-700 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
        </div>

        <select value={tipo} onChange={(event) => { setTipo(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todos os tipos</option>
          {Object.entries(TIPO_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>

        <select value={fornecedorId} onChange={(event) => { setFornecedorId(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todos fornecedores</option>
          {fornecedores.map((fornecedor) => <option key={fornecedor.id} value={fornecedor.id}>{fornecedor.nome}</option>)}
        </select>

        <label className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm font-semibold text-neutral-600">
          <input type="checkbox" checked={estoqueBaixo} onChange={(event) => { setEstoqueBaixo(event.target.checked); setPage(0); }} className="h-4 w-4 rounded border-neutral-300 text-brand-blue focus:ring-brand-green" />
          Estoque baixo
        </label>

        <input type="date" value={vencendoAte} onChange={(event) => { setVencendoAte(event.target.value); setPage(0); }} title="Vencendo até" className={inputClass} />
      </div>

      {(message || errorMsg || isLoading) && (
        <div className="space-y-2 border-b border-neutral-100 p-6">
          {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando insumos...</div>}
          {message && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{message}</div>}
          {(errorMsg || insumosQuery.error) && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg || (insumosQuery.error instanceof Error ? insumosQuery.error.message : "Não foi possível carregar os insumos.")}</div>}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
              <th className="px-6 py-3">Insumo</th>
              <th className="px-6 py-3">Tipo</th>
              <th className="px-6 py-3">Unidade</th>
              <th className="px-6 py-3">Estoque</th>
              <th className="px-6 py-3">Validade</th>
              <th className="px-6 py-3">Fornecedor</th>
              <th className="px-6 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {insumosFiltrados.map((item) => {
              const baixo = item.estoqueAtual <= item.estoqueMinimo;
              const validade = getValidadeStatus(item.dataValidade);

              return (
                <tr key={item.id} className={`transition-colors hover:bg-neutral-50 ${baixo ? "bg-amber-50/40" : ""}`}>
                  <td className="px-6 py-4">
                    <p className="font-semibold text-neutral-800">{item.nomeComercial}</p>
                    <p className="text-xs text-neutral-400">{item.principioAtivo || "Princípio ativo não informado"}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TIPO_BADGE[item.tipo] ?? "bg-neutral-100 text-neutral-600"}`}>
                      {TIPO_LABEL[item.tipo] ?? item.tipo}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-neutral-600">{item.unidadeMedida}</td>
                  <td className="px-6 py-4">
                    <span className="font-semibold text-neutral-800">{item.estoqueAtual}</span>
                    <span className="text-neutral-400"> / min. {item.estoqueMinimo}</span>
                    {baixo && <span className="ml-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">Baixo</span>}
                  </td>
                  <td className="px-6 py-4">
                    <span className={validade.className}>{formatDateToDisplay(item.dataValidade)}</span>
                  </td>
                  <td className="px-6 py-4 text-neutral-600">{getFornecedorNome(item)}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <button type="button" onClick={() => navigate(`/farmacia/editar/${item.id}`)} aria-label="Editar" title="Editar" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
                        <Edit className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => handleDelete(item.id)} disabled={isDeletingId === item.id} aria-label="Excluir" title="Excluir" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-60">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {insumosFiltrados.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-sm text-neutral-400">
                  Nenhum insumo encontrado com os filtros selecionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {insumosQuery.data && (
        <PaginationControls page={insumosQuery.data} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(0); }} />
      )}
    </div>
  );
}

function getFornecedorNome(insumo: Insumo) {
  return insumo.fornecedorNome || insumo.fornecedor?.nome || "Não informado";
}

function formatDateToDisplay(value?: string) {
  if (!value) return "Não informada";
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

function getValidadeStatus(value?: string) {
  if (!value) return { className: "text-neutral-500" };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(`${value}T00:00:00`);
  const days = Math.ceil((date.getTime() - today.getTime()) / 86400000);

  if (days < 0) return { className: "inline-flex rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700" };
  if (days <= 30) return { className: "inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700" };
  return { className: "text-neutral-600" };
}
