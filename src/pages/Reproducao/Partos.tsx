import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Baby, Edit, Eye, Plus, Search, X } from "lucide-react";
import { listarAnimais } from "../../services/animalService";
import { listarGestacoes, type Gestacao, type ResultadoGestacao } from "../../services/gestacoes";
import {
  atualizarParto,
  atualizarPotroParto,
  criarParto,
  criarPotroParto,
  listarPartos,
  listarPotrosParto,
  type CondicaoNeonato,
  type Parto,
  type Potro,
  type ResultadoParto,
  type ResultadoPotro,
  type SexoPotro,
  type TipoParto,
} from "../../services/partos";
import { listarPropriedades, type Propriedade } from "../../services/propriedades";

const PAGE_SIZE = 8;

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

const RESULTADO_GESTACAO_LABEL: Record<ResultadoGestacao, string> = {
  PRENHE: "Prenhe",
  VAZIA: "Vazia",
  REABSORCAO: "Reabsorcao",
  ABORTO: "Aborto",
};

const partoSchema = z.object({
  gestacaoId: z.string().min(1, "Selecione a gestacao."),
  propriedadeId: z.string().min(1, "Selecione a propriedade."),
  dataHora: z.string().min(1, "Informe data e hora."),
  tipoParto: z.enum(["NORMAL", "DISTOCICO", "CESARIANA"], { error: "Selecione o tipo de parto." }),
  resultadoParto: z.enum(["VIVO", "MORTO"], { error: "Selecione o resultado." }),
  intercorrencias: z.string().optional(),
  observacoes: z.string().optional(),
});

const potroSchema = z.object({
  nome: z.string().optional(),
  identificacao: z.string().optional(),
  sexo: z.enum(["M", "F"]).or(z.literal("")).optional(),
  pelagemInicial: z.string().optional(),
  pesoNascimento: z.string().optional(),
  resultado: z.enum(["VIVO", "MORTO", "NATIMORTO"], { error: "Selecione o resultado do potro." }),
  condicaoNeonato: z.enum(["NORMAL", "PREMATURO", "FRACO", "NECESSITA_OBSERVACAO", "INTERNADO"], { error: "Selecione a condicao." }),
  observacoes: z.string().optional(),
});

type PartoFormValues = z.infer<typeof partoSchema>;
type PotroFormValues = z.infer<typeof potroSchema>;

const inputClass =
  "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500";
