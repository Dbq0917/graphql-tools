import { DirectiveDefinitionNode, EnumValueDefinitionNode } from 'graphql';
import { compareNodes } from '@graphql-tools/utils';
import { mergeDirectives } from './directives.js';
import { Config } from './merge-typedefs.js';

export function mergeEnumValues(
  first: ReadonlyArray<EnumValueDefinitionNode> | undefined,
  second: ReadonlyArray<EnumValueDefinitionNode> | undefined,
  config?: Config,
  directives?: Record<string, DirectiveDefinitionNode>,
): EnumValueDefinitionNode[] {
  const enumValueMap = new Map<string, EnumValueDefinitionNode>();
  if (second) {
    for (const existingValue of second) {
      enumValueMap.set(existingValue.name.value, existingValue);
    }
  }

  if (first) {
    for (const incomingValue of first) {
      const existingValue = enumValueMap.get(incomingValue.name.value);
      if (existingValue) {
        enumValueMap.set(incomingValue.name.value, {
          ...incomingValue,
          description: incomingValue.description || existingValue.description,
          directives: mergeDirectives(
            incomingValue.directives,
            existingValue.directives,
            config,
            directives,
          ) as EnumValueDefinitionNode['directives'],
        });
      } else {
        enumValueMap.set(incomingValue.name.value, incomingValue);
      }
    }
  }

  const result = [...enumValueMap.values()];
  if (config && config.sort) {
    result.sort(compareNodes);
  }
  return result;
}
