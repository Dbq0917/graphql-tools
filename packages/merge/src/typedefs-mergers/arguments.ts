import { DirectiveDefinitionNode, InputValueDefinitionNode } from 'graphql';
import { compareNodes, isSome } from '@graphql-tools/utils';
import { mergeDirectives } from './directives.js';
import { Config } from './index.js';

export function mergeArguments(
  args1: InputValueDefinitionNode[],
  args2: InputValueDefinitionNode[],
  config?: Config,
  directives?: Record<string, DirectiveDefinitionNode>,
  preferredArguments?: ReadonlyArray<InputValueDefinitionNode>,
): InputValueDefinitionNode[] {
  const result = deduplicateArguments(
    [...args2, ...args1].filter(isSome),
    config,
    directives,
    preferredArguments,
  );
  if (config && config.sort) {
    result.sort(compareNodes);
  }
  return result;
}

function deduplicateArguments(
  args: ReadonlyArray<InputValueDefinitionNode>,
  config?: Config,
  directives?: Record<string, DirectiveDefinitionNode>,
  preferredArguments?: ReadonlyArray<InputValueDefinitionNode>,
): InputValueDefinitionNode[] {
  const preferredArgumentMap = new Map(
    preferredArguments?.map(argument => [argument.name.value, argument]),
  );
  const argMap = new Map<string, InputValueDefinitionNode>();

  for (const arg of args) {
    const existing = argMap.get(arg.name.value);
    if (!existing) {
      argMap.set(arg.name.value, arg);
      continue;
    }

    const preferred = preferredArgumentMap.get(arg.name.value);
    const winner =
      preferred ?? (config?.reverseArguments && preferredArguments == null ? existing : arg);
    const other = winner === existing ? arg : existing;
    const defaultCandidate =
      winner.defaultValue != null
        ? winner
        : arg.defaultValue != null
          ? arg
          : existing.defaultValue != null
            ? existing
            : undefined;

    argMap.set(arg.name.value, {
      ...winner,
      description: winner.description || other.description,
      directives: mergeDirectives(
        winner.directives,
        other.directives,
        config,
        directives,
      ) as InputValueDefinitionNode['directives'],
      ...(defaultCandidate ? { defaultValue: defaultCandidate.defaultValue } : {}),
    });
  }

  return [...argMap.values()];
}
