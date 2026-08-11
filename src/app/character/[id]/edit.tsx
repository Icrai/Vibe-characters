import { useLocalSearchParams } from 'expo-router';

import { CharacterEditor } from '@/components/CharacterEditor';
import { EmptyState } from '@/components/EmptyState';
import { useCharacter } from '@/state/useCharacter';

export default function EditCharacterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const character = useCharacter(id);

  if (!character) return <EmptyState title="Character not found" />;
  return <CharacterEditor character={character} key={character.id} />;
}
