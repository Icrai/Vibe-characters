import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

import { CharacterEditor } from '@/components/CharacterEditor';
import { EmptyState } from '@/components/EmptyState';
import { useProject } from '@/state/project';

export default function NewCharacterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { project, open } = useProject();

  useFocusEffect(
    useCallback(() => {
      if (id && project?.id !== id) open(id);
    }, [id, project?.id, open]),
  );

  if (!project) return <EmptyState title="Project not found" />;
  return <CharacterEditor character={null} />;
}
