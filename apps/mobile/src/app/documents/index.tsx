import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTabBarNav } from '@/features/navigation/use-tab-bar-nav';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Fab } from '@/components/ui/Fab';
import { useTabBarClearance } from '@/components/ui/TabBar';
import { LibraryScreen } from '@/components/screens/LibraryScreen';
import { useDocuments } from '@/features/documents/hooks/use-documents';
import {
  useFreemiumSurfaces,
  useSurfaceAccess,
} from '@/features/entitlements/use-freemium-surfaces';
import { useBarSubjects } from '@/features/study/hooks/use-bar-subjects';
import { useNetworkState } from '@/hooks/use-network-state';
import { useTheme } from '@/providers/theme-provider';
import type {
  LibraryItem,
  LibrarySection,
} from '@/components/screens/LibraryScreen';
import type { DocumentFilters, DocumentListItem } from '@/features/documents/types';
import {
  LIBRARY_COURTS,
  documentTypeLabel,
  libraryGroupByLabel,
  libraryGroupBySlug,
  libraryGroupsFor,
} from '@/features/documents/lib/library-groups';
import type { PhotoTone } from '@/lib/design-tokens';

const TONES: PhotoTone[] = ['warm', 'cool', 'sage', 'plum', 'sand', 'lime', 'ink'];

function toneFor(index: number): PhotoTone {
  return TONES[index % TONES.length] ?? 'warm';
}

function buildItems(docs: DocumentListItem[]): LibraryItem[] {
  return docs.map((doc, i) => ({
    id: doc.id,
    title: doc.title,
    subtitle: doc.citationText ?? doc.grNo ?? documentTypeLabel(doc.documentType),
    tone: toneFor(i),
  }));
}

