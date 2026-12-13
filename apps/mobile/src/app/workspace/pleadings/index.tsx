import { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  usePleadings,
  useDeletePleading,
} from '../../../features/pleadings/hooks/use-pleadings';
import { PLEADING_CATEGORY_LABELS } from '../../../features/pleadings/types';
import type { PleadingListItem } from '../../../features/pleadings/types';

const STATUS_OPTIONS: { label: string; value: string }[] = [
  { label: 'All', value: '' },
  { label: 'Completed', value: 'completed' },
  { label: 'Generating', value: 'generating' },
  { label: 'Pending', value: 'pending' },
  { label: 'Failed', value: 'failed' },
];

const CATEGORY_OPTIONS: { label: string; value: string }[] = [
  { label: 'All Types', value: '' },
  ...Object.entries(PLEADING_CATEGORY_LABELS)
    .filter(([value]) => value !== 'other')
    .map(([value, label]) => ({ label, value })),
];

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  pending: { bg: '#fef3c7', text: '#92400e' },
  generating: { bg: '#dbeafe', text: '#1e40af' },
  completed: { bg: '#d1fae5', text: '#065f46' },
  failed: { bg: '#fecaca', text: '#991b1b' },
};

const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  motion: { bg: '#e0e7ff', text: '#3730a3' },
  complaint: { bg: '#fce7f3', text: '#9d174d' },
  petition: { bg: '#dbeafe', text: '#1e40af' },
  answer: { bg: '#d1fae5', text: '#065f46' },
  memorandum: { bg: '#fef3c7', text: '#92400e' },
  appeal: { bg: '#ede9fe', text: '#5b21b6' },
  contract: { bg: '#ccfbf1', text: '#115e59' },
  affidavit: { bg: '#fee2e2', text: '#991b1b' },
  letter: { bg: '#e0f2fe', text: '#075985' },
  opinion: { bg: '#fef9c3', text: '#854d0e' },
  corporate_document: { bg: '#f3e8ff', text: '#6b21a8' },
  regulatory_filing: { bg: '#ffedd5', text: '#9a3412' },
  policy: { bg: '#ecfccb', text: '#3f6212' },
  other: { bg: '#f3f4f6', text: '#6b7280' },
};

