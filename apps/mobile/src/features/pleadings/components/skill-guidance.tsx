import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { PleadingTemplateJson } from '../types';

/**
 * A drafting skill's controlling law and verify-before-filing checklist,
 * collapsible. Renders nothing when the template carries neither.
 */
export function SkillGuidance({
  templateJson,
  defaultOpen = false,
}: {
  templateJson: PleadingTemplateJson;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const authorities = templateJson.authorities ?? [];
  const checklist = templateJson.verifyChecklist ?? [];
  if (authorities.length === 0 && checklist.length === 0) return null;

  return (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel="Controlling law and verify-before-filing checklist"
      >
        <Ionicons name="shield-checkmark-outline" size={16} color="#92400e" />
        <Text style={styles.headerText}>Controlling law &amp; checklist</Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color="#92400e" />
      </TouchableOpacity>

      {open && (
        <View style={styles.body}>
          {authorities.length > 0 && (
            <View>
              <Text style={styles.label}>CONTROLLING LAW</Text>
              {authorities.map((a) => (
                <Text key={a} style={styles.item}>
                  • {a}
                </Text>
              ))}
            </View>
          )}
          {checklist.length > 0 && (
            <View>
              <Text style={styles.label}>VERIFY BEFORE FILING OR SIGNING</Text>
              {checklist.map((c) => (
                <View key={c} style={styles.checkRow}>
                  <Ionicons name="square-outline" size={14} color="#92400e" />
                  <Text style={styles.checkText}>{c}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fffbeb',
    borderColor: '#fde68a',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerText: { flex: 1, fontSize: 14, fontWeight: '600', color: '#78350f' },
  body: { marginTop: 10, gap: 12 },
  label: { fontSize: 11, fontWeight: '700', color: '#92400e', letterSpacing: 0.5, marginBottom: 4 },
  item: { fontSize: 13, color: '#78350f', lineHeight: 19 },
  checkRow: { flexDirection: 'row', gap: 6, alignItems: 'flex-start', marginBottom: 4 },
  checkText: { flex: 1, fontSize: 13, color: '#78350f', lineHeight: 19 },
});
