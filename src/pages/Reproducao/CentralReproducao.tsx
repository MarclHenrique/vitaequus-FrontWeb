import { type ReactNode, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertCircle,
  Baby,
  ChevronRight,
  ClipboardCheck,
  Heart,
  Stethoscope,
  Users,
} from "lucide-react";
import { getAuthToken } from "../../lib/auth";
import { useDashboardReprodutivo, type DashboardReprodutivoAnimal, type DashboardReprodutivoAlerta, type DashboardReprodutivoResponse } from "../../services/dashboardReprodutivo";
import { listarPropriedades } from "../../services/propriedades";

type StatusReprodutivoAtual = DashboardReprodutivoResponse["statusReprodutivoAtual"];

const FUNIL_SECTIONS: { titulo: string; key: keyof StatusReprodutivoAtual; badge: string }[] = [
  { titulo: "Vazias (Aguardando Cio)", key: "vaziasAguardandoCio", badge: "bg-red-100 text-red-700" },
  { titulo: "Em Acompanhamento Folicular", key: "emAcompanhamentoFolicular", badge: "bg-amber-100 text-amber-700" },
  { titulo: "Aguardando Diagnóstico (DGV)", key: "aguardandoDiagnostico", badge: "bg-blue-100 text-blue-700" },
  { titulo: "Prenhes", key: "prenhes", badge: "bg-brand-green/20 text-green-800" },
];

const ACOES_REPRODUTIVAS = [
  {
    titulo: "Exame Reprodutivo",
    descricao: "Monitoramento folicular",
    icon: Stethoscope,
    rota: "/reproducao/exames",
  },
  {
    titulo: "Cobertura / Inseminação",
    descricao: "IA, TE, ICSI, Monta Natural",
    icon: Heart,
    rota: "/reproducao/coberturas",
  },
  {
    titulo: "Gestação",
    descricao: "Diagnóstico e acompanhamento",
    icon: ClipboardCheck,
    rota: "/reproducao/gestacoes",
  },
  {
    titulo: "Checkup Gestacional",
    descricao: "Acompanhamento periódico",
    icon: Activity,
    rota: "/reproducao/checkups",
  },
  {
    titulo: "Parto",
    descricao: "Registro de nascimento",
    icon: Baby,
    rota: "/reproducao/partos",
  },
];

const AVATAR_COLORS = ["bg-brand-blue", "bg-amber-500", "bg-rose-500", "bg-indigo-500", "bg-emerald-600", "bg-violet-500"];

