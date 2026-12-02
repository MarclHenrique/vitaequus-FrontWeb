import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { getLoggedUser } from "../../lib/auth";
import { listarAnimais } from "../../services/animalService";
import { listarInsumos, type Insumo } from "../../services/insumos";
import { listarPropriedades, type Propriedade } from "../../services/propriedades";
import { cadastrarAtendimento, type MedicacaoPayload, type TipoAtendimento, type ViaAdministracao } from "../../services/atendimentos";
import type { Animal } from "../../types/api";
import { formatTipoAtendimento, formatViaAdministracao } from "../../utils/formatters";

interface MedicacaoForm {
  id: string;
  insumoId: string;
  dose: string;
  quantidadeAplicada: string;
  viaAdministracao: "" | ViaAdministracao;
  observacoes: string;
}

interface ProntuarioForm {
  animalId: string;
  propriedadeId: string;
  dataHora: string;
  tipoAtendimento: "" | TipoAtendimento;
  queixaPrincipal: string;
  diagnosticoPresuntivo: string;
  conduta: string;
}

const INITIAL_FORM: ProntuarioForm = {
  animalId: "",
  propriedadeId: "",
  dataHora: "",
  tipoAtendimento: "",
  queixaPrincipal: "",
  diagnosticoPresuntivo: "",
  conduta: "",
};

const TIPOS: { value: TipoAtendimento; label: string }[] = [
  { value: "CLINICO_GERAL", label: formatTipoAtendimento("CLINICO_GERAL") },
  { value: "VACINACAO", label: formatTipoAtendimento("VACINACAO") },
  { value: "VERMIFUGACAO", label: formatTipoAtendimento("VERMIFUGACAO") },
  { value: "EXAME_LABORATORIO", label: formatTipoAtendimento("EXAME_LABORATORIO") },
];

const VIAS: { value: ViaAdministracao; label: string }[] = [
  { value: "INTRAVENOSA", label: formatViaAdministracao("INTRAVENOSA") },
  { value: "INTRAMUSCULAR", label: formatViaAdministracao("INTRAMUSCULAR") },
  { value: "ORAL", label: formatViaAdministracao("ORAL") },
  { value: "SUBCUTANEA", label: formatViaAdministracao("SUBCUTANEA") },
];

const inputClass =
  "w-full rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20";

