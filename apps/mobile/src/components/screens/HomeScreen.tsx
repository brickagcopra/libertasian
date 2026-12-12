import type { ComponentProps } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderAmbient } from '@/components/ui/HeaderAmbient';
import { TabBar, useTabBarClearance, type TabBarItemId } from '@/components/ui/TabBar';
import { topInsetPadding } from '@/lib/safe-area';
import { useTheme } from '@/providers/theme-provider';

export interface HomeFeedItem {
  id: string;
  category: string;
  headline: string;
  minutes: number;
  byline?: string;
}

export interface HomeSubjectChip {
  code: string;
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
}

export interface HomeScreenProps {
  greetingDate?: string;
  greetingName?: string;
  greetingFollowup?: string;
  /** Today's brief card. */
  brief?: { eyebrow: string; title: string; onRead?: () => void; onSkip?: () => void };
  /**
   * Current study streak in days (from `/study/stats`). The strip renders
   * ONLY when this is set — there is no placeholder value, so a signed-out
   * or still-loading screen shows no streak rather than a made-up one.
   */
  streakDays?: number;
  /** Longest streak in days, shown as "Best" beside the current one. */
  streakBest?: number;
  /** 7 booleans (last week of study days, oldest → newest). Dots render only when set. */
  streakWeek?: boolean[];
  /** Cards in the "For you" feed. */
  feed?: HomeFeedItem[];
  onSeeAllFeed?: () => void;
  onPressFeedItem?: (id: string) => void;
  onProfilePress?: () => void;
  /** Tapping the search bar affordance (navigates to the Search tab). */
  onSearchPress?: () => void;
  /** Primary CTA, "What is your legal concern?" — opens Ask mode (AI answer). */
  onAskPress?: () => void;
  /** Subject chips under the CTA. Rendered only when `onSubjectPress` is set. */
  subjects?: readonly HomeSubjectChip[];
  onSubjectPress?: (code: string) => void;
  /**
   * Opens Deep Research. The card renders ONLY when this is set — the route
   * omits it when the surface is hidden for this account, so a hidden feature
   * leaves no card behind.
   */
  onDeepResearchPress?: () => void;
  /** Active tab id passed to the design's bottom TabBar. */
  activeTab?: TabBarItemId;
  onTabPress?: (id: TabBarItemId) => void;
}

const DEFAULT_FEED: HomeFeedItem[] = [
  {
    id: 'a',
    category: 'Contracts',
    headline: "The promise that wasn't: a guide to consideration",
    minutes: 6,
    byline: 'By Prof. Andrade',
  },
  {
    id: 'b',
    category: 'Con Law',
    headline: 'How the Fourth Amendment meets your phone',
    minutes: 9,
    byline: 'By Prof. Andrade',
  },
];

