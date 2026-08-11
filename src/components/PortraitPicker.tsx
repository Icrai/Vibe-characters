import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { Alert, Image, Pressable, StyleSheet, Text } from 'react-native';

import { newId } from '@/data/id';
import { colors, radius, spacing, type } from '@/theme/tokens';

interface PortraitPickerProps {
  uri: string | null;
  onChange: (uri: string | null) => void;
}

/** Copy a picked image into app storage so the portrait survives cache cleanup. */
async function pickAndStorePortrait(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'image/*',
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  const dir = new Directory(Paths.document, 'portraits');
  dir.create({ intermediates: true, idempotent: true });
  const extension = asset.name.includes('.') ? asset.name.slice(asset.name.lastIndexOf('.')) : '.img';
  const dest = new File(dir, `${newId()}${extension}`);
  new File(asset.uri).copy(dest);
  return dest.uri;
}

function deleteStoredPortrait(uri: string): void {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // best effort — a stale portrait file is harmless
  }
}

export function PortraitPicker({ uri, onChange }: PortraitPickerProps) {
  const pick = async () => {
    try {
      const stored = await pickAndStorePortrait();
      if (stored) {
        if (uri) deleteStoredPortrait(uri);
        onChange(stored);
      }
    } catch {
      Alert.alert('Could not load image', 'The selected file could not be read as an image.');
    }
  };

  const clear = () => {
    if (uri) deleteStoredPortrait(uri);
    onChange(null);
  };

  return (
    <Pressable
      onPress={pick}
      onLongPress={uri ? clear : undefined}
      accessibilityRole="button"
      accessibilityLabel={uri ? 'Change portrait (long-press to remove)' : 'Add portrait'}
      style={styles.box}
    >
      {uri ? (
        <Image source={{ uri }} style={styles.image} />
      ) : (
        <Text style={styles.placeholder}>+ portrait</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    width: 84,
    height: 84,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  placeholder: {
    color: colors.textFaint,
    fontFamily: type.ui,
    fontSize: type.size.xs,
    textAlign: 'center',
    padding: spacing.xs,
  },
});
