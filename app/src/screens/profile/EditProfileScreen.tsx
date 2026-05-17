import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../../config/api';
import { supabase } from '../../config/supabase';
import { useAuthStore } from '../../store/authStore';
import { AvatarCircle } from '../../components/AvatarCircle';
import { GamifiedInput } from '../../components/GamifiedInput';
import { SkillChip } from '../../components/SkillChip';
import { colors, radii, shadow, spacing, typography } from '../../theme';
import type { Profile } from '../../types/auth.types';
import type { ProfileStackScreenProps } from '../../navigation/types';

const BIO_MAX = 200;

export const EditProfileScreen: React.FC<ProfileStackScreenProps<'EditProfile'>> = ({
  navigation,
}) => {
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);
  const user = useAuthStore((s) => s.user);

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [university, setUniversity] = useState(profile?.university ?? '');
  const [major, setMajor] = useState(profile?.major ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [skillsOffered, setSkillsOffered] = useState<string[]>(profile?.skills_offered ?? []);
  const [skillsNeeded, setSkillsNeeded] = useState<string[]>(profile?.skills_needed ?? []);
  const [offeredDraft, setOfferedDraft] = useState('');
  const [neededDraft, setNeededDraft] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatar_url ?? null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const initialRef = React.useRef({
    fullName: profile?.full_name ?? '',
    university: profile?.university ?? '',
    major: profile?.major ?? '',
    bio: profile?.bio ?? '',
    skillsOffered: profile?.skills_offered ?? [],
    skillsNeeded: profile?.skills_needed ?? [],
    avatarUrl: profile?.avatar_url ?? null,
  });

  const isDirty =
    fullName !== initialRef.current.fullName ||
    university !== initialRef.current.university ||
    major !== initialRef.current.major ||
    bio !== initialRef.current.bio ||
    avatarUrl !== initialRef.current.avatarUrl ||
    JSON.stringify(skillsOffered) !== JSON.stringify(initialRef.current.skillsOffered) ||
    JSON.stringify(skillsNeeded) !== JSON.stringify(initialRef.current.skillsNeeded);

  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e) => {
      if (!isDirty || saving) return;
      e.preventDefault();
      Alert.alert('Discard changes?', 'Your edits will be lost.', [
        { text: 'Keep editing', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => navigation.dispatch(e.data.action),
        },
      ]);
    });
    return unsub;
  }, [navigation, isDirty, saving]);

  const pickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo library access to change your avatar.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const uri = result.assets[0].uri;
    if (!user) return;

    setUploading(true);
    try {
      const arrayBuffer = await fetch(uri).then((r) => r.arrayBuffer());
      const path = `${user.id}/avatar.jpg`;
      const { error: upError } = await supabase.storage
        .from('avatars')
        .upload(path, arrayBuffer, {
          contentType: 'image/jpeg',
          upsert: true,
        });
      if (upError) {
        Alert.alert('Upload failed', upError.message);
        return;
      }
      const { data } = supabase.storage.from('avatars').getPublicUrl(path);
      const publicUrl = `${data.publicUrl}?t=${Date.now()}`;
      setAvatarUrl(publicUrl);
    } catch (err: any) {
      Alert.alert('Upload failed', err?.message ?? 'Try again');
    } finally {
      setUploading(false);
    }
  };

  const addSkill = (
    draft: string,
    setDraft: (v: string) => void,
    list: string[],
    setList: (next: string[]) => void
  ) => {
    const v = draft.trim();
    if (!v || list.includes(v)) {
      setDraft('');
      return;
    }
    setList([...list, v]);
    setDraft('');
  };

  const removeSkill = (
    skill: string,
    list: string[],
    setList: (next: string[]) => void
  ) => {
    setList(list.filter((s) => s !== skill));
  };

  const onSave = async () => {
    if (!fullName.trim()) {
      Alert.alert('Full name required', 'Please enter your name.');
      return;
    }
    if (!user) return;
    setSaving(true);
    try {
      const { data: updated } = await api.patch<Profile>('/api/auth/onboarding', {
        university: university.trim() || undefined,
        major: major.trim() || undefined,
        bio: bio.trim() || undefined,
        skills_offered: skillsOffered,
        skills_needed: skillsNeeded,
      });

      const profileUpdates: Record<string, unknown> = {};
      if (fullName.trim() !== initialRef.current.fullName) {
        profileUpdates.full_name = fullName.trim();
      }
      if (avatarUrl !== initialRef.current.avatarUrl) {
        profileUpdates.avatar_url = avatarUrl;
      }
      if (Object.keys(profileUpdates).length > 0) {
        const { error: pError } = await supabase
          .from('profiles')
          .update(profileUpdates)
          .eq('id', user.id);
        if (pError) {
          Alert.alert('Could not save name/avatar', pError.message);
          return;
        }
      }

      setProfile({
        ...updated,
        full_name: fullName.trim() || updated.full_name,
        avatar_url: avatarUrl ?? updated.avatar_url,
      });
      initialRef.current = {
        fullName: fullName.trim(),
        university,
        major,
        bio,
        skillsOffered,
        skillsNeeded,
        avatarUrl,
      };
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Save failed', err?.response?.data?.error ?? 'Try again');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <Pressable
          onPress={onSave}
          hitSlop={10}
          disabled={saving}
          style={[styles.iconBtn, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="checkmark-outline" size={22} color="#FFFFFF" />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.avatarWrap}>
            <AvatarCircle
              avatarUrl={avatarUrl}
              fullName={fullName || 'You'}
              size={90}
              showCamera
              onCameraPress={pickAvatar}
            />
            {uploading ? <Text style={styles.uploading}>Uploading…</Text> : null}
          </View>

          <GamifiedInput
            label="Full Name"
            placeholder="Your name"
            value={fullName}
            onChangeText={setFullName}
          />

          <GamifiedInput
            label="University"
            placeholder="e.g. Cairo University"
            value={university}
            onChangeText={setUniversity}
            icon={<Ionicons name="school-outline" size={18} color={colors.textSecondary} />}
          />

          <GamifiedInput
            label="Major"
            placeholder="e.g. Computer Science"
            value={major}
            onChangeText={setMajor}
            icon={<Ionicons name="book-outline" size={18} color={colors.textSecondary} />}
          />

          <GamifiedInput
            label="Bio"
            placeholder="Tell others what makes you a great swap partner..."
            value={bio}
            onChangeText={(v) => setBio(v.slice(0, BIO_MAX))}
            multiline
            numberOfLines={4}
          />
          <Text style={styles.charCount}>
            {bio.length} / {BIO_MAX}
          </Text>

          <SkillsField
            title="Skills I Offer"
            icon="hammer-outline"
            variant="offered"
            skills={skillsOffered}
            draft={offeredDraft}
            setDraft={setOfferedDraft}
            onAdd={() => addSkill(offeredDraft, setOfferedDraft, skillsOffered, setSkillsOffered)}
            onRemove={(s) => removeSkill(s, skillsOffered, setSkillsOffered)}
          />

          <SkillsField
            title="Skills I Need"
            icon="search-outline"
            variant="needed"
            skills={skillsNeeded}
            draft={neededDraft}
            setDraft={setNeededDraft}
            onAdd={() => addSkill(neededDraft, setNeededDraft, skillsNeeded, setSkillsNeeded)}
            onRemove={(s) => removeSkill(s, skillsNeeded, setSkillsNeeded)}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const SkillsField: React.FC<{
  title: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  variant: 'offered' | 'needed';
  skills: string[];
  draft: string;
  setDraft: (v: string) => void;
  onAdd: () => void;
  onRemove: (skill: string) => void;
}> = ({ title, icon, variant, skills, draft, setDraft, onAdd, onRemove }) => (
  <View style={styles.skillsBlock}>
    <View style={styles.skillsLabelRow}>
      <Ionicons name={icon} size={16} color={colors.textPrimary} />
      <Text style={styles.skillsLabel}>{title}</Text>
    </View>
    {skills.length > 0 ? (
      <View style={styles.chipsWrap}>
        {skills.map((s) => (
          <SkillChip
            key={s}
            skill={s}
            variant={variant}
            removable
            onRemove={() => onRemove(s)}
          />
        ))}
      </View>
    ) : null}
    <View style={styles.addSkillRow}>
      <View style={{ flex: 1 }}>
        <GamifiedInput
          placeholder="Add a skill..."
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={onAdd}
          returnKeyType="done"
        />
      </View>
      <Pressable onPress={onAdd} hitSlop={6} style={styles.addBtn}>
        <Ionicons name="add-circle-outline" size={32} color={colors.primary} />
      </Pressable>
    </View>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    ...shadow.card,
  },
  headerTitle: { ...typography.h2 },
  scroll: { padding: spacing.lg, paddingBottom: 80 },
  avatarWrap: { alignItems: 'center', marginBottom: spacing.lg },
  uploading: {
    marginTop: 6,
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  charCount: {
    alignSelf: 'flex-end',
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginTop: -8,
    marginBottom: spacing.md,
  },
  skillsBlock: { marginTop: spacing.sm },
  skillsLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  skillsLabel: { ...typography.label },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  addSkillRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  addBtn: { paddingBottom: 18 },
});