export default function NovoProntuario() {
  const navigate = useNavigate();
  const usuarioLogado = getLoggedUser();
  const [form, setForm] = useState<ProntuarioForm>(INITIAL_FORM);
  const [medicacoes, setMedicacoes] = useState<MedicacaoForm[]>([]);
  const [animais, setAnimais] = useState<Animal[]>([]);
  const [propriedades, setPropriedades] = useState<Propriedade[]>([]);
  const [insumos, setInsumos] = useState<Insumo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function carregarDados() {
      setIsLoading(true);
      setErrorMsg("");

      try {
        const [animaisData, propriedadesData, insumosData] = await Promise.all([
          listarAnimais(),
          listarPropriedades(),
          listarInsumos(),
        ]);

        if (isMounted) {
          setAnimais(animaisData);
          setPropriedades(propriedadesData);
          setInsumos(insumosData);
        }
      } catch (error) {
        if (isMounted) setErrorMsg(error instanceof Error ? error.message : "Não foi possível carregar os dados auxiliares.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void carregarDados();
    return () => {
      isMounted = false;
    };
  }, []);

  const updateForm = (field: keyof ProntuarioForm, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleAddMedicacao = () => {
    setMedicacoes((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        insumoId: "",
        dose: "",
        quantidadeAplicada: "",
        viaAdministracao: "",
        observacoes: "",
      },
    ]);
  };

  const handleRemoveMedicacao = (id: string) => {
    setMedicacoes((prev) => prev.filter((med) => med.id !== id));
  };

  const updateMedicacao = (id: string, field: keyof MedicacaoForm, value: string) => {
    setMedicacoes((prev) => prev.map((med) => (med.id === id ? { ...med, [field]: value } : med)));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const atendimento = await cadastrarAtendimento({
        animalId: Number(form.animalId),
        propriedadeId: Number(form.propriedadeId),
        dataHora: parseLocalDateTime(form.dataHora),
        tipoAtendimento: requireTipo(form.tipoAtendimento),
        queixaPrincipal: form.queixaPrincipal,
        diagnosticoPresuntivo: form.diagnosticoPresuntivo,
        conduta: form.conduta,
        medicacoes: buildMedicacoesPayload(medicacoes),
      });

      setSuccessMsg("Atendimento cadastrado com sucesso.");
      window.setTimeout(() => navigate(`/clinico/${atendimento.id}`), 900);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : "Não foi possível salvar o atendimento.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-brand-blue">
        <ArrowLeft className="h-4 w-4" />
        Voltar
      </button>

      <div>
        <h1 className="text-2xl font-bold text-brand-blue">Novo Prontuário Clínico</h1>
        <p className="mt-1 text-sm text-neutral-500">Registro de anamnese, diagnóstico, conduta e medicações aplicadas.</p>
      </div>

      {(successMsg || errorMsg || isLoading) && (
        <div className="mx-auto max-w-4xl space-y-2">
          {isLoading && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700">Carregando dados...</div>}
          {successMsg && <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">{successMsg}</div>}
          {errorMsg && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{errorMsg}</div>}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mx-auto max-w-4xl rounded-xl border border-neutral-200 bg-white shadow-sm">
        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Identificação</h2>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Select id="animal" label="Paciente / Animal" value={form.animalId} onChange={(value) => updateForm("animalId", value)} required disabled={isLoading}>
              <option value="">{isLoading ? "Carregando..." : "Selecione o animal..."}</option>
              {animais.map((animal) => <option key={animal.id} value={animal.id}>{animal.nome || animal.identificacao}</option>)}
            </Select>

            <Select id="propriedade" label="Propriedade" value={form.propriedadeId} onChange={(value) => updateForm("propriedadeId", value)} required disabled={isLoading}>
              <option value="">{isLoading ? "Carregando..." : "Selecione a propriedade..."}</option>
              {propriedades.map((propriedade) => <option key={propriedade.id} value={propriedade.id}>{propriedade.nome}</option>)}
            </Select>

            <div className="space-y-1.5">
              <label htmlFor="veterinario" className="block text-sm font-semibold text-neutral-700">Veterinário Responsável</label>
              <input id="veterinario" type="text" value={usuarioLogado?.nome ?? usuarioLogado?.email ?? "Usuário logado"} disabled className="w-full cursor-not-allowed rounded-lg border border-gray-200 bg-gray-100 px-4 py-2.5 text-sm text-gray-500 outline-none" />
            </div>

            <Input id="dataHora" label="Data e Hora" type="datetime-local" value={form.dataHora} onChange={(value) => updateForm("dataHora", value)} required />
          </div>
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <h2 className="text-lg font-semibold text-brand-blue">Dados Clínicos</h2>
          <Select id="tipoAtendimento" label="Tipo de Atendimento" value={form.tipoAtendimento} onChange={(value) => updateForm("tipoAtendimento", value)} required>
            <option value="">Selecione...</option>
            {TIPOS.map((tipo) => <option key={tipo.value} value={tipo.value}>{tipo.label}</option>)}
          </Select>

          <Textarea id="queixaPrincipal" label="Queixa Principal" value={form.queixaPrincipal} onChange={(value) => updateForm("queixaPrincipal", value)} rows={3} required />
          <Textarea id="diagnosticoPresuntivo" label="Diagnóstico Presuntivo" value={form.diagnosticoPresuntivo} onChange={(value) => updateForm("diagnosticoPresuntivo", value)} rows={2} />
          <Textarea id="conduta" label="Conduta" value={form.conduta} onChange={(value) => updateForm("conduta", value)} rows={2} />
        </div>

        <div className="space-y-5 border-b border-neutral-100 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-brand-blue">Medicações Aplicadas</h2>
          </div>

          <div className="space-y-4">
            {medicacoes.map((med, index) => (
              <div key={med.id} className="relative rounded-lg border border-neutral-200 bg-neutral-50/50 p-4">
                <button type="button" onClick={() => handleRemoveMedicacao(med.id)} className="absolute -right-3 -top-3 flex h-7 w-7 items-center justify-center rounded-full border border-red-200 bg-white text-red-500 shadow-sm transition hover:bg-red-50 hover:text-red-600" title="Remover medicação" aria-label="Remover medicação">
                  <Trash2 className="h-4 w-4" />
                </button>

                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-neutral-500">Medicacao {index + 1}</h3>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <Select id={`insumo-${med.id}`} label="Insumo" value={med.insumoId} onChange={(value) => updateMedicacao(med.id, "insumoId", value)} required>
                    <option value="">Selecione...</option>
                    {insumos.map((insumo) => <option key={insumo.id} value={insumo.id}>{insumo.nomeComercial}</option>)}
                  </Select>

                  <Input id={`dose-${med.id}`} label="Dose" value={med.dose} onChange={(value) => updateMedicacao(med.id, "dose", value)} required placeholder="Ex: 10ml" />
                  <Input id={`quantidade-${med.id}`} label={`Quantidade aplicada${getInsumoUnidade(insumos, med.insumoId) ? ` (${getInsumoUnidade(insumos, med.insumoId)})` : ""}`} type="number" min="0.01" step="0.01" value={med.quantidadeAplicada} onChange={(value) => updateMedicacao(med.id, "quantidadeAplicada", value)} required placeholder="Ex: 10" />

                  <Select id={`via-${med.id}`} label="Via de Admin." value={med.viaAdministracao} onChange={(value) => updateMedicacao(med.id, "viaAdministracao", value)} required>
                    <option value="">Selecione...</option>
                    {VIAS.map((via) => <option key={via.value} value={via.value}>{via.label}</option>)}
                  </Select>

                  <Input id={`obs-${med.id}`} label="Observações" value={med.observacoes} onChange={(value) => updateMedicacao(med.id, "observacoes", value)} placeholder="Ex: Diluido" />
                </div>
              </div>
            ))}

            {medicacoes.length === 0 && (
              <div className="rounded-lg border-2 border-dashed border-neutral-200 py-6 text-center text-sm text-neutral-500">
                Nenhuma medicação aplicada registrada neste atendimento.
              </div>
            )}

            <button type="button" onClick={handleAddMedicacao} className="inline-flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-brand-blue/30 bg-brand-blue/5 px-5 py-3 text-sm font-semibold text-brand-blue transition-colors hover:border-brand-blue/50 hover:bg-brand-blue/10">
              <Plus className="h-4 w-4" />
              Adicionar Medicação
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-4 rounded-b-xl bg-neutral-50 px-6 py-4">
          <button type="button" onClick={() => navigate(-1)} className="rounded-lg px-5 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100">
            Cancelar
          </button>
          <button type="submit" disabled={isSaving || isLoading} className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90 disabled:opacity-70">
            <Save className="h-4 w-4" />
            {isSaving ? "Salvando..." : "Salvar Prontuário"}
          </button>
        </div>
      </form>
    </div>
  );
}

function requireTipo(value: "" | TipoAtendimento): TipoAtendimento {
  if (!value) throw new Error("Selecione o tipo de atendimento.");
  return value;
}

function buildMedicacoesPayload(medicacoes: MedicacaoForm[]): MedicacaoPayload[] {
  return medicacoes.map((med) => {
    if (!med.insumoId || !med.viaAdministracao || !med.dose.trim()) {
      throw new Error("Preencha insumo, dose e via de administração das medicações adicionadas.");
    }
    const quantidadeAplicada = requirePositiveNumber(med.quantidadeAplicada, "Informe a quantidade aplicada maior que zero nas medicações adicionadas.");

    return {
      insumoId: Number(med.insumoId),
      dose: med.dose,
      quantidadeAplicada,
      viaAdministracao: med.viaAdministracao,
      observacoes: med.observacoes,
    };
  });
}

function parseLocalDateTime(value: string) {
  if (!value) throw new Error("Informe data e hora do atendimento.");
  return value.length === 16 ? `${value}:00` : value;
}

function requirePositiveNumber(value: string, message: string) {
  const parsed = Number(value);
  if (!value || Number.isNaN(parsed) || parsed <= 0) {
    throw new Error(message);
  }

  return parsed;
}

function getInsumoUnidade(insumos: Insumo[], insumoId: string) {
  return insumos.find((insumo) => String(insumo.id) === insumoId)?.unidadeMedida ?? "";
}

function Input({ id, label, value, onChange, type = "text", required = false, placeholder, min, step }: { id: string; label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; placeholder?: string; min?: string; step?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
      <input id={id} type={type} min={min} step={step} value={value} onChange={(event) => onChange(event.target.value)} required={required} placeholder={placeholder} className={inputClass} />
    </div>
  );
}

function Select({ id, label, value, onChange, children, required = false, disabled = false }: { id: string; label: string; value: string; onChange: (value: string) => void; children: React.ReactNode; required?: boolean; disabled?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} required={required} disabled={disabled} className={inputClass}>
        {children}
      </select>
    </div>
  );
}

function Textarea({ id, label, value, onChange, rows, required = false }: { id: string; label: string; value: string; onChange: (value: string) => void; rows: number; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
      <textarea id={id} rows={rows} value={value} onChange={(event) => onChange(event.target.value)} required={required} className="w-full resize-none rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-sm text-neutral-700 outline-none transition focus:border-brand-green focus:ring-2 focus:ring-brand-green/20" />
    </div>
  );
}
