import { colors, spacing } from '@vibe/shared';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { formatSeconds } from '../../src/lib/format';
import { DetailScaffold, detailStyles } from '../../src/screens/DetailScaffold';
import { Button } from '../../src/ui/Button';
import { Icon } from '../../src/ui/Icon';
import { Text } from '../../src/ui/Text';
import { useToast } from '../../src/ui/Toast';

export default function ReelDetail() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const toast = useToast();
  const copy = async (text: string) => {
    await Clipboard.setStringAsync(text);
    toast('Copied');
  };
  return (
    <DetailScaffold type="reel" slug={slug} relatedTitle="More Reel ideas">
      {(item) => {
        const reel = item.reel;
        if (!reel) return null;
        return (
          <>
            <Text variant="label" muted>
              {reel.shots.length} shots · {formatSeconds(reel.totalDurationSec)}
            </Text>
            <View style={[detailStyles.card, { backgroundColor: colors.text }]}>
              <Text variant="caption" color={colors.section.highlight}>
                HOOK · first 2 seconds
              </Text>
              <Text variant="section" color={colors.onPrimary}>
                {reel.hook}
              </Text>
            </View>
            <View style={detailStyles.card}>
              <Text variant="section">Storyboard</Text>
              {reel.shots.map((s) => (
                <View key={s.position} style={{ flexDirection: 'row', gap: spacing.md }}>
                  <View style={{ width: 44, alignItems: 'center', gap: 2 }}>
                    <Text variant="label" color={colors.primary}>
                      {s.position}
                    </Text>
                    <Text variant="caption" muted>
                      {s.durationSec} s
                    </Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text>{s.description}</Text>
                    {[s.cameraAngle, s.movement, s.lighting].filter(Boolean).length ? (
                      <Text variant="caption" muted>
                        {[s.cameraAngle, s.movement, s.lighting].filter(Boolean).join(' · ')}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
            {reel.audioTip ? (
              <View style={[detailStyles.card, { backgroundColor: colors.tint.pink }]}>
                <Text variant="label">Audio</Text>
                <Text>{reel.audioTip}</Text>
              </View>
            ) : null}
            {reel.captions.map((c, i) => (
              <View key={i} style={detailStyles.card}>
                <View style={detailStyles.rowBetween}>
                  <Text variant="label">Caption{reel.captions.length > 1 ? ` ${i + 1}` : ''}</Text>
                  <Button
                    title="Copy"
                    variant="text"
                    icon={<Icon name="copy" size={18} color={colors.primary} />}
                    onPress={() => void copy(c)}
                  />
                </View>
                <Text>{c}</Text>
              </View>
            ))}
            {reel.hashtags.length > 0 ? (
              <View style={detailStyles.card}>
                <View style={detailStyles.rowBetween}>
                  <Text variant="label">Hashtags</Text>
                  <Button
                    title="Copy all"
                    variant="text"
                    onPress={() => void copy(reel.hashtags.join(' '))}
                  />
                </View>
                <Text color={colors.primary}>{reel.hashtags.join(' ')}</Text>
              </View>
            ) : null}
          </>
        );
      }}
    </DetailScaffold>
  );
}
