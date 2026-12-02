import type { ContentCard } from '@vibe/shared';
import { colors, radius, spacing } from '@vibe/shared';
import { router, type Href } from 'expo-router';
import {
  Text as RNText,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useHome } from '../../src/api/queries';
import { useSession } from '../../src/auth/session';
import { ContentTile } from '../../src/ui/ContentTile';
import { Icon, type IconName } from '../../src/ui/Icon';
import { IconButton, Screen } from '../../src/ui/Screen';
import { ErrorState, SkeletonBlock } from '../../src/ui/States';
import { Text } from '../../src/ui/Text';

const explore = (type: string): Href => ({ pathname: '/explore', params: { type } }) as Href;

function Shortcut({
  title,
  subtitle,
  icon,
  color,
  wide,
  href,
}: {
  title: string;
  subtitle?: string;
  icon: IconName;
  color: string;
  wide?: boolean;
  href: Href;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      onPress={() => router.push(href)}
      style={({ pressed }) => [
        styles.shortcut,
        wide ? styles.wide : styles.half,
        { backgroundColor: color },
        pressed ? { opacity: 0.85 } : null,
      ]}
    >
      {wide ? (
        <>
          <View style={styles.wideText}>
            <Text variant="title" style={styles.shortcutTitle}>
              {title}
            </Text>
            {subtitle ? <Text variant="label">{subtitle}</Text> : null}
          </View>
          <Icon name={icon} size={72} strokeWidth={1.3} />
        </>
      ) : (
        <>
          <Icon name={icon} size={36} strokeWidth={1.5} />
          <Text variant="section">{title}</Text>
        </>
      )}
    </Pressable>
  );
}

function Carousel({ items }: { items: ContentCard[] }) {
  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={(c) => c.id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.carousel}
      renderItem={({ item }) => <ContentTile card={item} width={150} />}
    />
  );
}

export default function Home() {
  const user = useSession((s) => s.user);
  const home = useHome();
  const name = user?.displayName?.split(' ')[0];

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.body}
        refreshControl={
          <RefreshControl
            refreshing={home.isRefetching}
            onRefresh={() => void home.refetch()}
            tintColor={colors.primary}
          />
        }
      >
        <View style={styles.top}>
          <Text variant="title" accessibilityRole="header" style={styles.logo}>
            VIBE<RNText style={{ color: colors.primary }}>✦</RNText>
          </Text>
          <IconButton
            icon="search"
            label="Search"
            onPress={() => router.push({ pathname: '/explore', params: { focus: 'search' } })}
          />
        </View>
        <Text variant="display">
          {name
            ? `Hi ${name}, what are you creating today?`
            : 'Hi there, what are you creating today?'}
        </Text>

        <View style={styles.grid}>
          <Shortcut
            wide
            title="Create a photo"
            subtitle="Poses by place and mood"
            icon="pose"
            color={colors.section.pose}
            href={explore('pose')}
          />
          <Shortcut
            title="Make a Reel"
            icon="reel"
            color={colors.section.reel}
            href={explore('reel')}
          />
          <Shortcut
            title="Find my outfit"
            icon="outfit"
            color={colors.section.style}
            href={explore('outfit')}
          />
        </View>

        {home.isPending ? (
          <SkeletonBlock height={220} />
        ) : home.isError && !home.data ? (
          <ErrorState error={home.error} onRetry={() => void home.refetch()} />
        ) : home.data ? (
          <>
            <View style={styles.sectionHead}>
              <Text variant="section">For you</Text>
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push('/explore')}
                hitSlop={10}
              >
                <Text variant="label" color={colors.primary}>
                  See all
                </Text>
              </Pressable>
            </View>
            <Carousel items={home.data.forYou} />
            {home.data.sections
              .filter((s) => s.items.length > 0)
              .map((s) => (
                <View key={s.type} style={styles.section}>
                  <View style={styles.sectionHead}>
                    <Text variant="section">{s.title}</Text>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={`See all: ${s.title}`}
                      onPress={() => router.push(explore(s.type))}
                      hitSlop={10}
                    >
                      <Text variant="label" color={colors.primary}>
                        See all
                      </Text>
                    </Pressable>
                  </View>
                  <Carousel items={s.items} />
                </View>
              ))}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing.xl, gap: spacing.xl, paddingBottom: spacing.huge },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { fontSize: 26 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  shortcut: { borderRadius: radius.cardLarge, padding: 18 },
  wide: { width: '100%', height: 128, flexDirection: 'row', justifyContent: 'space-between' },
  wideText: { justifyContent: 'space-between' },
  shortcutTitle: { fontSize: 22 },
  half: { flexGrow: 1, flexBasis: '45%', height: 148, justifyContent: 'space-between' },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  section: { gap: spacing.md },
  carousel: { gap: spacing.md },
});
