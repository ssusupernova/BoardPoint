import { ErrorBanner } from "@/components/auth/ErrorBanner/ErrorBanner";
import { BoardPointLogo } from "@/components/common/BoardPointLogo";
import {
  GlassBackground,
  GlassCard,
  GlassIconButton,
  StepProgressIndicator,
} from "@/components/glass";
import { SaveConfirmationModal } from "@/components/renter/SaveConfirmationModal/SaveConfirmationModal";
import { EssentialsSection } from "@/components/renter/sections/EssentialsSection/EssentialsSection";
import { LocationSection } from "@/components/renter/sections/LocationSection/LocationSection";
import { PreferencesSection } from "@/components/renter/sections/PreferencesSection/PreferencesSection";
import { PrimaryButton } from "@/components/ui/PrimaryButton/PrimaryButton";
import { routes } from "@/routes";
import { useAuthSession } from "@/services/auth";
import {
  AMENITY_OPTIONS,
  HOUSE_RULE_OPTIONS,
  NICE_TO_HAVE_OPTIONS,
  OCCUPANT_OPTIONS,
  ROOM_TYPE_OPTIONS,
  createDefaultForm,
  hasErrors,
  loadChecklist,
  optionLabel,
  saveChecklist,
  toChecklist,
  toForm,
  validateChecklist,
  type ChecklistErrors,
  type ChecklistForm,
} from "@/services/checklist";
import {
  DAPITAN_CENTER,
  DAPITAN_OUTSIDE_MESSAGE,
  findNearestDapitanLocation,
  findVerifiedDapitanLocationByLabel,
  isWithinDapitanBoundary,
} from "@/services/dapitanGeography";
import { formatDisplayDate, formatNumber } from "@/utils/date";
import { toErrorMessage } from "@/utils/errors";
import { goBackOr } from "@/utils/navigation";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { styles } from "./PreferencesScreen.styles";

const STEPS = ["Location", "Budget & Room", "Preferences", "Review"] as const;

const STEP_COPY: readonly { title: string; subtitle: string }[] = [
  {
    title: "Where would you like to live?",
    subtitle:
      "Pick a verified area in Dapitan City and set your commute radius.",
  },
  {
    title: "Find a room that fits your budget",
    subtitle: "Tell us what you can spend and how you prefer to live.",
  },
  {
    title: "Amenities and house rules",
    subtitle:
      "Toggle the essentials and lifestyle guidelines that matter most.",
  },
  {
    title: "You're almost ready",
    subtitle: "Review your preferences before we find rooms for you.",
  },
];

const STEP_ERROR_KEYS: Record<number, (keyof ChecklistErrors)[]> = {
  0: ["originLabel", "radiusKm"],
  1: ["minRent", "maxRent", "roomType", "occupants", "moveInDate"],
};

function labelsFor(
  options: { id: string; label: string }[],
  ids: string[],
): string {
  const names = ids
    .map((id) => optionLabel(options, id))
    .filter((name): name is string => Boolean(name));
  return names.length > 0 ? names.join(", ") : "None selected";
}

