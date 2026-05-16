import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  Baby,
  ChevronRight,
  ClipboardCheck,
  Heart,
  Search,
  Stethoscope,
  Users,
} from "lucide-react";

type StatusReprodutivo = "vazia" | "acompanhamento" | "aguardando_dg" | "prenhe";

interface EguaFunil {
  id: number;
  nome: string;
  box: string;
  avatar: string;
  status: StatusReprodutivo;
  detalhe: string;
  propriedade: string;
}

interface Alerta {
  id: number;
  cor: string;
  icon: React.ReactNode;
  titulo: string;
  descricao: string;
}

const FUNIL_SECTIONS: { titulo: string; status: StatusReprodutivo; badge: string }[] = [
  { titulo: "Vazias (Aguardando Cio)", status: "vazia", badge: "bg-red-100 text-red-700" },
  { titulo: "Em Acompanhamento Folicular", status: "acompanhamento", badge: "bg-amber-100 text-amber-700" },
  { titulo: "Aguardando Diagnostico (DGV)", status: "aguardando_dg", badge: "bg-blue-100 text-blue-700" },
  { titulo: "Prenhes", status: "prenhe", badge: "bg-brand-green/20 text-green-800" },
];

const EGUAS_FUNIL: EguaFunil[] = [
  { id: 1, nome: "Aurora", box: "Box 10", avatar: "AU", status: "vazia", detalhe: "Sem atividade folicular", propriedade: "Fazenda Esperanca" },
  { id: 2, nome: "Safira", box: "Box 14", avatar: "SA", status: "vazia", detalhe: "Aguardando cio", propriedade: "Haras Boa VistaLTDA" },
  { id: 3, nome: "Princesa", box: "Box 12", avatar: "PR", status: "acompanhamento", detalhe: "Foliculo 28mm", propriedade: "Fazenda Esperanca" },
  { id: 4, nome: "Estrela Dalva", box: "Box 05", avatar: "ED", status: "acompanhamento", detalhe: "Foliculo 35mm - Edema Grau 2", propriedade: "Haras Boa VistaLTDA" },
  { id: 5, nome: "Brisa", box: "Box 07", avatar: "BR", status: "acompanhamento", detalhe: "Foliculo 30mm", propriedade: "Fazenda Esperanca" },
  { id: 6, nome: "Lua Nova", box: "Box 03", avatar: "LN", status: "aguardando_dg", detalhe: "15 dias pos-cobertura", propriedade: "Fazenda Esperanca" },
  { id: 7, nome: "Nina", box: "Box 18", avatar: "NI", status: "aguardando_dg", detalhe: "12 dias pos-cobertura", propriedade: "Haras Boa VistaLTDA" },
  { id: 8, nome: "Imperatriz", box: "Box 02", avatar: "IM", status: "prenhe", detalhe: "Gestacao: 45 dias", propriedade: "Fazenda Esperanca" },
  { id: 9, nome: "Ventania", box: "Box 08", avatar: "VE", status: "prenhe", detalhe: "Gestacao: 335 dias", propriedade: "Haras Boa VistaLTDA" },
  { id: 10, nome: "Rainha", box: "Box 20", avatar: "RA", status: "prenhe", detalhe: "Gestacao: 200 dias", propriedade: "Fazenda Esperanca" },
  { id: 11, nome: "Flor do Campo", box: "Box 11", avatar: "FC", status: "prenhe", detalhe: "Gestacao: 90 dias", propriedade: "Fazenda Esperanca" },
];

const ALERTAS: Alerta[] = [
  { id: 1, cor: "border-l-orange-400", icon: <Activity className="h-5 w-5 text-orange-500" />, titulo: "Ultrassom Hoje", descricao: "Princesa (Box 12) - verificacao de ovulacao." },
  { id: 2, cor: "border-l-blue-400", icon: <Search className="h-5 w-5 text-blue-500" />, titulo: "Diagnostico Pendente", descricao: "Lua Nova (Box 03) - DGV 15." },
  { id: 3, cor: "border-l-red-400", icon: <AlertCircle className="h-5 w-5 text-red-500" />, titulo: "Alerta de Parto", descricao: "Ventania (Box 08) - 335 dias de gestacao." },
];

const ACOES_REPRODUTIVAS = [
  {
    titulo: "Exame Reprodutivo",
    descricao: "Monitoramento folicular",
    icon: Stethoscope,
    rota: "/reproducao/exames",
  },
  {
    titulo: "Cobertura / Inseminacao",
    descricao: "IA, TE, ICSI, Monta Natural",
    icon: Heart,
    rota: "/reproducao/nova-cobertura",
  },
  {
    titulo: "Gestacao",
    descricao: "Diagnostico e acompanhamento",
    icon: ClipboardCheck,
    rota: "/reproducao/diagnostico",
  },
  {
    titulo: "Checkup Gestacional",
    descricao: "Acompanhamento periodico",
    icon: Activity,
    rota: "/reproducao/checkup",
  },
  {
    titulo: "Parto",
    descricao: "Registro de nascimento",
    icon: Baby,
    rota: "/reproducao/parto",
  },
];

