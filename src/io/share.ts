import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { ExportFile } from '@/io/schema';

/** Write the export to cache and hand it to the system share sheet. */
export async function shareExportFile(file: ExportFile, filename: string): Promise<void> {
  const dir = new Directory(Paths.cache, 'exports');
  dir.create({ intermediates: true, idempotent: true });
  const target = new File(dir, filename);
  if (target.exists) target.delete();
  target.create();
  target.write(JSON.stringify(file, null, 2));
  await Sharing.shareAsync(target.uri, {
    mimeType: 'application/json',
    dialogTitle: filename,
  });
}

/** Let the user pick a .json file; returns its text, or null when cancelled. */
export async function pickImportFileText(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', 'application/octet-stream'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  return new File(asset.uri).text();
}