export default function PreferencesScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useAuthSession();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<ChecklistForm>(() => {
    const initial = createDefaultForm();
    const nearest = findNearestDapitanLocation(DAPITAN_CENTER);
    return {
      ...initial,
      originLabel: nearest ? nearest.location.label : "",
      originPoint: DAPITAN_CENTER,
    };
  });
  const [errors, setErrors] = useState<ChecklistErrors>({});
  const [boundaryError, setBoundaryError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedVisible, setSavedVisible] = useState(false);

  const scrollRef = useRef<ScrollViewInstance>(null);
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void loadChecklist(userId).then((saved) => {
      if (cancelled || !saved) return;
      const loadedForm = toForm(saved);
      if (
        loadedForm.originPoint &&
        !isWithinDapitanBoundary(loadedForm.originPoint)
      ) {
        setBoundaryError(DAPITAN_OUTSIDE_MESSAGE);
      }
      setForm(loadedForm);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const onPatch = (patch: Partial<ChecklistForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    setSubmitError(null);
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch) as (keyof ChecklistErrors)[]) {
        delete next[key];
      }
      return next;
    });
  };

  const scrollTop = () => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    });
  };

  const validateStep = (targetStep: number): boolean => {
    const allErrors = validateChecklist(form);
    const keys = STEP_ERROR_KEYS[targetStep] ?? [];
    const scoped: ChecklistErrors = {};
    for (const key of keys) {
      if (allErrors[key]) scoped[key] = allErrors[key];
    }

    if (targetStep === 0) {
      let resolvedPoint = form.originPoint;
      if (!resolvedPoint && form.originLabel.trim()) {
        const matched = findVerifiedDapitanLocationByLabel(form.originLabel);
        if (matched) {
          resolvedPoint = {
            latitude: matched.latitude,
            longitude: matched.longitude,
          };
          onPatch({ originPoint: resolvedPoint, originLabel: matched.label });
        }
      }
      if (!resolvedPoint || !isWithinDapitanBoundary(resolvedPoint)) {
        setBoundaryError(DAPITAN_OUTSIDE_MESSAGE);
        setErrors(scoped);
        return false;
      }
      setBoundaryError(null);
    }

    setErrors(scoped);
    return !hasErrors(scoped);
  };

  const handleBack = () => {
    setSubmitError(null);
    if (step > 0) {
      setStep((s) => s - 1);
      scrollTop();
      return;
    }
    goBackOr(routes.renterDashboard);
  };

  const handleNext = () => {
    if (!validateStep(step)) {
      scrollTop();
      return;
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
    scrollTop();
  };

  const handleSave = async () => {
    const allErrors = validateChecklist(form);
    if (hasErrors(allErrors)) {
      setErrors(allErrors);
      if (allErrors.originLabel || allErrors.radiusKm) {
        setStep(0);
      } else {
        setStep(1);
      }
      scrollTop();
      return;
    }
    if (!form.originPoint || !isWithinDapitanBoundary(form.originPoint)) {
      setBoundaryError(DAPITAN_OUTSIDE_MESSAGE);
      setStep(0);
      scrollTop();
      return;
    }
    if (!userId || saving) return;

    setSaving(true);
    setSubmitError(null);
    try {
      await saveChecklist(userId, toChecklist(form));
      router.replace(routes.renterRecommended);
    } catch (cause) {
      setSubmitError(toErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const copy = STEP_COPY[step];
  const roomLabel =
    ROOM_TYPE_OPTIONS.find((option) => option.value === form.roomType)?.label ??
    "Private room";
  const occupantsLabel =
    OCCUPANT_OPTIONS.find((option) => option.value === form.occupants)?.label ??
    form.occupants;
  const minDigits = form.minRent.replace(/[^0-9]/g, "");
  const maxDigits = form.maxRent.replace(/[^0-9]/g, "");
  const budgetText =
    minDigits && maxDigits
      ? `₱${formatNumber(minDigits)} – ₱${formatNumber(maxDigits)} / month`
      : "Not set";

  const hasVisibleError =
    hasErrors(errors) || Boolean(boundaryError) || Boolean(submitError);

  return (
    <GlassBackground style={styles.root}>
      <StatusBar style="dark" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 28 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.inner}>
            <View style={styles.topBar}>
              <GlassIconButton
                icon="chevron-back"
                onPress={handleBack}
                accessibilityLabel={step > 0 ? "Previous step" : "Go back"}
                size={44}
                iconSize={20}
              />

              <View style={styles.brandRow}>
                <BoardPointLogo size={30} />
                <Text style={styles.brandText}>BoardPoint</Text>
              </View>

              <Text style={styles.stepCounter}>
                {step + 1} / {STEPS.length}
              </Text>
            </View>

            <View style={styles.progressWrap}>
              <StepProgressIndicator steps={STEPS} currentStep={step} />
            </View>

            <View style={styles.stepHead}>
              <Text style={styles.title}>{copy.title}</Text>
              <Text style={styles.subtitle}>{copy.subtitle}</Text>
            </View>

            {hasVisibleError && submitError ? (
              <View style={styles.bannerWrap}>
                <ErrorBanner message={submitError} />
              </View>
            ) : null}

            <View style={styles.body}>
              {step === 0 ? (
                <LocationSection
                  form={form}
                  errors={errors}
                  onPatch={onPatch}
                  boundaryError={boundaryError}
                  onBoundaryError={setBoundaryError}
                />
              ) : step === 1 ? (
                <EssentialsSection
                  form={form}
                  errors={errors}
                  onPatch={onPatch}
                />
              ) : step === 2 ? (
                <PreferencesSection form={form} onPatch={onPatch} />
              ) : (
                <GlassCard tone="strong" style={styles.reviewCard}>
                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCopy}>
                      <Text style={styles.reviewLabel}>Search origin</Text>
                      <Text style={styles.reviewValue}>
                        {form.originLabel.trim() || "Not set"}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setStep(0);
                        scrollTop();
                      }}
                      style={styles.editAction}
                      accessibilityRole="button"
                      accessibilityLabel="Edit search origin"
                    >
                      <Text style={styles.editActionText}>Edit</Text>
                    </Pressable>
                  </View>
                  <View style={styles.reviewDivider} />

                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCopy}>
                      <Text style={styles.reviewLabel}>Search radius</Text>
                      <Text style={styles.reviewValue}>
                        Within {form.radiusKm} km
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setStep(0);
                        scrollTop();
                      }}
                      style={styles.editAction}
                      accessibilityRole="button"
                      accessibilityLabel="Edit search radius"
                    >
                      <Text style={styles.editActionText}>Edit</Text>
                    </Pressable>
                  </View>
                  <View style={styles.reviewDivider} />

                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCopy}>
                      <Text style={styles.reviewLabel}>Monthly budget</Text>
                      <Text style={styles.reviewValue}>{budgetText}</Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setStep(1);
                        scrollTop();
                      }}
                      style={styles.editAction}
                      accessibilityRole="button"
                      accessibilityLabel="Edit monthly budget"
                    >
                      <Text style={styles.editActionText}>Edit</Text>
                    </Pressable>
                  </View>
                  <View style={styles.reviewDivider} />

                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCopy}>
                      <Text style={styles.reviewLabel}>
                        Room type & occupants
                      </Text>
                      <Text style={styles.reviewValue}>
                        {roomLabel} • {occupantsLabel}{" "}
                        {form.occupants === "1" ? "occupant" : "occupants"}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setStep(1);
                        scrollTop();
                      }}
                      style={styles.editAction}
                      accessibilityRole="button"
                      accessibilityLabel="Edit room type and occupants"
                    >
                      <Text style={styles.editActionText}>Edit</Text>
                    </Pressable>
                  </View>
                  <View style={styles.reviewDivider} />

                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCopy}>
                      <Text style={styles.reviewLabel}>
                        Earliest move-in date
                      </Text>
                      <Text style={styles.reviewValue}>
                        {formatDisplayDate(form.moveInDate) || "Not set"}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setStep(1);
                        scrollTop();
                      }}
                      style={styles.editAction}
                      accessibilityRole="button"
                      accessibilityLabel="Edit move-in date"
                    >
                      <Text style={styles.editActionText}>Edit</Text>
                    </Pressable>
                  </View>
                  <View style={styles.reviewDivider} />

                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCopy}>
                      <Text style={styles.reviewLabel}>
                        Must-have amenities
                      </Text>
                      <Text style={styles.reviewValue}>
                        {labelsFor(AMENITY_OPTIONS, form.mustHave)}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setStep(2);
                        scrollTop();
                      }}
                      style={styles.editAction}
                      accessibilityRole="button"
                      accessibilityLabel="Edit must-have amenities"
                    >
                      <Text style={styles.editActionText}>Edit</Text>
                    </Pressable>
                  </View>
                  <View style={styles.reviewDivider} />

                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCopy}>
                      <Text style={styles.reviewLabel}>Nice-to-haves</Text>
                      <Text style={styles.reviewValue}>
                        {labelsFor(NICE_TO_HAVE_OPTIONS, form.nice)}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setStep(2);
                        scrollTop();
                      }}
                      style={styles.editAction}
                      accessibilityRole="button"
                      accessibilityLabel="Edit nice-to-haves"
                    >
                      <Text style={styles.editActionText}>Edit</Text>
                    </Pressable>
                  </View>
                  <View style={styles.reviewDivider} />

                  <View style={styles.reviewRow}>
                    <View style={styles.reviewCopy}>
                      <Text style={styles.reviewLabel}>
                        Preferred house rules
                      </Text>
                      <Text style={styles.reviewValue}>
                        {labelsFor(HOUSE_RULE_OPTIONS, form.rules)}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        setStep(2);
                        scrollTop();
                      }}
                      style={styles.editAction}
                      accessibilityRole="button"
                      accessibilityLabel="Edit preferred house rules"
                    >
                      <Text style={styles.editActionText}>Edit</Text>
                    </Pressable>
                  </View>
                </GlassCard>
              )}
            </View>

            <View style={styles.footer}>
              {step < STEPS.length - 1 ? (
                <PrimaryButton
                  label="Next"
                  onPress={handleNext}
                  accessibilityLabel={`Continue to ${STEPS[step + 1]}`}
                />
              ) : (
                <PrimaryButton
                  label="Save my preferences"
                  onPress={() => void handleSave()}
                  loading={saving}
                  icon={null}
                  accessibilityLabel="Save my preferences"
                />
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <SaveConfirmationModal
        visible={savedVisible}
        onClose={() => setSavedVisible(false)}
        actionLabel="Go to my dashboard"
        onAction={() => {
          setSavedVisible(false);
          router.replace(routes.renterDashboard);
        }}
      />
    </GlassBackground>
  );
}
