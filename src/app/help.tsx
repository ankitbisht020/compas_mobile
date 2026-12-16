import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ErrorView, LoadingView } from '@/components/query-state';
import { TicketRow } from '@/components/support';
import { AppText, Button, ScreenHeader } from '@/components/ui';
import { Colors, Fonts, PagePadding, Radius } from '@/constants/theme';
import type { Faq } from '@/data/types';
import { showAlert } from '@/lib/dialog';
import { useCompany, useFaqs, useLegalDocuments, useSupportTickets } from '@/services/queries';
import { useApp } from '@/store/app-store';

/** Every word must appear in the question, the answer or the topic ("refund" finds all refund questions). */
function matches(faq: Faq, topic: string, words: string[]) {
  const text = `${topic} ${faq.q} ${faq.a}`.toLowerCase();
  return words.every((w) => text.includes(w));
}

export default function HelpScreen() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const faqs = useFaqs();
  const company = useCompany().data;
  const policies = useLegalDocuments().data ?? [];
  const signedIn = !!useApp().user;
  const tickets = useSupportTickets(signedIn).data ?? [];
  const policyTitle = (slug: string) => policies.find((p) => p.slug === slug)?.title;

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const groups = (faqs.data ?? []).map((g) => ({ ...g, items: g.items.filter((f) => matches(f, g.title, words)) })).filter(
    (g) => g.items.length > 0,
  );

  const email = () => {
    if (!company) return;
    const url = `mailto:${company.supportEmail}?subject=${encodeURIComponent(`Help with ${company.brand}`)}`;
    Linking.openURL(url).catch(() => showAlert('Email us', company.supportEmail));
  };
  const whatsapp = () => {
    if (company?.whatsapp) void Linking.openURL(`https://wa.me/${company.whatsapp}`);
  };

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <ScreenHeader title="Help and FAQs" />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={styles.search}>
          <Icon name="search" size={18} color={Colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search refunds, payments, pickup…"
            placeholderTextColor={Colors.textMuted}
            style={styles.searchInput}
            accessibilityLabel="Search help"
            returnKeyType="search"
          />
        </View>

        {faqs.isPending && <LoadingView />}
        {!faqs.isPending && !faqs.data && <ErrorView error={faqs.error} onRetry={() => void faqs.refetch()} />}

        {faqs.data && groups.length === 0 && (
          <AppText variant="bodySecondary" style={styles.noResults}>
            No answers match “{query.trim()}”. Try other words, or contact us below.
          </AppText>
        )}

        {groups.map((group) => (
          <View key={group.title} style={styles.group}>
            <AppText variant="caption" style={{ marginBottom: 4 }}>
              {group.title.toUpperCase()}
            </AppText>
            {group.items.map((faq) => {
              const expanded = open === faq.id || words.length > 0;
              return (
                <View key={faq.id} style={styles.faq}>
                  <Pressable
                    onPress={() => setOpen(open === faq.id ? null : faq.id)}
                    style={styles.question}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}>
                    <AppText variant="body" style={{ flex: 1, fontFamily: Fonts.semibold }}>
                      {faq.q}
                    </AppText>
                    <View style={expanded && { transform: [{ rotate: '180deg' }] }}>
                      <Icon name="chevron-down" size={18} color={Colors.textSecondary} />
                    </View>
                  </Pressable>
                  {expanded && (
                    <View style={styles.answer}>
                      <AppText variant="bodySecondary" style={{ lineHeight: 21 }}>
                        {faq.a}
                      </AppText>
                      {faq.policy && policyTitle(faq.policy) && (
                        <AppText
                          variant="link"
                          style={{ marginTop: 6 }}
                          onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: faq.policy! } })}>
                          Read the {policyTitle(faq.policy)!.toLowerCase()}
                        </AppText>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        ))}

        {tickets.length > 0 && (
          <View style={styles.group}>
            <AppText variant="caption" style={{ marginBottom: 4 }}>
              YOUR HELP REQUESTS
            </AppText>
            {tickets.map((t) => (
              <TicketRow key={t.id} ticket={t} />
            ))}
          </View>
        )}

        <View style={styles.contact}>
          <AppText variant="heading">Still need help?</AppText>
          <AppText variant="bodySecondary" style={{ marginTop: 4 }}>
            Message the Compass team from here. We reply in the app, usually within a working day.
          </AppText>
          <View style={{ gap: 10, marginTop: 14 }}>
            <Button title="Message Compass" icon="message" onPress={() => router.push('/support/new')} />
            {company && <Button title={`Email ${company.supportEmail}`} icon="mail" variant="outlineBlue" onPress={email} />}
            {company?.whatsapp && <Button title="Chat on WhatsApp" icon="message-square" variant="outline" onPress={whatsapp} />}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.white },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: PagePadding,
    marginTop: 8,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: Colors.mist,
  },
  searchInput: { flex: 1, fontFamily: Fonts.medium, fontSize: 14, color: Colors.text, padding: 0 },
  noResults: { paddingHorizontal: PagePadding, paddingTop: 24, textAlign: 'center' },
  group: { paddingHorizontal: PagePadding, paddingTop: 22 },
  faq: { borderBottomWidth: 1, borderBottomColor: Colors.divider },
  question: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  answer: { paddingBottom: 14, paddingRight: 24 },
  contact: {
    marginHorizontal: PagePadding,
    marginTop: 28,
    padding: 16,
    borderRadius: Radius.xl,
    backgroundColor: Colors.mist,
  },
});
