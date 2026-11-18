import { getStrategies, Strategy } from "../content/strategies";

export type StrategyDTO = Omit<Strategy, "keywords">;

export function toStrategyDTO(strategy: Strategy): StrategyDTO {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { keywords, ...rest } = strategy;
  return rest;
}

export function strategiesFor(ids: string[]): StrategyDTO[] {
  return getStrategies(ids).map(toStrategyDTO);
}
