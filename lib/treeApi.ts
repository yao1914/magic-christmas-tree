/// <reference types="vite/client" />
import { supabase, PHOTO_BUCKET } from './supabase';
import { DecorationPhoto } from '../types';
import { dataUrlToBlob } from '../utils/image';

export interface TreeSettings {
  photoScale: number;
  photoRotation: number;
}

export interface TreeData {
  title: string;
  letter: string;
  photos: DecorationPhoto[];
  settings: TreeSettings;
}

export interface TreeRow extends TreeData {
  id: string;
  share_id: string | null;
  created_at: string;
  updated_at: string;
}

// 16 random characters from a 62-letter alphabet: practically impossible to guess.
const randomShareId = (length = 16) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
};

const requireUser = async () => {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error('Please sign in first.');
  return data.user;
};

/**
 * Creates or updates a tree. New photos (data: URLs) are uploaded to storage,
 * photos removed since the last save are deleted from storage.
 * Returns the tree id and the photos with their stored URLs.
 */
export const saveTree = async (treeId: string | null, tree: TreeData) => {
  const user = await requireUser();
  const id = treeId ?? crypto.randomUUID();

  // Photos currently stored for this tree (to clean up removed ones).
  let previousPaths: string[] = [];
  if (treeId) {
    const { data } = await supabase.from('trees').select('photos').eq('id', treeId).maybeSingle();
    previousPaths = ((data?.photos as DecorationPhoto[]) ?? []).map((p) => p.path).filter(Boolean) as string[];
  }

  const photos: DecorationPhoto[] = [];
  for (const photo of tree.photos) {
    if (photo.url.startsWith('data:')) {
      const path = `${user.id}/${id}/${photo.id}.jpg`;
      const blob = await dataUrlToBlob(photo.url);
      const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, blob, {
        contentType: 'image/jpeg',
        upsert: false,
      });
      if (error && !/exists/i.test(error.message)) throw new Error('Photo upload failed: ' + error.message);
      const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path);
      photos.push({ ...photo, url: data.publicUrl, path });
    } else {
      photos.push(photo);
    }
  }

  const row = {
    id,
    owner_id: user.id,
    title: tree.title.trim() || 'My Christmas Tree',
    letter: tree.letter,
    photos,
    settings: tree.settings,
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from('trees').upsert(row);
  if (error) throw new Error('Saving failed: ' + error.message);

  const keep = new Set(photos.map((p) => p.path));
  const removed = previousPaths.filter((p) => !keep.has(p));
  if (removed.length) await supabase.storage.from(PHOTO_BUCKET).remove(removed);

  return { id, photos };
};

export const listMyTrees = async (): Promise<TreeRow[]> => {
  await requireUser();
  const { data, error } = await supabase
    .from('trees')
    .select('id, title, letter, photos, settings, share_id, created_at, updated_at')
    .order('updated_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as TreeRow[];
};

export const loadMyTree = async (id: string): Promise<TreeRow> => {
  const { data, error } = await supabase
    .from('trees')
    .select('id, title, letter, photos, settings, share_id, created_at, updated_at')
    .eq('id', id)
    .single();
  if (error) throw new Error(error.message);
  return data as TreeRow;
};

export const deleteTree = async (tree: TreeRow) => {
  const paths = (tree.photos ?? []).map((p) => p.path).filter(Boolean) as string[];
  if (paths.length) await supabase.storage.from(PHOTO_BUCKET).remove(paths);
  const { error } = await supabase.from('trees').delete().eq('id', tree.id);
  if (error) throw new Error(error.message);
};

/** Turns on sharing (keeps the existing link if there is one) and returns the share id. */
export const enableSharing = async (treeId: string): Promise<string> => {
  const { data } = await supabase.from('trees').select('share_id').eq('id', treeId).single();
  if (data?.share_id) return data.share_id;
  const shareId = randomShareId();
  const { error } = await supabase.from('trees').update({ share_id: shareId }).eq('id', treeId);
  if (error) throw new Error(error.message);
  return shareId;
};

/** Stops sharing: the old link stops working immediately. */
export const disableSharing = async (treeId: string) => {
  const { error } = await supabase.from('trees').update({ share_id: null }).eq('id', treeId);
  if (error) throw new Error(error.message);
};

/** Used by the public viewer page; works without signing in. */
export const getSharedTree = async (shareId: string): Promise<TreeData | null> => {
  const { data, error } = await supabase.rpc('get_shared_tree', { p_share_id: shareId });
  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return {
    title: row.title,
    letter: row.letter,
    photos: row.photos ?? [],
    settings: { photoScale: 1, photoRotation: 0, ...(row.settings ?? {}) },
  };
};

/**
 * Share links use the public site address (VITE_PUBLIC_SITE_URL) when set,
 * so links made while building on localhost still work for other people.
 */
export const shareUrl = (shareId: string) => {
  const publicSite = (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined)?.replace(/\/+$/, '');
  const base = publicSite || `${window.location.origin}${window.location.pathname.replace(/\/+$/, '')}`;
  return `${base}/#/view/${shareId}`;
};
