import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Edit, Plus, Search, Stethoscope } from "lucide-react";
import { listarAnimais } from "../../services/animalService";
import PaginationControls from "../../components/Pagination/PaginationControls";
import {
  listarExamesReprodutivosPaginado,
  type ExameReprodutivo,
} from "../../services/examesReprodutivos";
import { listarInsumos, type Insumo } from "../../services/insumos";
import { listarPropriedades, type Propriedade } from "../../services/propriedades";
import type { Animal } from "../../types/api";
import { formatCorpoLuteo, formatEdemaUterino } from "../../utils/formatters";

const inputClass =
  "rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function ExamesReprodutivos() {
  const navigate = useNavigate();
  const [busca, setBusca] = useState("");
  const [animalId, setAnimalId] = useState("");
  const [propriedadeId, setPropriedadeId] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [animais, setAnimais] = useState<Animal[]>([]);
  const [propriedades, setPropriedades] = useState<Propriedade[]>([]);
  const [insumos, setInsumos] = useState<Insumo[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(8);

  useEffect(() => {
    async function carregarFiltros() {
      try {
        const [animaisData, propriedadesData, insumosData] = await Promise.all([
          listarAnimais(),
          listarPropriedades(),
          listarInsumos(),
        ]);

        setAnimais(animaisData);
        setPropriedades(propriedadesData);
        setInsumos(insumosData);
      } catch (error) {
        setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar os filtros.");
      }
    }

    void carregarFiltros();
  }, []);

  const filtros = useMemo(() => ({
    animalId: animalId ? Number(animalId) : undefined,
    propriedadeId: propriedadeId ? Number(propriedadeId) : undefined,
    dataInicio: dataInicio || undefined,
    dataFim: dataFim || undefined,
    page,
    size: pageSize,
    sort: "dataHora,desc",
  }), [animalId, propriedadeId, dataInicio, dataFim, page, pageSize]);

  const examesQuery = useQuery({
    queryKey: ["exames-reprodutivos", filtros],
    queryFn: () => listarExamesReprodutivosPaginado(filtros),
  });

  const exames = examesQuery.data?.content ?? [];
  const isLoading = examesQuery.isLoading;
  const insumosById = useMemo(() => new Map(insumos.map((insumo) => [insumo.id, insumo.nomeComercial])), [insumos]);

  const examesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return exames;

    return exames.filter((exame) =>
      [getAnimalNome(exame), getPropriedadeNome(exame), getInsumoNome(exame, insumosById), exame.observacoes]
        .some((value) => (value ?? "").toLowerCase().includes(termo)),
    );
  }, [exames, busca, insumosById]);

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Stethoscope className="h-6 w-6 text-brand-blue" />
            <h1 className="text-xl font-bold text-brand-blue sm:text-2xl">Exames Reprodutivos</h1>
          </div>
          <p className="mt-1 text-sm text-neutral-500">Monitoramento folicular e acompanhamento de ciclo do plantel.</p>
        </div>
        <button type="button" onClick={() => navigate("/reproducao/novo-exame")} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98]">
          <Plus className="h-4 w-4" />
          Novo Exame
        </button>
      </div>

      <div className="grid gap-3 border-b border-neutral-100 p-6 md:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto_auto] xl:items-center">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input type="text" value={busca} onChange={(event) => { setBusca(event.target.value); setPage(0); }} placeholder="Buscar por animal, propriedade, insumo ou observacao..." className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-sm text-neutral-700 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
        </div>

        <select value={animalId} onChange={(event) => { setAnimalId(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todos os animais</option>
          {animais.map((animal) => <option key={animal.id} value={animal.id}>{animal.nome || animal.identificacao}</option>)}
        </select>

        <select value={propriedadeId} onChange={(event) => { setPropriedadeId(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todas as propriedades</option>
          {propriedades.map((propriedade) => <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>)}
        </select>

        <input type="date" value={dataInicio} onChange={(event) => { setDataInicio(event.target.value); setPage(0); }} title="Data inicial" className={inputClass} />
        <input type="date" value={dataFim} onChange={(event) => { setDataFim(event.target.value); setPage(0); }} title="Data final" className={inputClass} />
      </div>

      {(errorMsg || isLoading) && (
        <div className="space-y-2 border-b border-neutral-100 p-6">
          {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando exames...</div>}
          {(errorMsg || examesQuery.error) && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg || (examesQuery.error instanceof Error ? examesQuery.error.message : "Nao foi possivel carregar os exames reprodutivos.")}</div>}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
              <th className="px-6 py-3">Data</th>
              <th className="px-6 py-3">Animal</th>
              <th className="px-6 py-3">Propriedade</th>
              <th className="px-6 py-3">Diametro</th>
              <th className="px-6 py-3">Edema</th>
              <th className="px-6 py-3">Corpo Luteo</th>
              <th className="px-6 py-3">Insumo</th>
              <th className="px-6 py-3">Observacoes</th>
              <th className="px-6 py-3 text-right">Acoes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {examesFiltrados.map((exame) => (
              <tr key={exame.id} className="transition-colors hover:bg-neutral-50">
                <td className="whitespace-nowrap px-6 py-4 text-neutral-500">{formatDateTime(exame.dataHora)}</td>
                <td className="px-6 py-4 font-semibold text-neutral-800">{getAnimalNome(exame)}</td>
                <td className="px-6 py-4 text-neutral-600">{getPropriedadeNome(exame)}</td>
                <td className="whitespace-nowrap px-6 py-4 text-neutral-600">{exame.diametroFolicular != null ? `${exame.diametroFolicular} mm` : "-"}</td>
                <td className="px-6 py-4 text-neutral-600">{formatEdemaUterino(exame.edemaUterino, "-")}</td>
                <td className="px-6 py-4 text-neutral-600">{formatCorpoLuteo(exame.corpoLuteo, "-")}</td>
                <td className="px-6 py-4 text-neutral-600">{getInsumoNome(exame, insumosById)}</td>
                <td className="max-w-xs truncate px-6 py-4 text-neutral-600">{exame.observacoes || "-"}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end">
                    <button type="button" onClick={() => navigate(`/reproducao/exames/${exame.id}/editar`)} aria-label="Editar exame" title="Editar exame" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
                      <Edit className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {examesFiltrados.length === 0 && (
              <tr>
                <td colSpan={9} className="px-6 py-12 text-center text-sm text-neutral-400">
                  Nenhum exame reprodutivo encontrado com os filtros selecionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {examesQuery.data && (
        <PaginationControls page={examesQuery.data} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(0); }} />
      )}
    </div>
  );
}

function getAnimalNome(exame: ExameReprodutivo) {
  if (exame.animalNome) return exame.animalNome;
  if (typeof exame.animal === "string") return exame.animal;
  if (typeof exame.animal === "object" && exame.animal?.nome) return exame.animal.nome;
  return exame.animalId ? `Animal #${exame.animalId}` : "Nao informado";
}

function getPropriedadeNome(exame: ExameReprodutivo) {
  if (exame.propriedadeNome) return exame.propriedadeNome;
  if (typeof exame.propriedade === "string") return exame.propriedade;
  if (typeof exame.propriedade === "object" && exame.propriedade?.nome) return exame.propriedade.nome;
  return "Propriedade não informada";
}

function getInsumoNome(exame: ExameReprodutivo, insumosById: Map<number, string>) {
  if (exame.insumoNome) return exame.insumoNome;
  if (exame.insumoNomeComercial) return exame.insumoNomeComercial;
  if (exame.nomeComercial) return exame.nomeComercial;
  if (typeof exame.insumo === "string") return exame.insumo;
  if (typeof exame.insumo === "object" && exame.insumo?.nomeComercial) return exame.insumo.nomeComercial;
  if (typeof exame.insumo === "object" && exame.insumo?.nome) return exame.insumo.nome;
  if (exame.insumoId && insumosById.has(exame.insumoId)) return insumosById.get(exame.insumoId)!;
  return exame.insumoId ? "Insumo não informado" : "-";
}

function formatDateTime(value?: string) {
  if (!value) return "Nao informada";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.replace("T", " ");
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}
