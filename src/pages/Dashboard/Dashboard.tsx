import { type ReactNode, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Activity, AlertTriangle, Calendar, PieChart } from "lucide-react";
import { getAuthToken, getLoggedUser } from "../../lib/auth";
import {
  getDashboard,
  useDashboard,
  type DashboardAgendaLembrete,
  type DashboardResponse,
  type DashboardStatusItem,
  type DashboardStatusReprodutivoAtual,
} from "../../services/dashboard";
import { listarPropriedades } from "../../services/propriedades";

const HorseIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M5 19v-4a9 9 0 0 1 14 0v4" />
    <path d="M9 19v-2" />
    <path d="M15 19v-2" />
    <path d="M12 5v2" />
    <path d="M12 5c-1.5 0-3 1.5-3 4v2" />
    <path d="M12 5c1.5 0 3 1.5 3 4v2" />
  </svg>
);

export default function Dashboard() {
  const [propriedadeFiltro, setPropriedadeFiltro] = useState("");
  const [dataReferencia, setDataReferencia] = useState("");
  const token = getAuthToken();
  const loggedUser = getLoggedUser();
  const displayName = typeof loggedUser?.nome === "string" ? loggedUser.nome : "Doutor(a)";
  const propriedadeId = propriedadeFiltro ? Number(propriedadeFiltro) : undefined;

  const dashboardQuery = useDashboard({
    propriedadeId,
    dataReferencia: dataReferencia || undefined,
  });

  const propriedadesQuery = useQuery({
    queryKey: ["propriedades", "dashboard"],
    queryFn: () => listarPropriedades({ size: 1000 }),
    enabled: Boolean(token),
  });

  const dashboard = dashboardQuery.data;
  const propriedades = propriedadesQuery.data ?? [];
  const shouldAggregateAllProperties = !propriedadeId && propriedades.length > 0;
  const dashboardsPorPropriedadeQueries = useQueries({
    queries: propriedades.map((propriedade) => ({
      queryKey: ["dashboard", propriedade.id, dataReferencia || null],
      queryFn: () => getDashboard({ propriedadeId: propriedade.id, dataReferencia: dataReferencia || undefined }),
      enabled: Boolean(token) && shouldAggregateAllProperties,
    })),
  });
  const dashboardsPorPropriedade = dashboardsPorPropriedadeQueries
    .map((query) => query.data)
    .filter((data): data is DashboardResponse => Boolean(data));
  const statusAgregadoTodasPropriedades = shouldAggregateAllProperties && dashboardsPorPropriedade.length > 0
    ? aggregateStatusReprodutivo(dashboardsPorPropriedade)
    : undefined;
  const taxaPrenhez = dashboard?.taxaPrenhez.percentual ?? 0;
  const statusReprodutivoAtual = statusAgregadoTodasPropriedades ?? dashboard?.statusReprodutivoAtual;
  const eguasVazias = statusReprodutivoAtual?.eguasVazias;
  const emAcompanhamento = statusReprodutivoAtual?.emAcompanhamento;
  const prenhezConfirmada = statusReprodutivoAtual?.prenhezConfirmada;
  const descricaoTotal = statusReprodutivoAtual?.descricaoTotal ?? "";
  const isLoadingStatusReprodutivo = shouldAggregateAllProperties
    ? dashboardsPorPropriedadeQueries.some((query) => query.isLoading || query.isFetching)
    : dashboardQuery.isLoading || dashboardQuery.isFetching;
  const isLoadingDashboard = dashboardQuery.isLoading || dashboardQuery.isFetching;
  const error = dashboardQuery.error ?? propriedadesQuery.error;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Ola, {displayName}!</h1>
          <p className="mt-1 text-sm text-neutral-500">Acompanhamento geral de indicadores de performance e operacoes.</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <select
            value={propriedadeFiltro}
            onChange={(e) => setPropriedadeFiltro(e.target.value)}
            disabled={propriedadesQuery.isLoading}
            className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 shadow-sm outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 disabled:cursor-not-allowed disabled:bg-neutral-50"
          >
            <option value="">Todas as propriedades</option>
            {propriedades.map((propriedade) => (
              <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>
            ))}
          </select>
          <input
            type="date"
            value={dataReferencia}
            onChange={(event) => setDataReferencia(event.target.value)}
            className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 shadow-sm outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20"
          />
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{error instanceof Error ? error.message : "Nao foi possivel carregar o dashboard."}</div>}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <KpiCard
          label="Plantel Ativo"
          value={dashboard?.plantelAtivo.total ?? 0}
          description="Animais na propriedade selecionada"
          isLoading={isLoadingDashboard}
          icon={<HorseIcon className="h-6 w-6" />}
          iconClassName="bg-brand-green/20 text-brand-green"
        />

        <KpiCard
          label="Taxa de Prenhez"
          value={`${taxaPrenhez}%`}
          description={dashboard?.taxaPrenhez.descricao ?? ""}
          isLoading={isLoadingDashboard}
          icon={<Activity className="h-6 w-6" />}
          iconClassName={taxaPrenhez >= 70 ? "bg-emerald-100 text-emerald-600" : "bg-brand-blue/20 text-brand-blue"}
          valueClassName={taxaPrenhez >= 70 ? "text-emerald-600" : "text-neutral-900"}
        />

        <KpiCard
          label="Alertas de Estoque"
          value={dashboard?.alertasEstoque.total ?? 0}
          description={dashboard?.alertasEstoque.descricao ?? ""}
          isLoading={isLoadingDashboard}
          icon={<AlertTriangle className="h-6 w-6" />}
          iconClassName="bg-amber-100 text-amber-500"
        />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="flex flex-col rounded-xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-neutral-100 px-6 py-4">
            <Calendar className="h-5 w-5 text-brand-blue" />
            <h2 className="text-lg font-bold text-neutral-800">Agenda e Lembretes</h2>
          </div>
          <div className="flex-1 p-6">
            {isLoadingDashboard ? (
              <AgendaSkeleton />
            ) : !dashboard?.agendaLembretes.length ? (
              <p className="py-8 text-center text-sm text-neutral-500">Nenhum lembrete para a propriedade selecionada.</p>
            ) : (
              <ul className="space-y-6">
                {dashboard.agendaLembretes.map((lembrete, idx) => (
                  <li key={lembrete.id ?? idx} className="flex gap-4">
                    <div className="relative pt-1">
                      <span className={`block h-3 w-3 rounded-full ${getLembreteColor(lembrete.tipo)} ring-4 ring-white shadow-sm`} />
                      {idx !== dashboard.agendaLembretes.length - 1 && <div className="absolute bottom-[-24px] left-[5px] top-[18px] w-[2px] bg-neutral-100" />}
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-semibold leading-snug text-neutral-800">{getLembreteTexto(lembrete)}</p>
                      <div className="flex items-center justify-between text-xs text-neutral-500">
                        <span className="font-medium text-brand-blue">{getLembreteData(lembrete)}</span>
                        <span className="max-w-[150px] truncate">{getLembretePropriedade(lembrete)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex flex-col rounded-xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center gap-2 border-b border-neutral-100 px-6 py-4">
            <PieChart className="h-5 w-5 text-brand-blue" />
            <h2 className="text-lg font-bold text-neutral-800">Status Reprodutivo Atual</h2>
          </div>
          <div className="flex-1 space-y-6 p-6">
            {isLoadingStatusReprodutivo ? (
              <StatusSkeleton />
            ) : (
              <>
                <StatusBar label="Eguas Vazias" status={eguasVazias} color="bg-neutral-400" />
                <StatusBar label="Em Acompanhamento (Inseminadas)" status={emAcompanhamento} color="bg-brand-blue" />
                <StatusBar label="Prenhez Confirmada" status={prenhezConfirmada} color="bg-brand-green" />

                <div className="mt-6 border-t border-neutral-100 pt-4">
                  <p className="text-center text-sm font-medium text-neutral-500">
                    {descricaoTotal}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ label, value, description, icon, iconClassName, valueClassName = "text-neutral-900", isLoading }: { label: string; value: number | string; description: string; icon: ReactNode; iconClassName: string; valueClassName?: string; isLoading?: boolean }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-neutral-200 bg-white p-6 shadow-sm">
      <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${iconClassName}`}>{icon}</div>
      <div>
        <p className="text-sm font-semibold text-neutral-500">{label}</p>
        <div className="flex items-baseline gap-2">
          {isLoading ? <div className="h-9 w-14 animate-pulse rounded bg-neutral-100" /> : <p className={`text-3xl font-bold ${valueClassName}`}>{value}</p>}
        </div>
        <p className="mt-1 text-xs text-neutral-400">{description || "Sem descricao disponivel"}</p>
      </div>
    </div>
  );
}

function StatusBar({ label, status, color }: { label: string; status?: DashboardStatusItem; color: string }) {
  const percentual = status?.percentual ?? 0;
  const width = `${Math.max(0, Math.min(percentual, 100))}%`;

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm font-semibold text-neutral-700">
        <span>{label}</span>
        <span>{status?.descricao ?? ""}</span>
      </div>
      <div className="h-4 w-full overflow-hidden rounded-full bg-neutral-100">
        <div className={`h-full transition-all duration-500 ${color}`} style={{ width }} />
      </div>
    </div>
  );
}

function aggregateStatusReprodutivo(dashboards: DashboardResponse[]): DashboardStatusReprodutivoAtual {
  const statuses = dashboards.map((dashboard) => dashboard.statusReprodutivoAtual);
  const totalMonitorado = statuses.reduce((total, status) => total + status.totalMonitorado, 0);

  return {
    eguasVazias: aggregateStatusItem(statuses.map((status) => status.eguasVazias), totalMonitorado),
    emAcompanhamento: aggregateStatusItem(statuses.map((status) => status.emAcompanhamento), totalMonitorado),
    prenhezConfirmada: aggregateStatusItem(statuses.map((status) => status.prenhezConfirmada), totalMonitorado),
    totalMonitorado,
    descricaoTotal: `Total Monitorado: ${totalMonitorado} Receptores/Matrizes`,
  };
}

function aggregateStatusItem(items: DashboardStatusItem[], totalMonitorado: number): DashboardStatusItem {
  const total = items.reduce((sum, item) => sum + item.total, 0);
  const percentual = totalMonitorado > 0 ? Math.round((total / totalMonitorado) * 100) : 0;

  return {
    total,
    percentual,
    descricao: `${total} matrizes (${percentual}%)`,
  };
}

function AgendaSkeleton() {
  return (
    <div className="space-y-6">
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex animate-pulse gap-4">
          <div className="mt-1 h-3 w-3 rounded-full bg-neutral-100" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-3/4 rounded bg-neutral-100" />
            <div className="h-3 w-1/2 rounded bg-neutral-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

function StatusSkeleton() {
  return (
    <div className="space-y-6">
      {[0, 1, 2].map((item) => (
        <div key={item} className="space-y-2">
          <div className="flex animate-pulse justify-between">
            <div className="h-4 w-36 rounded bg-neutral-100" />
            <div className="h-4 w-24 rounded bg-neutral-100" />
          </div>
          <div className="h-4 w-full animate-pulse rounded-full bg-neutral-100" />
        </div>
      ))}
    </div>
  );
}

function getLembreteColor(tipo?: string) {
  const normalized = tipo?.toLowerCase() ?? "";
  if (normalized.includes("clin")) return "bg-amber-400";
  if (normalized.includes("parto")) return "bg-brand-blue";
  return "bg-brand-green";
}

function getLembreteTexto(lembrete: DashboardAgendaLembrete) {
  return lembrete.texto || lembrete.descricao || lembrete.titulo || "Lembrete sem descricao.";
}

function getLembreteData(lembrete: DashboardAgendaLembrete) {
  return lembrete.dataStr || formatDate(lembrete.dataHora || lembrete.data) || "Data nao informada";
}

function getLembretePropriedade(lembrete: DashboardAgendaLembrete) {
  return lembrete.propriedadeNome || lembrete.propriedade || "";
}

function formatDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}
