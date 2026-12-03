import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  BUDGET_CATEGORIES,
  emptyBudgetCategories,
  fetchBudget,
  saveBudget,
  totalAllocated,
  type BudgetCategories,
  type BudgetCategory,
} from '../api/budget';
import { radii, shadows, spacing, typography, useAppTheme, type ThemeColors } from '../theme';

type Props = {
  /** Saved trip id (GUID). null until the trip is saved to the account. */
  tripId: string | null;
  /** The trip's plain total budget as entered on the planner. */
  totalBudget?: string | number | null;
  travelers?: number;
};

function money(value: number): string {
  return `$${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export function BudgetBreakdown({ tripId, totalBudget, travelers = 1 }: Props) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [categories, setCategories] = useState<BudgetCategories>(emptyBudgetCategories);
  const [loadedTripId, setLoadedTripId] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<BudgetCategory>('Transport');
  const [amount, setAmount] = useState('');
  const [perPerson, setPerPerson] = useState(false);

  useEffect(() => {
    if (!tripId) return;
    let cancelled = false;

    fetchBudget(tripId)
      .then((budget) => {
        if (cancelled) return;
        setCategories(budget.categories);
        setLoadedTripId(tripId);
        setLoadFailed(false);
        setError(null);
      })
      .catch(() => {
        if (cancelled) return;
        // Never treat a failed GET as loaded, so a stale full-set POST
        // can't overwrite this trip's stored allocation.
        setCategories(emptyBudgetCategories());
        setLoadedTripId(null);
        setLoadFailed(true);
        setError("Couldn't load the saved breakdown.");
      });

    return () => {
      cancelled = true;
    };
  }, [tripId, reloadKey]);

  const ready = Boolean(tripId) && tripId === loadedTripId && !loadFailed;
  const loading = Boolean(tripId) && !ready && !loadFailed;
  const visible = ready ? categories : emptyBudgetCategories();
  const allocated = totalAllocated(visible);

  const parsedTotal = Number(totalBudget);
  const budget = Number.isFinite(parsedTotal) && parsedTotal > 0 ? parsedTotal : null;
  const remaining = budget !== null ? budget - allocated : null;
  const usedPercent = budget !== null ? Math.min(100, Math.round((allocated / budget) * 100)) : 0;
  const over = remaining !== null && remaining < 0;

  const people = Math.max(1, Math.round(travelers || 1));
  const divisor = perPerson ? people : 1;

  const onAdd = async () => {
    if (!tripId || !ready) return;
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      // All six keys are sent; repeated entries in a category add up.
      const next: BudgetCategories = { ...visible, [category]: visible[category] + value };
      const saved = await saveBudget(tripId, next);
      setCategories(saved.categories);
      setAmount('');
    } catch {
      setError("Couldn't save this entry. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.card}>
      {people > 1 ? (
        <View style={styles.toggle}>
          {[
            { label: 'Total', value: false },
            { label: 'Per person', value: true },
          ].map((option) => (
            <Pressable
              key={option.label}
              accessibilityRole="button"
              accessibilityState={{ selected: perPerson === option.value }}
              style={[styles.toggleItem, perPerson === option.value && styles.toggleItemActive]}
              onPress={() => setPerPerson(option.value)}
            >
              <Text style={[styles.toggleText, perPerson === option.value && styles.toggleTextActive]}>
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.totalsRow}>
        <View>
          <Text style={styles.totalLabel}>{perPerson ? 'Budget per person' : 'Total budget'}</Text>
          <Text style={styles.totalValue}>{budget !== null ? money(budget / divisor) : '—'}</Text>
        </View>
        <View style={styles.alignRight}>
          <Text style={styles.totalLabel}>{perPerson ? 'Allocated per person' : 'Total allocated'}</Text>
          <Text style={[styles.totalValue, over && styles.overText]}>{money(allocated / divisor)}</Text>
        </View>
      </View>

      {budget !== null ? (
        <View style={styles.progressWrap}>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${usedPercent}%` },
                over && { backgroundColor: colors.danger },
              ]}
            />
          </View>
          <Text style={styles.progressCaption}>
            {over
              ? `${money(Math.abs(remaining ?? 0) / divisor)} over budget`
              : `${money((remaining ?? 0) / divisor)} left to allocate`}
            {` · ${usedPercent}% of total budget`}
          </Text>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.inlineRow}>
          <ActivityIndicator size="small" color={colors.brand} />
          <Text style={styles.hint}>Loading saved breakdown…</Text>
        </View>
      ) : null}

      {error ? (
        <View style={styles.inlineRow}>
          <Text style={styles.errorText}>{error}</Text>
          {loadFailed ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setError(null);
                setLoadFailed(false);
                setReloadKey((n) => n + 1);
              }}
            >
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={styles.chips}>
        {BUDGET_CATEGORIES.map((item) => {
          const value = visible[item];
          const share = allocated > 0 ? (value / allocated) * 100 : 0;
          const selected = category === item;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected, disabled: !ready || saving }}
              disabled={!ready || saving}
              onPress={() => setCategory(item)}
              style={[styles.chip, selected && styles.chipSelected, (!ready || saving) && styles.dim]}
            >
              <View style={styles.chipTop}>
                <Text style={styles.chipName}>{item}</Text>
                <Text style={styles.chipValue}>{money(value / divisor)}</Text>
              </View>
              <View style={styles.chipTrack}>
                <View style={[styles.chipFill, { width: `${share}%` }]} />
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.formRow}>
        <TextInput
          value={amount}
          onChangeText={setAmount}
          editable={ready && !saving}
          keyboardType="decimal-pad"
          placeholder={`Amount for ${category}`}
          placeholderTextColor={colors.faint}
          style={[styles.input, (!ready || saving) && styles.dim]}
        />
        <Pressable
          accessibilityRole="button"
          disabled={!ready || saving || !amount}
          onPress={onAdd}
          style={({ pressed }) => [
            styles.addButton,
            pressed && styles.addButtonPressed,
            (!ready || saving || !amount) && styles.dim,
          ]}
        >
          {saving ? (
            <ActivityIndicator size="small" color={colors.onBrand} />
          ) : (
            <Text style={styles.addButtonText}>Add</Text>
          )}
        </Pressable>
      </View>

      <Text style={styles.hint}>
        {!tripId
          ? 'Save this trip to your account to store its budget breakdown.'
          : !ready
            ? 'Adding entries unlocks once the saved breakdown loads.'
            : 'Entries in the same category add together. The total allocated is calculated on your device.'}
      </Text>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.lg,
      borderWidth: 1,
      borderColor: colors.lineSoft,
      marginHorizontal: spacing.screenX,
      marginBottom: spacing.xxl,
      ...shadows.soft,
    },
    toggle: {
      flexDirection: 'row',
      alignSelf: 'flex-end',
      backgroundColor: colors.canvas,
      borderRadius: radii.sm,
      borderWidth: 1,
      borderColor: colors.line,
      padding: 2,
      marginBottom: spacing.md,
    },
    toggleItem: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs + 2, borderRadius: radii.sm - 2 },
    toggleItemActive: { backgroundColor: colors.brand },
    toggleText: { ...typography.caption, color: colors.muted, fontWeight: '700' },
    toggleTextActive: { color: colors.onBrand },
    totalsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
    alignRight: { alignItems: 'flex-end' },
    totalLabel: { ...typography.caption, color: colors.muted, marginBottom: 2 },
    totalValue: { fontSize: 20, fontWeight: '800', color: colors.ink },
    overText: { color: colors.danger },
    progressWrap: { marginTop: spacing.md },
    progressTrack: { height: 8, borderRadius: radii.pill, backgroundColor: colors.lineSoft, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.brand },
    progressCaption: { ...typography.caption, color: colors.body, marginTop: spacing.xs + 2 },
    inlineRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm, flexWrap: 'wrap' },
    errorText: { ...typography.caption, color: colors.danger },
    retryText: { ...typography.label, color: colors.brandStrong, textDecorationLine: 'underline' },
    chips: { marginTop: spacing.lg, gap: spacing.sm },
    chip: {
      backgroundColor: colors.canvas,
      borderRadius: radii.md,
      borderWidth: 1,
      borderColor: colors.line,
      padding: spacing.md,
    },
    chipSelected: { borderColor: colors.brand, backgroundColor: colors.brand50 },
    chipTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
    chipName: { ...typography.label, color: colors.ink },
    chipValue: { ...typography.label, color: colors.ink, fontWeight: '700' },
    chipTrack: { height: 6, borderRadius: radii.pill, backgroundColor: colors.lineSoft, overflow: 'hidden' },
    chipFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.brand },
    formRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
    input: {
      flex: 1,
      backgroundColor: colors.canvas,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: radii.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: 12,
      fontSize: 16,
      color: colors.ink,
    },
    addButton: {
      minWidth: 72,
      borderRadius: radii.md,
      backgroundColor: colors.brand,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.lg,
    },
    addButtonPressed: { backgroundColor: colors.brandStrong },
    addButtonText: { ...typography.bodyStrong, color: colors.onBrand },
    dim: { opacity: 0.55 },
    hint: { ...typography.caption, color: colors.muted, marginTop: spacing.md },
  });
}
