import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Edit, Plus } from "lucide-react";
import {
  buscarGestacao,
  listarCheckupsGestacao,
  type CheckupGestacional,
  type Gestacao,
  type ResultadoGestacao,
  type StatusGestacao,
} from "../../services/gestacoes";
import { formatResultadoGestacao, formatStatusGestacao, humanizeEnum } from "../../utils/formatters";

export const RESULTADO_LABEL: Record<ResultadoGestacao, string> = {
  PRENHE: "Prenhe",
  VAZIA: "Vazia",
  REABSORCAO: "Reabsorção",
  ABORTO: "Aborto",
};

export const STATUS_LABEL: Record<StatusGestacao, string> = {
  EM_ANDAMENTO: "Em andamento",
  FINALIZADA: "Finalizada",
};

export default function DetalhesGestacao() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [gestacao, setGestacao] = useState<Gestacao | null>(null);
  const [checkups, setCheckups] = useState<CheckupGestacional[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!id) return;
    let isMounted = true;

    async function carregarDados() {
      setIsLoading(true);
      setErrorMsg("");

      try {
        const [gestacaoData, checkupsData] = await Promise.all([
          buscarGestacao(id!),
          listarCheckupsGestacao(id!),
        ]);

        if (!isMounted) return;
        setGestacao(gestacaoData);
        setCheckups(checkupsData.length > 0 ? checkupsData : gestacaoData.checkups ?? []);
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar a gestacao.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void carregarDados();
    return () => {
      isMounted = false;
    };
  }, [id]);

  if (isLoading) {
    return <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500 shadow-sm">Carregando gestacao...</div>;
  }

  if (!gestacao) {
    return <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-red-600 shadow-sm">{errorMsg || "Gestacao nao encontrada."}</div>;
  }

  return (
    <div className="space-y-6">
      <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-brand-blue">
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      {errorMsg && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>}

      <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-brand-blue">Gestacao de {getDoadoraNome(gestacao)}</h1>
            <p className="mt-1 text-sm text-neutral-500">Cobertura #{gestacao.coberturaId} - diagnostico em {formatDate(gestacao.dataDiagnosticoInicial)}</p>
          </div>
          <button type="button" onClick={() => navigate(`/reproducao/gestacoes/${gestacao.id}/resultado`)} className="inline-flex items-center gap-2 rounded-lg border-2 border-brand-blue px-4 py-2.5 text-sm font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white">
            <Edit className="h-4 w-4" />
            Atualizar Resultado
          </button>
        </div>

        <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
          <Info label="Resultado" value={formatResultadoGestacao(gestacao.resultado)} />
          <Info label="Status" value={formatStatusGestacao(gestacao.status)} />
          <Info label="Previsao de Parto" value={formatDate(gestacao.dataPrevisaoParto)} />
          <Info label="Propriedade" value={getPropriedadeNome(gestacao)} />
          <Info label="Veterinario" value={getVeterinarioNome(gestacao)} />
          <div className="sm:col-span-2 lg:col-span-4">
            <Info label="Observacoes" value={gestacao.observacoes || "-"} />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-brand-blue">Check-ups Gestacionais</h2>
            <p className="mt-1 text-sm text-neutral-500">Ultrassons de acompanhamento vinculados a esta gestacao.</p>
          </div>
          <button type="button" onClick={() => navigate("/reproducao/checkup", { state: { gestacaoId: gestacao.id } })} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90">
            <Plus className="h-4 w-4" />
            Novo Check-up
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                <th className="px-6 py-3">Data</th>
                <th className="px-6 py-3">Veterinario</th>
                <th className="px-6 py-3">Resultado</th>
                <th className="px-6 py-3">Observacoes</th>
                <th className="px-6 py-3 text-right">Acoes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {checkups.map((checkup) => (
                <tr key={checkup.id} className="transition-colors hover:bg-neutral-50">
                  <td className="whitespace-nowrap px-6 py-4 text-neutral-500">{formatDateTime(checkup.dataHora)}</td>
                  <td className="px-6 py-4 text-neutral-600">{getCheckupVeterinarioNome(checkup)}</td>
                  <td className="px-6 py-4 font-semibold text-neutral-800">{checkup.resultado ? humanizeEnum(checkup.resultado) : "-"}</td>
                  <td className="max-w-xs truncate px-6 py-4 text-neutral-600">{checkup.observacoes || "-"}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end">
                      <button type="button" onClick={() => navigate(`/reproducao/gestacoes/${gestacao.id}/checkups/${checkup.id}/editar`)} aria-label="Editar check-up" title="Editar check-up" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
                        <Edit className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {checkups.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm text-neutral-400">
                    Nenhum check-up registrado para esta gestacao.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-neutral-400">{label}</p>
      <p className="mt-1 text-sm font-semibold text-neutral-700">{value}</p>
    </div>
  );
}

function getDoadoraNome(gestacao: Gestacao) {
  if (gestacao.doadoraNome) return gestacao.doadoraNome;
  if (typeof gestacao.doadora === "string") return gestacao.doadora;
  if (typeof gestacao.doadora === "object" && gestacao.doadora?.nome) return gestacao.doadora.nome;
  return gestacao.doadoraAnimalId ? `Animal #${gestacao.doadoraAnimalId}` : "Nao informada";
}

function getPropriedadeNome(gestacao: Gestacao) {
  if (gestacao.propriedadeNome) return gestacao.propriedadeNome;
  if (typeof gestacao.cobertura === "object" && gestacao.cobertura?.propriedadeNome) return gestacao.cobertura.propriedadeNome;
  return "Nao informada";
}

function getVeterinarioNome(gestacao: Gestacao) {
  if (gestacao.veterinarioNome) return gestacao.veterinarioNome;
  if (typeof gestacao.veterinario === "string") return gestacao.veterinario;
  if (typeof gestacao.veterinario === "object" && gestacao.veterinario?.nome) return gestacao.veterinario.nome;
  return "Nao informado";
}

function getCheckupVeterinarioNome(checkup: CheckupGestacional) {
  if (checkup.veterinarioNome) return checkup.veterinarioNome;
  if (typeof checkup.veterinario === "string") return checkup.veterinario;
  if (typeof checkup.veterinario === "object" && checkup.veterinario?.nome) return checkup.veterinario.nome;
  return "Nao informado";
}

function formatDate(value?: string | null) {
  if (!value) return "-";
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
