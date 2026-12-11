import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import TreeScene from '../components/TreeScene';
import { useTreeStore } from '../store';
import { getSharedTree } from '../lib/treeApi';

/** Public page opened from a share link / QR code. Shows only the finished tree, no editing. */
const Viewer: React.FC = () => {
  const { shareId } = useParams();
  const store = useTreeStore(false);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');

  useEffect(() => {
    if (!shareId) {
      setState('missing');
      return;
    }
    getSharedTree(shareId)
      .then((tree) => {
        if (!tree) return setState('missing');
        store.loadTree(tree, null);
        document.title = `${tree.title} 🎄`;
        setState('ready');
      })
      .catch(() => setState('error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareId]);

  if (state !== 'ready') {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-[#02040a] text-center px-6">
        <div className="text-6xl mb-6">🎄</div>
        {state === 'loading' && <p className="text-yellow-400 font-bold animate-pulse">Unwrapping your tree…</p>}
        {state === 'missing' && (
          <>
            <p className="text-white font-bold text-lg mb-2">This tree isn't available</p>
            <p className="text-white/50 text-sm">The link may be wrong, or the owner stopped sharing it.</p>
          </>
        )}
        {state === 'error' && (
          <>
            <p className="text-white font-bold text-lg mb-2">Couldn't load the tree</p>
            <p className="text-white/50 text-sm">Check your internet connection and try again.</p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="w-full h-full relative bg-[#02040a]">
      <div className="absolute top-6 left-0 right-0 z-30 text-center pointer-events-none px-4">
        <h1 className="text-white text-xl md:text-2xl font-bold drop-shadow-lg">{store.title}</h1>
        {store.letterContent && (
          <p className="text-white/50 text-xs mt-1">Tap the envelope ✉️ (or show a ✌️) to read the letter</p>
        )}
      </div>
      <TreeScene store={store} />
    </div>
  );
};

export default Viewer;
