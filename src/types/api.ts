export type CategoriaAnimal = "GARANHAO" | "EGUA" | "POTRO" | "RECEPTORA";
export type SexoAnimal = "M" | "F";
export type StatusAnimal = "ATIVO" | "VENDIDO" | "OBITO";
export type TipoDocumento = "CPF" | "CNPJ";
export type StatusNumerico = 0 | 1;

export interface Page<T> {
  content: T[];
  totalElements?: number;
  totalPages?: number;
  size?: number;
  number?: number;
  first?: boolean;
  last?: boolean;
  empty?: boolean;
}

export interface PageResponse<T> {
  content: T[];
  pageable?: unknown;
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  numberOfElements?: number;
  empty?: boolean;
}

export interface PaginationParams {
  page?: number;
  size?: number;
  sort?: string;
}

export interface Raca {
  id: number;
  nome: string;
  status: StatusNumerico;
}

export interface Cuidador {
  id: number;
  nome: string;
  tipoDocumento: TipoDocumento;
  nrDocumento: string;
  telefone: string;
  email: string;
}

export interface CuidadorPropriedade {
  id: number;
  cuidadorId?: number;
  propriedadeId?: number;
  status?: StatusNumerico;
  cuidador?: Cuidador | string | number | null;
  propriedade?: { id?: number; nome?: string } | string | number | null;
  nomeCuidador?: string;
  nomePropriedade?: string;
}

export interface AnimalRequest {
  identificacao: string;
  nome: string;
  categoria: CategoriaAnimal;
  sexo: SexoAnimal;
  dataNascimento: string;
  racaId: number;
  pelagem: string;
  propriedadeId: number;
  proprietarioId: number;
  cuidadorPropriedadeId?: number;
  status: StatusAnimal;
  biografia: string;
}

export interface Animal extends AnimalRequest {
  id: number;
  fotoUrl?: string | null;
  urlFoto?: string | null;
  racaNome?: string;
  propriedadeNome?: string;
  raca?: Raca | string | null;
  propriedade?: { id?: number; nome?: string } | string | null;
  proprietario?: { id?: number; nome?: string } | string | null;
  cuidadorPropriedade?: CuidadorPropriedade | string | null;
}

export interface MovimentacaoAnimal {
  id: number;
  animalId?: number;
  propriedadeId: number;
  dataMovimentacao: string;
  motivo: string;
  propriedade?: { id?: number; nome?: string } | string | null;
}

export interface MovimentacaoRequest {
  propriedadeId: number;
  dataMovimentacao: string;
  motivo: string;
}

export interface TimelineEvento {
  id: number;
  tipo?: string;
  titulo?: string;
  data?: string;
  dataEvento?: string;
  descricao?: string;
  detalhes?: { label: string; valor: string }[];
}