const compactInputClass =
  "rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function Partos() {
  const queryClient = useQueryClient();
  const [busca, setBusca] = useState("");
  const [gestacaoId, setGestacaoId] = useState("");
  const [doadoraId, setDoadoraId] = useState("");
  const [propriedadeId, setPropriedadeId] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [pagina, setPagina] = useState(1);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [partoModalOpen, setPartoModalOpen] = useState(false);
  const [editingParto, setEditingParto] = useState<Parto | null>(null);
  const [detailParto, setDetailParto] = useState<Parto | null>(null);
  const [potroModalParto, setPotroModalParto] = useState<Parto | null>(null);
  const [editingPotro, setEditingPotro] = useState<Potro | null>(null);

  const filters = useMemo(() => ({
    gestacaoId: gestacaoId ? Number(gestacaoId) : undefined,
    doadoraId: doadoraId ? Number(doadoraId) : undefined,
    propriedadeId: propriedadeId ? Number(propriedadeId) : undefined,
    dataInicio: dataInicio || undefined,
    dataFim: dataFim || undefined,
  }), [gestacaoId, doadoraId, propriedadeId, dataInicio, dataFim]);

  const partosQuery = useQuery({
    queryKey: ["partos", filters],
    queryFn: () => listarPartos(filters),
  });

  const gestacoesQuery = useQuery({
    queryKey: ["gestacoes"],
    queryFn: () => listarGestacoes(),
  });

  const propriedadesQuery = useQuery({
    queryKey: ["propriedades"],
    queryFn: () => listarPropriedades(),
  });

  const animaisQuery = useQuery({
    queryKey: ["animais"],
    queryFn: () => listarAnimais(),
  });

  const potrosQuery = useQuery({
    queryKey: ["partos", detailParto?.id, "potros"],
    queryFn: () => listarPotrosParto(detailParto!.id),
    enabled: Boolean(detailParto),
  });

  const createPartoMutation = useMutation({
    mutationFn: (values: PartoFormValues) => criarParto({
      gestacaoId: Number(values.gestacaoId),
      propriedadeId: Number(values.propriedadeId),
      dataHora: parseLocalDateTime(values.dataHora),
      tipoParto: values.tipoParto,
      resultadoParto: values.resultadoParto,
      intercorrencias: values.intercorrencias,
      observacoes: values.observacoes,
      potros: [],
    }),
    onSuccess: () => {
      showToast("success", "Parto cadastrado com sucesso.");
      setPartoModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["partos"] });
    },
    onError: (error) => showToast("error", getErrorText(error, "Nao foi possivel cadastrar o parto.")),
  });

  const updatePartoMutation = useMutation({
    mutationFn: ({ id, values }: { id: number; values: PartoFormValues }) => atualizarParto(id, {
      tipoParto: values.tipoParto,
      resultadoParto: values.resultadoParto,
      intercorrencias: values.intercorrencias,
      observacoes: values.observacoes,
    }),
    onSuccess: () => {
      showToast("success", "Parto atualizado com sucesso.");
      setPartoModalOpen(false);
      setEditingParto(null);
      void queryClient.invalidateQueries({ queryKey: ["partos"] });
    },
    onError: (error) => showToast("error", getErrorText(error, "Nao foi possivel atualizar o parto.")),
  });

  const savePotroMutation = useMutation({
    mutationFn: ({ partoId, potroId, values }: { partoId: number; potroId?: number; values: PotroFormValues }) => {
      const payload = {
        nome: values.nome,
        identificacao: values.identificacao,
        sexo: values.sexo || undefined,
        pelagemInicial: values.pelagemInicial,
        pesoNascimento: values.pesoNascimento ? Number(values.pesoNascimento) : undefined,
        resultado: values.resultado,
        condicaoNeonato: values.condicaoNeonato,
        observacoes: values.observacoes,
        animalIdCriado: editingPotro?.animalIdCriado,
      };

      return potroId ? atualizarPotroParto(partoId, potroId, payload) : criarPotroParto(partoId, payload);
    },
    onSuccess: () => {
      showToast("success", editingPotro ? "Potro atualizado com sucesso." : "Potro cadastrado com sucesso.");
      setPotroModalParto(null);
      setEditingPotro(null);
      void queryClient.invalidateQueries({ queryKey: ["partos"] });
      if (detailParto) void queryClient.invalidateQueries({ queryKey: ["partos", detailParto.id, "potros"] });
    },
    onError: (error) => showToast("error", getErrorText(error, "Nao foi possivel salvar o potro.")),
  });

  const partos = partosQuery.data ?? [];
  const gestacoes = gestacoesQuery.data ?? [];
  const propriedades = propriedadesQuery.data ?? [];
  const animais = animaisQuery.data ?? [];
  const doadoras = useMemo(() => animais.filter((animal) => animal.categoria === "EGUA" || animal.categoria === "RECEPTORA"), [animais]);

  const partosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return partos;

    return partos.filter((parto) =>
      [
        getDoadoraNome(parto),
        getPropriedadeNome(parto),
        parto.intercorrencias,
        parto.observacoes,
      ].some((value) => (value ?? "").toLowerCase().includes(termo)),
    );
  }, [partos, busca]);

  const totalPaginas = Math.max(1, Math.ceil(partosFiltrados.length / PAGE_SIZE));
  const partosPaginados = partosFiltrados.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE);
  const isLoading = partosQuery.isLoading || gestacoesQuery.isLoading || propriedadesQuery.isLoading || animaisQuery.isLoading;
  const errorMsg = [partosQuery.error, gestacoesQuery.error, propriedadesQuery.error, animaisQuery.error].find(Boolean);

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    window.setTimeout(() => setToast(null), 3500);
  }

  function openCreateParto() {
    setEditingParto(null);
    setPartoModalOpen(true);
  }

  function openEditParto(parto: Parto) {
    setEditingParto(parto);
    setPartoModalOpen(true);
  }

  function openCreatePotro(parto: Parto) {
    setEditingPotro(null);
    setPotroModalParto(parto);
  }

  function openEditPotro(parto: Parto, potro: Potro) {
    setEditingPotro(potro);
    setPotroModalParto(parto);
  }

  return (
    <div className="space-y-4">
      {toast && (
        <div className={`fixed right-6 top-6 z-50 rounded-lg border p-3 text-sm shadow-lg ${toast.type === "success" ? "border-green-200 bg-green-50 text-green-700" : "border-red-200 bg-red-50 text-red-600"}`}>
          {toast.message}
        </div>
      )}

      <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-neutral-100 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Baby className="h-6 w-6 text-brand-blue" />
              <h1 className="text-xl font-bold text-brand-blue sm:text-2xl">Parto</h1>
            </div>
            <p className="mt-1 text-sm text-neutral-500">Registro de nascimento e acompanhamento neonatal.</p>
          </div>
          <button type="button" onClick={openCreateParto} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 active:scale-[0.98]">
            <Plus className="h-4 w-4" />
            Registrar Parto
          </button>
        </div>

        <div className="grid gap-3 border-b border-neutral-100 p-6 md:grid-cols-2 xl:grid-cols-[1fr_auto_auto_auto_auto_auto] xl:items-center">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input type="text" value={busca} onChange={(event) => { setBusca(event.target.value); setPagina(1); }} placeholder="Buscar por doadora, propriedade ou observacao..." className="w-full rounded-lg border border-neutral-200 bg-neutral-50 py-2 pl-10 pr-4 text-sm text-neutral-700 placeholder:text-neutral-400 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
          </div>

          <select value={gestacaoId} onChange={(event) => { setGestacaoId(event.target.value); setPagina(1); }} className={compactInputClass}>
            <option value="">Todas as gestacoes</option>
            {gestacoes.map((gestacao) => <option key={gestacao.id} value={gestacao.id}>{formatGestacaoLabel(gestacao)}</option>)}
          </select>

          <select value={doadoraId} onChange={(event) => { setDoadoraId(event.target.value); setPagina(1); }} className={compactInputClass}>
            <option value="">Todas as doadoras</option>
            {doadoras.map((animal) => <option key={animal.id} value={animal.id}>{animal.nome || animal.identificacao}</option>)}
          </select>

          <select value={propriedadeId} onChange={(event) => { setPropriedadeId(event.target.value); setPagina(1); }} className={compactInputClass}>
            <option value="">Todas as propriedades</option>
            {propriedades.map((propriedade) => <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>)}
          </select>

          <input type="date" value={dataInicio} onChange={(event) => { setDataInicio(event.target.value); setPagina(1); }} title="Data inicial" className={compactInputClass} />
          <input type="date" value={dataFim} onChange={(event) => { setDataFim(event.target.value); setPagina(1); }} title="Data final" className={compactInputClass} />
        </div>

        {(errorMsg || isLoading) && (
          <div className="space-y-2 border-b border-neutral-100 p-6">
            {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando partos...</div>}
            {errorMsg && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{getErrorText(errorMsg, "Nao foi possivel carregar os dados.")}</div>}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                <th className="px-6 py-3">Doadora</th>
                <th className="px-6 py-3">Propriedade</th>
                <th className="px-6 py-3">Data/Hora</th>
                <th className="px-6 py-3">Tipo</th>
                <th className="px-6 py-3">Resultado</th>
                <th className="px-6 py-3">Potros</th>
                <th className="px-6 py-3 text-right">Acoes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {partosPaginados.map((parto) => (
                <tr key={parto.id} className="transition-colors hover:bg-neutral-50">
                  <td className="px-6 py-4 font-semibold text-neutral-800">{getDoadoraNome(parto)}</td>
                  <td className="px-6 py-4 text-neutral-600">{getPropriedadeNome(parto)}</td>
                  <td className="whitespace-nowrap px-6 py-4 text-neutral-500">{formatDateTime(parto.dataHora)}</td>
                  <td className="px-6 py-4 text-neutral-600">{TIPO_PARTO_LABEL[parto.tipoParto] ?? parto.tipoParto}</td>
                  <td className="px-6 py-4 text-neutral-600">{RESULTADO_PARTO_LABEL[parto.resultadoParto] ?? parto.resultadoParto}</td>
                  <td className="px-6 py-4 text-neutral-600">{getQuantidadePotros(parto)}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <button type="button" onClick={() => setDetailParto(parto)} aria-label="Ver detalhes" title="Ver detalhes" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => openEditParto(parto)} aria-label="Editar parto" title="Editar parto" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue">
                        <Edit className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {partosPaginados.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-sm text-neutral-400">
                    Nenhum parto encontrado com os filtros selecionados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-neutral-100 px-6 py-4 text-sm text-neutral-500">
          <span>Pagina {pagina} de {totalPaginas}</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setPagina((value) => Math.max(1, value - 1))} disabled={pagina === 1} className="rounded-lg border border-neutral-200 px-3 py-1.5 font-semibold transition hover:bg-neutral-50 disabled:opacity-50">Anterior</button>
            <button type="button" onClick={() => setPagina((value) => Math.min(totalPaginas, value + 1))} disabled={pagina === totalPaginas} className="rounded-lg border border-neutral-200 px-3 py-1.5 font-semibold transition hover:bg-neutral-50 disabled:opacity-50">Proxima</button>
          </div>
        </div>
      </div>

      {partoModalOpen && (
        <PartoFormModal
          parto={editingParto}
          gestacoes={gestacoes}
          propriedades={propriedades}
          isSaving={createPartoMutation.isPending || updatePartoMutation.isPending}
          onClose={() => { setPartoModalOpen(false); setEditingParto(null); }}
          onSubmit={(values) => editingParto ? updatePartoMutation.mutate({ id: editingParto.id, values }) : createPartoMutation.mutate(values)}
        />
      )}

      {detailParto && (
        <DetalhesPartoModal
          parto={detailParto}
          potros={potrosQuery.data ?? []}
          isLoading={potrosQuery.isLoading}
          errorMsg={potrosQuery.error ? getErrorText(potrosQuery.error, "Nao foi possivel carregar os potros.") : ""}
          onClose={() => setDetailParto(null)}
          onAddPotro={() => openCreatePotro(detailParto)}
          onEditPotro={(potro) => openEditPotro(detailParto, potro)}
        />
      )}

      {potroModalParto && (
        <PotroFormModal
          potro={editingPotro}
          isSaving={savePotroMutation.isPending}
          onClose={() => { setPotroModalParto(null); setEditingPotro(null); }}
          onSubmit={(values) => savePotroMutation.mutate({ partoId: potroModalParto.id, potroId: editingPotro?.id, values })}
        />
      )}
    </div>
  );
}

function PartoFormModal({ parto, gestacoes, propriedades, isSaving, onClose, onSubmit }: { parto: Parto | null; gestacoes: Gestacao[]; propriedades: Propriedade[]; isSaving: boolean; onClose: () => void; onSubmit: (values: PartoFormValues) => void }) {
  const form = useForm<PartoFormValues>({
    resolver: zodResolver(partoSchema),
    defaultValues: {
      gestacaoId: String(parto?.gestacaoId ?? getNestedId(parto?.gestacao) ?? ""),
      propriedadeId: String(parto?.propriedadeId ?? getNestedId(parto?.propriedade) ?? ""),
      dataHora: toDatetimeLocal(parto?.dataHora),
      tipoParto: parto?.tipoParto ?? "NORMAL",
      resultadoParto: parto?.resultadoParto ?? "VIVO",
      intercorrencias: parto?.intercorrencias ?? "",
      observacoes: parto?.observacoes ?? "",
    },
  });

  return (
    <Modal title={parto ? "Editar Parto" : "Registrar Parto"} onClose={onClose}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Gestacao" error={form.formState.errors.gestacaoId?.message}>
            <select {...form.register("gestacaoId")} disabled={Boolean(parto)} className={inputClass}>
              <option value="">Selecione a gestacao...</option>
              {gestacoes.map((gestacao) => <option key={gestacao.id} value={gestacao.id}>{formatGestacaoLabel(gestacao)}</option>)}
            </select>
          </Field>

          <Field label="Propriedade" error={form.formState.errors.propriedadeId?.message}>
            <select {...form.register("propriedadeId")} disabled={Boolean(parto)} className={inputClass}>
              <option value="">Selecione a propriedade...</option>
              {propriedades.map((propriedade) => <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>)}
            </select>
          </Field>

          <Field label="Data/Hora" error={form.formState.errors.dataHora?.message}>
            <input type="datetime-local" {...form.register("dataHora")} disabled={Boolean(parto)} className={inputClass} />
          </Field>

          <Field label="Tipo de Parto" error={form.formState.errors.tipoParto?.message}>
            <select {...form.register("tipoParto")} className={inputClass}>
              <option value="NORMAL">Normal</option>
              <option value="DISTOCICO">Distocico</option>
              <option value="CESARIANA">Cesariana</option>
            </select>
          </Field>

          <Field label="Resultado" error={form.formState.errors.resultadoParto?.message}>
            <select {...form.register("resultadoParto")} className={inputClass}>
              <option value="VIVO">Vivo</option>
              <option value="MORTO">Morto</option>
            </select>
          </Field>
        </div>

        <Field label="Intercorrencias" error={form.formState.errors.intercorrencias?.message}>
          <textarea rows={3} {...form.register("intercorrencias")} className={`${inputClass} resize-none`} />
        </Field>

        <Field label="Observacoes" error={form.formState.errors.observacoes?.message}>
          <textarea rows={3} {...form.register("observacoes")} className={`${inputClass} resize-none`} />
        </Field>

        <ModalActions onClose={onClose} isSaving={isSaving} saveLabel="Salvar Parto" />
      </form>
    </Modal>
  );
}

function PotroFormModal({ potro, isSaving, onClose, onSubmit }: { potro: Potro | null; isSaving: boolean; onClose: () => void; onSubmit: (values: PotroFormValues) => void }) {
  const form = useForm<PotroFormValues>({
    resolver: zodResolver(potroSchema),
    defaultValues: {
      nome: potro?.nome ?? "",
      identificacao: potro?.identificacao ?? "",
      sexo: potro?.sexo ?? "",
      pelagemInicial: potro?.pelagemInicial ?? "",
      pesoNascimento: potro?.pesoNascimento ? String(potro.pesoNascimento) : "",
      resultado: potro?.resultado ?? "VIVO",
      condicaoNeonato: potro?.condicaoNeonato ?? "NORMAL",
      observacoes: potro?.observacoes ?? "",
    },
  });

  return (
    <Modal title={potro ? "Editar Potro" : "Adicionar Potro"} onClose={onClose}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Nome" error={form.formState.errors.nome?.message}>
            <input type="text" {...form.register("nome")} className={inputClass} />
          </Field>

          <Field label="Identificacao" error={form.formState.errors.identificacao?.message}>
            <input type="text" {...form.register("identificacao")} className={inputClass} />
          </Field>

          <Field label="Sexo" error={form.formState.errors.sexo?.message}>
            <select {...form.register("sexo")} className={inputClass}>
              <option value="">Selecione...</option>
              <option value="M">Macho</option>
              <option value="F">Femea</option>
            </select>
          </Field>

          <Field label="Pelagem Inicial" error={form.formState.errors.pelagemInicial?.message}>
            <input type="text" {...form.register("pelagemInicial")} className={inputClass} />
          </Field>

          <Field label="Peso ao Nascimento" error={form.formState.errors.pesoNascimento?.message}>
            <input type="number" step="0.01" {...form.register("pesoNascimento")} className={inputClass} />
          </Field>

          <Field label="Resultado" error={form.formState.errors.resultado?.message}>
            <select {...form.register("resultado")} className={inputClass}>
              <option value="VIVO">Vivo</option>
              <option value="MORTO">Morto</option>
              <option value="NATIMORTO">Natimorto</option>
            </select>
          </Field>

          <Field label="Condicao do Neonato" error={form.formState.errors.condicaoNeonato?.message}>
            <select {...form.register("condicaoNeonato")} className={inputClass}>
              <option value="NORMAL">Normal</option>
              <option value="PREMATURO">Prematuro</option>
              <option value="FRACO">Fraco</option>
              <option value="NECESSITA_OBSERVACAO">Necessita observacao</option>
              <option value="INTERNADO">Internado</option>
            </select>
          </Field>
        </div>

        <Field label="Observacoes" error={form.formState.errors.observacoes?.message}>
          <textarea rows={3} {...form.register("observacoes")} className={`${inputClass} resize-none`} />
        </Field>

        {potro?.animalIdCriado && (
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">
            Animal criado automaticamente: #{potro.animalIdCriado}
          </div>
        )}

        <ModalActions onClose={onClose} isSaving={isSaving} saveLabel="Salvar Potro" />
      </form>
    </Modal>
  );
}

function DetalhesPartoModal({ parto, potros, isLoading, errorMsg, onClose, onAddPotro, onEditPotro }: { parto: Parto; potros: Potro[]; isLoading: boolean; errorMsg: string; onClose: () => void; onAddPotro: () => void; onEditPotro: (potro: Potro) => void }) {
  return (
    <Modal title={`Parto de ${getDoadoraNome(parto)}`} onClose={onClose} wide>
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Info label="Propriedade" value={getPropriedadeNome(parto)} />
          <Info label="Data/Hora" value={formatDateTime(parto.dataHora)} />
          <Info label="Tipo" value={TIPO_PARTO_LABEL[parto.tipoParto] ?? parto.tipoParto} />
          <Info label="Resultado" value={RESULTADO_PARTO_LABEL[parto.resultadoParto] ?? parto.resultadoParto} />
          <div className="sm:col-span-2">
            <Info label="Intercorrencias" value={parto.intercorrencias || "-"} />
          </div>
          <div className="sm:col-span-2">
            <Info label="Observacoes" value={parto.observacoes || "-"} />
          </div>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-neutral-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-brand-blue">Potros</h3>
              <p className="mt-1 text-sm text-neutral-500">Complementacao neonatal vinculada ao parto.</p>
            </div>
            <button type="button" onClick={onAddPotro} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90">
              <Plus className="h-4 w-4" />
              Adicionar Potro
            </button>
          </div>

          {isLoading && <div className="p-4 text-sm text-neutral-500">Carregando potros...</div>}
          {errorMsg && <div className="m-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-100 bg-neutral-50 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  <th className="px-4 py-3">Nome</th>
                  <th className="px-4 py-3">Identificacao</th>
                  <th className="px-4 py-3">Sexo</th>
                  <th className="px-4 py-3">Resultado</th>
                  <th className="px-4 py-3">Condicao</th>
                  <th className="px-4 py-3">Animal</th>
                  <th className="px-4 py-3 text-right">Acoes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {potros.map((potro, index) => (
                  <tr key={potro.id ?? `${potro.identificacao}-${index}`} className="transition-colors hover:bg-neutral-50">
                    <td className="px-4 py-3 font-semibold text-neutral-800">{potro.nome || "-"}</td>
                    <td className="px-4 py-3 text-neutral-600">{potro.identificacao || "-"}</td>
                    <td className="px-4 py-3 text-neutral-600">{potro.sexo ? SEXO_LABEL[potro.sexo] ?? potro.sexo : "-"}</td>
                    <td className="px-4 py-3 text-neutral-600">{potro.resultado ? RESULTADO_POTRO_LABEL[potro.resultado] ?? potro.resultado : "-"}</td>
                    <td className="px-4 py-3 text-neutral-600">{potro.condicaoNeonato ? CONDICAO_NEONATO_LABEL[potro.condicaoNeonato] ?? potro.condicaoNeonato : "-"}</td>
                    <td className="px-4 py-3 text-neutral-600">{potro.animalIdCriado ?? "-"}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <button type="button" onClick={() => onEditPotro(potro)} className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue" aria-label="Editar potro" title="Editar potro">
                          <Edit className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!isLoading && potros.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-neutral-400">
                      Nenhum potro cadastrado para este parto.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Modal>
  );
}

function Modal({ title, children, onClose, wide = false }: { title: string; children: React.ReactNode; onClose: () => void; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <div className={`max-h-[90vh] w-full overflow-y-auto rounded-xl border border-neutral-200 bg-white shadow-xl ${wide ? "max-w-5xl" : "max-w-3xl"}`}>
        <div className="flex items-center justify-between border-b border-neutral-100 p-6">
          <h2 className="text-xl font-bold text-brand-blue">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-brand-blue" aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

function ModalActions({ onClose, isSaving, saveLabel }: { onClose: () => void; isSaving: boolean; saveLabel: string }) {
  return (
    <div className="flex items-center justify-end gap-4 border-t border-neutral-100 pt-5">
      <button type="button" onClick={onClose} className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100">
        Cancelar
      </button>
      <button type="submit" disabled={isSaving} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 disabled:opacity-70">
        {isSaving ? "Salvando..." : saveLabel}
      </button>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-neutral-700">{label}</label>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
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

function getQuantidadePotros(parto: Parto) {
  if (typeof parto.quantidadePotros === "number") return parto.quantidadePotros;
  return parto.potros?.length ?? 0;
}

function getNestedId(value: unknown) {
  if (value && typeof value === "object") {
    const id = (value as { id?: unknown }).id;
    return typeof id === "number" ? id : undefined;
  }

  return undefined;
}

function parseLocalDateTime(value: string) {
  return value.length === 16 ? `${value}:00` : value;
}

function toDatetimeLocal(value?: string) {
  if (!value) return "";
  return value.slice(0, 16);
}

function formatGestacaoLabel(gestacao: Gestacao) {
  const doadora = gestacao.doadoraNome || (typeof gestacao.doadora === "object" ? gestacao.doadora?.nome : gestacao.doadora) || `Gestacao #${gestacao.id}`;
  const resultado = RESULTADO_GESTACAO_LABEL[gestacao.resultado] ?? gestacao.resultado;
  return `${doadora} - ${resultado} - ${formatDate(gestacao.dataDiagnosticoInicial)}`;
}

function formatDate(value?: string | null) {
  if (!value) return "Data nao informada";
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

function getErrorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
