/**
 * Asks the browser not to evict the app's storage when the device runs low on space. The
 * answer log lives only on the device until sync exists, so losing it would lose progress.
 * Browsers decide silently (Chrome by engagement, Firefox may ask); a refusal changes nothing.
 */
export async function requestPersistentStorage(
  storage: Pick<StorageManager, 'persisted' | 'persist'> | undefined = 'storage' in navigator
    ? navigator.storage
    : undefined,
): Promise<boolean> {
  if (!storage?.persist) return false;
  try {
    if (await storage.persisted()) return true;
    return await storage.persist();
  } catch {
    return false;
  }
}