export default function DocumentsRoute() {
  const navigate = useTabBarNav();
  const surfaces = useFreemiumSurfaces();
  const clearance = useTabBarClearance();
  const { theme } = useTheme();
  // Paid groups (decisions, bar Q&A) would list nothing for a preview-only
  // account, so they are not offered at all.
  const { entitled } = useSurfaceAccess();
  const groups = useMemo(() => libraryGroupsFor(entitled), [entitled]);
  const groupLabels = useMemo(() => groups.map((g) => g.label), [groups]);
  // `/documents?group=jurisprudence` (the Library hub tiles) preselects a chip.
  const { group } = useLocalSearchParams<{ group?: string }>();
  const [chosenFilter, setActiveFilter] = useState<string>(
    () => libraryGroupBySlug(typeof group === 'string' ? group : undefined)?.label ?? 'All',
  );
  const activeFilter = groupLabels.includes(chosenFilter) ? chosenFilter : 'All';
  const [searchQuery, setSearchQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [filterCourt, setFilterCourt] = useState<string>('');
  const [filterBarSubject, setFilterBarSubject] = useState<string>('');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const { isConnected } = useNetworkState();

  const filters: DocumentFilters = useMemo(() => {
    const types = libraryGroupByLabel(activeFilter)?.types ?? [];
    return {
      ...(types.length > 0 ? { documentTypes: types } : {}),
      ...(filterCourt ? { court: filterCourt } : {}),
      ...(filterBarSubject ? { barSubjectCode: filterBarSubject } : {}),
      ...(submittedQuery.trim() ? { query: submittedQuery.trim() } : {}),
      limit: 24,
    };
  }, [activeFilter, filterCourt, filterBarSubject, submittedQuery]);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useDocuments(filters);

  // Only subjects that tag at least one document: a chip that can only ever
  // return an empty list is a dead end.
  const { data: allBarSubjects } = useBarSubjects();
  const barSubjects = useMemo(
    () => (allBarSubjects ?? []).filter((s) => s.documentCount > 0),
    [allBarSubjects],
  );

  const advancedFilterCount = useMemo(() => {
    let count = 0;
    if (filterCourt) count++;
    if (filterBarSubject) count++;
    return count;
  }, [filterCourt, filterBarSubject]);

  const allDocuments = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data],
  );

  const sections = useMemo<LibrarySection[]>(() => {
    if (allDocuments.length === 0) return [];
    const groups = new Map<string, DocumentListItem[]>();
    for (const doc of allDocuments) {
      const arr = groups.get(doc.documentType) ?? [];
      arr.push(doc);
      groups.set(doc.documentType, arr);
    }
    return Array.from(groups.entries()).map(([type, docs]) => ({
      id: type,
      title: documentTypeLabel(type),
      // Every loaded row: "Load more" appends pages, so capping each section
      // hid everything past the first 8 of a type.
      items: buildItems(docs),
    }));
  }, [allDocuments]);

  const handlePressItem = useCallback((_sectionId: string, itemId: string) => {
    router.push(`/reader/${itemId}`);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleRefresh = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleClearAdvanced = useCallback(() => {
    setFilterCourt('');
    setFilterBarSubject('');
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      {!isConnected ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 20,
            backgroundColor: theme.accentSoft,
            paddingTop: 8,
            paddingBottom: 8,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 12, color: theme.ink }}>
            Offline — showing cached results
          </Text>
        </View>
      ) : null}
      <LibraryScreen
        filterCategories={groupLabels}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        featured={null}
        searchPlaceholder="Search titles of cases, statutes & issuances"
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => setSubmittedQuery(searchQuery)}
        onSearchClear={() => {
          setSearchQuery('');
          setSubmittedQuery('');
        }}
        sections={
          sections.length > 0
            ? sections
            : isLoading
            ? []
            : [
                {
                  id: 'empty',
                  title: 'No documents',
                  items: [],
                },
              ]
        }
        onPressItem={handlePressItem}
        onPressFilter={() => setFilterSheetOpen(true)}
        filterCount={advancedFilterCount}
        refreshing={isRefetching}
        onRefresh={handleRefresh}
        contentTopPadding={12}
        onTabPress={navigate}
      />
      {hasNextPage ? (
        <Pressable
          onPress={handleLoadMore}
          disabled={isFetchingNextPage}
          style={{
            position: 'absolute',
            bottom: clearance,
            left: 18,
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: theme.surface,
            borderWidth: 1,
            borderColor: theme.line,
          }}
        >
          {isFetchingNextPage ? (
            <ActivityIndicator size="small" color={theme.ink} />
          ) : (
            <Text style={{ fontFamily: 'Inter_500Medium', fontSize: 13, color: theme.ink }}>
              Load more
            </Text>
          )}
        </Pressable>
      ) : null}
      {/* The Scan FAB is the app's primary capture affordance and it is the one
          entry point into a paid feature that sits on a free screen. Removed
          outright when the account cannot scan — the Library itself stays open,
          because it is where the free statutory codals live. */}
      {surfaces.scan ? (
        <Fab onPress={() => router.push('/(tabs)/scan')} accessibilityLabel="Scan a document" />
      ) : null}

      {/* Advanced filter sheet — Court + Bar Subject. */}
      <Modal
        visible={filterSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterSheetOpen(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
          <View
            style={{
              backgroundColor: theme.bg,
              padding: 22,
              paddingBottom: 36,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              maxHeight: '80%',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: theme.serif, fontSize: 26, letterSpacing: -0.6, color: theme.ink }}>
                Filters
              </Text>
              {advancedFilterCount > 0 ? (
                <Pressable onPress={handleClearAdvanced}>
                  <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 13, color: theme.accent }}>
                    Clear all
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <ScrollView style={{ marginTop: 12 }} showsVerticalScrollIndicator={false}>
              <Text
                style={{
                  fontFamily: 'Inter_700Bold',
                  fontSize: 11,
                  letterSpacing: 0.6,
                  textTransform: 'uppercase',
                  color: theme.accent,
                  marginTop: 6,
                  marginBottom: 8,
                }}
              >
                Court
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {LIBRARY_COURTS.map((c) => (
                  <Chip
                    key={c.value}
                    label={c.label}
                    selected={filterCourt === c.value}
                    onPress={() => setFilterCourt(filterCourt === c.value ? '' : c.value)}
                  />
                ))}
              </View>

              {barSubjects.length > 0 ? (
                <>
                  <Text
                    style={{
                      fontFamily: 'Inter_700Bold',
                      fontSize: 11,
                      letterSpacing: 0.6,
                      textTransform: 'uppercase',
                      color: theme.accent,
                      marginTop: 22,
                      marginBottom: 8,
                    }}
                  >
                    Bar subject
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {barSubjects.map((s) => (
                      <Chip
                        key={s.code}
                        label={s.name}
                        selected={filterBarSubject === s.code}
                        onPress={() =>
                          setFilterBarSubject(filterBarSubject === s.code ? '' : s.code)
                        }
                      />
                    ))}
                  </View>
                </>
              ) : null}
            </ScrollView>

            <View style={{ height: 14 }} />
            <Button
              label="Apply filters"
              variant="primary"
              full
              onPress={() => setFilterSheetOpen(false)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