export default function CentralReproducao() {
  const navigate = useNavigate();
  const token = getAuthToken();
  const [propriedadeFiltro, setPropriedadeFiltro] = useState("");
  const [dataReferencia, setDataReferencia] = useState("");
  const propriedadeId = propriedadeFiltro ? Number(propriedadeFiltro) : undefined;

  const dashboardQuery = useDashboardReprodutivo({
    propriedadeId,
    dataReferencia: dataReferencia || undefined,
  });

  const propriedadesQuery = useQuery({
    queryKey: ["propriedades", "dashboard-reprodutivo"],
    queryFn: () => listarPropriedades({ size: 1000 }),
    enabled: Boolean(token),
  });

  const dashboard = dashboardQuery.data;
  const cards = dashboard?.cards;
  const statusReprodutivoAtual = dashboard?.statusReprodutivoAtual;
  const alertas = dashboard?.proximasAcoesAlertas ?? [];
  const propriedades = propriedadesQuery.data ?? [];
  const isLoadingDashboard = dashboardQuery.isLoading || dashboardQuery.isFetching;
  const error = dashboardQuery.error ?? propriedadesQuery.error;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-blue">Central de Reprodução</h1>
          <p className="mt-1 text-sm text-neutral-500">Dashboard principal da reprodução, estação de monta e status do plantel de matrizes.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <select value={propriedadeFiltro} onChange={(event) => setPropriedadeFiltro(event.target.value)} disabled={propriedadesQuery.isLoading} className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 shadow-sm outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 disabled:cursor-not-allowed disabled:bg-neutral-50">
            <option value="">Todas as propriedades</option>
            {propriedades.map((propriedade) => (
              <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>
            ))}
          </select>
          <input type="date" value={dataReferencia} onChange={(event) => setDataReferencia(event.target.value)} className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 shadow-sm outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{error instanceof Error ? error.message : "Não foi possível carregar o dashboard reprodutivo."}</div>}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {ACOES_REPRODUTIVAS.map((acao) => {
          const Icon = acao.icon;

          return (
            <button key={acao.rota} type="button" onClick={() => navigate(acao.rota)} className="group flex min-h-32 flex-col items-start justify-between rounded-xl border border-neutral-200 bg-white p-5 text-left shadow-sm transition hover:border-brand-blue hover:bg-brand-blue hover:shadow-lg">
              <Icon className="h-6 w-6 text-brand-blue transition-colors group-hover:text-white" />
              <span>
                <span className="block text-sm font-bold leading-tight text-brand-blue transition-colors group-hover:text-white">{acao.titulo}</span>
                <span className="mt-1 block text-xs leading-snug text-neutral-500 transition-colors group-hover:text-white/85">{acao.descricao}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <KpiCard label="Éguas Vazias" value={cards?.eguasVazias ?? 0} isLoading={isLoadingDashboard} icon={<Users className="h-6 w-6 text-gray-400" />} border="border-l-gray-400" iconBg="bg-gray-50" />
        <KpiCard label="Em Acompanhamento" value={cards?.emAcompanhamento ?? 0} isLoading={isLoadingDashboard} icon={<Activity className="h-6 w-6 text-brand-blue" />} border="border-l-brand-blue" iconBg="bg-brand-blue/10" />
        <KpiCard label="Prenhez Confirmada" value={cards?.prenhezConfirmada ?? 0} isLoading={isLoadingDashboard} icon={<Baby className="h-6 w-6 text-green-600" />} border="border-l-green-500" iconBg="bg-green-50" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 bg-white shadow-sm xl:col-span-2">
          <div className="border-b border-neutral-100 px-6 py-4">
            <h2 className="text-base font-bold text-neutral-800">Status Reprodutivo Atual</h2>
          </div>

          <div className="divide-y divide-neutral-100">
            {FUNIL_SECTIONS.map((section) => {
              const eguas = statusReprodutivoAtual?.[section.key] ?? [];

              return (
                <div key={section.key}>
                  <div className="flex items-center gap-3 bg-neutral-50/60 px-6 py-3">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${section.badge}`}>{eguas.length}</span>
                    <span className="text-sm font-semibold text-neutral-600">{section.titulo}</span>
                  </div>

                  {isLoadingDashboard ? <AnimalSkeleton /> : eguas.length > 0 ? eguas.map((egua, index) => <AnimalRow key={egua.id ?? `${section.key}-${index}`} animal={egua} index={index} />) : <EmptyState text="Nenhum animal neste grupo." />}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
          <div className="border-b border-neutral-100 px-6 py-4">
            <h2 className="text-base font-bold text-neutral-800">Próximas Ações e Alertas</h2>
          </div>

          <div className="divide-y divide-neutral-100">
            {isLoadingDashboard ? <AlertSkeleton /> : alertas.length > 0 ? alertas.map((alerta, index) => <AlertaRow key={alerta.id ?? `${alerta.titulo}-${index}`} alerta={alerta} />) : <EmptyState text="Nenhuma ação ou alerta pendente." />}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ label, value, icon, border, iconBg, isLoading }: { label: string; value: number; icon: ReactNode; border: string; iconBg: string; isLoading?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 rounded-xl border border-gray-100 border-l-4 bg-white p-4 sm:p-6 shadow-sm ${border}`}>
      <div className="min-w-0">
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500 sm:text-sm">{label}</p>
        {isLoading ? <div className="h-9 w-14 animate-pulse rounded bg-neutral-100" /> : <p className="text-3xl font-bold text-gray-800">{value}</p>}
      </div>
      <div className={`shrink-0 rounded-full p-3 ${iconBg}`}>{icon}</div>
    </div>
  );
}

function AnimalRow({ animal, index }: { animal: DashboardReprodutivoAnimal; index: number }) {
  const detalhe = animal.box ? `${animal.box} - ${animal.descricao}` : animal.descricao;

  return (
    <div className="flex items-center gap-4 px-6 py-3.5 transition-colors hover:bg-neutral-50">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${AVATAR_COLORS[index % AVATAR_COLORS.length]}`}>{animal.iniciais || getInitials(animal.nome)}</div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-neutral-800">{animal.nome}</p>
        <p className="truncate text-xs text-neutral-400">{detalhe}</p>
      </div>
      <button type="button" aria-label="Ver perfil" className="rounded-lg p-1.5 text-neutral-300 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function AlertaRow({ alerta }: { alerta: DashboardReprodutivoAlerta }) {
  const style = getAlertaStyle(alerta.prioridade);

  return (
    <div className={`flex items-start gap-4 border-l-4 px-6 py-4 ${style.border}`}>
      <div className="mt-0.5 shrink-0">{style.icon}</div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-neutral-800">{alerta.titulo}</p>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${style.badge}`}>{alerta.prioridade}</span>
        </div>
        <p className="mt-0.5 text-xs font-medium text-neutral-600">{alerta.animalNome}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-neutral-500">{alerta.descricao}</p>
      </div>
    </div>
  );
}

function AnimalSkeleton() {
  return (
    <div className="space-y-3 px-6 py-3.5">
      {[0, 1].map((item) => (
        <div key={item} className="flex animate-pulse items-center gap-4">
          <div className="h-9 w-9 rounded-full bg-neutral-100" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-32 rounded bg-neutral-100" />
            <div className="h-3 w-48 rounded bg-neutral-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

function AlertSkeleton() {
  return (
    <div className="space-y-4 px-6 py-4">
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex animate-pulse items-start gap-4">
          <div className="h-5 w-5 rounded-full bg-neutral-100" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-28 rounded bg-neutral-100" />
            <div className="h-3 w-44 rounded bg-neutral-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="px-6 py-4 text-sm text-neutral-400">{text}</p>;
}

function getInitials(nome: string) {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function getAlertaStyle(prioridade: string) {
  const normalized = prioridade.toLowerCase();

  if (normalized.includes("alta") || normalized.includes("urgente") || normalized.includes("critica")) {
    return {
      border: "border-l-red-400",
      badge: "bg-red-100 text-red-700",
      icon: <AlertCircle className="h-5 w-5 text-red-500" />,
    };
  }

  if (normalized.includes("media") || normalized.includes("medio")) {
    return {
      border: "border-l-orange-400",
      badge: "bg-orange-100 text-orange-700",
      icon: <Activity className="h-5 w-5 text-orange-500" />,
    };
  }

  return {
    border: "border-l-blue-400",
    badge: "bg-blue-100 text-blue-700",
    icon: <AlertCircle className="h-5 w-5 text-blue-500" />,
  };
}
