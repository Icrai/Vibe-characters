import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { Fab } from '@/components/Fab';
import { PromptModal } from '@/components/PromptModal';
import type { Project } from '@/data/types';
import { useProjects } from '@/state/projects';
import { useSession } from '@/state/session';
import { colors, radius, spacing, type } from '@/theme/tokens';

export default function ProjectsScreen() {
  const router = useRouter();
  const { projects, refresh, create, rename, remove } = useProjects();
  const setLastProject = useSession((s) => s.setLastProject);
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<Project | null>(null);

  useFocusEffect(useCallback(() => refresh(), [refresh]));

  const lastOpenedId = useMemo(() => {
    const opened = projects.filter((p) => p.lastOpenedAt !== null);
    if (opened.length === 0) return null;
    return opened.reduce((a, b) => ((a.lastOpenedAt ?? 0) >= (b.lastOpenedAt ?? 0) ? a : b)).id;
  }, [projects]);

  const openProject = (project: Project) => {
    setLastProject(project.id);
    router.push({ pathname: '/project/[id]', params: { id: project.id } });
  };

  const showActions = (project: Project) => {
    Alert.alert(project.title, undefined, [
      { text: 'Rename', onPress: () => setRenaming(project) },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          Alert.alert(
            `Delete "${project.title}"?`,
            'This permanently deletes the project with all of its characters and relationships.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete project', style: 'destructive', onPress: () => remove(project.id) },
            ],
          ),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={styles.headerActions}>
              <Pressable
                onPress={() => router.push('/library')}
                accessibilityRole="button"
                accessibilityLabel="Open archetype library"
                hitSlop={spacing.sm}
              >
                <Text style={styles.headerAction}>Library</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/settings')}
                accessibilityRole="button"
                accessibilityLabel="Open settings"
                hitSlop={spacing.sm}
              >
                <Text style={styles.headerAction}>Settings</Text>
              </Pressable>
            </View>
          ),
        }}
      />
      {projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          hint="A project is one story or series. Create your first to start building its cast."
        />
      ) : (
        <FlatList
          data={projects}
          keyExtractor={(p) => p.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => openProject(item)}
              onLongPress={() => showActions(item)}
              accessibilityRole="button"
              accessibilityLabel={`Open project ${item.title}`}
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
            >
              <View style={styles.rowBody}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.title}
                </Text>
                {item.description ? (
                  <Text style={styles.description} numberOfLines={2}>
                    {item.description}
                  </Text>
                ) : null}
              </View>
              {item.id === lastOpenedId ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>last opened</Text>
                </View>
              ) : null}
              <Pressable
                onPress={() => showActions(item)}
                accessibilityRole="button"
                accessibilityLabel={`Actions for project ${item.title}`}
                hitSlop={spacing.sm}
              >
                <Text style={styles.more}>⋯</Text>
              </Pressable>
            </Pressable>
          )}
        />
      )}

      <Fab label="+ Project" accessibilityLabel="Create project" onPress={() => setCreating(true)} />

      <PromptModal
        visible={creating}
        title="New project"
        placeholder="Project title"
        confirmLabel="Create"
        onCancel={() => setCreating(false)}
        onConfirm={(title) => {
          setCreating(false);
          const project = create(title);
          openProject(project);
        }}
      />
      <PromptModal
        visible={renaming !== null}
        title="Rename project"
        initialValue={renaming?.title}
        onCancel={() => setRenaming(null)}
        onConfirm={(title) => {
          if (renaming) rename(renaming.id, title);
          setRenaming(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { paddingVertical: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
  },
  rowPressed: { backgroundColor: colors.surfaceRaised },
  rowBody: { flex: 1, gap: 2 },
  title: { color: colors.text, fontFamily: type.display, fontSize: type.size.lg },
  description: { color: colors.textFaint, fontFamily: type.ui, fontSize: type.size.sm },
  badge: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  badgeText: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.xs },
  more: { color: colors.textMuted, fontSize: type.size.lg, paddingHorizontal: spacing.xs },
  headerAction: { color: colors.accent, fontFamily: type.ui, fontSize: type.size.md },
  headerActions: { flexDirection: 'row', gap: spacing.lg },
});
