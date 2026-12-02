import { colors } from '@vibe/shared';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { DetailScaffold, StepRow, detailStyles } from '../../src/screens/DetailScaffold';
import { Text } from '../../src/ui/Text';

export default function PoseDetail() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return (
    <DetailScaffold type="pose" slug={slug} relatedTitle="Similar poses">
      {(item) =>
        item.pose ? (
          <>
            <View style={detailStyles.card}>
              <Text variant="section">How to pose</Text>
              <StepRow n={1} title="Hands" body={item.pose.handsTip} color={colors.tint.lilac} />
              <StepRow n={2} title="Body" body={item.pose.bodyTip} color={colors.tint.pink} />
              <StepRow n={3} title="Gaze" body={item.pose.gazeTip} color={colors.tint.mint} />
              <StepRow n={4} title="Camera" body={item.pose.cameraTip} color={colors.tint.sky} />
            </View>
            {item.pose.extraTips.length > 0 ? (
              <View style={[detailStyles.card, { backgroundColor: colors.tint.butter }]}>
                <Text variant="label">Tip</Text>
                {item.pose.extraTips.map((t) => (
                  <Text key={t}>• {t}</Text>
                ))}
              </View>
            ) : null}
          </>
        ) : null
      }
    </DetailScaffold>
  );
}
