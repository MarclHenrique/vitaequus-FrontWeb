import { useEffect, useState } from "react";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Plus, Printer, Save, Syringe, Trash2 } from "lucide-react";
import { listarInsumos, type Insumo } from "../../services/insumos";
import {
  adicionarMedicacaoAtendimento,
  atualizarAtendimento,
  excluirMedicacaoAtendimento,
  listarMedicacoesAtendimento,
  obterAtendimento,
  type Atendimento,
  type MedicacaoAtendimento,
  type ViaAdministracao,
} from "../../services/atendimentos";
import { formatTipoAtendimento, formatViaAdministracao } from "../../utils/formatters";

const VIAS: { value: ViaAdministracao; label: string }[] = [
  { value: "INTRAVENOSA", label: formatViaAdministracao("INTRAVENOSA") },
  { value: "INTRAMUSCULAR", label: formatViaAdministracao("INTRAMUSCULAR") },
  { value: "ORAL", label: formatViaAdministracao("ORAL") },
  { value: "SUBCUTANEA", label: formatViaAdministracao("SUBCUTANEA") },
];

const inputClass =
  "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function DetalhesProntuario() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [atendimento, setAtendimento] = useState<Atendimento | null>(null);
  const [medicacoes, setMedicacoes] = useState<MedicacaoAtendimento[]>([]);
  const [insumos, setInsumos] = useState<Insumo[]>([]);
  const [editForm, setEditForm] = useState({ diagnosticoPresuntivo: "", conduta: "" });
  const [medForm, setMedForm] = useState({ insumoId: "", dose: "", quantidadeAplicada: "", viaAdministracao: "", observacoes: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingMed, setIsSavingMed] = useState(false);
  const [deletingMedId, setDeletingMedId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const insumosById = new Map(insumos.map((insumo) => [insumo.id, insumo.nomeComercial]));
  const selectedInsumo = insumos.find((insumo) => String(insumo.id) === medForm.insumoId);

  useEffect(() => {
    void carregarDados();
  }, [id]);

  async function carregarDados() {
    if (!id) {
      setErrorMsg("Atendimento nao informado.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      const [atendimentoData, medicacoesData, insumosData] = await Promise.all([
        obterAtendimento(id),
        listarMedicacoesAtendimento(id),
        listarInsumos(),
      ]);

      setAtendimento(atendimentoData);
      setMedicacoes(medicacoesData.length > 0 ? medicacoesData : atendimentoData.medicacoes ?? []);
      setInsumos(insumosData);
      setEditForm({
        diagnosticoPresuntivo: atendimentoData.diagnosticoPresuntivo ?? "",
        conduta: atendimentoData.conduta ?? "",
      });
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel carregar o atendimento.");
    } finally {
      setIsLoading(false);
    }
  }

  const handleSaveAtendimento = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id) return;
    setIsSaving(true);
    setMessage("");
    setErrorMsg("");

    try {
      const updated = await atualizarAtendimento(id, editForm);
      setAtendimento((prev) => ({ ...(prev ?? updated), ...updated, ...editForm }));
      setMessage("Atendimento atualizado com sucesso.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel atualizar o atendimento.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddMedicacao = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id) return;
    setIsSavingMed(true);
    setMessage("");
    setErrorMsg("");

    try {
      if (!medForm.insumoId || !medForm.viaAdministracao || !medForm.dose.trim()) {
        throw new Error("Preencha insumo, dose e via de administracao.");
      }
      const quantidadeAplicada = requirePositiveNumber(medForm.quantidadeAplicada, "Informe a quantidade aplicada maior que zero.");

      await adicionarMedicacaoAtendimento(id, {
        insumoId: Number(medForm.insumoId),
        dose: medForm.dose,
        quantidadeAplicada,
        viaAdministracao: medForm.viaAdministracao as ViaAdministracao,
        observacoes: medForm.observacoes,
      });

      await invalidateMedicacaoCaches(queryClient, id, medForm.insumoId);
      await carregarDados();
      setMedForm({ insumoId: "", dose: "", quantidadeAplicada: "", viaAdministracao: "", observacoes: "" });
      setMessage("Medicacao adicionada com sucesso.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel adicionar a medicacao.");
    } finally {
      setIsSavingMed(false);
    }
  };

  const handleDeleteMedicacao = async (idMedicacao: number) => {
    if (!id || !window.confirm("Deseja remover esta medicacao?")) return;
    setDeletingMedId(idMedicacao);
    setMessage("");
    setErrorMsg("");

    try {
      await excluirMedicacaoAtendimento(id, idMedicacao);
      await invalidateMedicacaoCaches(queryClient, id);
      await carregarDados();
      setMessage("Medicacao removida com sucesso.");
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Nao foi possivel remover a medicacao.");
    } finally {
      setDeletingMedId(null);
    }
  };

  const handlePrint = () => window.print();

  if (!atendimento && isLoading) {
    return <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando atendimento...</div>;
  }

  return (
    <div className="space-y-6">
      <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-brand-blue print:hidden">
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-brand-blue">Detalhes do Prontuario Clinico</h1>
          <p className="mt-1 text-sm font-medium text-neutral-500">
            Atendimento em <span className="font-semibold text-neutral-700">{formatDateTime(atendimento?.dataHora)}</span>
          </p>
        </div>
        <button type="button" onClick={handlePrint} className="inline-flex items-center gap-2 rounded-lg border-2 border-brand-blue px-4 py-2 text-sm font-semibold text-brand-blue transition hover:bg-brand-blue/5 print:hidden">
          <Printer className="h-4 w-4" />
          Imprimir Prontuario
        </button>
      </div>

      {(message || errorMsg || isLoading) && (
        <div className="mx-auto max-w-4xl space-y-2 print:hidden">
          {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Atualizando dados...</div>}
          {message && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{message}</div>}
          {errorMsg && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>}
        </div>
      )}

      {atendimento && (
        <div className="mx-auto max-w-4xl overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm print:border-none print:shadow-none">
          <div className="border-b border-neutral-200 p-6 md:p-8">
            <h2 className="mb-6 text-lg font-semibold text-brand-blue">Informacoes Gerais</h2>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <Info label="Paciente / Animal" value={getAnimalNome(atendimento)} />
              <Info label="Propriedade" value={getPropriedadeNome(atendimento)} />
              <Info label="Veterinario Responsavel" value={getVeterinarioNome(atendimento)} />
              <Info label="Tipo de Atendimento" value={formatTipoAtendimento(atendimento.tipoAtendimento)} />
            </div>
          </div>

          <div className="space-y-6 border-b border-neutral-200 p-6 md:p-8">
            <h2 className="text-lg font-semibold text-brand-blue">Avaliacao Clinica</h2>
            <ReadonlyBlock label="Queixa Principal / Historico" value={atendimento.queixaPrincipal} />

            <form onSubmit={handleSaveAtendimento} className="space-y-5 print:hidden">
              <Textarea label="Diagnostico Presuntivo" value={editForm.diagnosticoPresuntivo} onChange={(value) => setEditForm((prev) => ({ ...prev, diagnosticoPresuntivo: value }))} rows={3} />
              <Textarea label="Conduta" value={editForm.conduta} onChange={(value) => setEditForm((prev) => ({ ...prev, conduta: value }))} rows={3} />
              <div className="flex justify-end">
                <button type="submit" disabled={isSaving} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 disabled:opacity-70">
                  <Save className="h-4 w-4" />
                  {isSaving ? "Salvando..." : "Salvar Diagnostico e Conduta"}
                </button>
              </div>
            </form>

            <div className="hidden print:block">
              <ReadonlyBlock label="Diagnostico Presuntivo" value={editForm.diagnosticoPresuntivo} />
              <ReadonlyBlock label="Conduta" value={editForm.conduta} />
            </div>
          </div>

          <div className="space-y-6 p-6 md:p-8">
            <div className="flex items-center gap-2">
              <Syringe className="h-5 w-5 text-brand-blue" />
              <h2 className="text-lg font-semibold text-brand-blue">Medicacoes Administradas</h2>
            </div>

            {medicacoes.length === 0 ? (
              <p className="text-sm italic text-neutral-500">Nenhuma medicacao registrada neste atendimento.</p>
            ) : (
              <div className="grid gap-4">
                {medicacoes.map((med) => (
                  <div key={med.id} className="rounded-lg border border-neutral-200 p-4 transition hover:border-brand-blue/30">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_0.8fr_1fr_1fr_1fr_auto]">
                      <Info label="Insumo" value={getInsumoNome(med, insumosById)} compact />
                      <Info label="Dose" value={med.dose} compact />
                      <Info label="Quantidade" value={formatQuantidadeAplicada(med)} compact />
                      <Info label="Via de Admin." value={formatViaAdministracao(med.viaAdministracao)} compact />
                      <Info label="Observacoes" value={med.observacoes || "-"} compact />
                      <div className="flex items-center justify-end print:hidden">
                        <button type="button" onClick={() => handleDeleteMedicacao(med.id)} disabled={deletingMedId === med.id} aria-label="Remover medicacao" title="Remover medicacao" className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-60">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddMedicacao} className="grid gap-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4 print:hidden md:grid-cols-2 lg:grid-cols-[1fr_0.8fr_1fr_1fr_1fr_auto] lg:items-end">
              <Select label="Insumo" value={medForm.insumoId} onChange={(value) => setMedForm((prev) => ({ ...prev, insumoId: value }))} required>
                <option value="">Selecione...</option>
                {insumos.map((insumo) => <option key={insumo.id} value={insumo.id}>{insumo.nomeComercial}</option>)}
              </Select>
              <Input label="Dose" value={medForm.dose} onChange={(value) => setMedForm((prev) => ({ ...prev, dose: value }))} required placeholder="Ex: 10ml" />
              <Input label={`Quantidade aplicada${selectedInsumo?.unidadeMedida ? ` (${selectedInsumo.unidadeMedida})` : ""}`} type="number" min="0.01" step="0.01" value={medForm.quantidadeAplicada} onChange={(value) => setMedForm((prev) => ({ ...prev, quantidadeAplicada: value }))} required placeholder="Ex: 10" />
              <Select label="Via de Admin." value={medForm.viaAdministracao} onChange={(value) => setMedForm((prev) => ({ ...prev, viaAdministracao: value }))} required>
                <option value="">Selecione...</option>
                {VIAS.map((via) => <option key={via.value} value={via.value}>{via.label}</option>)}
              </Select>
              <Input label="Observacoes" value={medForm.observacoes} onChange={(value) => setMedForm((prev) => ({ ...prev, observacoes: value }))} placeholder="Ex: Diluido" />
              <button type="submit" disabled={isSavingMed} className="inline-flex items-center justify-center gap-2 rounded-lg border border-brand-blue bg-white px-4 py-2.5 text-sm font-semibold text-brand-blue disabled:opacity-70">
                <Plus className="h-4 w-4" />
                {isSavingMed ? "Adicionando..." : "Adicionar"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ label, value, compact = false }: { label: string; value: string; compact?: boolean }) {
  return (
    <div className="space-y-1">
      <span className={`block font-semibold text-neutral-500 ${compact ? "text-xs" : "text-xs uppercase tracking-wider text-neutral-400"}`}>{label}</span>
      <p className={`font-medium text-neutral-900 ${compact ? "text-sm" : "text-base"}`}>{value || "Nao informado"}</p>
    </div>
  );
}

function ReadonlyBlock({ label, value }: { label: string; value?: string }) {
  return (
    <div className="space-y-2">
      <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">{label}</span>
      <div className="rounded-lg bg-neutral-50 p-4 leading-relaxed text-neutral-700">
        <p>{value || "Nao informado"}</p>
      </div>
    </div>
  );
}

function Textarea({ label, value, onChange, rows }: { label: string; value: string; onChange: (value: string) => void; rows: number }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-neutral-700">{label}</label>
      <textarea rows={rows} value={value} onChange={(event) => onChange(event.target.value)} className="w-full resize-none rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
    </div>
  );
}

function Input({ label, value, onChange, required = false, placeholder, type = "text", min, step }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; placeholder?: string; type?: string; min?: string; step?: string }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-neutral-700">{label}</label>
      <input type={type} min={min} step={step} value={value} onChange={(event) => onChange(event.target.value)} required={required} placeholder={placeholder} className={inputClass} />
    </div>
  );
}

function Select({ label, value, onChange, children, required = false }: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-neutral-700">{label}</label>
      <select value={value} onChange={(event) => onChange(event.target.value)} required={required} className={inputClass}>
        {children}
      </select>
    </div>
  );
}

async function invalidateMedicacaoCaches(queryClient: QueryClient, atendimentoId: string, insumoId?: string) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ["insumos"] }),
    insumoId ? queryClient.invalidateQueries({ queryKey: ["insumos", Number(insumoId)] }) : Promise.resolve(),
    queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    queryClient.invalidateQueries({ queryKey: ["alertas-estoque"] }),
    queryClient.invalidateQueries({ queryKey: ["atendimentos"] }),
    queryClient.invalidateQueries({ queryKey: ["atendimentos", atendimentoId] }),
    queryClient.invalidateQueries({ queryKey: ["medicacoes"] }),
    queryClient.invalidateQueries({ queryKey: ["medicacoes", atendimentoId] }),
  ]);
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
  return "Propriedade não informada";
}

