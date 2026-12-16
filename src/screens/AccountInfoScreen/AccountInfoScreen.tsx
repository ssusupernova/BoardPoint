import { Pressable, ScrollView, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HelpSupportScreen } from '@/components/common/HelpSupportScreen/HelpSupportScreen';
import { routes } from '@/routes';
import { LANDLORD_THEME, styles } from '@/styles/landlord/styles';
import { accountStyles as acct } from '@/styles/landlord/account.styles';
import { goBackOr } from '@/utils/navigation';

type InfoBlock = { title: string; body: string };

type InfoSection = {
  title: string;
  subtitle: string;
  blocks: InfoBlock[];
  footer: string;
};

const INFO_SECTIONS: Record<string, InfoSection> = {
  privacy: {
    title: 'Privacy information',
    subtitle: 'How BoardPoint handles your data.',
    blocks: [
      {
        title: 'What is stored',
        body: 'Your account details (name, email, and phone if you add one), your listings, rooms, and tenancy records are stored on this device. A profile photo you choose is kept with your account on this device only.',
      },
      {
        title: 'Location pins',
        body: 'Property pins you drop are part of your listing and shown to renters searching your area. Your device location is only used when you ask to drop a pin — it is never shared, and BoardPoint never shows where you are on a map.',
      },
      {
        title: 'What renters see',
        body: 'Renters see your listings and the contact details you publish there. They never see other landlords’ data, tenant addresses, or any renter’s precise location.',
      },
      {
        title: 'Verification',
        body: 'Identity verification is reviewed by the BoardPoint admin team. Your verification status is set only by administrators — it cannot be changed from your account screens.',
      },
      {
        title: 'Notifications',
        body: 'In-app alerts you receive are listed in your Notifications Center. Lock-screen previews never include tenant names or payment amounts.',
      },
    ],
    footer:
      'Your profile, listings, and tenancy records are managed securely through your BoardPoint account.',
  },
  terms: {
    title: 'Terms and conditions',
    subtitle: 'The agreement that applies to your BoardPoint account.',
    blocks: [
      {
        title: 'Your account',
        body: 'You are responsible for keeping your password private and for activity under your account.',
      },
      {
        title: 'Accurate listings',
        body: 'Property details, room availability, and rent amounts must be accurate and kept up to date. BoardPoint may request changes to, or hide, listings that are misleading, duplicated, or reported.',
      },
      {
        title: 'Fair use',
        body: 'BoardPoint must not be used to discriminate against applicants, misrepresent properties, or pressure renters into payments outside the records this app keeps.',
      },
      {
        title: 'Verification',
        body: 'Verification is an administrative review of submitted documents, not an endorsement of a property. A verified badge confirms documents were reviewed by the BoardPoint team.',
      },
      {
        title: 'Moderation',
        body: 'Administrators may request corrections, hide listings, or suspend accounts that break these terms. Moderation decisions are recorded in the app.',
      },
    ],
    footer: 'Continued use of BoardPoint means you accept these terms.',
  },
};

/**
 * Static information pages for the landlord account area: Privacy, Terms, and
 * Help. Content is rendered from a map so the settings menu can link to any
 * section with one route.
 */
export default function AccountInfoScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ section?: string }>();
  const sectionKey = typeof params.section === 'string' ? params.section : '';
  if (sectionKey === 'help') {
    return (
      <HelpSupportScreen
        role="landlord"
        onBack={() => goBackOr(routes.landlordProfile)}
      />
    );
  }
  const section = INFO_SECTIONS[sectionKey];

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inner}>
          {/* Header */}
          <View style={acct.headerRow}>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [
                acct.headerBackBtn,
                pressed && acct.headerBackBtnPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={20} color={LANDLORD_THEME.textPrimary} />
            </Pressable>
            <View style={acct.headerTextCol}>
              <Text style={acct.headerTitle}>{section?.title ?? 'Information'}</Text>
              <Text style={acct.headerSubtitle}>
                {section?.subtitle ?? 'This page isn’t available.'}
              </Text>
            </View>
          </View>

          {section ? (
            <View style={{ marginTop: 18 }}>
              {section.blocks.map((block) => (
                <View key={block.title} style={acct.infoCard}>
                  <Text style={acct.infoCardTitle}>{block.title}</Text>
                  <Text style={acct.infoCardBody}>{block.body}</Text>
                </View>
              ))}
              <View style={acct.infoFooter}>
                <Ionicons
                  name="information-circle-outline"
                  size={15}
                  color={LANDLORD_THEME.textMuted}
                />
                <Text style={acct.infoFooterText}>{section.footer}</Text>
              </View>
            </View>
          ) : (
            <View style={[acct.infoCard, { marginTop: 18 }]}>
              <Text style={acct.infoCardBody}>
                We couldn’t find that page. Go back and pick an option from your
                account settings.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