const AVATAR_COLORS = ["bg-brand-blue", "bg-amber-500", "bg-rose-500", "bg-indigo-500", "bg-emerald-600", "bg-violet-500"];

export default function CentralReproducao() {
  const navigate = useNavigate();
  const [propriedadeFiltro, setPropriedadeFiltro] = useState("Todas");

  const eguasFiltradas = EGUAS_FUNIL.filter((egua) => propriedadeFiltro === "Todas" || egua.propriedade === propriedadeFiltro);
  const vaziasCount = eguasFiltradas.filter((egua) => egua.status === "vazia").length;
  const acompanhamentoCount = eguasFiltradas.filter((egua) => egua.status === "acompanhamento").length;
  const prenhesCount = eguasFiltradas.filter((egua) => egua.status === "prenhe").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-blue">Central de Reproducao</h1>
          <p className="mt-1 text-sm text-neutral-500">Dashboard principal da reproducao, estacao de monta e status do plantel de matrizes.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <select value={propriedadeFiltro} onChange={(event) => setPropriedadeFiltro(event.target.value)} className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 shadow-sm outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20">
            <option value="Todas">Todas as Propriedades</option>
            <option value="Fazenda Esperanca">Fazenda Esperanca</option>
            <option value="Haras Boa VistaLTDA">Haras Boa Vista</option>
          </select>
          <select className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 shadow-sm outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20">
            <option>Estacao 2026/2027</option>
            <option>Estacao 2025/2026</option>
          </select>
        </div>
      </div>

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
        <KpiCard label="Eguas Vazias" value={vaziasCount} icon={<Users className="h-6 w-6 text-gray-400" />} border="border-l-gray-400" iconBg="bg-gray-50" />
        <KpiCard label="Em Acompanhamento" value={acompanhamentoCount} icon={<Activity className="h-6 w-6 text-brand-blue" />} border="border-l-brand-blue" iconBg="bg-brand-blue/10" />
        <KpiCard label="Prenhez Confirmada" value={prenhesCount} icon={<Baby className="h-6 w-6 text-green-600" />} border="border-l-green-500" iconBg="bg-green-50" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 bg-white shadow-sm xl:col-span-2">
          <div className="border-b border-neutral-100 px-6 py-4">
            <h2 className="text-base font-bold text-neutral-800">Status Reprodutivo Atual</h2>
          </div>

          <div className="divide-y divide-neutral-100">
            {FUNIL_SECTIONS.map((section) => {
              const eguas = eguasFiltradas.filter((egua) => egua.status === section.status);

              return (
                <div key={section.status}>
                  <div className="flex items-center gap-3 bg-neutral-50/60 px-6 py-3">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${section.badge}`}>{eguas.length}</span>
                    <span className="text-sm font-semibold text-neutral-600">{section.titulo}</span>
                  </div>

                  {eguas.map((egua, index) => (
                    <div key={egua.id} className="flex items-center gap-4 px-6 py-3.5 transition-colors hover:bg-neutral-50">
                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${AVATAR_COLORS[index % AVATAR_COLORS.length]}`}>{egua.avatar}</div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-neutral-800">{egua.nome}</p>
                        <p className="truncate text-xs text-neutral-400">{egua.box} - {egua.detalhe}</p>
                      </div>
                      <button type="button" aria-label="Ver perfil" className="rounded-lg p-1.5 text-neutral-300 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
          <div className="border-b border-neutral-100 px-6 py-4">
            <h2 className="text-base font-bold text-neutral-800">Proximas Acoes e Alertas</h2>
          </div>

          <div className="divide-y divide-neutral-100">
            {ALERTAS.map((alerta) => (
              <div key={alerta.id} className={`flex items-start gap-4 border-l-4 px-6 py-4 ${alerta.cor}`}>
                <div className="mt-0.5 shrink-0">{alerta.icon}</div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-neutral-800">{alerta.titulo}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-neutral-500">{alerta.descricao}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ label, value, icon, border, iconBg }: { label: string; value: number; icon: React.ReactNode; border: string; iconBg: string }) {
  return (
    <div className={`flex items-center justify-between rounded-xl border border-gray-100 border-l-4 bg-white p-6 shadow-sm ${border}`}>
      <div>
        <p className="mb-1 text-sm font-medium uppercase tracking-wider text-gray-500">{label}</p>
        <p className="text-3xl font-bold text-gray-800">{value}</p>
      </div>
      <div className={`rounded-full p-3 ${iconBg}`}>{icon}</div>
    </div>
  );
}
