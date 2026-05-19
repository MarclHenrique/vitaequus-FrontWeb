import { useQuery } from "@tanstack/react-query";
import { getAuthToken } from "../lib/auth";
import { API_BASE_URL, createJsonHeaders, requestJson } from "./http";

const DASHBOARD_ENDPOINT = `${API_BASE_URL}/api/v1/dashboard`;

export interface DashboardParams {
  propriedadeId?: number;
  dataReferencia?: string;
}

export interface DashboardAgendaLembrete {
  id?: number | string;
  tipo?: string;
  titulo?: string;
  texto?: string;
  descricao?: string;
  dataStr?: string;
  data?: string;
  dataHora?: string;
  propriedade?: string;
  propriedadeNome?: string;
}

export interface DashboardStatusItem {
  total: number;
  percentual: number;
  descricao: string;
}

export interface DashboardStatusReprodutivoAtual {
  eguasVazias?: DashboardStatusItem;
  emAcompanhamento?: DashboardStatusItem;
  prenhezConfirmada?: DashboardStatusItem;
  totalMonitorado?: number;
  descricaoTotal?: string;
}

export interface DashboardResponse {
  plantelAtivo: {
    total: number;
  };
  taxaPrenhez: {
    percentual: number;
    descricao: string;
  };
  alertasEstoque: {
    total: number;
    descricao: string;
  };
  agendaLembretes: DashboardAgendaLembrete[];
  statusReprodutivoAtual: DashboardStatusReprodutivoAtual;
}

function buildQuery(params: DashboardParams = {}) {
  const query = new URLSearchParams();

  if (params.propriedadeId !== undefined) query.set("propriedadeId", String(params.propriedadeId));
  if (params.dataReferencia) query.set("dataReferencia", params.dataReferencia);

  return query.toString();
}

export async function getDashboard(params?: DashboardParams) {
  const query = buildQuery(params);

  return requestJson<DashboardResponse>(
    query ? `${DASHBOARD_ENDPOINT}?${query}` : DASHBOARD_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar o dashboard.",
  );
}

export function useDashboard(params: DashboardParams = {}) {
  const token = getAuthToken();

  return useQuery({
    queryKey: ["dashboard", params.propriedadeId ?? null, params.dataReferencia ?? null],
    queryFn: () => getDashboard(params),
    enabled: Boolean(token),
  });
}
