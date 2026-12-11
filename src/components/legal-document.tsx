import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { IconName } from '@/components/icon';
import { MenuItem, MenuSection } from '@/components/menu';
import { ErrorView, LoadingView } from '@/components/query-state';
import { AppText } from '@/components/ui';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import type { LegalBlock, LegalDocument } from '@/data/types';
import { formatIsoDay, parseDate } from '@/lib/format';
import { useLegalDocuments } from '@/services/queries';

const ICONS: Record<string, IconName> = { terms: 'shield', privacy: 'lock', cancellation: 'timer', payments: 'card' };

/** The policies in force, as menu rows that open each one. `detailed` adds icons and summaries. */
export function PolicyMenu({ title, detailed = false }: { title?: string; detailed?: boolean }) {
  const query = useLegalDocuments();
  if (query.isPending) return <LoadingView />;
  if (!query.data) return <ErrorView error={query.error} onRetry={() => void query.refetch()} />;
  return (
    <MenuSection title={title}>
      {query.data.map((doc) => (
        <MenuItem
          key={doc.slug}
          icon={detailed ? (ICONS[doc.slug] ?? 'shield') : undefined}
          label={doc.title}
          detail={detailed ? doc.summary : undefined}
          onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: doc.slug } })}
        />
      ))}
    </MenuSection>
  );
}

/** One policy: date it took effect, summary, numbered sections and links to the others. */
export function LegalDocumentBody({ doc }: { doc: LegalDocument }) {
  const others = (useLegalDocuments().data ?? []).filter((d) => d.slug !== doc.slug);
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <AppText variant="small">
        Last updated {formatIsoDay(doc.effectiveFrom)} {parseDate(doc.effectiveFrom).getFullYear()}
      </AppText>
      <View style={styles.summary}>
        <AppText variant="body">{doc.summary}</AppText>
      </View>

      {doc.sections.map((section, i) => (
        <View key={section.heading} style={styles.section}>
          <AppText variant="subheading" accessibilityRole="header">
            {i + 1}. {section.heading}
          </AppText>
          {section.blocks.map((block, j) => (
            <Block key={j} block={block} />
          ))}
        </View>
      ))}

      {others.length > 0 && (
        <View style={styles.related}>
          <AppText variant="caption">RELATED POLICIES</AppText>
          {others.map((other) => (
            <AppText
              key={other.slug}
              variant="link"
              onPress={() => router.replace({ pathname: '/legal/[doc]', params: { doc: other.slug } })}
              style={{ paddingVertical: 6 }}>
              {other.title}
            </AppText>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function Block({ block }: { block: LegalBlock }) {
  if (typeof block === 'string') {
    return <AppText variant="body" style={styles.paragraph}>{block}</AppText>;
  }
  return (
    <View style={styles.list}>
      {block.map((item) => (
        <View key={item} style={styles.listItem}>
          <AppText variant="body" style={styles.bullet}>
            •
          </AppText>
          <AppText variant="body" style={[styles.paragraph, { flex: 1, marginTop: 0 }]}>
            {item}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: PagePadding, paddingTop: 8, paddingBottom: 40 },
  summary: { backgroundColor: Colors.mist, borderRadius: Radius.lg, padding: 14, marginTop: 12 },
  section: { marginTop: 22 },
  paragraph: { marginTop: 8, lineHeight: 21, color: Colors.text },
  list: { marginTop: 8, gap: 8 },
  listItem: { flexDirection: 'row', gap: 8 },
  bullet: { fontFamily: Fonts.bold, color: Colors.textSecondary, lineHeight: 21 },
  related: { marginTop: 32, paddingTop: 16, borderTopWidth: 1, borderTopColor: Colors.divider, gap: 2 },
});