function getVeterinarioNome(atendimento: Atendimento) {
  if (atendimento.veterinarioNome) return atendimento.veterinarioNome;
  if (typeof atendimento.veterinario === "string") return atendimento.veterinario;
  if (typeof atendimento.veterinario === "object" && atendimento.veterinario?.nome) return atendimento.veterinario.nome;
  return "Nao informado";
}

function getInsumoNome(med: MedicacaoAtendimento, insumosById: Map<number, string>) {
  if (med.insumoNome) return med.insumoNome;
  if (med.insumoNomeComercial) return med.insumoNomeComercial;
  if (med.nomeComercial) return med.nomeComercial;
  if (typeof med.insumo === "string") return med.insumo;
  if (typeof med.insumo === "object" && med.insumo?.nomeComercial) return med.insumo.nomeComercial;
  if (typeof med.insumo === "object" && med.insumo?.nome) return med.insumo.nome;
  if (med.insumoId && insumosById.has(med.insumoId)) return insumosById.get(med.insumoId)!;
  return "Insumo não informado";
}

function getMedicacaoUnidade(med: MedicacaoAtendimento) {
  if (med.unidadeMedida) return med.unidadeMedida;
  if (typeof med.insumo === "object" && med.insumo?.unidadeMedida) return med.insumo.unidadeMedida;
  return "";
}

function formatQuantidadeAplicada(med: MedicacaoAtendimento) {
  if (med.quantidadeAplicada === undefined || med.quantidadeAplicada === null) return "-";
  const unidade = getMedicacaoUnidade(med);
  return `${med.quantidadeAplicada}${unidade ? ` ${unidade}` : ""}`;
}

function requirePositiveNumber(value: string, message: string) {
  const parsed = Number(value);
  if (!value || Number.isNaN(parsed) || parsed <= 0) {
    throw new Error(message);
  }

  return parsed;
}

function formatDateTime(value?: string) {
  if (!value) return "Nao informada";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.replace("T", " ");
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(date);
}
