import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { CharacterRow } from '@/components/CharacterRow';
import { EmptyState } from '@/components/EmptyState';
import { Fab } from '@/components/Fab';
import { Chip } from '@/components/Chip';
import { archetypesById, colorForCharacter, primaryArchetypeOf } from '@/data/selectors';
import { useLibrary } from '@/state/library';
import { useProject } from '@/state/project';
import { colors, spacing, type } from '@/theme/tokens';

type SortMode = 'name' | 'recent';

export default function CastScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { project, characters, links, open } = useProject();
  const { sets, archetypes, refresh: refreshLibrary } = useLibrary();

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortMode>('name');
  const [setFilter, setSetFilter] = useState<string | null>(null);
  const [archetypeFilter, setArchetypeFilter] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (id) open(id);
      refreshLibrary();
    }, [id, open, refreshLibrary]),
  );

  const byId = useMemo(() => archetypesById(archetypes), [archetypes]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = characters;
    if (q) {
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.aliases.some((a) => a.toLowerCase().includes(q)) ||
          c.summary.toLowerCase().includes(q),
      );
    }
    if (setFilter || archetypeFilter) {
      list = list.filter((c) =>
        links.some(
          (l) =>
            l.characterId === c.id &&
            (archetypeFilter
              ? l.archetypeId === archetypeFilter
              : byId.get(l.archetypeId)?.setId === setFilter),
        ),
      );
    }
    if (sort === 'recent') list = [...list].sort((a, b) => b.updatedAt - a.updatedAt);
    return list;
  }, [characters, links, query, sort, setFilter, archetypeFilter, byId]);

  const filterArchetypes = useMemo(
    () => (setFilter ? archetypes.filter((a) => a.setId === setFilter) : []),
    [archetypes, setFilter],
  );

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: project?.title ?? 'Cast',
          headerRight: () => (
            <Pressable
              onPress={() => id && router.push({ pathname: '/project/[id]/web', params: { id } })}
              accessibilityRole="button"
              accessibilityLabel="Open relationship web"
              hitSlop={spacing.sm}
            >
              <Text style={styles.headerAction}>Web</Text>
            </Pressable>
          ),
        }}
      />

      <View style={styles.toolbar}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search name, alias, summary"
          placeholderTextColor={colors.textFaint}
          style={styles.search}
          accessibilityLabel="Search characters"
        />
        <Pressable
          onPress={() => setSort(sort === 'name' ? 'recent' : 'name')}
          accessibilityRole="button"
          accessibilityLabel={`Sort by ${sort === 'name' ? 'recently updated' : 'name'}`}
          style={styles.sortButton}
        >
          <Text style={styles.sortText}>{sort === 'name' ? 'A–Z' : 'Recent'}</Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filters}
        contentContainerStyle={styles.filtersContent}
      >
        {sets.map((set) => (
          <Chip
            key={set.id}
            label={set.name}
            selected={setFilter === set.id}
            onPress={() => {
              setArchetypeFilter(null);
              setSetFilter(setFilter === set.id ? null : set.id);
            }}
          />
        ))}
      </ScrollView>
      {setFilter ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filters}
          contentContainerStyle={styles.filtersContent}
        >
          {filterArchetypes.map((a) => (
            <Chip
              key={a.id}
              label={a.name}
              color={a.defaultColor}
              selected={archetypeFilter === a.id}
              onPress={() => setArchetypeFilter(archetypeFilter === a.id ? null : a.id)}
            />
          ))}
        </ScrollView>
      ) : null}

      {characters.length === 0 ? (
        <EmptyState
          title="No characters yet"
          hint="Add your first character with the button below."
        />
      ) : visible.length === 0 ? (
        <EmptyState title="No matches" hint="Try a different search or clear the filters." />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <CharacterRow
              character={item}
              primaryArchetype={primaryArchetypeOf(item.id, links, byId)}
              displayColor={colorForCharacter(item, links, byId)}
              onPress={() =>
                router.push({ pathname: '/character/[id]', params: { id: item.id } })
              }
            />
          )}
        />
      )}

      <Fab
        label="+ Character"
        accessibilityLabel="Add character"
        onPress={() =>
          id && router.push({ pathname: '/project/[id]/new-character', params: { id } })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  toolbar: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    alignItems: 'center',
  },
  search: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontFamily: type.ui,
    fontSize: type.size.sm,
  },
  sortButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sortText: { color: colors.textMuted, fontFamily: type.ui, fontSize: type.size.sm },
  headerAction: { color: colors.accent, fontFamily: type.ui, fontSize: type.size.md },
  filters: { flexGrow: 0, marginBottom: spacing.sm },
  filtersContent: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  list: { paddingBottom: 96, paddingTop: spacing.xs },
});
