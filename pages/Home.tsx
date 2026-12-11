import React, { useState, useRef } from 'react';
import * as THREE from 'three';
import TreeScene from '../components/TreeScene';
import ShareModal from '../components/ShareModal';
import { useAuth } from '../lib/auth';
import { saveTree, enableSharing, disableSharing } from '../lib/treeApi';

interface HomeProps {
  store: any;
}

const btn = 'font-black px-5 py-3 rounded-full transition-all active:scale-95 flex items-center gap-2 uppercase text-[11px] tracking-widest disabled:opacity-50 disabled:cursor-not-allowed';

const Home: React.FC<HomeProps> = ({ store }) => {
  const treeRef = useRef<THREE.Group>(null);
  const { user, signIn } = useAuth();
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareId, setShareId] = useState<string | null>(null);

  /** Saves to Supabase; returns the tree id, or null if it failed. */
  const save = async (): Promise<string | null> => {
    if (!user) {
      await signIn('/');
      return null;
    }
    setSaving(true);
    try {
      const { id, photos } = await saveTree(store.treeId, store.getTreeData());
      store.markSaved(id, photos);
      return id;
    } catch (e: any) {
      alert(e.message ?? 'Saving failed');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const share = async () => {
    if (!user) {
      await signIn('/');
      return;
    }
    if (store.isEmpty) {
      alert('Add some photos or a letter first, then share.');
      return;
    }
    setSharing(true);
    try {
      // Always save first so the link shows the latest version.
      const id = store.isDirty || !store.treeId ? await save() : store.treeId;
      if (!id) return;
      setShareId(await enableSharing(id));
    } catch (e: any) {
      alert(e.message ?? 'Sharing failed');
    } finally {
      setSharing(false);
    }
  };

  const handleExport = async () => {
    if (!treeRef.current) return;
    setExporting(true);
    // Loaded on demand so people opening a shared tree don't download the exporter.
    let GLTFExporter, generateStandaloneHtml;
    try {
      [{ GLTFExporter }, { generateStandaloneHtml }] = await Promise.all([
        import('three/addons/exporters/GLTFExporter.js'),
        import('../utils/exportUtils'),
      ]);
    } catch {
      setExporting(false);
      alert('Could not load the exporter. Check your connection and try again.');
      return;
    }
    const exporter = new GLTFExporter();
    const options = { binary: true, trs: false, onlyVisible: true, truncateDrawRange: true, embedImages: true, animations: [] };

    exporter.parse(
      treeRef.current,
      (result: any) => {
        if (result instanceof ArrayBuffer) {
          const htmlContent = generateStandaloneHtml(result, store.letterContent || "Merry Christmas!");
          const blob = new Blob([htmlContent], { type: 'text/html' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.style.display = 'none';
          document.body.appendChild(link);
          link.href = url;
          const timestamp = new Date().toLocaleTimeString().replace(/:/g, '-');
          link.download = `christmas-tree-${timestamp}.html`;
          link.click();
          setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            setExporting(false);
          }, 100);
        } else {
          console.error('Expected binary export');
          setExporting(false);
        }
      },
      (error: any) => {
        console.error('Export error:', error);
        setExporting(false);
        alert("Failed to create 3D model. Please try again.");
      },
      options as any
    );
  };

  const saveLabel = saving ? 'Saving…' : !store.isDirty && store.treeId ? 'Saved ✓' : 'Save';

  return (
    <div className="w-full h-full relative bg-[#02040a]">
      {/* Tree name - top left */}
      <div className="absolute top-20 left-6 z-30 max-w-[45vw]">
        <div className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-bold">Now editing</div>
        <div className="text-white font-bold truncate">{store.title}{store.isDirty && <span className="text-yellow-400"> •</span>}</div>
      </div>

      {/* Actions - top right */}
      <div className="absolute top-20 right-6 z-30 flex flex-col items-end gap-2">
        <div className="flex gap-2">
          <button
            onClick={save}
            disabled={saving || (!store.isDirty && !!store.treeId)}
            className={`${btn} bg-white/10 hover:bg-white/20 text-white border border-white/20`}
            title={user ? 'Save this tree to My Trees' : 'Sign in with Google to save'}
          >
            {saveLabel}
          </button>
          <button
            onClick={share}
            disabled={sharing || saving}
            className={`${btn} bg-yellow-500 hover:bg-yellow-400 text-black shadow-[0_0_20px_rgba(234,179,8,0.3)]`}
          >
            {sharing ? 'Preparing…' : 'Share link / QR'}
          </button>
        </div>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="text-[10px] uppercase tracking-widest text-white/50 hover:text-white/90 disabled:opacity-50"
        >
          {exporting ? 'Building file…' : '⬇ Download as HTML file'}
        </button>
        {!user && <div className="text-[10px] text-white/40">Sign in with Google to save & share</div>}
      </div>

      <TreeScene store={store} treeRef={treeRef} />

      {shareId && store.treeId && (
        <ShareModal
          shareId={shareId}
          title={store.title}
          onClose={() => setShareId(null)}
          onStopSharing={() => disableSharing(store.treeId)}
        />
      )}
    </div>
  );
};

export default Home;
