import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Edit, Eye, Plus, Search, ClipboardCheck } from "lucide-react";
import { listarAnimais } from "../../services/animalService";
import { listarCoberturas, type Cobertura } from "../../services/coberturas";
import PaginationControls from "../../components/Pagination/PaginationControls";
import { listarGestacoesPaginado, type Gestacao, type ResultadoGestacao, type StatusGestacao } from "../../services/gestacoes";
import type { Animal } from "../../types/api";

const RESULTADO_LABEL: Record<ResultadoGestacao, string> = {
  PRENHE: "Prenhe",
  VAZIA: "Vazia",
  REABSORCAO: "Reabsorção",
  ABORTO: "Aborto",
};

const STATUS_LABEL: Record<StatusGestacao, string> = {
  EM_ANDAMENTO: "Em andamento",
  FINALIZADA: "Finalizada",
};

const inputClass =
  "rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function Gestacoes() {
  const navigate = useNavigate();
  const [busca, setBusca] = useState("");
  const [doadoraId, setDoadoraId] = useState("");
  const [coberturaId, setCoberturaId] = useState("");
  const [resultado, setResultado] = useState("");
  const [status, setStatus] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [animais, setAnimais] = useState<Animal[]>([]);
  const [coberturas, setCoberturas] = useState<Cobertura[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(8);

  useEffect(() => {
    async function carregarFiltros() {
      try {
        const [animaisData, coberturasData] = await Promise.all([listarAnimais(), listarCoberturas()]);
        setAnimais(animaisData);
        setCoberturas(coberturasData);
      } catch (error) {
        setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar os filtros.");
      }
    }

    void carregarFiltros();
  }, []);

  const filtros = useMemo(() => ({
    doadoraId: doadoraId ? Number(doadoraId) : undefined,
    coberturaId: coberturaId ? Number(coberturaId) : undefined,
    resultado: resultado ? (resultado as ResultadoGestacao) : undefined,
    status: status ? (status as StatusGestacao) : undefined,
    dataInicio: dataInicio || undefined,
    dataFim: dataFim || undefined,
    page,
    size: pageSize,
    sort: "dataDiagnosticoInicial,desc",
  }), [doadoraId, coberturaId, resultado, status, dataInicio, dataFim, page, pageSize]);

  const gestacoesQuery = useQuery({
    queryKey: ["gestacoes", filtros],
    queryFn: () => listarGestacoesPaginado(filtros),
  });

  const gestacoes = useMemo(() => gestacoesQuery.data?.content ?? [], [gestacoesQuery.data]);
  const isLoading = gestacoesQuery.isLoading;

  const doadoras = useMemo(() => animais.filter((animal) => animal.categoria === "EGUA" || animal.categoria === "RECEPTORA"), [animais]);
  const gestacoesFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return gestacoes;

    return gestacoes.filter((gestacao) =>
      [getDoadoraNome(gestacao), getPropriedadeNome(gestacao), getVeterinarioNome(gestacao), gestacao.observacoes]
        .some((value) => (value ?? "").toLowerCase().includes(termo)),
    );
  }, [gestacoes, busca]);

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <ClipboardCheck className="h-6 w-6 text-brand-blue" />
            <h1 className="text-xl font-bold text-brand-blue sm:text-2xl">Gestações</h1>
          </div>
          <p className="mt-1 text-sm text-neutral-500">Diagnósticos e acompanhamento gestacional.</p>
        </div>
        <button type="button" onClick={() => navigate("/reproducao/diagnostico")} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98]">
          <Plus className="h-4 w-4" />
          Novo Diagnóstico
        </button>
      </div>

      <div className="grid gap-3 border-b border-neutral-100 p-6 md:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto_auto_auto_auto] xl:items-center">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input type="text" value={busca} onChange={(event) => { setBusca(event.target.value); setPage(0); }} placeholder="Buscar por doadora, propriedade, veterinario ou observacao..." className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-sm text-neutral-700 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
        </div>

        <select value={doadoraId} onChange={(event) => { setDoadoraId(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todas as doadoras</option>
          {doadoras.map((animal) => <option key={animal.id} value={animal.id}>{animal.nome || animal.identificacao}</option>)}
        </select>

        <select value={coberturaId} onChange={(event) => { setCoberturaId(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todas as coberturas</option>
          {coberturas.map((cobertura) => <option key={cobertura.id} value={cobertura.id}>{formatCoberturaLabel(cobertura)}</option>)}
        </select>

        <select value={resultado} onChange={(event) => { setResultado(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todos os resultados</option>
          {Object.entries(RESULTADO_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>

        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todos os status</option>
          {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>

        <input type="date" value={dataInicio} onChange={(event) => { setDataInicio(event.target.value); setPage(0); }} title="Data inicial" className={inputClass} />
        <input type="date" value={dataFim} onChange={(event) => { setDataFim(event.target.value); setPage(0); }} title="Data final" className={inputClass} />
      </div>

      {(errorMsg || isLoading) && (
        <div className="space-y-2 border-b border-neutral-100 p-6">
          {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando gestações...</div>}
          {(errorMsg || gestacoesQuery.error) && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg || (gestacoesQuery.error instanceof Error ? gestacoesQuery.error.message : "Nao foi possivel carregar as gestacoes.")}</div>}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
              <th className="px-6 py-3">Doadora</th>
              <th className="px-6 py-3">Cobertura</th>
              <th className="px-6 py-3">Propriedade</th>
              <th className="px-6 py-3">Veterinário</th>
              <th className="px-6 py-3">Diagnóstico</th>
              <th className="px-6 py-3">Resultado</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Previsão Parto</th>
              <th className="px-6 py-3">Observações</th>
              <th className="px-6 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {gestacoesFiltradas.map((gestacao) => (
              <tr key={gestacao.id} className="transition-colors hover:bg-neutral-50">
                <td className="px-6 py-4 font-semibold text-neutral-800">{getDoadoraNome(gestacao)}</td>
                <td className="px-6 py-4 text-neutral-600">#{gestacao.coberturaId}</td>
                <td className="px-6 py-4 text-neutral-600">{getPropriedadeNome(gestacao)}</td>
                <td className="px-6 py-4 text-neutral-600">{getVeterinarioNome(gestacao)}</td>
                <td className="whitespace-nowrap px-6 py-4 text-neutral-500">{formatDate(gestacao.dataDiagnosticoInicial)}</td>
                <td className="px-6 py-4 text-neutral-600">{RESULTADO_LABEL[gestacao.resultado] ?? gestacao.resultado}</td>
                <td className="px-6 py-4 text-neutral-600">{STATUS_LABEL[gestacao.status] ?? gestacao.status}</td>
                <td className="whitespace-nowrap px-6 py-4 text-neutral-500">{formatDate(gestacao.dataPrevisaoParto)}</td>
                <td className="max-w-xs truncate px-6 py-4 text-neutral-600">{gestacao.observacoes || "-"}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end gap-1">
                    <button type="button" onClick={() => navigate(`/reproducao/gestacoes/${gestacao.id}`)} aria-label="Ver detalhes" title="Ver detalhes" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
                      <Eye className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => navigate(`/reproducao/gestacoes/${gestacao.id}/resultado`)} aria-label="Atualizar resultado" title="Atualizar resultado" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
                      <Edit className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {gestacoesFiltradas.length === 0 && (
              <tr>
                <td colSpan={10} className="px-6 py-12 text-center text-sm text-neutral-400">
                  Nenhuma gestação encontrada com os filtros selecionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {gestacoesQuery.data && (
        <PaginationControls page={gestacoesQuery.data} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(0); }} />
      )}
    </div>
  );
}

function getDoadoraNome(gestacao: Gestacao) {
  if (gestacao.doadoraNome) return gestacao.doadoraNome;
  if (typeof gestacao.doadora === "string") return gestacao.doadora;
  if (typeof gestacao.doadora === "object" && gestacao.doadora?.nome) return gestacao.doadora.nome;
  return gestacao.doadoraId ? `Animal #${gestacao.doadoraId}` : "Não informada";
}

function getPropriedadeNome(gestacao: Gestacao) {
  if (gestacao.propriedadeNome) return gestacao.propriedadeNome;
  if (typeof gestacao.cobertura === "object" && gestacao.cobertura?.propriedadeNome) return gestacao.cobertura.propriedadeNome;
  return "Não informada";
}

function getVeterinarioNome(gestacao: Gestacao) {
  if (gestacao.veterinarioNome) return gestacao.veterinarioNome;
  if (typeof gestacao.veterinario === "string") return gestacao.veterinario;
  if (typeof gestacao.veterinario === "object" && gestacao.veterinario?.nome) return gestacao.veterinario.nome;
  return "Não informado";
}

function formatCoberturaLabel(cobertura: Cobertura) {
  const doadora = cobertura.doadoraNome || (typeof cobertura.doadoraAnimal === "object" ? cobertura.doadoraAnimal?.nome : cobertura.doadoraAnimal) || `Cobertura #${cobertura.id}`;
  return `${doadora} - ${formatDateTime(cobertura.dataHora)}`;
}

function formatDate(value?: string | null) {
  if (!value) return "-";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(date);
}

function formatDateTime(value?: string) {
  if (!value) return "Data não informada";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.replace("T", " ");
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}
