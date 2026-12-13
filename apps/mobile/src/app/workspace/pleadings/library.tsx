import { useMemo } from 'react';
import {
  View,
  Text,
  SectionList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { usePracticeAreas } from '../../../features/pleadings/hooks/use-pleadings';
import type { PracticeArea } from '../../../features/pleadings/types';

/** Drafting-skill library: every practice area, grouped, with skill counts. */
export default function SkillLibraryScreen() {
  const { data: catalog, isLoading, error, refetch } = usePracticeAreas();

  const sections = useMemo(
    () =>
      (catalog?.groups ?? [])
        .map((g) => ({
          key: g.key,
          title: g.label,
          data: (catalog?.areas ?? []).filter(
            (a) => a.group === g.key && a.templateCount > 0,
          ),
        }))
        .filter((s) => s.data.length > 0),
    [catalog],
  );

  return (
    <>
      <Stack.Screen options={{ title: 'Skill Library' }} />
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#1a56db" />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>Could not load practice areas.</Text>
          <TouchableOpacity onPress={() => void refetch()} style={styles.retry}>
            <Text style={styles.retryText}>Try again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <SectionList
          style={styles.container}
          contentContainerStyle={styles.content}
          sections={sections}
          keyExtractor={(item) => item.key}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Text style={styles.groupTitle}>{section.title}</Text>
          )}
          renderItem={({ item }) => <AreaRow area={item} />}
          ListHeaderComponent={
            <Text style={styles.intro}>
              Philippine pleadings, contracts, affidavits, letters, opinions and
              regulatory filings. Pick an area to see its skills.
            </Text>
          }
        />
      )}
    </>
  );
}

function AreaRow({ area }: { area: PracticeArea }) {
  return (
    <TouchableOpacity
      style={styles.row}
      activeOpacity={0.7}
      onPress={() =>
        router.push({ pathname: '/workspace/pleadings/create', params: { area: area.key } })
      }
      accessibilityRole="button"
      accessibilityLabel={`${area.label}, ${area.templateCount} skills`}
    >
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle}>{area.label}</Text>
        <Text style={styles.rowDesc} numberOfLines={2}>
          {area.description}
        </Text>
      </View>
      <View style={styles.count}>
        <Text style={styles.countText}>{area.templateCount}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  content: { padding: 16, gap: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  errorText: { fontSize: 14, color: '#6b7280' },
  retry: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: '#1a56db' },
  retryText: { color: '#fff', fontWeight: '600' },
  intro: { fontSize: 14, color: '#4b5563', lineHeight: 20, marginBottom: 4 },
  groupTitle: {
    marginTop: 12,
    marginBottom: 4,
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
  },
  rowBody: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15, fontWeight: '600', color: '#111827' },
  rowDesc: { fontSize: 12, color: '#6b7280', lineHeight: 17 },
  count: { minWidth: 28, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10, backgroundColor: '#e0e7ff', alignItems: 'center' },
  countText: { fontSize: 12, fontWeight: '700', color: '#3730a3' },
});
