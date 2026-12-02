import { colors, radius, spacing } from '@vibe/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { DetailScaffold, detailStyles } from '../../src/screens/DetailScaffold';
import { Button } from '../../src/ui/Button';
import { Text } from '../../src/ui/Text';

const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);

export default function OutfitDetail() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return (
    <DetailScaffold type="outfit" slug={slug} relatedTitle="You may also like">
      {(item) => {
        const outfit = item.outfit;
        if (!outfit) return null;
        return (
          <>
            {outfit.palette.length > 0 ? (
              <View style={detailStyles.card}>
                <Text variant="section">Palette</Text>
                <View style={detailStyles.wrap}>
                  {outfit.palette.map((c) => (
                    <View key={c} style={{ alignItems: 'center', gap: 4 }}>
                      <View
                        accessibilityLabel={`Color ${c}`}
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: isHex(c) ? c : colors.surfaceAlt,
                          borderWidth: 1,
                          borderColor: colors.border,
                        }}
                      />
                      <Text variant="caption" muted>
                        {c}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
            <View style={detailStyles.card}>
              <Text variant="section">The pieces</Text>
              {outfit.items.map((p) => (
                <View key={p.position} style={detailStyles.rowBetween}>
                  <Text style={{ flex: 1 }}>{p.name}</Text>
                  <View
                    style={{
                      backgroundColor: colors.tint.peach,
                      borderRadius: radius.pill,
                      paddingHorizontal: spacing.md,
                      paddingVertical: 2,
                    }}
                  >
                    <Text variant="caption">{p.kind}</Text>
                  </View>
                </View>
              ))}
            </View>
            {outfit.accessories.length > 0 ? (
              <View style={detailStyles.card}>
                <Text variant="label">Accessories</Text>
                <Text>{outfit.accessories.join(', ')}</Text>
              </View>
            ) : null}
            {outfit.stylingTip ? (
              <View style={[detailStyles.card, { backgroundColor: colors.tint.butter }]}>
                <Text variant="label">Styling tip</Text>
                <Text>{outfit.stylingTip}</Text>
              </View>
            ) : null}
            <Button
              title="Find poses for this look"
              variant="secondary"
              onPress={() => router.push({ pathname: '/explore', params: { type: 'pose' } })}
            />
          </>
        );
      }}
    </DetailScaffold>
  );
}
