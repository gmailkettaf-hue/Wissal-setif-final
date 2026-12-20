import { doc, getDoc } from 'firebase/firestore';
import { db } from '../legacy-services';
import type { ArtisanProfile } from '../types/wisal';

/** Loads one artisan's public profile for customer viewing. */
export async function getCustomerVisibleArtisanProfile(artisanId: string): Promise<ArtisanProfile | null> {
  const snapshot = await getDoc(doc(db, 'artisans', artisanId));
  if (!snapshot.exists()) return null;
  const profile = { id: snapshot.id, ...snapshot.data() } as ArtisanProfile;
  return profile.active ? profile : null;
}