function PleadingCard({
  item,
  onDelete,
}: {
  item: PleadingListItem;
  onDelete: (id: string) => void;
}) {
  const categoryLabel =
    PLEADING_CATEGORY_LABELS[item.template.category] ??
    item.template.category;
  const statusColor = STATUS_COLORS[item.status] ?? {
    bg: '#f3f4f6',
    text: '#6b7280',
  };
  const categoryColor = CATEGORY_COLORS[item.template.category] ?? {
    bg: '#f3f4f6',
    text: '#6b7280',
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/workspace/pleadings/${item.id}`)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: categoryColor.bg }]}>
            <Text style={[styles.badgeText, { color: categoryColor.text }]}>
              {categoryLabel}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: statusColor.bg }]}>
            <Text style={[styles.badgeText, { color: statusColor.text }]}>
              {item.status}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => onDelete(item.id)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="trash-outline" size={16} color="#9ca3af" />
        </TouchableOpacity>
      </View>

      <Text style={styles.cardTitle} numberOfLines={2}>
        {item.template.name}
      </Text>

      <View style={styles.cardFooter}>
        {item.matter ? (
          <View style={styles.matterLink}>
            <Ionicons name="folder-outline" size={11} color="#1a56db" />
            <Text style={styles.matterLinkText} numberOfLines={1}>
              {item.matter.title}
            </Text>
          </View>
        ) : (
          <View />
        )}
        <Text style={styles.footerText}>
          {new Date(item.createdAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </Text>
      </View>

      {item.status === 'generating' && (
        <View style={styles.generatingRow}>
          <ActivityIndicator size="small" color="#1a56db" />
          <Text style={styles.generatingText}>Generating draft...</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function PleadingsListScreen() {
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const { data, isLoading, isFetching, refetch } = usePleadings({
    limit: 30,
    status: statusFilter || undefined,
    category: categoryFilter || undefined,
  });
  const deletePleading = useDeletePleading();

  const handleDelete = useCallback(
    (id: string) => {
      Alert.alert(
        'Delete Draft',
        'Are you sure you want to delete this draft?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => deletePleading.mutate(id),
          },
        ],
      );
    },
    [deletePleading],
  );

  const renderItem = useCallback(
    ({ item }: { item: PleadingListItem }) => (
      <PleadingCard item={item} onDelete={handleDelete} />
    ),
    [handleDelete],
  );

  const keyExtractor = useCallback(
    (item: PleadingListItem) => item.id,
    [],
  );

  const pleadings = data?.data ?? [];

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Drafting Skills',
          headerRight: () => (
            <TouchableOpacity
              onPress={() =>
                router.push('/workspace/pleadings/create')
              }
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="add-circle-outline" size={26} color="#1a56db" />
            </TouchableOpacity>
          ),
        }}
      />
      <View style={styles.container}>
        {/* Skill library entry */}
        <TouchableOpacity
          style={styles.libraryCard}
          onPress={() => router.push('/workspace/pleadings/library')}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Browse the skill library by practice area"
        >
          <Ionicons name="library-outline" size={22} color="#1a56db" />
          <View style={styles.libraryBody}>
            <Text style={styles.libraryTitle}>Skill Library</Text>
            <Text style={styles.libraryText}>
              Browse drafting skills across 15 Philippine practice areas
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
        </TouchableOpacity>

        {/* Status Filter */}
        <View style={styles.filterRow}>
          {STATUS_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[
                styles.filterChip,
                statusFilter === opt.value && styles.filterChipActive,
              ]}
              onPress={() => setStatusFilter(opt.value)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  statusFilter === opt.value && styles.filterChipTextActive,
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Category Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScrollView}
          contentContainerStyle={styles.chipScroll}
        >
          {CATEGORY_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.value}
              style={[
                styles.filterChip,
                categoryFilter === opt.value && styles.filterChipActive,
              ]}
              onPress={() => setCategoryFilter(opt.value)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  categoryFilter === opt.value && styles.filterChipTextActive,
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* List */}
        {isLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color="#1a56db" />
          </View>
        ) : pleadings.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="create-outline" size={48} color="#d1d5db" />
            <Text style={styles.emptyTitle}>No drafts yet</Text>
            <Text style={styles.emptyText}>
              Draft Philippine pleadings, contracts and filings with AI
              assistance, across 15 practice areas
            </Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() =>
                router.push('/workspace/pleadings/create')
              }
            >
              <Text style={styles.emptyButtonText}>New Draft</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={pleadings}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={isFetching && !isLoading}
                onRefresh={() => void refetch()}
                colors={['#1a56db']}
              />
            }
          />
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  loadingState: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  libraryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    margin: 12,
    marginBottom: 4,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  libraryBody: { flex: 1, gap: 2 },
  libraryTitle: { fontSize: 15, fontWeight: '600', color: '#1e3a8a' },
  libraryText: { fontSize: 12, color: '#1e40af' },

  chipScrollView: { flexGrow: 0 },
  chipScroll: { paddingHorizontal: 12, paddingVertical: 4, gap: 6 },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 4,
    gap: 6,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  filterChipActive: {
    backgroundColor: '#1a56db',
    borderColor: '#1a56db',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },
  filterChipTextActive: { color: '#fff' },

  listContent: { padding: 12, paddingTop: 8, gap: 10 },

  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    lineHeight: 20,
    marginBottom: 8,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e5e7eb',
    paddingTop: 8,
    marginTop: 4,
  },
  matterLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    flex: 1,
  },
  matterLinkText: {
    fontSize: 11,
    color: '#1a56db',
    fontWeight: '500',
    flex: 1,
  },
  footerText: { fontSize: 11, color: '#9ca3af' },
  generatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#e5e7eb',
  },
  generatingText: {
    fontSize: 12,
    color: '#1a56db',
    fontWeight: '500',
  },

  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  emptyButton: {
    marginTop: 16,
    backgroundColor: '#1a56db',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});