export function HomeScreen({
  greetingDate = 'Tuesday, May 6',
  greetingName = 'Hi there.',
  greetingFollowup = 'Ready?',
  brief = {
    eyebrow: "Today's brief · 4 min",
    title: 'When does a tweet become a contract?',
  },
  streakDays,
  streakBest,
  streakWeek,
  feed = DEFAULT_FEED,
  onSeeAllFeed,
  onPressFeedItem,
  onProfilePress,
  onSearchPress,
  onAskPress,
  subjects = [],
  onSubjectPress,
  onDeepResearchPress,
  activeTab = 'home',
  onTabPress,
}: HomeScreenProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <HeaderAmbient />
      <ScrollView
        contentContainerStyle={{
          paddingTop: topInsetPadding(insets, 60),
          paddingBottom: clearance,
          paddingHorizontal: 18,
        }}
      >
        {/* Greeting + avatar */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 15, color: theme.inkSoft }}>
              {greetingDate}
            </Text>
            <Text
              style={{
                fontFamily: theme.serif,
                fontSize: 28,
                lineHeight: 30.8,
                letterSpacing: -0.6,
                color: theme.ink,
              }}
            >
              {greetingName}{' '}
              <Text style={{ color: theme.inkFaint }}>{greetingFollowup}</Text>
            </Text>
          </View>
          <Pressable onPress={onProfilePress} accessibilityLabel="Open profile">
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 21,
                borderWidth: 2,
                borderColor: theme.surface,
                overflow: 'hidden',
              }}
            >
              <LinearGradient
                colors={[theme.accent, theme.pillBg]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ width: '100%', height: '100%' }}
              />
            </View>
          </Pressable>
        </View>

        <View style={{ height: 18 }} />

        {/* Primary CTA — leads into Ask mode, where a question gets an AI answer */}
        <Pressable
          onPress={onAskPress}
          accessibilityRole="button"
          accessibilityLabel="What is your legal concern? Ask a question"
          testID="home-ask-cta"
          style={{
            backgroundColor: theme.accent,
            borderRadius: 20,
            paddingHorizontal: 18,
            paddingVertical: 18,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              backgroundColor: 'rgba(255,255,255,0.18)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={24} color={theme.accentInk} />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontFamily: theme.serif,
                fontSize: 22,
                lineHeight: 26,
                letterSpacing: -0.4,
                color: theme.accentInk,
              }}
            >
              What is your legal concern?
            </Text>
            <Text
              style={{
                fontFamily: 'Inter_400Regular',
                fontSize: 15,
                lineHeight: 20,
                color: theme.accentInk,
                opacity: 0.85,
                marginTop: 4,
              }}
            >
              Ask in plain words. Answers cite Philippine law and jurisprudence.
            </Text>
          </View>
          <Ionicons name="arrow-forward" size={22} color={theme.accentInk} />
        </Pressable>

        {onSubjectPress && subjects.length > 0 ? (
          <>
            <View style={{ height: 18 }} />
            <Text
              style={{
                fontFamily: 'Inter_700Bold',
                fontSize: 12,
                letterSpacing: 0.8,
                textTransform: 'uppercase',
                color: theme.inkSoft,
                marginBottom: 10,
              }}
            >
              Or start with a subject
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }} testID="home-subject-chips">
              {subjects.map((subject) => (
                <Pressable
                  key={subject.code}
                  onPress={() => onSubjectPress(subject.code)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ask about ${subject.label}`}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    minHeight: 44,
                    backgroundColor: theme.surface,
                    borderWidth: 1,
                    borderColor: theme.line,
                    borderRadius: 22,
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                  }}
                >
                  <Ionicons name={subject.icon} size={18} color={theme.accent} />
                  <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 15, color: theme.ink }}>
                    {subject.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        <View style={{ height: 14 }} />

        {/* Secondary: keyword search — navigation affordance, not a live input */}
        <Pressable
          onPress={onSearchPress}
          accessibilityRole="button"
          accessibilityLabel="Search cases, codals, digests"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            minHeight: 50,
            backgroundColor: theme.surface,
            borderWidth: 1,
            borderColor: theme.line,
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingVertical: 13,
          }}
        >
          <Ionicons name="search-outline" size={20} color={theme.inkFaint} />
          <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 16, color: theme.inkSoft }}>
            Search cases, codals, digests…
          </Text>
        </Pressable>

        <View style={{ height: 22 }} />

        {/* Daily brief card */}
        <View
          style={{
            backgroundColor: theme.pillBg,
            borderRadius: 22,
            padding: 18,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          <View
            style={{
              position: 'absolute',
              right: -20,
              top: -20,
              width: 130,
              height: 130,
              borderRadius: 65,
              backgroundColor: theme.accent,
              opacity: 0.95,
            }}
          />
          <View>
            <Text
              style={{
                fontFamily: 'Inter_600SemiBold',
                fontSize: 12,
                letterSpacing: 1,
                textTransform: 'uppercase',
                color: theme.pillInk,
                opacity: 0.7,
              }}
            >
              {brief.eyebrow}
            </Text>
            <Text
              style={{
                fontFamily: theme.serif,
                fontSize: 26,
                lineHeight: 29,
                letterSpacing: -0.6,
                color: theme.pillInk,
                marginTop: 6,
                maxWidth: 240,
              }}
            >
              {brief.title}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              <Pressable
                onPress={brief.onRead}
                style={{
                  backgroundColor: theme.accent,
                  paddingVertical: 11,
                  paddingHorizontal: 18,
                  borderRadius: 10,
                }}
              >
                <Text
                  style={{
                    color: theme.accentInk,
                    fontFamily: 'Inter_600SemiBold',
                    fontSize: 15,
                  }}
                >
                  Read brief →
                </Text>
              </Pressable>
              {brief.onSkip ? (
              <Pressable
                onPress={brief.onSkip}
                style={{
                  paddingVertical: 11,
                  paddingHorizontal: 16,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.18)',
                }}
              >
                <Text
                  style={{
                    color: theme.pillInk,
                    fontFamily: 'Inter_500Medium',
                    fontSize: 15,
                  }}
                >
                  Skip
                </Text>
              </Pressable>
              ) : null}
            </View>
          </View>
        </View>

        {onDeepResearchPress ? (
          <>
            <View style={{ height: 14 }} />
            <Pressable
              onPress={onDeepResearchPress}
              accessibilityRole="button"
              accessibilityLabel="Deep Research — verified multi-source answers"
              testID="home-deep-research-card"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                backgroundColor: theme.surface,
                borderWidth: 1,
                borderColor: theme.line,
                borderRadius: 18,
                padding: 16,
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: theme.accentSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="layers-outline" size={20} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: theme.serif, fontSize: 20, color: theme.ink }}>
                  Deep Research
                </Text>
                <Text
                  style={{
                    fontFamily: 'Inter_400Regular',
                    fontSize: 15,
                    color: theme.inkSoft,
                    marginTop: 2,
                  }}
                >
                  Verified multi-source answers
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.inkFaint} />
            </Pressable>
          </>
        ) : null}

        <View style={{ height: 22 }} />

        {/* Streak strip */}
        {streakDays !== undefined ? (
        <View
          style={{
            backgroundColor: theme.surface,
            borderRadius: 16,
            padding: 14,
            borderWidth: 1,
            borderColor: theme.line,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View>
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: theme.inkSoft }}>
              Study streak
            </Text>
            <Text style={{ fontFamily: theme.serif, fontSize: 22, color: theme.ink }}>
              {streakDays} {streakDays === 1 ? 'day' : 'days'}
              {streakDays > 0 ? <Text style={{ color: theme.accent }}> 🔥</Text> : null}
            </Text>
          </View>
          {streakBest !== undefined && !streakWeek ? (
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: theme.inkSoft }}>
              Best: {streakBest} {streakBest === 1 ? 'day' : 'days'}
            </Text>
          ) : null}
          {streakWeek ? (
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {streakWeek.map((on, i) => (
              <View
                key={i}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 5,
                  backgroundColor: on ? theme.accent : theme.surfaceMuted,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {on ? (
                  <Text
                    style={{
                      color: theme.accentInk,
                      fontSize: 9,
                      fontFamily: 'Inter_700Bold',
                    }}
                  >
                    ✓
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
          ) : null}
        </View>
        ) : null}

        <View style={{ height: 24 }} />

        {/* For you section */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
          }}
        >
          <Text
            style={{
              fontFamily: theme.serif,
              fontSize: 24,
              letterSpacing: -0.4,
              color: theme.ink,
            }}
          >
            For you
          </Text>
          <Pressable onPress={onSeeAllFeed}>
            <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 15, color: theme.inkSoft }}>
              See all
            </Text>
          </Pressable>
        </View>

        <View style={{ gap: 14 }}>
          {feed.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => onPressFeedItem?.(item.id)}
              style={{
                backgroundColor: theme.pillBg,
                borderRadius: 22,
                padding: 18,
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              <View
                style={{
                  position: 'absolute',
                  right: -20,
                  top: -20,
                  width: 130,
                  height: 130,
                  borderRadius: 65,
                  backgroundColor: theme.accent,
                  opacity: 0.95,
                }}
              />
              <View>
                <View
                  style={{
                    alignSelf: 'flex-start',
                    backgroundColor: theme.accent,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 8,
                  }}
                >
                  <Text
                    style={{
                      color: theme.accentInk,
                      fontFamily: 'Inter_700Bold',
                      fontSize: 12,
                      letterSpacing: 0.4,
                      textTransform: 'uppercase',
                    }}
                  >
                    {item.category}
                  </Text>
                </View>
                <Text
                  style={{
                    fontFamily: theme.serif,
                    fontSize: 21,
                    lineHeight: 24.5,
                    letterSpacing: -0.3,
                    color: theme.pillInk,
                    marginTop: 10,
                    maxWidth: 240,
                  }}
                >
                  {item.headline}
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    marginTop: 10,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: 'Inter_400Regular',
                      fontSize: 14,
                      color: theme.pillInk,
                      opacity: 0.7,
                    }}
                  >
                    {item.minutes} min read
                  </Text>
                  {item.byline ? (
                    <>
                      <Text style={{ color: theme.pillInk, opacity: 0.7, fontSize: 14 }}>·</Text>
                      <Text
                        style={{
                          fontFamily: 'Inter_400Regular',
                          fontSize: 14,
                          color: theme.pillInk,
                          opacity: 0.7,
                        }}
                      >
                        {item.byline}
                      </Text>
                    </>
                  ) : null}
                </View>
                <View style={{ flexDirection: 'row', marginTop: 14 }}>
                  <Pressable
                    onPress={() => onPressFeedItem?.(item.id)}
                    style={{
                      backgroundColor: theme.accent,
                      paddingVertical: 11,
                      paddingHorizontal: 18,
                      borderRadius: 10,
                    }}
                  >
                    <Text
                      style={{
                        color: theme.accentInk,
                        fontFamily: 'Inter_600SemiBold',
                        fontSize: 15,
                      }}
                    >
                      Read →
                    </Text>
                  </Pressable>
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      <TabBar active={activeTab} onPress={onTabPress} />
    </View>
  );
}
