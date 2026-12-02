import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Camera, Edit, MapPin, Palette, Plus, Save, Tag, Users } from "lucide-react";
import {
  enviarFotoAnimal,
  getAnimalPhotoUrl,
  listarMovimentacoesAnimal,
  listarTimelineAnimal,
  obterAnimal,
  registrarMovimentacaoAnimal,
} from "../../services/animalService";
import { listarRacas } from "../../services/racaService";
import { listarPropriedades, type Propriedade } from "../../services/propriedades";
import type { Animal, MovimentacaoAnimal, Raca, TimelineEvento } from "../../types/api";
import { formatCategoria, formatSexo, formatStatusAnimal } from "../../utils/formatters";

const STATUS_BADGE = {
  ATIVO: "bg-brand-green/20 text-green-800",
  VENDIDO: "bg-blue-100 text-blue-700",
  OBITO: "bg-neutral-200 text-neutral-600",
};

const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function PerfilAnimal() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id } = useParams<{ id: string }>();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [movimentacoes, setMovimentacoes] = useState<MovimentacaoAnimal[]>([]);
  const [timeline, setTimeline] = useState<TimelineEvento[]>([]);
  const [propriedades, setPropriedades] = useState<Propriedade[]>([]);
  const [racas, setRacas] = useState<Raca[]>([]);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [movForm, setMovForm] = useState({
    propriedadeId: "",
    dataMovimentacao: new Date().toISOString().slice(0, 16),
    motivo: "",
  });

  useEffect(() => {
    if (!id) return;
    let isMounted = true;

    async function carregar() {
      setIsLoading(true);
      setErrorMsg("");

      try {
        const [animalData, movimentacoesData, timelineData, propriedadesData, racasData] = await Promise.all([
          obterAnimal(id!),
          listarMovimentacoesAnimal(id!),
          listarTimelineAnimal(id!),
          listarPropriedades(),
          listarRacas(),
        ]);

        if (!isMounted) return;
        setAnimal(animalData);
        setMovimentacoes(sortMovimentacoes(movimentacoesData));
        setTimeline(sortTimeline(timelineData));
        setPropriedades(propriedadesData);
        setRacas(racasData);
        setFotoPreview(getAnimalPhotoUrl(animalData));
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Não foi possível carregar o perfil do animal.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void carregar();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const racasById = useMemo(() => new Map(racas.map((raca) => [raca.id, raca.nome])), [racas]);
  const propriedadesById = useMemo(() => new Map(propriedades.map((propriedade) => [propriedade.id, propriedade.nome])), [propriedades]);

  const timelineCompleta = useMemo(() => {
    const eventosMovimentacao: TimelineEvento[] = movimentacoes.map((movimentacao) => ({
      id: movimentacao.id,
      tipo: "movimentacao",
      titulo: "Movimentação",
      data: movimentacao.dataMovimentacao,
      descricao: `${getPropriedadeNome(movimentacao, propriedadesById)} - ${movimentacao.motivo}`,
    }));

    return sortTimeline([...timeline, ...eventosMovimentacao]);
  }, [movimentacoes, propriedadesById, timeline]);

  const handleFotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !id) return;

    if (!isValidImageType(file)) {
      setErrorMsg("Formato inválido. Envie uma imagem JPG, JPEG, PNG ou WEBP.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PHOTO_SIZE_BYTES) {
      setErrorMsg("Arquivo muito grande. Envie uma imagem de até 5 MB.");
      event.target.value = "";
      return;
    }

    const localPreview = URL.createObjectURL(file);
    setFotoPreview(localPreview);
    setIsSaving(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const uploadResponse = await enviarFotoAnimal(id, file);
      const animalAtualizado = await obterAnimal(id);
      setAnimal(animalAtualizado);
      setFotoPreview(getAnimalPhotoUrl({ urlFoto: uploadResponse.urlFoto || uploadResponse.url }) ?? getAnimalPhotoUrl(animalAtualizado));
      await queryClient.invalidateQueries({ queryKey: ["animais"] });
      setSuccessMsg("Foto enviada com sucesso.");
    } catch (error) {
      setFotoPreview(getAnimalPhotoUrl(animal));
      setErrorMsg(error instanceof Error ? error.message : "Não foi possível enviar a foto.");
    } finally {
      URL.revokeObjectURL(localPreview);
      event.target.value = "";
      setIsSaving(false);
    }
  };

  const handleMovimentacao = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id) return;

    setIsSaving(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      await registrarMovimentacaoAnimal(id, {
        propriedadeId: Number(movForm.propriedadeId),
        dataMovimentacao: movForm.dataMovimentacao,
        motivo: movForm.motivo,
      });
      setMovimentacoes(sortMovimentacoes(await listarMovimentacoesAnimal(id)));
      setTimeline(sortTimeline(await listarTimelineAnimal(id)));
      setMovForm({ propriedadeId: "", dataMovimentacao: new Date().toISOString().slice(0, 16), motivo: "" });
      setSuccessMsg("Movimentação registrada com sucesso.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Não foi possível registrar a movimentação.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500 shadow-sm">Carregando perfil do animal...</div>;
  }

  if (!animal) {
    return <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-red-600 shadow-sm">{errorMsg || "Animal não encontrado."}</div>;
  }

  return (
    <div className="space-y-6">
      <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-medium text-neutral-500 transition-colors hover:text-brand-blue">
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      {(errorMsg || successMsg) && (
        <div className="space-y-2">
          {errorMsg && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>}
          {successMsg && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{successMsg}</div>}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="md:col-span-1">
          <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
            <div className="flex flex-col items-center gap-3 border-b border-neutral-100 px-6 py-8">
              <label className="relative flex h-28 w-28 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-brand-blue text-3xl font-bold text-white">
                {fotoPreview ? <img src={fotoPreview} alt={animal.nome} className="h-full w-full object-cover" /> : getInitials(animal.nome)}
                <span className="absolute inset-x-0 bottom-0 flex items-center justify-center bg-black/45 py-1 text-xs font-semibold text-white"><Camera className="mr-1 h-3 w-3" />Foto</span>
                <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={handleFotoChange} disabled={isSaving} className="absolute inset-0 opacity-0" />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-brand-blue px-3 py-2 text-sm font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white">
                <Camera className="h-4 w-4" />
                {fotoPreview ? "Alterar foto" : "Enviar foto"}
                <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={handleFotoChange} disabled={isSaving} className="sr-only" />
              </label>
              <h1 className="text-xl font-bold text-brand-blue">{animal.nome}</h1>
              <span className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-semibold ${STATUS_BADGE[animal.status]}`}>{formatStatusAnimal(animal.status)}</span>
            </div>

            <ul className="divide-y divide-neutral-100 px-6">
              <DetailRow icon={<Tag className="h-4 w-4" />} label="Identificação" value={animal.identificacao} />
              <DetailRow icon={<Users className="h-4 w-4" />} label="Categoria / Sexo" value={`${formatCategoria(animal.categoria)} / ${formatSexo(animal.sexo)}`} />
              <DetailRow icon={<Palette className="h-4 w-4" />} label="Raça / Pelagem" value={`${getRacaNome(animal, racasById)} / ${animal.pelagem || "-"}`} />
              <DetailRow icon={<MapPin className="h-4 w-4" />} label="Propriedade" value={getAnimalPropriedadeNome(animal, propriedadesById)} />
            </ul>

            <div className="p-6">
              <button type="button" onClick={() => navigate(`/plantel/editar/${animal.id}`)} className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-brand-blue px-4 py-2.5 text-sm font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white">
                <Edit className="h-4 w-4" />
                Editar Dados
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-6 md:col-span-2">
          <form onSubmit={handleMovimentacao} className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-brand-blue">Registrar Movimentação</h2>
              <Plus className="h-5 w-5 text-brand-blue" />
            </div>
            <div className="grid gap-4 md:grid-cols-[1fr_190px]">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-neutral-700">Nova propriedade</label>
                <select value={movForm.propriedadeId} onChange={(event) => setMovForm((prev) => ({ ...prev, propriedadeId: event.target.value }))} required className={inputClass}>
                  <option value="">Selecione...</option>
                  {propriedades.map((propriedade) => <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-neutral-700">Data</label>
                <input type="datetime-local" value={movForm.dataMovimentacao} onChange={(event) => setMovForm((prev) => ({ ...prev, dataMovimentacao: event.target.value }))} required className={inputClass} />
              </div>
            </div>
            <div className="mt-4 space-y-1.5">
              <label className="block text-sm font-semibold text-neutral-700">Motivo</label>
              <textarea rows={2} value={movForm.motivo} onChange={(event) => setMovForm((prev) => ({ ...prev, motivo: event.target.value }))} required className={`${inputClass} resize-none`} />
            </div>
            <div className="mt-4 flex justify-end">
              <button type="submit" disabled={isSaving} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-70">
                <Save className="h-4 w-4" />
                Salvar Movimentação
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-brand-blue">Histórico de Movimentações</h2>
            <div className="mt-4 divide-y divide-neutral-100">
              {movimentacoes.map((movimentacao) => (
                <div key={movimentacao.id} className="py-3">
                  <p className="text-sm font-semibold text-neutral-800">{getPropriedadeNome(movimentacao, propriedadesById)}</p>
                  <p className="text-xs text-neutral-400">{formatDate(movimentacao.dataMovimentacao)}</p>
                  <p className="mt-1 text-sm text-neutral-600">{movimentacao.motivo}</p>
                </div>
              ))}
              {movimentacoes.length === 0 && <p className="py-3 text-sm text-neutral-400">Nenhuma movimentação registrada.</p>}
            </div>
          </div>

          <div>
            <h2 className="mb-4 text-xl font-bold text-brand-blue">Timeline do Animal</h2>
            <div className="relative pl-8 before:absolute before:left-[15px] before:top-0 before:h-full before:w-0.5 before:bg-neutral-200">
              {timelineCompleta.map((evento, idx) => (
                <div key={`${evento.tipo ?? "evento"}-${evento.id}-${idx}`} className="relative pb-8">
                  <div className="absolute -left-8 flex h-8 w-8 items-center justify-center rounded-full bg-brand-blue ring-4 ring-white">
                    <MapPin className="h-4 w-4 text-white" />
                  </div>
                  <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-neutral-800">{evento.titulo ?? evento.tipo ?? "Evento"}</h3>
                      <span className="text-xs font-medium text-neutral-400">{formatDate(getTimelineDate(evento))}</span>
                    </div>
                    {evento.descricao && <p className="mt-2 text-sm leading-relaxed text-neutral-600">{evento.descricao}</p>}
                  </div>
                </div>
              ))}
              {timelineCompleta.length === 0 && <p className="text-sm text-neutral-400">Nenhum evento na timeline.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const inputClass = "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

function DetailRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <li className="flex items-center gap-3 py-3.5">
      <span className="text-brand-blue">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-neutral-400">{label}</p>
        <p className="truncate text-sm font-semibold text-neutral-700">{value}</p>
      </div>
    </li>
  );
}

function sortMovimentacoes(items: MovimentacaoAnimal[]) {
  return [...items].sort((a, b) => new Date(b.dataMovimentacao).getTime() - new Date(a.dataMovimentacao).getTime());
}

function sortTimeline(items: TimelineEvento[]) {
  return [...items].sort((a, b) => new Date(getTimelineDate(b)).getTime() - new Date(getTimelineDate(a)).getTime());
}

function getTimelineDate(evento: TimelineEvento) {
  return evento.dataEvento ?? evento.data ?? "";
}

function formatDate(value: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}

function getInitials(nome: string) {
  return nome.split(" ").filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "EQ";
}

function isValidImageType(file: File) {
  return ALLOWED_PHOTO_TYPES.includes(file.type);
}

function getRacaNome(animal: Animal, racasById: Map<number, string>) {
  if (animal.racaNome) return animal.racaNome;
  if (typeof animal.raca === "string") return animal.raca;
  if (animal.raca?.nome) return animal.raca.nome;
  if (animal.racaId && racasById.has(animal.racaId)) return racasById.get(animal.racaId)!;
  return "Raça não informada";
}

function getAnimalPropriedadeNome(animal: Animal, propriedadesById: Map<number, string>) {
  if (animal.propriedadeNome) return animal.propriedadeNome;
  if (typeof animal.propriedade === "string") return animal.propriedade;
  if (animal.propriedade?.nome) return animal.propriedade.nome;
  if (animal.propriedadeId && propriedadesById.has(animal.propriedadeId)) return propriedadesById.get(animal.propriedadeId)!;
  return "Propriedade não informada";
}

function getPropriedadeNome(movimentacao: MovimentacaoAnimal, propriedadesById: Map<number, string>) {
  if (typeof movimentacao.propriedade === "string") return movimentacao.propriedade;
  if (movimentacao.propriedade?.nome) return movimentacao.propriedade.nome;
  if (propriedadesById.has(movimentacao.propriedadeId)) return propriedadesById.get(movimentacao.propriedadeId)!;
  return "Propriedade não informada";
}
