import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, Edit, Plus, Search } from "lucide-react";
import PaginationControls from "../../components/Pagination/PaginationControls";
import {
  listarCheckupsGestacionais,
  listarGestacoes,
  type CheckupGestacional,
  type Gestacao,
} from "../../services/gestacoes";
import { formatResultadoGestacao, humanizeEnum } from "../../utils/formatters";

export const RESULTADO_LABEL: Record<string, string> = {
  PRENHE: "Prenhe",
  VAZIA: "Vazia",
  REABSORCAO: "Reabsorção",
  ABORTO: "Aborto",
};

const inputClass =
  "rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function CheckupsGestacionais() {
  const navigate = useNavigate();
  const [busca, setBusca] = useState("");
  const [gestacaoId, setGestacaoId] = useState("");
  const [resultado, setResultado] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(8);

  const filtros = useMemo(() => ({
    gestacaoId: gestacaoId ? Number(gestacaoId) : undefined,
    resultado: resultado || undefined,
    dataInicio: dataInicio || undefined,
    dataFim: dataFim || undefined,
    page,
    size: pageSize,
    sort: "dataHora,desc",
  }), [gestacaoId, resultado, dataInicio, dataFim, page, pageSize]);

  const gestacoesQuery = useQuery({
    queryKey: ["gestacoes", "checkup-options"],
    queryFn: () => listarGestacoes({ size: 1000, sort: "dataDiagnosticoInicial,desc" }),
  });

  const checkupsQuery = useQuery({
    queryKey: ["checkups-gestacionais", filtros],
    queryFn: () => listarCheckupsGestacionais(filtros),
  });

  const gestacoes = gestacoesQuery.data ?? [];
  const gestacoesById = useMemo(() => new Map(gestacoes.map((gestacao) => [gestacao.id, gestacao])), [gestacoes]);
  const checkups = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const content = checkupsQuery.data?.content ?? [];
    if (!termo) return content;

    return content.filter((checkup) => {
      const gestacao = getCheckupGestacao(checkup, gestacoesById);
      return [getDoadoraNome(gestacao, checkup), checkup.resultado, checkup.observacoes, getVeterinarioNome(checkup)]
        .some((value) => (value ?? "").toLowerCase().includes(termo));
    });
  }, [busca, checkupsQuery.data, gestacoesById]);

  const isLoading = checkupsQuery.isLoading || gestacoesQuery.isLoading;
  const errorMsg = [checkupsQuery.error, gestacoesQuery.error].find(Boolean);

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Activity className="h-6 w-6 text-brand-blue" />
            <h1 className="text-xl font-bold text-brand-blue sm:text-2xl">Check-ups Gestacionais</h1>
          </div>
          <p className="mt-1 text-sm text-neutral-500">Acompanhamento periodico das gestacoes em andamento.</p>
        </div>
        <button type="button" onClick={() => navigate("/reproducao/checkup")} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98]">
          <Plus className="h-4 w-4" />
          Novo Check-up
        </button>
      </div>

      <div className="grid gap-3 border-b border-neutral-100 p-6 md:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto_auto] xl:items-center">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input type="text" value={busca} onChange={(event) => { setBusca(event.target.value); setPage(0); }} placeholder="Buscar por doadora, resultado, veterinario ou observacao..." className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-sm text-neutral-700 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
        </div>

        <select value={gestacaoId} onChange={(event) => { setGestacaoId(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todas as gestacoes</option>
          {gestacoes.map((gestacao) => <option key={gestacao.id} value={gestacao.id}>{formatGestacaoLabel(gestacao)}</option>)}
        </select>

        <select value={resultado} onChange={(event) => { setResultado(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todos os resultados</option>
          <option value="NORMAL">Normal</option>
          <option value="ATENCAO">Atencao</option>
          <option value="CRITICO">Critico</option>
          <option value="PRENHE">Prenhe</option>
          <option value="VAZIA">Vazia</option>
        </select>

        <input type="date" value={dataInicio} onChange={(event) => { setDataInicio(event.target.value); setPage(0); }} title="Data inicial" className={inputClass} />
        <input type="date" value={dataFim} onChange={(event) => { setDataFim(event.target.value); setPage(0); }} title="Data final" className={inputClass} />
      </div>

      {(errorMsg || isLoading) && (
        <div className="space-y-2 border-b border-neutral-100 p-6">
          {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando check-ups...</div>}
          {errorMsg && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{getErrorText(errorMsg, "Nao foi possivel carregar os check-ups gestacionais.")}</div>}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
              <th className="px-6 py-3">Data</th>
              <th className="px-6 py-3">Gestacao</th>
              <th className="px-6 py-3">Doadora</th>
              <th className="px-6 py-3">Propriedade</th>
              <th className="px-6 py-3">Veterinario</th>
              <th className="px-6 py-3">Resultado</th>
              <th className="px-6 py-3">Observacoes</th>
              <th className="px-6 py-3 text-right">Acoes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {checkups.map((checkup) => {
              const gestacao = getCheckupGestacao(checkup, gestacoesById);
              const idGestacao = checkup.gestacaoId ?? gestacao?.id;

              return (
                <tr key={`${idGestacao ?? "gestacao"}-${checkup.id}`} className="transition-colors hover:bg-neutral-50">
                  <td className="whitespace-nowrap px-6 py-4 text-neutral-500">{formatDateTime(checkup.dataHora)}</td>
                  <td className="px-6 py-4 font-semibold text-neutral-800">{idGestacao ? `#${idGestacao}` : "-"}</td>
                  <td className="px-6 py-4 text-neutral-600">{getDoadoraNome(gestacao, checkup)}</td>
                  <td className="px-6 py-4 text-neutral-600">{getPropriedadeNome(gestacao, checkup)}</td>
                  <td className="px-6 py-4 text-neutral-600">{getVeterinarioNome(checkup)}</td>
                  <td className="px-6 py-4 text-neutral-600"><ResultBadge value={checkup.resultado} /></td>
                  <td className="max-w-xs truncate px-6 py-4 text-neutral-600">{checkup.observacoes || "-"}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end">
                      <button type="button" onClick={() => navigate(idGestacao ? `/reproducao/gestacoes/${idGestacao}/checkups/${checkup.id}/editar` : `/reproducao/checkups/${checkup.id}/editar`, { state: { checkup } })} aria-label="Editar check-up" title="Editar check-up" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
                        <Edit className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {checkups.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-sm text-neutral-400">
                  Nenhum check-up gestacional encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {checkupsQuery.data && (
        <PaginationControls page={checkupsQuery.data} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(0); }} />
      )}
    </div>
  );
}

function getCheckupGestacao(checkup: CheckupGestacional, gestacoesById: Map<number, Gestacao>) {
  if (checkup.gestacao && typeof checkup.gestacao === "object") return checkup.gestacao;
  if (checkup.gestacaoId) return gestacoesById.get(checkup.gestacaoId);
  return undefined;
}

function getDoadoraNome(gestacao?: Gestacao, checkup?: CheckupGestacional) {
  if (checkup?.doadoraNome) return checkup.doadoraNome;
  if (checkup?.gestacaoDoadoraNome) return checkup.gestacaoDoadoraNome;
  if (gestacao?.doadoraNome) return gestacao.doadoraNome;
  if (typeof gestacao?.doadora === "string") return gestacao.doadora;
  if (typeof gestacao?.doadora === "object" && gestacao.doadora?.nome) return gestacao.doadora.nome;
  return gestacao?.doadoraAnimalId ? `Animal #${gestacao.doadoraAnimalId}` : "Nao informada";
}

function getPropriedadeNome(gestacao?: Gestacao, checkup?: CheckupGestacional) {
  if (checkup?.propriedadeNome) return checkup.propriedadeNome;
  if (gestacao?.propriedadeNome) return gestacao.propriedadeNome;
  if (typeof gestacao?.cobertura === "object" && gestacao.cobertura?.propriedadeNome) return gestacao.cobertura.propriedadeNome;
  return "-";
}

function getVeterinarioNome(checkup: CheckupGestacional) {
  if (checkup.veterinarioNome) return checkup.veterinarioNome;
  if (typeof checkup.veterinario === "string") return checkup.veterinario;
  if (typeof checkup.veterinario === "object" && checkup.veterinario?.nome) return checkup.veterinario.nome;
  return "Nao informado";
}

function formatGestacaoLabel(gestacao: Gestacao) {
  const resultado = formatResultadoGestacao(gestacao.resultado);
  return `${getDoadoraNome(gestacao)} - ${resultado} - ${formatDate(gestacao.dataDiagnosticoInicial)}`;
}

function ResultBadge({ value }: { value?: string }) {
  const normalized = value?.toUpperCase() ?? "";
  const isGood = ["NORMAL", "PRENHE", "OK"].includes(normalized);
  const isWarning = ["ATENCAO", "REABSORCAO"].includes(normalized);
  const className = isGood
    ? "bg-green-100 text-green-700"
    : isWarning
      ? "bg-amber-100 text-amber-700"
      : "bg-neutral-200 text-neutral-600";

  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${className}`}>{value ? humanizeEnum(value) : "-"}</span>;
}

function formatDate(value?: string | null) {
  if (!value) return "Data nao informada";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short" }).format(date);
}

function formatDateTime(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.replace("T", " ");
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}

function getErrorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
