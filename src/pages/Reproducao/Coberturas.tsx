import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Edit, Heart, Plus, Search } from "lucide-react";
import { listarAnimais } from "../../services/animalService";
import PaginationControls from "../../components/Pagination/PaginationControls";
import {
  listarCoberturasPaginado,
  type Cobertura,
  type TipoProcedimentoCobertura,
  type TipoSemen,
} from "../../services/coberturas";
import { listarPropriedades, type Propriedade } from "../../services/propriedades";
import type { Animal } from "../../types/api";

const TIPO_PROCEDIMENTO_LABEL: Record<TipoProcedimentoCobertura, string> = {
  MONTA_NATURAL: "Monta Natural",
  IA: "Inseminacao Artificial",
  TE: "Transferencia de Embriao",
  ICSI: "ICSI",
};

const TIPO_SEMEN_LABEL: Record<TipoSemen, string> = {
  FRESCO: "Fresco",
  RESFRIADO: "Resfriado",
  CONGELADO: "Congelado",
};

const inputClass =
  "rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function Coberturas() {
  const navigate = useNavigate();
  const [busca, setBusca] = useState("");
  const [doadoraId, setDoadoraId] = useState("");
  const [produtorId, setProdutorId] = useState("");
  const [propriedadeId, setPropriedadeId] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [animais, setAnimais] = useState<Animal[]>([]);
  const [propriedades, setPropriedades] = useState<Propriedade[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(8);

  useEffect(() => {
    async function carregarFiltros() {
      try {
        const [animaisData, propriedadesData] = await Promise.all([
          listarAnimais(),
          listarPropriedades(),
        ]);

        setAnimais(animaisData);
        setPropriedades(propriedadesData);
      } catch (error) {
        setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar os filtros.");
      }
    }

    void carregarFiltros();
  }, []);

  const filtros = useMemo(() => ({
    doadoraAnimalId: doadoraId ? Number(doadoraId) : undefined,
    produtorAnimalId: produtorId ? Number(produtorId) : undefined,
    propriedadeId: propriedadeId ? Number(propriedadeId) : undefined,
    dataInicio: dataInicio || undefined,
    dataFim: dataFim || undefined,
    page,
    size: pageSize,
    sort: "dataHora,desc",
  }), [doadoraId, produtorId, propriedadeId, dataInicio, dataFim, page, pageSize]);

  const coberturasQuery = useQuery({
    queryKey: ["coberturas", filtros],
    queryFn: () => listarCoberturasPaginado(filtros),
  });

  const coberturas = coberturasQuery.data?.content ?? [];
  const isLoading = coberturasQuery.isLoading;

  const doadoras = useMemo(() => animais.filter((animal) => animal.categoria === "EGUA" || animal.categoria === "RECEPTORA"), [animais]);
  const produtores = useMemo(() => animais.filter((animal) => animal.categoria === "GARANHAO"), [animais]);

  const coberturasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return coberturas;

    return coberturas.filter((cobertura) =>
      [
        getDoadoraNome(cobertura),
        getProdutorNome(cobertura),
        getPropriedadeNome(cobertura),
        cobertura.observacoes,
      ].some((value) => (value ?? "").toLowerCase().includes(termo)),
    );
  }, [coberturas, busca]);

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Heart className="h-6 w-6 text-brand-blue" />
            <h1 className="text-xl font-bold text-brand-blue sm:text-2xl">Coberturas / Inseminacoes</h1>
          </div>
          <p className="mt-1 text-sm text-neutral-500">Registros de IA, TE, ICSI e monta natural.</p>
        </div>
        <button type="button" onClick={() => navigate("/reproducao/nova-cobertura")} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98]">
          <Plus className="h-4 w-4" />
          Nova Cobertura
        </button>
      </div>

      <div className="grid gap-3 border-b border-neutral-100 p-6 md:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto_auto_auto] xl:items-center">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input type="text" value={busca} onChange={(event) => { setBusca(event.target.value); setPage(0); }} placeholder="Buscar por doadora, produtor, propriedade ou observacao..." className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-sm text-neutral-700 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
        </div>

        <select value={doadoraId} onChange={(event) => { setDoadoraId(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todas as doadoras</option>
          {doadoras.map((animal) => <option key={animal.id} value={animal.id}>{animal.nome || animal.identificacao}</option>)}
        </select>

        <select value={produtorId} onChange={(event) => { setProdutorId(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todos os produtores</option>
          {produtores.map((animal) => <option key={animal.id} value={animal.id}>{animal.nome || animal.identificacao}</option>)}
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
          {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando coberturas...</div>}
          {(errorMsg || coberturasQuery.error) && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg || (coberturasQuery.error instanceof Error ? coberturasQuery.error.message : "Nao foi possivel carregar as coberturas.")}</div>}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
              <th className="px-6 py-3">Data</th>
              <th className="px-6 py-3">Doadora</th>
              <th className="px-6 py-3">Produtor</th>
              <th className="px-6 py-3">Propriedade</th>
              <th className="px-6 py-3">Procedimento</th>
              <th className="px-6 py-3">Semen</th>
              <th className="px-6 py-3">Observacoes</th>
              <th className="px-6 py-3 text-right">Acoes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {coberturasFiltradas.map((cobertura) => (
              <tr key={cobertura.id} className="transition-colors hover:bg-neutral-50">
                <td className="whitespace-nowrap px-6 py-4 text-neutral-500">{formatDateTime(cobertura.dataHora)}</td>
                <td className="px-6 py-4 font-semibold text-neutral-800">{getDoadoraNome(cobertura)}</td>
                <td className="px-6 py-4 text-neutral-600">{getProdutorNome(cobertura)}</td>
                <td className="px-6 py-4 text-neutral-600">{getPropriedadeNome(cobertura)}</td>
                <td className="px-6 py-4 text-neutral-600">{TIPO_PROCEDIMENTO_LABEL[cobertura.tipoProcedimento] ?? cobertura.tipoProcedimento}</td>
                <td className="px-6 py-4 text-neutral-600">{cobertura.tipoSemen ? TIPO_SEMEN_LABEL[cobertura.tipoSemen] ?? cobertura.tipoSemen : "-"}</td>
                <td className="max-w-xs truncate px-6 py-4 text-neutral-600">{cobertura.observacoes || "-"}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end">
                    <button type="button" onClick={() => navigate(`/reproducao/coberturas/${cobertura.id}/editar`)} aria-label="Editar cobertura" title="Editar cobertura" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
                      <Edit className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {coberturasFiltradas.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-sm text-neutral-400">
                  Nenhuma cobertura encontrada com os filtros selecionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {coberturasQuery.data && (
        <PaginationControls page={coberturasQuery.data} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(0); }} />
      )}
    </div>
  );
}

function getDoadoraNome(cobertura: Cobertura) {
  if (cobertura.doadoraNome) return cobertura.doadoraNome;
  if (typeof cobertura.doadoraAnimal === "string") return cobertura.doadoraAnimal;
  if (typeof cobertura.doadoraAnimal === "object" && cobertura.doadoraAnimal?.nome) return cobertura.doadoraAnimal.nome;
  return cobertura.doadoraAnimalId ? `Animal #${cobertura.doadoraAnimalId}` : "Nao informada";
}

function getProdutorNome(cobertura: Cobertura) {
  if (cobertura.produtorNome) return cobertura.produtorNome;
  if (typeof cobertura.produtorAnimal === "string") return cobertura.produtorAnimal;
  if (typeof cobertura.produtorAnimal === "object" && cobertura.produtorAnimal?.nome) return cobertura.produtorAnimal.nome;
  return cobertura.produtorAnimalId ? `Animal #${cobertura.produtorAnimalId}` : "Nao informado";
}

function getPropriedadeNome(cobertura: Cobertura) {
  if (cobertura.propriedadeNome) return cobertura.propriedadeNome;
  if (typeof cobertura.propriedade === "string") return cobertura.propriedade;
  if (typeof cobertura.propriedade === "object" && cobertura.propriedade?.nome) return cobertura.propriedade.nome;
  return cobertura.propriedadeId ? `Propriedade #${cobertura.propriedadeId}` : "Nao informada";
}

function formatDateTime(value?: string) {
  if (!value) return "Nao informada";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.replace("T", " ");
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}
