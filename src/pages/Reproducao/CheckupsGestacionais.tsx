import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, Edit, Plus, Search } from "lucide-react";
import {
  listarCheckupsGestacao,
  listarGestacoes,
  type CheckupGestacional,
  type Gestacao,
  type ResultadoGestacao,
} from "../../services/gestacoes";

interface CheckupListItem extends CheckupGestacional {
  gestacao: Gestacao;
}

const RESULTADO_LABEL: Record<ResultadoGestacao, string> = {
  PRENHE: "Prenhe",
  VAZIA: "Vazia",
  REABSORCAO: "Reabsorcao",
  ABORTO: "Aborto",
};

const inputClass =
  "rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function CheckupsGestacionais() {
  const navigate = useNavigate();
  const [busca, setBusca] = useState("");
  const [gestacaoId, setGestacaoId] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [gestacoes, setGestacoes] = useState<Gestacao[]>([]);
  const [checkups, setCheckups] = useState<CheckupListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    void carregarDados();
  }, []);

  async function carregarDados() {
    setIsLoading(true);
    setErrorMsg("");

    try {
      const gestacoesData = await listarGestacoes();
      const checkupsPorGestacao = await Promise.all(
        gestacoesData.map(async (gestacao) => {
          try {
            const data = await listarCheckupsGestacao(gestacao.id);
            return data.map((checkup) => ({ ...checkup, gestacao }));
          } catch {
            return [] as CheckupListItem[];
          }
        }),
      );

      setGestacoes(gestacoesData);
      setCheckups(checkupsPorGestacao.flat().sort((a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime()));
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar os check-ups gestacionais.");
    } finally {
      setIsLoading(false);
    }
  }

  const checkupsFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const inicio = dataInicio ? new Date(`${dataInicio}T00:00:00`).getTime() : null;
    const fim = dataFim ? new Date(`${dataFim}T23:59:59`).getTime() : null;

    return checkups.filter((checkup) => {
      const data = new Date(checkup.dataHora).getTime();
      const matchesGestacao = !gestacaoId || String(checkup.gestacao.id) === gestacaoId;
      const matchesInicio = inicio == null || (!Number.isNaN(data) && data >= inicio);
      const matchesFim = fim == null || (!Number.isNaN(data) && data <= fim);
      const matchesBusca =
        !termo ||
        [getDoadoraNome(checkup.gestacao), checkup.resultado, checkup.observacoes, getVeterinarioNome(checkup)]
          .some((value) => (value ?? "").toLowerCase().includes(termo));

      return matchesGestacao && matchesInicio && matchesFim && matchesBusca;
    });
  }, [checkups, busca, gestacaoId, dataInicio, dataFim]);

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

      <div className="grid gap-3 border-b border-neutral-100 p-6 md:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto] xl:items-center">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input type="text" value={busca} onChange={(event) => setBusca(event.target.value)} placeholder="Buscar por doadora, resultado, veterinario ou observacao..." className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-sm text-neutral-700 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
        </div>

        <select value={gestacaoId} onChange={(event) => setGestacaoId(event.target.value)} className={inputClass}>
          <option value="">Todas as gestacoes</option>
          {gestacoes.map((gestacao) => <option key={gestacao.id} value={gestacao.id}>{formatGestacaoLabel(gestacao)}</option>)}
        </select>

        <input type="date" value={dataInicio} onChange={(event) => setDataInicio(event.target.value)} title="Data inicial" className={inputClass} />
        <input type="date" value={dataFim} onChange={(event) => setDataFim(event.target.value)} title="Data final" className={inputClass} />
      </div>

      {(errorMsg || isLoading) && (
        <div className="space-y-2 border-b border-neutral-100 p-6">
          {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando check-ups...</div>}
          {errorMsg && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
              <th className="px-6 py-3">Data</th>
              <th className="px-6 py-3">Gestacao</th>
              <th className="px-6 py-3">Veterinario</th>
              <th className="px-6 py-3">Resultado</th>
              <th className="px-6 py-3">Observacoes</th>
              <th className="px-6 py-3 text-right">Acoes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {checkupsFiltrados.map((checkup) => (
              <tr key={`${checkup.gestacao.id}-${checkup.id}`} className="transition-colors hover:bg-neutral-50">
                <td className="whitespace-nowrap px-6 py-4 text-neutral-500">{formatDateTime(checkup.dataHora)}</td>
                <td className="px-6 py-4 font-semibold text-neutral-800">{formatGestacaoLabel(checkup.gestacao)}</td>
                <td className="px-6 py-4 text-neutral-600">{getVeterinarioNome(checkup)}</td>
                <td className="px-6 py-4 text-neutral-600">{checkup.resultado || "-"}</td>
                <td className="max-w-xs truncate px-6 py-4 text-neutral-600">{checkup.observacoes || "-"}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end">
                    <button type="button" onClick={() => navigate(`/reproducao/gestacoes/${checkup.gestacao.id}/checkups/${checkup.id}/editar`)} aria-label="Editar check-up" title="Editar check-up" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
                      <Edit className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {checkupsFiltrados.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-sm text-neutral-400">
                  Nenhum check-up gestacional encontrado com os filtros selecionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function getDoadoraNome(gestacao: Gestacao) {
  if (gestacao.doadoraNome) return gestacao.doadoraNome;
  if (typeof gestacao.doadora === "string") return gestacao.doadora;
  if (typeof gestacao.doadora === "object" && gestacao.doadora?.nome) return gestacao.doadora.nome;
  return gestacao.doadoraId ? `Animal #${gestacao.doadoraId}` : "Nao informada";
}

function getVeterinarioNome(checkup: CheckupGestacional) {
  if (checkup.veterinarioNome) return checkup.veterinarioNome;
  if (typeof checkup.veterinario === "string") return checkup.veterinario;
  if (typeof checkup.veterinario === "object" && checkup.veterinario?.nome) return checkup.veterinario.nome;
  return "Nao informado";
}

function formatGestacaoLabel(gestacao: Gestacao) {
  const resultado = RESULTADO_LABEL[gestacao.resultado] ?? gestacao.resultado;
  return `${getDoadoraNome(gestacao)} - ${resultado} - ${formatDate(gestacao.dataDiagnosticoInicial)}`;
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
