import type { ContentCard } from '@vibe/shared';
import { colors, minTouchTarget, radius, spacing } from '@vibe/shared';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import type { BrowsableType, ListFilters } from '../../src/api/endpoints';
import { useCategories, useContentList, useSearch } from '../../src/api/queries';
import { useDebounced } from '../../src/lib/debounce';
import { useLocalPrefs } from '../../src/state/local-prefs';
import { Chip } from '../../src/ui/Chip';
import { ContentTile } from '../../src/ui/ContentTile';
import { Icon } from '../../src/ui/Icon';
import { Screen } from '../../src/ui/Screen';
import { EmptyState, ErrorState, SkeletonGrid } from '../../src/ui/States';
import { Text } from '../../src/ui/Text';
import { fonts } from '../../src/ui/theme';

const SEGMENTS: { type: BrowsableType; label: string; noun: string }[] = [
  { type: 'pose', label: 'Poses', noun: 'poses' },
  { type: 'reel', label: 'Reels', noun: 'Reel ideas' },
  { type: 'outfit', label: 'Style', noun: 'outfits' },
];

/** Main tag group used for quick filters per type (UI/UX spec §4.6, §4.9). */
const QUICK_GROUP: Record<BrowsableType, 'location' | 'occasion' | null> = {
  pose: 'location',
  reel: null,
  outfit: 'occasion',
};

const isType = (v: unknown): v is BrowsableType => v === 'pose' || v === 'reel' || v === 'outfit';

function Grid({
  items,
  onEnd,
  footer,
}: {
  items: ContentCard[];
  onEnd?: () => void;
  footer?: React.ReactElement | null;
}) {
  return (
    <FlatList
      data={items}
      keyExtractor={(c) => c.id}
      numColumns={2}
      columnWrapperStyle={styles.row}
      contentContainerStyle={styles.gridBody}
      renderItem={({ item }) => (
        <View style={styles.cell}>
          <ContentTile card={item} />
        </View>
      )}
      onEndReached={onEnd}
      onEndReachedThreshold={0.6}
      ListFooterComponent={footer}
      keyboardDismissMode="on-drag"
    />
  );
}

