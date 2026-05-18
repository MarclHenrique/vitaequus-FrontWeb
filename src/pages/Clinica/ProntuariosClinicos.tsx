import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, Plus, Search } from "lucide-react";
import { listarAnimais } from "../../services/animalService";
import PaginationControls from "../../components/Pagination/PaginationControls";
import { listarAtendimentosPaginado, type Atendimento, type TipoAtendimento } from "../../services/atendimentos";
import type { Animal } from "../../types/api";

const TIPO_LABEL: Record<TipoAtendimento, string> = {
  CLINICO_GERAL: "Clinico geral",
  VACINACAO: "Vacinacao",
  VERMIFUGACAO: "Vermifugacao",
  EXAME_LABORATORIO: "Exame laboratorio",
};

const AVATAR_COLORS = ["bg-brand-blue", "bg-amber-500", "bg-rose-500", "bg-indigo-500", "bg-emerald-600"];

const inputClass =
  "rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function ProntuariosClinicos() {
  const navigate = useNavigate();
  const [busca, setBusca] = useState("");
  const [animalId, setAnimalId] = useState("");
  const [tipo, setTipo] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [animais, setAnimais] = useState<Animal[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(8);

  useEffect(() => {
    async function carregarAnimais() {
      try {
        setAnimais(await listarAnimais());
      } catch (error) {
        setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar os animais.");
      }
    }

    void carregarAnimais();
  }, []);

  const filtros = useMemo(() => ({
    animalId: animalId ? Number(animalId) : undefined,
    tipo: tipo ? (tipo as TipoAtendimento) : undefined,
    dataInicio: dataInicio || undefined,
    dataFim: dataFim || undefined,
    page,
    size: pageSize,
    sort: "dataHora,desc",
  }), [animalId, tipo, dataInicio, dataFim, page, pageSize]);

  const atendimentosQuery = useQuery({
    queryKey: ["atendimentos", filtros],
    queryFn: () => listarAtendimentosPaginado(filtros),
  });

  const atendimentos = atendimentosQuery.data?.content ?? [];
  const isLoading = atendimentosQuery.isLoading;

  const atendimentosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return atendimentos;

    return atendimentos.filter((atendimento) =>
      [
        getAnimalNome(atendimento),
        getPropriedadeNome(atendimento),
        getVeterinarioNome(atendimento),
        atendimento.diagnosticoPresuntivo,
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(termo)),
    );
  }, [atendimentos, busca]);

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-brand-blue sm:text-2xl">Prontuarios Clinicos</h1>
          <p className="mt-1 text-sm text-neutral-500">Gestao de atendimentos, diagnosticos e tratamentos do plantel.</p>
        </div>
        <button type="button" onClick={() => navigate("/clinico/novo")} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98]">
          <Plus className="h-4 w-4" />
          Novo Atendimento
        </button>
      </div>

      <div className="grid gap-3 border-b border-neutral-100 p-6 md:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto_auto] xl:items-center">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input type="text" value={busca} onChange={(event) => { setBusca(event.target.value); setPage(0); }} placeholder="Buscar por animal, propriedade ou veterinario..." className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-sm text-neutral-700 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
        </div>

        <select value={animalId} onChange={(event) => { setAnimalId(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todos os animais</option>
          {animais.map((animal) => <option key={animal.id} value={animal.id}>{animal.nome || animal.identificacao}</option>)}
        </select>

        <select value={tipo} onChange={(event) => { setTipo(event.target.value); setPage(0); }} className={inputClass}>
          <option value="">Todos os tipos</option>
          {Object.entries(TIPO_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>

        <input type="date" value={dataInicio} onChange={(event) => { setDataInicio(event.target.value); setPage(0); }} title="Data inicial" className={inputClass} />
        <input type="date" value={dataFim} onChange={(event) => { setDataFim(event.target.value); setPage(0); }} title="Data final" className={inputClass} />
      </div>

      {(errorMsg || isLoading) && (
        <div className="space-y-2 border-b border-neutral-100 p-6">
          {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando atendimentos...</div>}
          {(errorMsg || atendimentosQuery.error) && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg || (atendimentosQuery.error instanceof Error ? atendimentosQuery.error.message : "Nao foi possivel carregar os atendimentos.")}</div>}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
              <th className="px-6 py-3">Data</th>
              <th className="px-6 py-3">Animal</th>
              <th className="px-6 py-3">Propriedade</th>
              <th className="px-6 py-3">Veterinario</th>
              <th className="px-6 py-3">Tipo</th>
              <th className="px-6 py-3">Diagnostico</th>
              <th className="px-6 py-3 text-right">Acoes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {atendimentosFiltrados.map((atendimento, index) => (
              <tr key={atendimento.id} className="transition-colors hover:bg-neutral-50">
                <td className="whitespace-nowrap px-6 py-4 text-neutral-500">{formatDateTime(atendimento.dataHora)}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${AVATAR_COLORS[index % AVATAR_COLORS.length]}`}>
                      {getInitials(getAnimalNome(atendimento))}
                    </div>
                    <p className="font-semibold text-neutral-800">{getAnimalNome(atendimento)}</p>
                  </div>
                </td>
                <td className="px-6 py-4 text-neutral-600">{getPropriedadeNome(atendimento)}</td>
                <td className="px-6 py-4 text-neutral-700">{getVeterinarioNome(atendimento)}</td>
                <td className="px-6 py-4 text-neutral-600">{TIPO_LABEL[atendimento.tipoAtendimento] ?? atendimento.tipoAtendimento}</td>
                <td className="max-w-xs truncate px-6 py-4 text-neutral-600">{atendimento.diagnosticoPresuntivo || "Nao informado"}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center justify-end">
                    <button type="button" onClick={() => navigate(`/clinico/${atendimento.id}`)} aria-label="Ver detalhes" title="Ver detalhes" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {atendimentosFiltrados.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-sm text-neutral-400">
                  Nenhum atendimento encontrado com os filtros selecionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {atendimentosQuery.data && (
        <PaginationControls page={atendimentosQuery.data} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(0); }} />
      )}
    </div>
  );
}

function getAnimalNome(atendimento: Atendimento) {
  if (atendimento.animalNome) return atendimento.animalNome;
  if (typeof atendimento.animal === "string") return atendimento.animal;
  if (typeof atendimento.animal === "object" && atendimento.animal?.nome) return atendimento.animal.nome;
  return atendimento.animalId ? `Animal #${atendimento.animalId}` : "Nao informado";
}

function getPropriedadeNome(atendimento: Atendimento) {
  if (atendimento.propriedadeNome) return atendimento.propriedadeNome;
  if (typeof atendimento.propriedade === "string") return atendimento.propriedade;
  if (typeof atendimento.propriedade === "object" && atendimento.propriedade?.nome) return atendimento.propriedade.nome;
  return atendimento.propriedadeId ? `Propriedade #${atendimento.propriedadeId}` : "Nao informada";
}

function getVeterinarioNome(atendimento: Atendimento) {
  if (atendimento.veterinarioNome) return atendimento.veterinarioNome;
  if (typeof atendimento.veterinario === "string") return atendimento.veterinario;
  if (typeof atendimento.veterinario === "object" && atendimento.veterinario?.nome) return atendimento.veterinario.nome;
  return "Nao informado";
}

function getInitials(value: string) {
  return value
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "AT";
}

function formatDateTime(value?: string) {
  if (!value) return "Nao informada";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.replace("T", " ");
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}
