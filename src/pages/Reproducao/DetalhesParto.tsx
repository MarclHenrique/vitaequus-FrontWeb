import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Edit } from "lucide-react";
import {
  buscarParto,
  listarPotrosParto,
  type CondicaoNeonato,
  type Parto,
  type Potro,
  type ResultadoParto,
  type ResultadoPotro,
  type SexoPotro,
  type TipoParto,
} from "../../services/partos";

const TIPO_PARTO_LABEL: Record<TipoParto, string> = {
  NORMAL: "Normal",
  DISTOCICO: "Distocico",
  CESARIANA: "Cesariana",
};

const RESULTADO_PARTO_LABEL: Record<ResultadoParto, string> = {
  VIVO: "Vivo",
  MORTO: "Morto",
};

const RESULTADO_POTRO_LABEL: Record<ResultadoPotro, string> = {
  VIVO: "Vivo",
  MORTO: "Morto",
  NATIMORTO: "Natimorto",
};

const CONDICAO_NEONATO_LABEL: Record<CondicaoNeonato, string> = {
  NORMAL: "Normal",
  PREMATURO: "Prematuro",
  FRACO: "Fraco",
  NECESSITA_OBSERVACAO: "Necessita observacao",
  INTERNADO: "Internado",
};

const SEXO_LABEL: Record<SexoPotro, string> = {
  M: "Macho",
  F: "Femea",
};

export default function DetalhesParto() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [parto, setParto] = useState<Parto | null>(null);
  const [potros, setPotros] = useState<Potro[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!id) return;
    let isMounted = true;

    async function carregarDados() {
      setIsLoading(true);
      setErrorMsg("");

      try {
        const [partoData, potrosData] = await Promise.all([
          buscarParto(id!),
          listarPotrosParto(id!),
        ]);

        if (!isMounted) return;
        setParto(partoData);
        setPotros(potrosData.length > 0 ? potrosData : partoData.potros ?? []);
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar o parto.");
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
    return <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500 shadow-sm">Carregando parto...</div>;
  }

  if (!parto) {
    return <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-red-600 shadow-sm">{errorMsg || "Parto nao encontrado."}</div>;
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
            <h1 className="text-2xl font-bold text-brand-blue">Parto de {getDoadoraNome(parto)}</h1>
            <p className="mt-1 text-sm text-neutral-500">Registro em {formatDateTime(parto.dataHora)}</p>
          </div>
          <button type="button" onClick={() => navigate(`/reproducao/partos/${parto.id}/editar`)} className="inline-flex items-center gap-2 rounded-lg border-2 border-brand-blue px-4 py-2.5 text-sm font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white">
            <Edit className="h-4 w-4" />
            Editar Parto
          </button>
        </div>

        <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
          <Info label="Propriedade" value={getPropriedadeNome(parto)} />
          <Info label="Veterinario" value={getVeterinarioNome(parto)} />
          <Info label="Tipo" value={TIPO_PARTO_LABEL[parto.tipoParto] ?? parto.tipoParto} />
          <Info label="Resultado" value={RESULTADO_PARTO_LABEL[parto.resultadoParto] ?? parto.resultadoParto} />
          <div className="sm:col-span-2">
            <Info label="Intercorrencias" value={parto.intercorrencias || "-"} />
          </div>
          <div className="sm:col-span-2">
            <Info label="Observacoes" value={parto.observacoes || "-"} />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
        <div className="border-b border-neutral-100 p-6">
          <h2 className="text-xl font-bold text-brand-blue">Potros</h2>
          <p className="mt-1 text-sm text-neutral-500">Potros vinculados ao registro de parto.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                <th className="px-6 py-3">Nome</th>
                <th className="px-6 py-3">Identificacao</th>
                <th className="px-6 py-3">Sexo</th>
                <th className="px-6 py-3">Pelagem</th>
                <th className="px-6 py-3">Peso</th>
                <th className="px-6 py-3">Resultado</th>
                <th className="px-6 py-3">Condicao</th>
                <th className="px-6 py-3">Animal Criado</th>
                <th className="px-6 py-3">Observacoes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {potros.map((potro, index) => (
                <tr key={potro.id ?? `${potro.identificacao}-${index}`} className="transition-colors hover:bg-neutral-50">
                  <td className="px-6 py-4 font-semibold text-neutral-800">{potro.nome || "-"}</td>
                  <td className="px-6 py-4 text-neutral-600">{potro.identificacao || "-"}</td>
                  <td className="px-6 py-4 text-neutral-600">{potro.sexo ? SEXO_LABEL[potro.sexo] ?? potro.sexo : "-"}</td>
                  <td className="px-6 py-4 text-neutral-600">{potro.pelagemInicial || "-"}</td>
                  <td className="px-6 py-4 text-neutral-600">{potro.pesoNascimento ?? "-"}</td>
                  <td className="px-6 py-4 text-neutral-600">{potro.resultado ? RESULTADO_POTRO_LABEL[potro.resultado] ?? potro.resultado : "-"}</td>
                  <td className="px-6 py-4 text-neutral-600">{potro.condicaoNeonato ? CONDICAO_NEONATO_LABEL[potro.condicaoNeonato] ?? potro.condicaoNeonato : "-"}</td>
                  <td className="px-6 py-4 text-neutral-600">{potro.animalIdCriado ?? "-"}</td>
                  <td className="max-w-xs truncate px-6 py-4 text-neutral-600">{potro.observacoes || "-"}</td>
                </tr>
              ))}

              {potros.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-sm text-neutral-400">
                    Nenhum potro retornado para este parto.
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

function getDoadoraNome(parto: Parto) {
  const gestacao = parto.gestacao;

  if (parto.doadoraNome) return parto.doadoraNome;
  if (gestacao && typeof gestacao === "object" && gestacao.doadoraNome) return gestacao.doadoraNome;
  if (gestacao && typeof gestacao === "object" && typeof gestacao.doadora === "object" && gestacao.doadora?.nome) return gestacao.doadora.nome;
  if (gestacao && typeof gestacao === "object" && typeof gestacao.doadora === "string") return gestacao.doadora;
  return parto.gestacaoId ? `Gestacao #${parto.gestacaoId}` : "Nao informada";
}

function getPropriedadeNome(parto: Parto) {
  if (parto.propriedadeNome) return parto.propriedadeNome;
  if (typeof parto.propriedade === "string") return parto.propriedade;
  if (typeof parto.propriedade === "object" && parto.propriedade?.nome) return parto.propriedade.nome;
  return parto.propriedadeId ? `Propriedade #${parto.propriedadeId}` : "Nao informada";
}

function getVeterinarioNome(parto: Parto) {
  if (parto.veterinarioNome) return parto.veterinarioNome;
  if (typeof parto.veterinario === "string") return parto.veterinario;
  if (typeof parto.veterinario === "object" && parto.veterinario?.nome) return parto.veterinario.nome;
  return "Nao informado";
}

function formatDateTime(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.replace("T", " ");
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}