export default function Explore() {
  const params = useLocalSearchParams<{ type?: string; focus?: string }>();
  const [type, setType] = useState<BrowsableType>(isType(params.type) ? params.type : 'pose');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | undefined>();
  const [difficulty, setDifficulty] = useState<string | undefined>();
  const [quickTags, setQuickTags] = useState<string[]>([]);
  const searchRef = useRef<TextInput>(null);
  const recent = useLocalPrefs((s) => s.recentSearches);
  const addRecent = useLocalPrefs((s) => s.addRecentSearch);

  // Home shortcuts open a given segment; the search button focuses the field.
  useEffect(() => {
    if (isType(params.type)) setType(params.type);
  }, [params.type]);
  useEffect(() => {
    if (params.focus === 'search') setTimeout(() => searchRef.current?.focus(), 300);
  }, [params.focus]);

  const switchType = (t: BrowsableType) => {
    setType(t);
    setCategory(undefined);
    setDifficulty(undefined);
    setQuickTags([]);
  };

  const debounced = useDebounced(query.trim(), 300);
  const searching = debounced.length >= 2;
  const group = QUICK_GROUP[type];
  const filters: ListFilters = useMemo(
    () => ({ category, difficulty, tags: group ? { [group]: quickTags } : {} }),
    [category, difficulty, group, quickTags],
  );
  const hasFilters = !!category || !!difficulty || quickTags.length > 0;

  const meta = useCategories();
  const list = useContentList(type, filters);
  // Search covers all types, as the placeholder says; the tabs then filter the results.
  const [searchType, setSearchType] = useState<BrowsableType | 'all'>('all');
  const search = useSearch(debounced, searchType === 'all' ? undefined : searchType);

  useEffect(() => {
    if (searching && search.isSuccess) addRecent(debounced);
  }, [searching, search.isSuccess, debounced, addRecent]);

  const categories = meta.data?.categories.filter((c) => c.type === type) ?? [];
  const quick = group ? (meta.data?.tags.filter((t) => t.group === group) ?? []) : [];
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const noun = SEGMENTS.find((s) => s.type === type)!.noun;

  const clear = () => {
    setCategory(undefined);
    setDifficulty(undefined);
    setQuickTags([]);
  };

  return (
    <Screen>
      <View style={styles.head}>
        <Text variant="title">Explore</Text>
        <View style={styles.search}>
          <Icon name="search" size={20} color={colors.textMuted} />
          <TextInput
            ref={searchRef}
            value={query}
            onChangeText={setQuery}
            placeholder="Search poses, Reels, outfits"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Search"
            returnKeyType="search"
            autoCorrect={false}
            style={styles.searchInput}
          />
          {query ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setQuery('')}
              hitSlop={10}
            >
              <Icon name="close" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.segment} accessibilityRole="tablist">
          {(searching ? [{ type: 'all' as const, label: 'All' }, ...SEGMENTS] : SEGMENTS).map(
            (s) => {
              const on = searching ? s.type === searchType : s.type === type;
              return (
                <Pressable
                  key={s.type}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() =>
                    searching ? setSearchType(s.type) : s.type !== 'all' && switchType(s.type)
                  }
                  style={[styles.segmentItem, on ? styles.segmentOn : null]}
                >
                  <Text variant="label" color={on ? colors.onPrimary : colors.text}>
                    {s.label}
                  </Text>
                </Pressable>
              );
            },
          )}
        </View>
        {!searching ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            {(quick.length ? quick : categories).map((c) => {
              const slug = c.slug;
              const on = quick.length ? quickTags.includes(slug) : category === slug;
              return (
                <Chip
                  key={slug}
                  label={c.name}
                  selected={on}
                  onPress={() =>
                    quick.length
                      ? setQuickTags((l) =>
                          l.includes(slug) ? l.filter((x) => x !== slug) : [...l, slug],
                        )
                      : setCategory(on ? undefined : slug)
                  }
                />
              );
            })}
            {type !== 'outfit'
              ? (['easy', 'medium', 'hard'] as const).map((d) => (
                  <Chip
                    key={d}
                    label={d[0]!.toUpperCase() + d.slice(1)}
                    selected={difficulty === d}
                    onPress={() => setDifficulty(difficulty === d ? undefined : d)}
                  />
                ))
              : null}
          </ScrollView>
        ) : null}
      </View>

      {searching ? (
        search.isPending ? (
          <SkeletonGrid />
        ) : search.isError ? (
          <ErrorState error={search.error} onRetry={() => void search.refetch()} />
        ) : search.data && search.data.items.length === 0 ? (
          <EmptyState
            title={`No results for “${debounced}”`}
            body="Try another word, or browse by place and mood."
            action={{ label: 'Clear search', onPress: () => setQuery('') }}
          />
        ) : (
          <Grid items={search.data?.items ?? []} />
        )
      ) : list.isPending ? (
        <SkeletonGrid />
      ) : list.isError && items.length === 0 ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title={`No ${noun} here yet`}
          body={hasFilters ? 'Try fewer filters.' : 'New ideas are added every week.'}
          action={hasFilters ? { label: 'Clear filters', onPress: clear } : undefined}
        />
      ) : (
        <>
          {!query && recent.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recent}
            >
              <Text variant="caption" muted>
                Recent:
              </Text>
              {recent.map((r) => (
                <Chip
                  key={r}
                  label={r}
                  onPress={() => setQuery(r)}
                  accessibilityLabel={`Search again for ${r}`}
                />
              ))}
            </ScrollView>
          ) : null}
          <Grid
            items={items}
            onEnd={() => {
              if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
            }}
            footer={list.isFetchingNextPage ? <SkeletonGrid count={2} /> : null}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: spacing.xl, paddingTop: spacing.sm, gap: spacing.md },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    minHeight: minTouchTarget + 4,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 16,
    color: colors.text,
    paddingVertical: spacing.sm,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    padding: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentOn: { backgroundColor: colors.primary },
  chips: { gap: spacing.sm, paddingBottom: spacing.sm },
  recent: {
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
    alignItems: 'center',
  },
  gridBody: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.huge,
    gap: spacing.lg,
  },
  row: { gap: spacing.md },
  cell: { flex: 1, maxWidth: '50%' },
});
