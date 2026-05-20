import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Edit, Eye, Mars, Plus, Search, Venus } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import PaginationControls from "../../components/Pagination/PaginationControls";
import { getAnimalPhotoUrl, listarAnimaisPaginado } from "../../services/animalService";
import { listarRacas } from "../../services/racaService";
import { listarPropriedades, type Propriedade } from "../../services/propriedades";
import type { Animal, CategoriaAnimal, Raca, StatusAnimal } from "../../types/api";
import { formatCategoria, formatSexo, formatStatusAnimal } from "../../utils/formatters";

const CATEGORIAS: CategoriaAnimal[] = ["GARANHAO", "EGUA", "POTRO", "RECEPTORA"];
const STATUS: StatusAnimal[] = ["ATIVO", "VENDIDO", "OBITO"];

const STATUS_BADGE: Record<StatusAnimal, string> = {
  ATIVO: "bg-emerald-100 text-emerald-700",
  VENDIDO: "bg-blue-100 text-blue-700",
  OBITO: "bg-neutral-200 text-neutral-600",
};

const AVATAR_COLORS = ["bg-brand-blue", "bg-amber-500", "bg-rose-500", "bg-indigo-500", "bg-emerald-600", "bg-violet-500"];

export default function Plantel() {
  const location = useLocation();
  const navigate = useNavigate();
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [status, setStatus] = useState("");
  const [propriedadeId, setPropriedadeId] = useState("");
  const [propriedades, setPropriedades] = useState<Propriedade[]>([]);
  const [racas, setRacas] = useState<Raca[]>([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(8);

  useEffect(() => {
    let isMounted = true;

    async function carregarPropriedades() {
      try {
        const [data, racasData] = await Promise.all([listarPropriedades(), listarRacas()]);
        if (!isMounted) return;
        setPropriedades(data);
        setRacas(racasData);

        const propriedadeNome = location.state?.propriedadeNome;
        if (typeof propriedadeNome === "string") {
          const encontrada = data.find((item) => item.nome === propriedadeNome);
          if (encontrada) {
            setPropriedadeId(String(encontrada.id));
            setPage(0);
          }
        }
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar as propriedades.");
      }
    }

    void carregarPropriedades();

    return () => {
      isMounted = false;
    };
  }, [location.state?.propriedadeNome]);

  const filtros = useMemo(() => ({
    categoria: categoria ? (categoria as CategoriaAnimal) : undefined,
    status: status ? (status as StatusAnimal) : undefined,
    idPropriedade: propriedadeId ? Number(propriedadeId) : undefined,
    page,
    size: pageSize,
    sort: "nome,asc",
  }), [categoria, status, propriedadeId, page, pageSize]);

  const animaisQuery = useQuery({
    queryKey: ["animais", filtros],
    queryFn: () => listarAnimaisPaginado(filtros),
  });

  const animais = useMemo(() => animaisQuery.data?.content ?? [], [animaisQuery.data?.content]);
  const isLoading = animaisQuery.isLoading;
  const racasById = useMemo(() => new Map(racas.map((raca) => [raca.id, raca.nome])), [racas]);
  const propriedadesById = useMemo(() => new Map(propriedades.map((propriedade) => [propriedade.id, propriedade.nome])), [propriedades]);

  const animaisFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return animais;

    return animais.filter((animal) => {
      return [animal.nome, animal.identificacao, getRacaNome(animal, racasById), getPropriedadeNome(animal, propriedadesById)]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(termo));
    });
  }, [animais, busca, propriedadesById, racasById]);

  return (
    <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">Cavalos</h1>
          <p className="mt-1 text-sm text-neutral-500">Controle e listagem de todos os equinos cadastrados.</p>
        </div>
        <button type="button" onClick={() => navigate("/plantel/novo")} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90">
          <Plus className="h-4 w-4" />
          Cadastrar Animal
        </button>
      </div>

      <div className="border-b border-neutral-100 px-6 py-4">
        <select value={propriedadeId} onChange={(event) => { setPropriedadeId(event.target.value); setPage(0); }} className="w-full rounded-lg border-2 border-brand-blue bg-white px-5 py-3 text-base font-semibold text-brand-blue shadow-sm outline-none transition focus:ring-2 focus:ring-brand-blue/30 sm:w-auto">
          <option value="">Todas as Propriedades</option>
          {propriedades.map((propriedade) => (
            <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-3 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input type="text" value={busca} onChange={(event) => { setBusca(event.target.value); setPage(0); }} placeholder="Buscar por nome, identificacao, raca ou propriedade..." className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-sm text-neutral-700 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
        </div>
        <select value={categoria} onChange={(event) => { setCategoria(event.target.value); setPage(0); }} className="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20">
          <option value="">Todas categorias</option>
          {CATEGORIAS.map((item) => <option key={item} value={item}>{formatCategoria(item)}</option>)}
        </select>
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(0); }} className="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20">
          <option value="">Todos status</option>
          {STATUS.map((item) => <option key={item} value={item}>{formatStatusAnimal(item)}</option>)}
        </select>
      </div>

      {(errorMsg || animaisQuery.error) && <div className="border-b border-neutral-100 p-6 text-sm text-red-600">{errorMsg || (animaisQuery.error instanceof Error ? animaisQuery.error.message : "Nao foi possivel carregar os animais.")}</div>}
      {isLoading && <div className="p-6 text-sm text-neutral-500">Carregando animais...</div>}

      {!isLoading && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                <th className="px-6 py-3">Identificacao</th>
                <th className="px-6 py-3">Categoria / Sexo</th>
                <th className="px-6 py-3">Raca / Pelagem</th>
                <th className="px-6 py-3">Propriedade</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Acoes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {animaisFiltrados.map((animal, idx) => (
                <tr key={animal.id} className="transition-colors hover:bg-neutral-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {getAnimalPhotoUrl(animal) ? (
                        <img src={getAnimalPhotoUrl(animal)!} alt={animal.nome} className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${AVATAR_COLORS[idx % AVATAR_COLORS.length]}`}>
                          {getInitials(animal.nome)}
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-neutral-800">{animal.nome}</p>
                        <p className="text-xs text-neutral-400">{animal.identificacao}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-neutral-700">
                      {formatCategoria(animal.categoria)}
                      <span className="text-neutral-400">/</span>
                      {formatSexo(animal.sexo)}
                      {animal.sexo === "M" ? <Mars className="h-4 w-4 text-blue-500" /> : <Venus className="h-4 w-4 text-pink-500" />}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-neutral-600">{getRacaNome(animal, racasById)} / {animal.pelagem || "-"}</td>
                  <td className="px-6 py-4 text-neutral-600">{getPropriedadeNome(animal, propriedadesById)}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[animal.status]}`}>{formatStatusAnimal(animal.status)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => navigate(`/plantel/${animal.id}`)} type="button" aria-label="Ver perfil" title="Ver Perfil" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue"><Eye className="h-4 w-4" /></button>
                      <button type="button" onClick={() => navigate(`/plantel/editar/${animal.id}`)} aria-label="Editar" title="Editar" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue"><Edit className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {animaisFiltrados.length === 0 && (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-sm text-neutral-400">Nenhum animal encontrado com os filtros selecionados.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {animaisQuery.data && (
        <PaginationControls page={animaisQuery.data} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(0); }} />
      )}
    </div>
  );
}

function getInitials(nome: string) {
  return nome.split(" ").filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "EQ";
}

function getRacaNome(animal: Animal, racasById: Map<number, string>) {
  if (animal.racaNome) return animal.racaNome;
  if (typeof animal.raca === "string") return animal.raca;
  if (animal.raca?.nome) return animal.raca.nome;
  if (animal.racaId && racasById.has(animal.racaId)) return racasById.get(animal.racaId)!;
  return "Raça não informada";
}

function getPropriedadeNome(animal: Animal, propriedadesById: Map<number, string>) {
  if (animal.propriedadeNome) return animal.propriedadeNome;
  if (typeof animal.propriedade === "string") return animal.propriedade;
  if (animal.propriedade?.nome) return animal.propriedade.nome;
  if (animal.propriedadeId && propriedadesById.has(animal.propriedadeId)) return propriedadesById.get(animal.propriedadeId)!;
  return "Propriedade não informada";
}
