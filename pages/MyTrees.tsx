import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { listMyTrees, loadMyTree, deleteTree, enableSharing, disableSharing, TreeRow } from '../lib/treeApi';
import ShareModal from '../components/ShareModal';

interface MyTreesProps {
  store: any;
}

const MyTrees: React.FC<MyTreesProps> = ({ store }) => {
  const { user, loading: authLoading, signIn } = useAuth();
  const navigate = useNavigate();
  const [trees, setTrees] = useState<TreeRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sharing, setSharing] = useState<{ tree: TreeRow; shareId: string } | null>(null);

  const refresh = () => {
    setError(null);
    listMyTrees().then(setTrees).catch((e) => setError(e.message));
  };

  useEffect(() => {
    if (user) refresh();
    else setTrees(null);
  }, [user]);

  const confirmDiscard = () =>
    !store.isDirty || window.confirm('Your current tree has unsaved changes. Discard them?');

  const open = async (tree: TreeRow) => {
    if (store.treeId !== tree.id && !confirmDiscard()) return;
    setBusyId(tree.id);
    try {
      const fresh = await loadMyTree(tree.id);
      store.loadTree(fresh, fresh.id);
      navigate('/');
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const startNew = () => {
    if (!confirmDiscard()) return;
    store.resetTree();
    navigate('/decorations');
  };

  const remove = async (tree: TreeRow) => {
    if (!window.confirm(`Delete “${tree.title}”? Its photos and share link will be removed. This cannot be undone.`)) return;
    setBusyId(tree.id);
    try {
      await deleteTree(tree);
      if (store.treeId === tree.id) store.resetTree();
      refresh();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const share = async (tree: TreeRow) => {
    setBusyId(tree.id);
    try {
      const shareId = await enableSharing(tree.id);
      setSharing({ tree, shareId });
      refresh();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen pt-24 px-4 pb-10 bg-[#050b1a] overflow-y-auto h-full">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">My Trees</h2>
              <p className="text-white/60 text-sm">Open a tree to keep decorating, share it, or delete it.</p>
            </div>
            {user && (
              <button onClick={startNew} className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold px-6 py-3 rounded-full">
                + New tree
              </button>
            )}
          </div>

          {authLoading ? (
            <div className="text-white/40 text-center py-12">Loading…</div>
          ) : !user ? (
            <div className="text-center py-12">
              <p className="text-white/60 mb-6">Sign in to save your trees and come back to them later, on any device.</p>
              <button onClick={() => signIn('/my-trees')} className="bg-white text-slate-900 font-bold px-6 py-3 rounded-full inline-flex items-center gap-3">
                <GoogleIcon /> Sign in with Google
              </button>
            </div>
          ) : error ? (
            <div className="text-red-300 text-center py-12">Could not load your trees: {error}</div>
          ) : trees === null ? (
            <div className="text-white/40 text-center py-12">Loading your trees…</div>
          ) : trees.length === 0 ? (
            <div className="py-12 text-center text-white/30 border-2 border-dashed border-white/10 rounded-2xl">
              No saved trees yet. Decorate a tree and press <b>Save</b>.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {trees.map((tree) => {
                const cover = tree.photos?.[0]?.url;
                const isCurrent = store.treeId === tree.id;
                return (
                  <div key={tree.id} className={`rounded-2xl overflow-hidden border ${isCurrent ? 'border-yellow-500/60' : 'border-white/10'} bg-white/5 flex flex-col`}>
                    <button onClick={() => open(tree)} className="aspect-video bg-[#02040a] flex items-center justify-center overflow-hidden">
                      {cover ? <img src={cover} alt="" className="w-full h-full object-cover" /> : <span className="text-5xl">🎄</span>}
                    </button>
                    <div className="p-4 flex-1 flex flex-col">
                      <div className="text-white font-bold truncate">{tree.title}</div>
                      <div className="text-white/40 text-[11px] mb-1">
                        {tree.photos?.length ?? 0} photos · {tree.letter ? 'letter ✉️ · ' : ''}
                        {new Date(tree.updated_at).toLocaleDateString()}
                      </div>
                      <div className="text-[10px] mb-3">
                        {tree.share_id ? <span className="text-green-300">● Shared</span> : <span className="text-white/30">Not shared</span>}
                        {isCurrent && <span className="text-yellow-400"> · open now</span>}
                      </div>
                      <div className="mt-auto flex gap-2 text-xs">
                        <button disabled={busyId === tree.id} onClick={() => open(tree)} className="flex-1 bg-white/10 hover:bg-white/20 text-white rounded-lg py-2 font-semibold disabled:opacity-50">Open</button>
                        <button disabled={busyId === tree.id} onClick={() => share(tree)} className="flex-1 bg-yellow-500/90 hover:bg-yellow-400 text-black rounded-lg py-2 font-semibold disabled:opacity-50">Share</button>
                        <button disabled={busyId === tree.id} onClick={() => remove(tree)} className="bg-red-500/20 hover:bg-red-500/40 text-red-200 rounded-lg px-3 disabled:opacity-50" aria-label="Delete">🗑</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {sharing && (
        <ShareModal
          shareId={sharing.shareId}
          title={sharing.tree.title}
          onClose={() => setSharing(null)}
          onStopSharing={async () => {
            await disableSharing(sharing.tree.id);
            refresh();
          }}
        />
      )}
    </div>
  );
};

export const GoogleIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
    <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
  </svg>
);

export default MyTrees;
